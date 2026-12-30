import { axisBottom, axisLeft, select, type ScaleLinear, type Selection } from 'd3';
import { h } from '../app/dom';
import { placeTooltip } from '../app/place';
import { SUMMARY } from '../ui/classes';

export interface Margin {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface Frame {
  svg: Selection<SVGSVGElement, unknown, null, undefined>;
  plot: Selection<SVGGElement, unknown, null, undefined>;
  margin: Margin;
  width: number;
  height: number;
  innerWidth: number;
  innerHeight: number;
}

/** Under this width, a phone's, the plot takes more of it. */
const TIGHT_WIDTH = 600;

export const isTight = (container: HTMLElement): boolean =>
  (container.clientWidth || 640) < TIGHT_WIDTH;

/** The margin with narrower sides on a phone: the axis labels still fit, in less room. */
export const tightened = (margin: Margin, tight: boolean): Margin =>
  tight ? { ...margin, left: margin.left - 12, right: margin.right - 4 } : margin;

/** The full-screen dialog a chart can be moved to; its CSS turns it on an upright phone. */
const zoomOf = (el: Element): Element | null => el.closest('.chart-zoom');

const isTurned = (el: Element): boolean =>
  zoomOf(el) !== null && matchMedia('(orientation: portrait)').matches;

/** How far along a box a pointer is, from 0 to 1; a box turned clockwise runs down the screen. */
export const alongBox = (
  at: { clientX: number; clientY: number },
  box: { left: number; top: number; width: number; height: number },
  turned: boolean,
): number =>
  turned ? (at.clientY - box.top) / (box.height || 1) : (at.clientX - box.left) / (box.width || 1);

/** A pointer's distance from the plot's left edge, in the svg's units. */
export const pointerX = (f: Frame, at: { clientX: number; clientY: number }): number => {
  const svg = f.svg.node() as SVGSVGElement;
  return alongBox(at, svg.getBoundingClientRect(), isTurned(svg)) * f.width - f.margin.left;
};

/** The height a chart is drawn at: the room it has full screen, else its own. */
const heightIn = (container: HTMLElement, normal: number): number =>
  zoomOf(container) ? container.clientHeight || normal : normal;

/** The top of a tooltip: moved up full screen, where the screen would cut its last rows off. */
const tipTop = (container: HTMLElement, top: number, height: number): number =>
  zoomOf(container) ? Math.min(top, container.clientHeight - height) : top;

/** Replaces the container's svg with a fresh one sized to the container; full screen, it fills it. */
export const frame = (
  container: HTMLElement,
  normal: number,
  margin: Margin,
  label: string,
  fills = true,
): Frame => {
  container.querySelector('svg')?.remove();
  const height = fills ? heightIn(container, normal) : normal;
  const width = Math.max(280, container.clientWidth || 640);
  const svg = select(container)
    .insert('svg', ':first-child')
    .attr('viewBox', `0 0 ${width} ${height}`)
    .attr('width', width)
    .attr('height', height)
    .attr('role', 'img')
    .attr('aria-label', label)
    .attr('class', 'chart-svg');
  const plot = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);
  return {
    svg,
    plot,
    margin,
    width,
    height,
    innerWidth: width - margin.left - margin.right,
    innerHeight: height - margin.top - margin.bottom,
  };
};

/** The decimals that tell a scale's ticks apart: one at least, two for steps of 0.02, … */
export const tickDigits = (ticks: readonly number[]): number => {
  const step = Math.abs((ticks[1] ?? 0) - (ticks[0] ?? 0));
  return step > 0 ? Math.max(1, -Math.floor(Math.log10(step) + 1e-9)) : 1;
};

export const drawAxes = (
  f: Frame,
  x: ScaleLinear<number, number>,
  y: ScaleLinear<number, number>,
  formatY: (v: number) => string,
  yTicks = 5,
): void => {
  const xTicks = Math.max(2, Math.min(8, Math.floor(f.innerWidth / 80)));
  f.plot
    .append('g')
    .attr('class', 'gridlines')
    .call(
      axisLeft(y)
        .ticks(yTicks)
        .tickSize(-f.innerWidth)
        .tickFormat(() => ''),
    )
    .call((g) => g.select('.domain').remove());
  f.plot
    .append('g')
    .attr('class', 'axis axis-x')
    .attr('transform', `translate(0,${f.innerHeight})`)
    .call(
      axisBottom(x)
        .ticks(xTicks)
        .tickFormat((d) => String(d))
        .tickSizeOuter(0),
    );
  f.plot
    .append('g')
    .attr('class', 'axis axis-y')
    .call(
      axisLeft(y)
        .ticks(yTicks)
        .tickFormat((d) => formatY(Number(d)))
        .tickSize(0)
        .tickPadding(6),
    )
    .call((g) => g.select('.domain').remove());
};

