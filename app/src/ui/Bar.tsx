/** A bar's fill: its colour (`--bar-colour`), hatched when the value adds warming. */
const FILL = {
  plain: 'bg-[var(--bar-colour,var(--muted))]',
  added:
    'is-added bg-[repeating-linear-gradient(45deg,var(--bar-colour,var(--muted))_0_3px,transparent_3px_6px)]',
};

export interface BarProps {
  /** Its length, a share of the track. */
  width: number;
  added: boolean;
  faint?: boolean;
  /** The track's size, shape and place. */
  track: string;
  /** The bar's own class, beside its fill. */
  bar?: string;
}

/** A value's bar on a grey track, its length a share of the largest; decorative. */
export const Bar = ({ width, added, faint, track, bar = '' }: BarProps) => (
  <span className={`overflow-hidden bg-surface-2 ${track}`} aria-hidden="true">
    <span
      className={`block h-full rounded-[inherit] ${FILL[added ? 'added' : 'plain']} ${faint ? 'opacity-70' : ''} ${bar}`}
      style={{ width: `${(width * 100).toFixed(1)}%`, minWidth: width > 0 ? '2px' : 0 }}
    />
  </span>
);
