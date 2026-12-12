import { IProps } from '@ray-js/components-ty-slider/lib/props';

function pixelLength(value: number | string) {
  const px = typeof value === 'number'
    ? value
    : /^(?:\d+(?:\.\d+)?|\.\d+)px$/i.test(value)
      ? Number.parseFloat(value)
      : NaN;
  return Number.isFinite(px) && px >= 0 ? px : undefined;
}

function horizontalSliderProps(props: IProps) {
  const style = props.style ?? {};
  if (props.className?.trim() || Object.keys(style).some(name =>
    /^(?:position$|display$|inset|top$|right$|bottom$|left$|width$|height$|(?:min|max)(?:Width|Height)$|aspectRatio$|alignSelf$|justifySelf$|order$|grid|flex|padding|border(?:$|Width|Top|Bottom|Left|Right|Block|Inline)|margin)/.test(name)
  )) {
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

export function nativeSliderProps(props: IProps) {
  return props.isVertical ? verticalSliderProps(props) : horizontalSliderProps(props);
}

function verticalSliderProps(props: IProps) {
  if (!props.parcel || props.useParcelPadding !== false || props.barStyle?.minHeight != null) {
    return props;
  }
  const thumb = props.thumbStyle?.height ?? props.thumbHeight ?? 28;
  const margin = props.parcelMargin ?? 0;
  const thumbSize = typeof thumb === 'number' ? thumb : Number(String(thumb).replace(/px$/, ''));
  if (!Number.isFinite(thumbSize) || !Number.isFinite(margin) || thumbSize < 0 || margin < 0) return props;

  return { ...props, barStyle: { ...props.barStyle, minHeight: thumbSize + 2 * margin } };
}