export const verticalRule = (
  f: Frame,
  x: number,
  label: string,
  className = 'rule',
  anchor?: 'start' | 'end',
): void => {
  const g = f.plot.append('g').attr('class', className);
  g.append('line').attr('x1', x).attr('x2', x).attr('y1', 0).attr('y2', f.innerHeight);
  g.append('text')
    .attr('x', x)
    .attr('y', -6)
    .attr('text-anchor', anchor ?? (x > f.innerWidth - 40 ? 'end' : 'middle'))
    .text(label);
};

export interface HoverRow {
  label: string;
  value: string;
  swatch?: string; // CSS colour of the series
  /** The series' legend toggle: the row is left out while it is off. */
  toggle?: string;
}

/** Charts on the same years that follow one another's hover year. */
export interface HoverLink {
  /** What chart `id` does when another one shows a year, or hides (null); replaces its last. */
  listen: (id: string, show: (year: number | null) => void) => void;
  share: (from: string, year: number | null) => void;
}

export const hoverLink = (): HoverLink => {
  const shows = new Map<string, (year: number | null) => void>();
  return {
    listen: (id, show) => {
      shows.set(id, show);
    },
    share: (from, year) => shows.forEach((show, id) => id !== from && show(year)),
  };
};

/** Years the keys move the crosshair by. */
const KEY_STEPS: Record<string, number> = {
  ArrowRight: 1,
  ArrowUp: 1,
  ArrowLeft: -1,
  ArrowDown: -1,
  PageUp: 10,
  PageDown: -10,
};

/**
 * Crosshair and tooltip following the nearest year, shown too when a `linked` chart shows a year. A touch keeps the tooltip once the finger
 * lifts, until a tap elsewhere; the tooltip is placed in screen pixels, as the svg scales down
 * on narrow screens. The container takes the keyboard focus, and the arrow keys, Page Up and
 * Down, Home and End move the crosshair; `keys` says so to screen readers.
 */
/** The year a key moves the keyboard's reading to, or null for a key that does not move it. */
const yearForKey = (
  key: string,
  lo: number,
  hi: number,
  at: number,
  clamp: (year: number) => number,
): number | null => {
  const step = KEY_STEPS[key];
  return key === 'Home' ? lo : key === 'End' ? hi : step ? clamp(at + step) : null;
};

const shownRows = (rows: HoverRow[], off: ReadonlySet<string>): HoverRow[] =>
  rows.filter((r) => !r.toggle || !off.has(r.toggle));

export const addHover = (
  container: HTMLElement,
  f: Frame,
  x: ScaleLinear<number, number>,
  margin: Margin,
  rowsAt: (year: number) => HoverRow[],
  keys: string,
  linked?: { link: HoverLink; id: string },
): void => {
  container.querySelector('.chart-tooltip')?.remove();
  const tip = h('div', { class: 'tooltip chart-tooltip', 'aria-live': 'polite', hidden: true });
  container.append(tip);
  const line = f.plot
    .append('line')
    .attr('class', 'crosshair')
    .attr('y1', 0)
    .attr('y2', f.innerHeight)
    .style('display', 'none');
  const [lo, hi] = x.domain() as [number, number];
  const outside = (e: Event) => {
    if (!container.contains(e.target as Node)) {
      clear();
    }
  };
  const hide = () => {
    line.style('display', 'none');
    tip.hidden = true;
    document.removeEventListener('pointerdown', outside);
  };
  const showYear = (year: number) => {
    container.dataset.year = String(year);
    const cx = x(year);
    line.attr('x1', cx).attr('x2', cx).style('display', null);
    tip.replaceChildren(
      h('strong', {}, String(year)),
      h(
        'dl',
        {},
        ...shownRows(rowsAt(year), offIn(container)).flatMap((r) => [
          h(
            'dt',
            {},
            r.swatch ? h('span', { class: 'swatch', style: `background: ${r.swatch}` }) : null,
            r.label,
          ),
          h('dd', {}, r.value),
        ]),
      ),
    );
    tip.hidden = false;
    // Sizes before any transform, as the tooltip turns with a full-screen chart.
    const { clientWidth: width, clientHeight: height } = container;
    const scale = width > 0 ? Math.min(1, width / f.width) : 1;
    const { left } = placeTooltip(
      (cx + margin.left) * scale,
      0,
      { width: tip.offsetWidth, height: tip.offsetHeight },
      { width, height },
    );
    tip.style.left = `${left}px`;
    tip.style.top = `${tipTop(container, margin.top * scale, tip.offsetHeight)}px`;
  };
  const point = (year: number) => {
    showYear(year);
    linked?.link.share(linked.id, year);
  };
  const clear = () => {
    hide();
    linked?.link.share(linked.id, null);
  };
  const clamp = (year: number) => Math.max(lo, Math.min(hi, year));
  linked?.link.listen(linked.id, (year) => (year === null ? hide() : showYear(clamp(year))));
  f.plot
    .append('rect')
    .attr('class', 'hover-target')
    .attr('width', f.innerWidth)
    .attr('height', f.innerHeight)
    .on('pointermove pointerdown', (event: PointerEvent) => {
      point(clamp(Math.round(x.invert(pointerX(f, event)))));
    })
    .on('pointerleave', (event: PointerEvent) => {
      if (event.pointerType === 'touch') {
        document.addEventListener('pointerdown', outside);
      } else if (document.activeElement !== container) {
        clear();
      }
    });
  const focused = () => Number(container.dataset.year ?? hi);
  container.tabIndex = 0;
  container.setAttribute('role', 'group');
  container.setAttribute('aria-label', `${f.svg.attr('aria-label')}. ${keys}`);
  container.onfocus = () => {
    delete container.dataset.dismissed;
    if (container.matches(':focus-visible')) {
      point(clamp(focused()));
    }
  };
  container.onblur = clear;
  container.onkeydown = (e) => {
    const year = yearForKey(e.key, lo, hi, focused(), clamp);
    if (e.key === 'Escape') {
      dismiss();
    }
    if (year !== null) {
      e.preventDefault();
      delete container.dataset.dismissed;
      point(year);
    }
  };
  // Escape hides the tooltip until the reader moves again, even through a redraw.
  const dismiss = () => {
    container.dataset.dismissed = '';
    clear();
  };
  if (document.activeElement === container && !('dismissed' in container.dataset)) {
    showYear(clamp(focused()));
  }
};

