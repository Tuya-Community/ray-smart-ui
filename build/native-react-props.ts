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

export function nativeSliderProps(props) {
  if (!props.isVertical || !props.parcel || props.useParcelPadding !== false || props.barStyle?.minHeight != null) {
    return props;
  }
  const thumb = props.thumbStyle?.height ?? props.thumbHeight ?? 28;
  const margin = props.parcelMargin ?? 0;
  const thumbSize = typeof thumb === 'number' ? thumb : Number(String(thumb).replace(/px$/, ''));
  if (!Number.isFinite(thumbSize) || !Number.isFinite(margin) || thumbSize < 0 || margin < 0) return props;

  return { ...props, barStyle: { ...props.barStyle, minHeight: thumbSize + 2 * margin } };
}
