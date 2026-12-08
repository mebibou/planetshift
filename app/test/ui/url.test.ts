import { describe, expect, it } from 'vitest';
import { buildQuery, DEFAULT_UI, modelQuery, parseUi } from '../../src/app/url';
import { goalOf, goalValueOf } from '../../src/app/goalState';
import { encodeState, decodeState } from '../../src/model/state';
import { DEFAULT_OPTIONS } from '../../src/model/api';
import { SAMPLES } from '../model/samples';

describe('url', () => {
  it('reads the interface choices, ignoring unknown values', () => {
    expect(
      parseUi(
        '?view=methodology&layer=change&change=production&group=dairy&gas=ch4&chart=avoided&to=2100&mapview=table&range=recent&causegas=n2o&per=farmland',
      ),
    ).toEqual({
      view: 'methodology',
      topic: 'farming',
      layer: 'change',
      changeOf: 'production',
      group: 'dairy',
      gas: 'ch4',
      chart: 'avoided',
      horizon: '2100',
      mapView: 'table',
      range: 'recent',
      causeGas: 'n2o',
      speciesPer: 'farmland',
      wasteOf: 'food',
      wasteView: 'food',
      avoidedView: 'total',
      emissionsGas: 'co2e',
      firesOf: 'burned',
      panel: 'levers',
      goalKind: 'level',
      goalLevel: '',
      goalAim: '',
      locked: '',
      without: '',
      chosen: '',
    });
    expect(parseUi('?view=nope&gas=xx&causegas=co2e&waste=paper')).toEqual(DEFAULT_UI);
    expect(parseUi('?layer=waste&waste=plastic&chart=waste&wasteview=treatment')).toMatchObject({
      layer: 'waste',
      wasteOf: 'plastic',
      chart: 'waste',
      wasteView: 'treatment',
    });
    expect(parseUi('?layer=land&change=land')).toMatchObject({ layer: 'land', changeOf: 'land' });
    expect(parseUi('?chart=avoided&avoidedview=food')).toMatchObject({ avoidedView: 'food' });
    expect(parseUi('?chart=emissions&emgas=co2')).toMatchObject({
      chart: 'emissions',
      emissionsGas: 'co2',
    });
  });

  it("opens a lever group's page, its topic written only when not the default", () => {
    expect(parseUi('?view=levers&topic=farming')).toMatchObject({
      view: 'levers',
      topic: 'farming',
    });
    expect(parseUi('?view=levers&topic=nope').topic).toBe('farming');
    expect(buildQuery('', { ...DEFAULT_UI, view: 'levers' }, '')).toBe('?view=levers');
  });

  it('reads the panel view and the goal, keeping only valid levels and known levers', () => {
    expect(parseUi('?panel=goals&glevel=1.9&glock=fl,nope,shift&gwithout=re')).toMatchObject({
      panel: 'goals',
      goalLevel: '1.9',
      locked: 'shift,fl',
      without: 're',
    });
    expect(goalValueOf(parseUi('?glevel=9'), 2050)).toBe(1.8);
    expect(parseUi('?glevel=x')).toMatchObject({ goalLevel: '' });
    expect(parseUi('?gkind=netZero&glevel=2060')).toMatchObject({ goalKind: 'netZero' });
    expect(goalOf(parseUi('?gkind=netZero&glevel=2060'), 2050)).toEqual({
      kind: 'netZero',
      year: 2060,
      level: 0,
    });
    expect(goalOf(parseUi('?gkind=rate'), 2100)).toEqual({ kind: 'rate', year: 2040, level: 0.1 });
    expect(parseUi('?gkind=nope')).toMatchObject({ goalKind: 'level' });
    expect(goalOf(parseUi('?gaim=90'), 2050)).toMatchObject({ kind: 'level', aim: 0.9 });
    expect(goalOf(parseUi('?gaim=77'), 2050)).toMatchObject({ aim: 0.66 });
    expect(goalOf(parseUi('?gkind=netZero&gaim=90'), 2050).aim).toBeUndefined();
    expect(parseUi('?gused=effort~1.8~2050~abc')).toMatchObject({ chosen: 'effort~1.8~2050~abc' });
    expect(parseUi('?gused=nope~1.8~2050~abc')).toMatchObject({ chosen: '' });
    const ui = parseUi('?panel=goals&glevel=1.7&glock=fl&gused=personal~1.7~2100~x1');
    expect(parseUi(buildQuery('', ui, ''))).toEqual(ui);
  });

  it('opens the sea-level tab from its link', () => {
    expect(parseUi('?chart=sealevel')).toMatchObject({ chart: 'sealevel' });
  });

  it('opens an old link to The link on Explore, at the chart by cause', () => {
    expect(parseUi('?view=link&chart=avoided')).toMatchObject({ view: 'explore', chart: 'cause' });
    expect(parseUi('?chart=cause')).toMatchObject({ view: 'explore', chart: 'cause' });
  });

  it('leaves only the model part for decodeState', () => {
    expect(modelQuery('?shift=10&view=link&data=fixtures&layer=change')).toBe('shift=10');
  });

  it('writes non-default choices and keeps data=', () => {
    const q = buildQuery(
      'shift=10',
      { ...DEFAULT_UI, view: 'methodology' },
      '?data=fixtures&view=x',
    );
    expect(q).toBe('?shift=10&view=methodology&data=fixtures');
    expect(buildQuery('', { ...DEFAULT_UI, chart: 'cause', causeGas: 'ch4' }, '')).toBe(
      '?chart=cause&causegas=ch4',
    );
    expect(buildQuery('', DEFAULT_UI, '')).toBe('');
  });

  it('round-trips every sample with the model state', () => {
    SAMPLES.forEach((p) => {
      const query = buildQuery(
        encodeState(p.scenario, DEFAULT_OPTIONS),
        DEFAULT_UI,
        '?data=fixtures',
      );
      expect(decodeState(modelQuery(query)).scenario).toEqual(
        decodeState(encodeState(p.scenario, DEFAULT_OPTIONS)).scenario,
      );
      expect(parseUi(query)).toEqual(DEFAULT_UI);
    });
  });
});
