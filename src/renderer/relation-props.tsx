import React, { createContext, useContext, useState } from 'react';

type Props = Record<string, any>;
type Render = (
  props: Props,
  ref: React.ForwardedRef<unknown>,
  pageIsLynx: boolean
) => React.ReactElement;

const radio = createContext<Props | null>(null);
const checkbox = createContext<Props | null>(null);
const grid = createContext<Props | null>(null);

const parents = {
  RadioGroup: {
    context: radio,
    fields: ({
      value = null,
      disabled = false,
      direction = '',
      preventDefault = false,
    }: Props) => ({ value, parentDisabled: disabled, direction, preventDefault }),
  },
  CheckboxGroup: {
    context: checkbox,
    fields: ({ value = [], disabled = false, direction = 'vertical' }: Props) => ({
      value,
      parentDisabled: disabled,
      direction,
    }),
  },
  Grid: {
    context: grid,
    fields: ({
      columnNum = 4,
      border = true,
      gutter = 0,
      center = true,
      square = false,
      direction = '',
      clickable = false,
      iconSize = '',
      reverse = false,
    }: Props) => ({
      columnNum,
      border,
      gutter,
      center,
      square,
      direction,
      clickable,
      iconSize,
      reverse,
    }),
  },
};

const children = {
  Radio: { context: radio, fields: (parent: Props, _props: Props) => parent },
  Checkbox: {
    context: checkbox,
    fields: ({ value, ...parent }: Props, props: Props) => ({
      ...parent,
      value: Array.isArray(value) && value.indexOf(props['data-name'] ?? props.dataName) !== -1,
    }),
  },
  GridItem: { context: grid, fields: (parent: Props, _props: Props) => parent },
};

function shouldSeed(props: Props, pageIsLynx: boolean) {
  return pageIsLynx && (!props.renderMode || props.renderMode === 'lynx');
}

export function withRelationProps(name: string, render: Render): Render {
  const parent = parents[name as keyof typeof parents];
  if (parent) {
    return (props, ref, pageIsLynx) => {
      const value = shouldSeed(props, pageIsLynx) ? parent.fields(props) : null;
      return (
        <parent.context.Provider value={value}>
          {render(props, ref, pageIsLynx)}
        </parent.context.Provider>
      );
    };
  }

  const child = children[name as keyof typeof children];
  if (child) {
    return (props, ref, pageIsLynx) => {
      const parentFields = useContext(child.context);
      // Freeze the snapshot for this mount. New children read the current parent fields.
      const [initial] = useState(() => parentFields && child.fields(parentFields, props));
      return render(
        shouldSeed(props, pageIsLynx) && initial ? { ...props, lynxParentProps: initial } : props,
        ref,
        pageIsLynx
      );
    };
  }

  return render;
}
