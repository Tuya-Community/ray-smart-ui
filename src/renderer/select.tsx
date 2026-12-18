import React from 'react';
import { getCurrentPages } from '@ray-js/ray';
import { useSmartUIRenderer, resolveInstanceRenderer } from './index';
import { withRelationProps } from './relation-props';

type Component = React.ElementType;
type Props = Record<string, any>;
const kebab = (name: string) => name.replace(/[A-Z]/g, value => `-${value.toLowerCase()}`);

/** Metadata is local to a rendered component; mode is never stored globally. */
export function nativeSlotMetadata(props: Props) {
  const slots = props.slot && typeof props.slot === 'object' ? props.slot : {};
  const names = Object.keys(slots)
    .filter(key => React.isValidElement(slots[key]))
    .map(kebab);
  let hasDefault = false;
  function visit(child: React.ReactNode) {
    if (React.isValidElement<Props>(child)) {
      if (typeof child.props.slot === 'string' && child.props.slot) names.push(child.props.slot);
      else if (child.type === React.Fragment) React.Children.forEach(child.props.children, visit);
      else hasDefault = true;
    } else if (child != null) {
      hasDefault = true;
    }
  }
  React.Children.forEach(props.children, visit);
  return {
    lynxHasDefaultSlot: hasDefault,
    lynxSlotNames: Array.from(new Set(names.filter(Boolean)))
      .sort()
      .map(name => name.replace(/%/g, '%25').replace(/,/g, '%2C'))
      .join(','),
  };
}

function sliderProps(props: Props) {
  if (props.minTrackRadius !== undefined && props.minTrackRadius !== 'inherit') return props;
  const radius = props.trackStyle?.borderRadius;
  return {
    ...props,
    minTrackRadius:
      radius == null || radius === 'inherit' || radius === 'unset'
        ? props.maxTrackRadius ?? '4px'
        : radius,
  };
}

export function selectComponent(
  webview: Component,
  lynx: Component,
  name: string,
  readsSlotMetadata = true
) {
  const render = withRelationProps(name, (props, ref, pageIsLynx) => {
    const { renderMode, ...rest } = props;
    const native = renderMode ? renderMode === 'lynx' : pageIsLynx;
    const Target = native ? lynx : webview;
    const values =
      native && name === 'Slider' ? { ...sliderProps(rest), renderMode: 'lynx' } : rest;
    return React.createElement(Target, {
      ...values,
      ...(native && readsSlotMetadata ? nativeSlotMetadata(rest) : {}),
      ...(ref == null ? {} : { ref }),
    });
  });
  const Selected = React.forwardRef<unknown, Props>((props, ref) => {
    const pageIsLynx = useSmartUIRenderer() === 'native';
    return render(props, ref, pageIsLynx);
  });
  Selected.displayName = `SmartUI(${name})`;
  if (name === 'Slider') {
    Object.assign(Selected, {
      RangeSlider: selectComponent(
        (webview as any).RangeSlider,
        (lynx as any).RangeSlider,
        'RangeSlider',
        readsSlotMetadata
      ),
    });
  }
  if (name === 'Progress') {
    Object.assign(Selected, {
      Circle: selectComponent(
        (webview as any).Circle,
        (lynx as any).Circle,
        'Circle',
        readsSlotMetadata
      ),
    });
  }
  return Selected;
}

export function currentInstancePage(options?: Props) {
  const context = options && typeof options === 'object' ? options.context : undefined;
  return (typeof context === 'function' ? context() : context) || getCurrentPages().slice(-1)[0];
}

/** Preserve the function API and its static methods, including their receivers. */
export function selectInstance<T extends (...args: any[]) => any>(webview: T, lynx: T): T {
  const choose = (page = currentInstancePage()) =>
    resolveInstanceRenderer(page) === 'native' ? lynx : webview;
  const request = (key: string | null, args: any[]) => {
    const page = currentInstancePage(args[0]);
    const target = choose(page);
    const method = key ? (target as any)[key] : target;
    if (page && typeof page.selectComponent === 'function') {
      const value = args[0];
      const options = typeof value === 'string' ? { message: value } : value || {};
      return Reflect.apply(method, target, [{ ...options, context: page }, ...args.slice(1)]);
    }
    return Reflect.apply(method, target, args);
  };
  const Selected = function selectedInstance(...args: any[]) {
    return request(null, args);
  };
  const both = new Set([
    'clear',
    'close',
    'stopLoading',
    'setDefaultOptions',
    'resetDefaultOptions',
  ]);
  Array.from(new Set([...Object.keys(webview), ...Object.keys(lynx)])).forEach(key => {
    const descriptor =
      Object.getOwnPropertyDescriptor(webview, key) || Object.getOwnPropertyDescriptor(lynx, key);
    if (typeof (webview as any)[key] === 'function' || typeof (lynx as any)[key] === 'function') {
      Object.defineProperty(Selected, key, {
        enumerable: true,
        value: (...args: any[]) => {
          if (both.has(key)) {
            if (typeof (webview as any)[key] === 'function')
              Reflect.apply((webview as any)[key], webview, args);
            if (typeof (lynx as any)[key] === 'function')
              return Reflect.apply((lynx as any)[key], lynx, args);
            return undefined;
          }
          return request(key, args);
        },
      });
    } else {
      Object.defineProperty(Selected, key, {
        enumerable: descriptor?.enumerable,
        get: () => (choose() as any)[key],
      });
    }
  });
  return Selected as unknown as T;
}
