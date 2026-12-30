import { useEffect, useRef, useState } from 'react';
import type { T } from '../i18n/i18n';
import { Icon } from './Icon';
import { MENU_TOGGLE } from './MenuHead';

export interface ChartZoomProps {
  t: T;
  title: string;
  /** What it opens, for the buttons' names. */
  what?: 'charts' | 'map';
  /** The chart to show, read when the button is pressed: the only child of its parent. */
  chart: () => HTMLElement | null;
}

/** Holds the chart itself while open, so it stays live, and puts it back where it was. */
const ZoomDialog = ({
  t,
  title,
  chart,
  what = 'charts',
  onClose,
}: ChartZoomProps & { onClose: () => void }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const [el] = useState(chart);
  useEffect(() => {
    const home = el?.parentElement;
    if (el && home) {
      slot.current?.append(el);
      dialog.current?.showModal();
    }
    return () => home?.append(el as HTMLElement);
  }, [el]);
  return (
    <dialog
      ref={dialog}
      className="chart-zoom"
      aria-labelledby="chart-zoom-title"
      onClose={onClose}
    >
      <div className="flex flex-none items-center justify-between gap-2">
        <h2 id="chart-zoom-title" className="m-0 text-[1rem] font-bold">
          {title}
        </h2>
        <button
          type="button"
          className={MENU_TOGGLE}
          data-action="close-zoom"
          aria-label={t(`${what}.closeZoom`)}
          title={t(`${what}.closeZoom`)}
          onClick={() => dialog.current?.close()}
        >
          <Icon name="close" />
        </button>
      </div>
      <div ref={slot} className="chart-zoom-slot" />
    </dialog>
  );
};

/** On a small screen, a button that opens a chart or the map full screen in landscape. */
export const ChartZoom = (props: ChartZoomProps) => {
  const [open, setOpen] = useState(false);
  const label = props.t(`${props.what ?? 'charts'}.zoom`);
  return (
    <>
      <button
        type="button"
        className={`${MENU_TOGGLE} lg:hidden`}
        data-action="zoom-chart"
        aria-haspopup="dialog"
        aria-label={label}
        title={label}
        onClick={() => setOpen(true)}
      >
        <Icon name="expand" />
      </button>
      {open && <ZoomDialog {...props} onClose={() => setOpen(false)} />}
    </>
  );
};
