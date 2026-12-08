import { describe, expect, it } from 'vitest';
import {
  CONSEQUENCE_LEVERS,
  leverConsequences,
  scenarioConsequences,
} from '../../src/controls/consequences';
import { leverName } from '../../src/controls/goalCards';
import { DICTIONARIES, LANGS, translator } from '../../src/i18n/i18n';
import { LEVERS } from '../../src/levers/registry';
import { SHIFT_TIMING } from '../../src/model/api';
import { leverLines, scenarioLines } from '../../src/ui/Consequences';

const IDS = [SHIFT_TIMING, ...LEVERS.map((l) => l.id)];

describe('what each lever changes besides its emissions', () => {
  it('lists consequences for the diet and every lever, and for nothing else', () => {
    expect([...CONSEQUENCE_LEVERS].sort()).toEqual([...IDS].sort());
    expect(IDS.every((id) => leverConsequences(id).length > 0)).toBe(true);
  });

  it('puts what is counted first, then what is sized, then what is named', () => {
    const order = { counted: 0, sized: 1, named: 2 };
    IDS.forEach((id) => {
      const ranks = leverConsequences(id).map((c) => order[c.status]);
      expect(ranks).toEqual([...ranks].sort());
    });
  });

  it('has a text for every consequence in each language', () => {
    const missing = LANGS.flatMap((lang) =>
      IDS.flatMap((id) =>
        leverConsequences(id)
          .filter(
            ({ key }) =>
              !(`consequences.levers.${id}.${key}` in DICTIONARIES[lang]) &&
              !(`consequences.shared.${key}` in DICTIONARIES[lang]),
          )
          .map(({ key }) => `${lang}:${id}.${key}`),
      ),
    );
    expect(missing).toEqual([]);
  });

  it('has a shared text for every consequence two levers have', () => {
    const shared = scenarioConsequences(IDS).filter((c) => c.levers.length > 1);
    const missing = LANGS.flatMap((lang) =>
      shared
        .filter((c) => !(`consequences.shared.${c.key}` in DICTIONARIES[lang]))
        .map((c) => `${lang}:${c.key}`),
    );
    expect(missing).toEqual([]);
  });

  it('lists a scenario’s consequences once each, with the levers they come from', () => {
    const t = translator('en');
    expect(scenarioConsequences(['electricCars', 'flyLess']).slice(0, 4)).toEqual([
      { key: 'gridPower', status: 'counted', levers: ['electricCars'] },
      { key: 'airPollution', status: 'counted', levers: ['electricCars'] },
      { key: 'fuelSupply', status: 'counted', levers: ['electricCars', 'flyLess'] },
      { key: 'making', status: 'counted', levers: ['electricCars'] },
    ]);
    const lines = scenarioLines(t, 'en-GB', ['electricCars', 'flyLess']);
    const names = `${leverName(t, 'electricCars')}, ${leverName(t, 'flyLess')}`;
    expect(lines.map((l) => l.text)).toContain(`${names}: ${t('consequences.shared.fuelSupply')}`);
    expect(lines[0]?.text).toBe(
      `${leverName(t, 'electricCars')}: ${t('consequences.shared.gridPower')}`,
    );
    expect(lines.at(-1)?.status).toBe('sized');
  });

  it('words a lever’s own consequence in its own terms, and in French', () => {
    expect(leverLines(translator('en'), 'en-GB', 'electricCars')[3]?.text).toBe(
      'Making the cars and their batteries adds CO₂ in factories.',
    );
    expect(leverLines(translator('fr'), 'fr-FR', 'electricCars')[3]?.text).toBe(
      'Fabriquer les voitures et leurs batteries ajoute du CO₂ en usine.',
    );
  });
});
