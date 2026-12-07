import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  COST_WEIGHT,
  effortWeight,
  FEASIBILITY,
  PACE_FROM,
  paceLimit,
} from '../../src/levers/feasibility';
import { MODULES } from '../../src/levers/modules';

const LEVERS = MODULES.flatMap((m) =>
  m.levers.map((l) => ({
    id: l.id,
    module: m.id,
    page: 'page' in m.methodology ? m.methodology.page : m.methodology.coveredBy,
  })),
);
const ALL = [...LEVERS, { id: 'shift', module: 'diet', page: 'shift' }];

describe('each lever’s plausible reach', () => {
  it('covers every lever and the diet shift, and nothing else', () => {
    expect(Object.keys(FEASIBILITY).sort()).toEqual(ALL.map((l) => l.id).sort());
  });

  it.each(Object.entries(FEASIBILITY))(
    '%s holds a share, a year after 2026 and its sources',
    (_, f) => {
      expect(f.cap).toBeGreaterThan(0);
      expect(f.cap).toBeLessThanOrEqual(1);
      expect(f.fullBy).toBeGreaterThan(PACE_FROM);
      expect(f.sources.length > 0).toBe(f.basis.cap !== 'none');
    },
  );

  it('gives behaviour changes, and only them, a soft limit and no cost band', () => {
    Object.values(FEASIBILITY).forEach((f) => {
      expect(f.cost === 'behavioural').toBe(f.limit === 'soft');
      expect(f.cost === 'behavioural').toBe(f.basis.cost === 'none');
    });
  });

  it('weighs each cost band by its midpoint over 100, costlier bands more', () => {
    expect(effortWeight(FEASIBILITY.oilGasMethane!)).toBe(0.05);
    expect(effortWeight(FEASIBILITY.directAirCapture!)).toBe(2.5);
    const costed = ['below0', 'to20', 'to50', 'to100', 'to200', 'above200'] as const;
    expect(costed.map((b) => COST_WEIGHT[b])).toEqual(
      [...costed.map((b) => COST_WEIGHT[b])].sort((a, b) => a - b),
    );
  });

  it('lets adoption rise in a line from 2026 to the share by its year, and no further', () => {
    const f = FEASIBILITY.renewableElectricity!;
    expect(paceLimit(f, 2020)).toBe(0);
    expect(paceLimit(f, PACE_FROM)).toBe(0);
    expect(paceLimit(f, (PACE_FROM + f.fullBy) / 2)).toBeCloseTo(f.cap / 2);
    expect(paceLimit(f, f.fullBy)).toBeCloseTo(f.cap);
    expect(paceLimit(f, 2100)).toBeCloseTo(f.cap);
  });
});

const DOCS = join(__dirname, '../../../docs/methodology');
const read = (path: string) => readFileSync(path, 'utf8');
const titleOf = (lang: string, l: (typeof ALL)[number]): string =>
  l.id === 'shift'
    ? (
        JSON.parse(read(join(__dirname, `../../src/i18n/${lang}.json`))) as {
          diet: { title: string };
        }
      ).diet.title
    : (
        JSON.parse(read(join(__dirname, `../../src/levers/${l.module}/${lang}.json`))) as Record<
          string,
          { title: string }
        >
      )[l.id]!.title;

/** The section of a lever's page its table is in. */
const SECTION: Record<string, string> = {
  en: '## How far and how fast',
  fr: "## Jusqu'où et à quel rythme",
};

describe.each(['en', 'fr'])('the %s Methodology', (lang) => {
  it.each(ALL)('gives $id’s share and year on its page', (l) => {
    const f = FEASIBILITY[l.id]!;
    const page = read(join(DOCS, lang, `${l.page}.md`));
    const row = page
      .slice(page.indexOf(SECTION[lang]!))
      .split('\n')
      .find((line) => line.startsWith(`| ${titleOf(lang, l)} |`));
    expect(row).toBeDefined();
    const cells = row!.split('|').map((c) => c.trim());
    expect(cells[2]).toMatch(new RegExp(`^\\*?${Math.round(f.cap * 100)}\\s?%`));
    expect(cells[3]).toMatch(new RegExp(`^\\*?${f.fullBy}`));
  });
});