/** What a chart is drawn to: its width, and its height too once full screen. */
const drawnTo = (el: HTMLElement): string =>
  `${el.clientWidth}${zoomOf(el) ? `x${el.clientHeight}` : ''}`;

/** Re-renders when the size the chart is drawn to changes. */
export const onResize = (el: HTMLElement, render: () => void): void => {
  let size = drawnTo(el);
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => {
      if (drawnTo(el) !== size) {
        size = drawnTo(el);
        render();
      }
    }).observe(el);
  }
};

export interface LegendEntry {
  label: string;
  className: string;
  /** The series' name in the chart's `data-off`: the item is a button that shows or hides it. */
  toggle?: string;
}

/** The series switched off in a chart, from its figure's `data-off`. */
export const offIn = (el: Element | null): ReadonlySet<string> =>
  new Set((el?.closest<HTMLElement>('figure')?.dataset.off ?? '').split(' ').filter(Boolean));

const setOff = (figure: HTMLElement, key: string, off: boolean): void => {
  const keys = new Set(offIn(figure));
  if (off) {
    keys.add(key);
  } else {
    keys.delete(key);
  }
  figure.dataset.off = [...keys].join(' ');
};

const legendItem = (i: LegendEntry, off: ReadonlySet<string>): HTMLElement => {
  const key = h('span', { class: `key ${i.className}` });
  return i.toggle
    ? h(
        'li',
        {},
        h(
          'button',
          {
            type: 'button',
            class: 'legend-toggle',
            'aria-pressed': String(!off.has(i.toggle)),
            'data-toggle': i.toggle,
          },
          key,
          i.label,
        ),
      )
    : h('li', {}, key, i.label);
};

/**
 * A chart's legend. An item with `toggle` shows or hides its series: the CSS hides what its
 * figure's `data-off` names, and `onToggle` redraws a chart that leaves it out instead.
 */
export const legendList = (
  items: LegendEntry[],
  onToggle?: () => void,
  off: ReadonlySet<string> = new Set(),
): HTMLElement => {
  const list = h('ul', { class: 'chart-legend' }, ...items.map((i) => legendItem(i, off)));
  list.addEventListener('click', (e) => {
    const button = (e.target as Element).closest<HTMLButtonElement>('button[data-toggle]');
    const figure = list.closest<HTMLElement>('figure');
    if (button && figure) {
      const shown = button.getAttribute('aria-pressed') === 'true';
      button.setAttribute('aria-pressed', String(!shown));
      setOff(figure, button.dataset.toggle as string, shown);
      onToggle?.();
    }
  });
  return list;
};

/** A text cut into its sentences, each kept whole with its full stop. */
export const sentences = (text: string): string[] =>
  text.split(/(?<=[.!?])\s+(?=\p{Lu})/u).filter(Boolean);

/** The notes under a chart, folded, one sentence a line: `set` replaces them. */
export const chartNotes = (summary: string, className = '') => {
  const list = h('ul', { class: `m-0 mt-1.5 grid list-disc gap-1 pl-5 ${className}` });
  const el = h(
    'details',
    { class: 'chart-notes mt-1.5 text-[0.88rem] leading-normal text-muted' },
    h('summary', { class: `${SUMMARY} w-fit items-center gap-2 font-bold text-ink` }, summary),
    list,
  );
  const set = (texts: readonly string[]) =>
    list.replaceChildren(...texts.flatMap(sentences).map((s) => h('li', {}, s)));
  return { el, set };
};
