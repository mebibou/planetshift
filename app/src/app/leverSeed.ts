import type { Options, Scenario } from '../model/api';
import { attempt } from './attempt';
import type { LeverPageId } from './leverPages';
import type { Worth, WorthId } from './worth';

/** The figures a lever page was drawn with, written into the page for the app to start from. */
export interface LeverSeed {
  topic: LeverPageId;
  /** The inputs they were computed for, `seedKey`. */
  key: string;
  values: [WorthId, Worth][];
}

export const SEED_ID = 'lever-figures';

export const seedKey = (scenario: Scenario, options: Options): string =>
  JSON.stringify([scenario, options]);

/** The seed as the page holds it, with `<` escaped so the text cannot close its script. */
export const seedJson = (seed: LeverSeed): string =>
  JSON.stringify(seed).replaceAll('<', '\\u003c');

const isSeed = (s: Partial<LeverSeed> | null): s is LeverSeed =>
  typeof s?.topic === 'string' && typeof s.key === 'string' && Array.isArray(s.values);

export const parseSeed = (text: string | null | undefined): LeverSeed | null => {
  const seed = attempt(() => JSON.parse(text ?? '') as Partial<LeverSeed> | null, null);
  return isSeed(seed) ? seed : null;
};

/** The computed figures, the seed's standing in for the rest when it is of this page and inputs. */
export const withSeed = (
  computed: ReadonlyMap<WorthId, Worth>,
  seed: LeverSeed | null,
  topic: LeverPageId,
  key: string,
): ReadonlyMap<WorthId, Worth> =>
  seed?.topic === topic && seed.key === key ? new Map([...seed.values, ...computed]) : computed;

/** Read when the app starts, before it draws over the pre-rendered page. */
export const PRERENDERED_SEED: LeverSeed | null =
  typeof document === 'undefined' ? null : parseSeed(document.getElementById(SEED_ID)?.textContent);
