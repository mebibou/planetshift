export interface ScreenPoint {
  clientX: number;
  clientY: number;
}

/** The full-screen dialog a chart or the map can be moved to; its CSS turns it on an upright phone. */
export const zoomOf = (el: Element): Element | null => el.closest('.chart-zoom');

const isTurned = (el: Element): boolean =>
  zoomOf(el) !== null && matchMedia('(orientation: portrait)').matches;

/** Where a point is in a box, from 0 to 1 along its own axes, `turned` a quarter clockwise or not. */
export const shareOf = (
  at: ScreenPoint,
  box: { left: number; top: number; width: number; height: number },
  turned: boolean,
): { x: number; y: number } => {
  const across = (at.clientX - box.left) / (box.width || 1);
  const down = (at.clientY - box.top) / (box.height || 1);
  return turned ? { x: down, y: 1 - across } : { x: across, y: down };
};

/** Where a pointer is in an element, from 0 to 1 along the element's own axes. */
export const shareIn = (el: Element, at: ScreenPoint): { x: number; y: number } =>
  shareOf(at, el.getBoundingClientRect(), isTurned(el));
