import React from 'react';
import { usePageInstance } from '@ray-js/ray';

type Props = Record<string, unknown>;
type PageConfig = { renderer?: string; pages?: Record<string, string> };
declare const __appCode__: Record<string, PageConfig>;

// Without a Ray plugin, only the host's loaded page manifest can expose a config-only opt-in.
function isNativePage(route?: string) {
  if (!route || typeof __appCode__ === 'undefined') return false;
  const path = route.replace(/^\//, '');
  const key = __appCode__['root://app.json']?.pages?.[path] || path;
  return __appCode__[`${key}.json`]?.renderer === 'native';
}

export function withWebViewCheck(Component: React.ElementType, name: string) {
  const Checked = React.forwardRef<unknown, Props>((props, ref) => {
    const page = usePageInstance();
    if (
      (name === 'SmartUIPage' && props.renderer === 'native') ||
      props.renderMode === 'lynx' ||
      isNativePage(page?.route)
    ) {
      throw new Error(
        'Smart UI: Lynx requires withSmartUI(config) from @ray-js/smart-ui/config in ray.config.ts.'
      );
    }
    return React.createElement(Component, ref == null ? props : { ...props, ref });
  });
  Checked.displayName = `SmartUI(${name})`;
  if (name === 'Slider') {
    Object.assign(Checked, {
      RangeSlider: withWebViewCheck((Component as any).RangeSlider, 'RangeSlider'),
    });
  }
  if (name === 'Progress') {
    Object.assign(Checked, { Circle: withWebViewCheck((Component as any).Circle, 'Circle') });
  }
  return Checked;
}
