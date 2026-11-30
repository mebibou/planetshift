import { describe, expect, it } from 'vitest';
import { LEVER_PAGE_IDS, leverPagePath, pageGroups, pageJobs } from '../../src/app/leverPages';
import { BASE_SCENARIO } from '../../src/model/scenarios';
import { PANEL_MODULES } from '../../src/levers/registry';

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

  it('lives at its path in each language', () => {
    expect(leverPagePath('farming', 'en')).toBe('levers/farming/');
    expect(leverPagePath('farming', 'fr')).toBe('fr/levers/farming/');
    expect(leverPagePath('fossil-fuels', 'en')).toBe('levers/fossil-fuels/');
  });
});
