import { createElement, CSSProperties, ReactElement } from 'react';
import { View } from '@ray-js/ray';
import { IProps } from '@ray-js/components-ty-slider/lib/props';

function pixelLength(value: number | string) {
  const px = typeof value === 'number'
    ? value
    : /^(?:\d+(?:\.\d+)?|\.\d+)px$/i.test(value)
      ? Number.parseFloat(value)
      : NaN;
  return Number.isFinite(px) && px >= 0 ? px : undefined;
}

function horizontalMargin(props: IProps) {
  // Caller classes may position the root or set its margins.
  if (props.className?.trim() || Object.keys(props.style ?? {}).some(name =>
    /^(?:position$|display$|inset|top$|right$|bottom$|left$|width$|height$|(?:min|max)(?:Width|Height)$|aspectRatio$|alignSelf$|justifySelf$|order$|grid|flex|padding|border(?:$|Width|Top|Bottom|Left|Right|Block|Inline)|margin)/.test(name)
  )) {
    return 0;
  }

  const track = pixelLength(props.trackStyle?.height ?? props.maxTrackHeight ?? 4);
  const thumb = pixelLength(props.thumbStyle?.height ?? props.thumbHeight ?? 28);
  const parcelMargin = pixelLength(props.parcel ? props.parcelMargin ?? 0 : 0);
  if (track === undefined || thumb === undefined || parcelMargin === undefined) return 0;
  return (track - thumb) / 2 - parcelMargin;
}

export function renderNativeSlider(render: (props: IProps) => ReactElement, props: IProps) {
  if (props.isVertical) return render(verticalSliderProps(props));

  const margin = horizontalMargin(props);
  const width = props.maxTrackWidth ?? '100%';
  if (!margin || /^(?:auto|(?:min|max)-content|fit-content|initial|inherit|unset|revert)(?:$|[-(])/.test(String(width).trim())) {
    return render(props);
  }

  const cssWidth = typeof width === 'number' ? `${width}px` : width;
  const style = `width:${cssWidth};margin-top:${margin}px;margin-bottom:${Math.max(0, margin)}px;`;
  // Ray converts object styles to rpx. The native View also accepts serialized CSS.
  return createElement(View, { style: style as unknown as CSSProperties },
    render({ ...props, maxTrackWidth: '100%' }));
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
