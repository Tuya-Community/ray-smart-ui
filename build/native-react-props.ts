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
