import { withReactProps as wrap } from './withReactProps';

export function withReactProps(component) {
  const render = wrap(component);
  return props => {
    const { position, direction, ...rest } = props;
    if (position !== undefined) rest.lynxPosition = position;
    if (direction !== undefined) rest.lynxDirection = direction;
    return render(rest);
  };
}

function pixelLength(value: number | string) {
  const px = typeof value === 'number'
    ? value
    : /^(?:\d+(?:\.\d+)?|\.\d+)px$/i.test(value)
      ? Number.parseFloat(value)
      : NaN;
  return Number.isFinite(px) && px >= 0 ? px : undefined;
}

function horizontalSliderProps(props) {
  const style = props.style ?? {};
  if (
    style.position === 'absolute' || style.position === 'fixed' ||
    Object.keys(style).some(name =>
      /^(?:height$|minHeight$|maxHeight$|flex|padding|border(?:$|Width|Top|Bottom|Block)|margin(?:$|Top|Bottom|Block))/.test(name)
    )
  ) {
    return props;
  }

  const track = pixelLength(props.trackStyle?.height ?? props.maxTrackHeight ?? 4);
  const thumb = pixelLength(props.thumbStyle?.height ?? props.thumbHeight ?? 28);
  const parcelMargin = pixelLength(props.parcel ? props.parcelMargin ?? 0 : 0);
  if (track === undefined || thumb === undefined || parcelMargin === undefined) return props;

  // A negative bottom margin lets the following sibling cover the touch root.
  const margin = (track - thumb) / 2 - parcelMargin;
  return margin === 0 ? props : {
    ...props,
    style: { ...style, marginTop: margin, marginBottom: Math.max(0, margin) },
  };
}

export function nativeSliderProps(props) {
  if (!props.isVertical) return horizontalSliderProps(props);
  if (!props.parcel || props.useParcelPadding !== false || props.barStyle?.minHeight != null) {
    return props;
  }
  const thumb = props.thumbStyle?.height ?? props.thumbHeight ?? 28;
  const margin = props.parcelMargin ?? 0;
  const thumbSize = typeof thumb === 'number' ? thumb : Number(String(thumb).replace(/px$/, ''));
  if (!Number.isFinite(thumbSize) || !Number.isFinite(margin) || thumbSize < 0 || margin < 0) return props;

  return { ...props, barStyle: { ...props.barStyle, minHeight: thumbSize + 2 * margin } };
}
