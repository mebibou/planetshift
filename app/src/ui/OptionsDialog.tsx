import { useEffect, useRef } from 'react';
import type { T } from '../i18n/i18n';
import type { Options } from '../model/api';
import { Icon } from './Icon';
import { MENU_TOGGLE } from './MenuHead';
import { OptionsGroup } from './OptionsGroup';

/** The method options in a modal dialog, opened from the cog beside the panel's heading. */
export const OptionsDialog = ({
  t,
  options,
  setOptions,
  onClose,
}: {
  t: T;
  options: Options;
  setOptions: (change: (o: Options) => Options) => void;
  onClose: () => void;
}) => {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (dialog.current && !dialog.current.open) {
      dialog.current.showModal();
    }
  }, []);
  return (
    <dialog
      ref={dialog}
      id="options-dialog"
      className="options-dialog max-h-[calc(100dvh-2*var(--gutter))] w-[min(34rem,calc(100vw-2*var(--gutter)))] overflow-auto rounded-card border border-rule bg-surface p-5 text-ink shadow-[0_12px_40px_rgb(0_0_0/25%)] backdrop:bg-[rgb(0_0_0/40%)]"
      aria-labelledby="options-dialog-title"
      onClose={onClose}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 id="options-dialog-title" className="m-0 text-[1.1rem] font-bold">
          {t('options.title')}
        </h2>
        <button
          type="button"
          className={`${MENU_TOGGLE} border-transparent bg-transparent`}
          data-action="close-options"
          aria-label={t('options.close')}
          title={t('options.close')}
          onClick={() => dialog.current?.close()}
        >
          <Icon name="close" />
        </button>
      </div>
      <OptionsGroup t={t} options={options} setOptions={setOptions} />
    </dialog>
  );
};
