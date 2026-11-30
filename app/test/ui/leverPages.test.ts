import { describe, expect, it } from 'vitest';
import { leverPagePath, pageGroups, pageJobs } from '../../src/app/leverPages';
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

  it('lives at its path in each language', () => {
    expect(leverPagePath('farming', 'en')).toBe('levers/farming/');
    expect(leverPagePath('farming', 'fr')).toBe('fr/levers/farming/');
  });
});
