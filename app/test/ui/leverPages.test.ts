import { describe, expect, it } from 'vitest';
import {
  fullOf,
  LEVER_PAGE_IDS,
  leverPagePath,
  pageGroups,
  pageJobs,
  pageOfCause,
} from '../../src/app/leverPages';
import { withLeverPageLinks } from '../../src/methodology/leverLinks';
import { BASE_SCENARIO } from '../../src/model/scenarios';
import { PANEL_CAUSES, PANEL_MODULES } from '../../src/levers/registry';

describe("a lever group's page", () => {
  it('shows the diet and every panel module under farming', () => {
    const farming = PANEL_MODULES.filter((m) => m.cause === 'agriculture').map((m) => m.id);
    expect(pageGroups('farming')).toEqual(['diet', ...farming]);
    expect(farming).toContain('practices');
  });

  it("runs the worth of its groups, their levers and the diet's foods only", () => {
    const ids = pageJobs('farming', BASE_SCENARIO).map((j) => j.id);
    expect(ids[0]).toBe('all');
    expect(ids).toContain('diet');
    expect(ids).toContain('family:practices');
    expect(ids).toContain('lever:feedAdditives');
    expect(ids.some((id) => id.startsWith('group:'))).toBe(true);
    expect(ids).not.toContain('family:energy');
  });

  it('shows the energy, industry and methane leak levers under fossil fuels, without the diet', () => {
    expect(pageGroups('fossil-fuels')).toEqual(['energy', 'industry', 'fossilMethane']);
    const ids = pageJobs('fossil-fuels', BASE_SCENARIO).map((j) => j.id);
    expect(ids).not.toContain('diet');
    expect(ids.some((id) => id.startsWith('group:'))).toBe(false);
  });

  it('shows the deforestation and farmland carbon levers under land use, without the diet', () => {
    expect(pageGroups('land-use')).toEqual(['deforestation', 'removals']);
    const ids = pageJobs('land-use', BASE_SCENARIO).map((j) => j.id);
    expect(ids).not.toContain('diet');
    expect(ids).toContain('lever:peatRewetting');
  });

  it('shows the landfill and wastewater levers under waste, without the food waste lever', () => {
    expect(pageGroups('waste')).toEqual(['wasteMethane']);
    const ids = pageJobs('waste', BASE_SCENARIO).map((j) => j.id);
    expect(ids).toContain('lever:landfills');
    expect(ids).not.toContain('family:waste');
  });

  it('shows the HFC phase-down and direct air capture under other human emissions', () => {
    expect(pageGroups('other-emissions')).toEqual(['dac', 'hfc']);
    const ids = pageJobs('other-emissions', BASE_SCENARIO).map((j) => j.id);
    expect(ids).toContain('family:dac');
    expect(ids).not.toContain('diet');
  });

  it("comes in the order of the panel's causes", () => {
    expect(LEVER_PAGE_IDS).toEqual([
      'fossil-fuels',
      'farming',
      'land-use',
      'waste',
      'other-emissions',
    ]);
  });

  it("is the page of its cause's levers, one for each cause of the panel", () => {
    expect(pageOfCause('agriculture')).toBe('farming');
    expect(pageOfCause('other')).toBe('other-emissions');
    expect(PANEL_CAUSES.filter((c) => pageOfCause(c) === undefined)).toEqual([]);
  });

  it("is linked from the Methodology's #levers- links, others left as they are", () => {
    const html =
      '<a href="#levers-waste">w</a> <a href="#levers-nope">n</a> <a href="#method-x">m</a>';
    expect(withLeverPageLinks(html, (topic) => `/x/${topic}/`)).toBe(
      '<a href="/x/waste/" data-topic="waste">w</a> <a href="#levers-nope">n</a> <a href="#method-x">m</a>',
    );
  });

  it('lives at its path in each language', () => {
    expect(leverPagePath('farming', 'en')).toBe('levers/farming/');
    expect(leverPagePath('farming', 'fr')).toBe('fr/levers/farming/');
    expect(leverPagePath('fossil-fuels', 'en')).toBe('levers/fossil-fuels/');
  });

  it("reads each lever alone and in full, the diet's foods with the whole shift", () => {
    const s = {
      ...BASE_SCENARIO,
      rampEnd: 2040,
      where: 'highIncome' as const,
      levers: { fl: 0.5 },
    };
    expect(fullOf('electricCars', s)).toMatchObject({
      rampEnd: 2040,
      where: 'highIncome',
      levers: { electricCars: 1 },
    });
    expect(fullOf('electricCars', s).levers).not.toHaveProperty('fl');
    expect(fullOf('pigMeat', s)).toEqual(fullOf('diet', s));
    expect(fullOf('diet', s).shift).toBe(1);
  });
});
