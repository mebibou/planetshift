import { useEffect, useMemo, useRef, useState } from 'react';
import type { Topology } from 'topojson-specification';
import type { AppState } from '../app/context';
import {
  chartCsv,
  mapCsv,
  mapFileName,
  mapLicences,
  scenarioJson,
  type WasteFiles,
} from '../app/download';
import { GROUP_CHOICES } from '../app/groups';
import { MAP_VIEWS, type UiState } from '../app/url';
import type { Climate, Country, Fires, Intensities, LandUse, Meta } from '../data/types';
import { formatPercent } from '../i18n/format';
import type { T } from '../i18n/i18n';
import { choropleth } from '../map/choropleth';
import { scaleOf } from '../map/colours';
import {
  CHANGE_OF,
  FIRES_OF,
  foodChoice,
  foodCountry,
  GAS_CHOICES,
  LAYERS,
  landUseCo2,
  layerValues,
  measureOf,
  SPECIES_PER,
  WASTE_OF,
  withFires,
  type FiresOf,
  type LandUseCo2,
  type Layer,
  type LayerSpec,
  type Measure,
  type SpeciesPer,
  type WasteOf,
} from '../map/layers';
import { shapeNames } from '../map/geo';
import { legendBins } from '../map/legend';
import {
  colourScale,
  FIRE_ANOMALY_THRESHOLDS,
  LAND_SHARE_THRESHOLDS,
  MAMMAL_THRESHOLDS,
  pickColours,
  POLLINATION_THRESHOLDS,
  SPECIES_DENSITY_THRESHOLDS,
  SPECIES_THRESHOLDS,
  thresholdsFor,
} from '../map/scales';
import { TIERS, worstSource } from '../map/sources';
import { tableRows, type TableRow } from '../map/table';
import { formatMeasure, tooltipModel } from '../map/tooltip';
import type { ScenarioResult } from '../model/api';
import { ChartZoom } from './ChartZoom';
import { DownloadButton, DownloadPanel, type DownloadSources } from './Download';
import { FIELD, FIELD_LABEL, MAP_CARD } from './classes';
import { IconTabs } from './IconTabs';
import { ScrollTabs } from './ScrollTabs';
import { Segmented } from './Segmented';
import { TableView } from './TableView';
import { useDrawn } from './useDrawn';
import { Steady } from './Steady';

export interface MapCardProps {
  t: T;
  locale: string;
  lang: 'en' | 'fr';
  world: Topology;
  countries: Country[];
  intensities: Intensities;
  climate: Climate;
  meta: Meta;
  landUse?: LandUse | undefined;
  fires?: Fires | undefined;
  currentYear: number;
  /** The folder the data was read from, and its files with their sizes. */
  folder: string;
  files: { name: string; bytes: number }[];
  result: ScenarioResult | null;
  /** The files the Waste chart's CSV reads. */
  waste?: WasteFiles;
  state: AppState;
  setUi: (change: (u: UiState) => UiState) => void;
}

const valueFormatter = (spec: LayerSpec, t: T, locale: string) => (v: number) =>
  spec.layer === 'change'
    ? formatPercent(locale, v, Math.abs(v) < 0.1 ? 1 : 0, true)
    : spec.layer === 'quality'
      ? t(`tiers.${Math.round(v)}`)
      : formatMeasure(locale, measureOf(spec))(v);

/** The measures whose bins are the same in every scenario, so a change shows in the colours. */
const FIXED_THRESHOLDS: Partial<Record<Measure, number[]>> = {
  landShare: LAND_SHARE_THRESHOLDS,
  mammals: MAMMAL_THRESHOLDS,
  species: SPECIES_THRESHOLDS,
  speciesDensity: SPECIES_DENSITY_THRESHOLDS,
  fireAnomaly: FIRE_ANOMALY_THRESHOLDS,
  forestFireAnomaly: FIRE_ANOMALY_THRESHOLDS,
  pollination: POLLINATION_THRESHOLDS,
};

const fixedThresholds = (spec: LayerSpec): number[] | undefined =>
  spec.layer === 'change' ? undefined : FIXED_THRESHOLDS[measureOf(spec)];

/** The layer's colour scale: its kind, thresholds and colours, from the values it shows. */
const paletteOf = (spec: LayerSpec, values: ReadonlyMap<string, number | null>) => {
  const { kind, colours: ramp } = scaleOf(spec);
  const numbers = [...values.values()].filter((v): v is number => v !== null);
  const thresholds = fixedThresholds(spec) ?? thresholdsFor(kind, numbers, 7);
  const colours = kind === 'sequential' ? pickColours(ramp, thresholds.length + 1) : ramp;
  return { kind, thresholds, colours, scale: colourScale(thresholds, colours) };
};
type Palette = ReturnType<typeof paletteOf>;

/** The fire season (2025–26) and the years of its mean, from fires.json's four years. */
const fireYears = ([start, end, from, to]: readonly number[]) => ({
  season: `${start ?? ''}–${String(end ?? '').slice(-2)}`,
  from: from ?? '',
  to: to ?? '',
});

/** What each measure shows, for the legend's title. */
const MEASURE_TITLES: Record<Measure, (t: T, ui: UiState, years: readonly number[]) => string> = {
  production: (t, ui) => t('map.legend.production', { group: t(`groups.${ui.group}`) }),
  emissions: (t, ui) =>
    ui.group === 'all'
      ? t('map.legend.emissions', { gas: t(`gases.${ui.gas}`) })
      : t('map.legend.emissionsOf', { gas: t(`gases.${ui.gas}`), group: t(`groups.${ui.group}`) }),
  deforestation: (t) => t('map.legend.deforestation'),
  landShare: (t) => t('map.legend.landShare'),
  land: (t) => t('map.legend.land'),
  landCo2: (t, _, [from, to]) => t('map.legend.landCo2', { from: from ?? '', to: to ?? '' }),
  mammals: (t) => t('map.legend.mammals'),
  species: (t) => t('map.legend.species'),
  speciesDensity: (t) => t('map.legend.speciesDensity'),
  water: (t) => t('map.legend.water'),
  waterScarcity: (t) => t('map.legend.waterScarcity'),
  foodWaste: (t) => t('map.legend.foodWaste'),
  municipalWaste: (t) => t('map.legend.municipalWaste'),
  oceanPlastic: (t) => t('map.legend.oceanPlastic'),
  fossilMethane: (t) => t('map.legend.fossilMethane'),
  wasteMethane: (t) => t('map.legend.wasteMethane'),
  fireAnomaly: (t, _, years) => t('map.legend.fireAnomaly', fireYears(years)),
  forestFireAnomaly: (t, _, years) => t('map.legend.forestFireAnomaly', fireYears(years)),
  fireCarbon: (t, _, years) => t('map.legend.fireCarbon', fireYears(years)),
  pollination: (t) => t('map.legend.pollination'),
};

/** fires.json's season, then the first and last years of its mean; none without the file. */
const fireFileYears = (fires: Fires | undefined): number[] =>
  fires ? [...fires.season, ...fires.baseline.burned] : [];

/** The years a layer's legend names: land-use CO₂'s mean, or the fire season and its baseline. */
const legendYears = (ui: UiState, props: Pick<MapCardProps, 'landUse' | 'fires'>): number[] =>
  ui.layer === 'fires' ? fireFileYears(props.fires) : (props.landUse?.years ?? []);

const legendTitleOf = (t: T, ui: UiState, years: readonly number[]): string => {
  const what = MEASURE_TITLES[measureOf(ui)](t, ui, years);
  return ui.layer === 'change'
    ? t('map.legend.change', { what })
    : ui.layer === 'quality'
      ? t('map.legend.quality')
      : what;
};

/** The legend's entries: one per bin, then no data. */
const Legend = ({
  t,
  locale,
  ui,
  palette,
}: {
  t: T;
  locale: string;
  ui: UiState;
  palette: Palette;
}) => {
  const bins =
    palette.kind === 'quality'
      ? TIERS.map((tier, i) => ({ colour: palette.colours[i] ?? '', label: t(`tiers.${tier}`) }))
      : legendBins(palette.thresholds, palette.colours, valueFormatter(ui, t, locale));
  return (
    <ul className="legend m-0 flex list-none flex-wrap gap-x-3 gap-y-1 p-0 text-[0.78rem] text-muted tabular-nums">
      {bins.map((b) => (
        <li key={b.label} className={LEGEND_ITEM}>
          <span className="swatch" style={{ background: b.colour }} />
          {b.label}
        </li>
      ))}
      <li className={LEGEND_ITEM}>
        <span className="swatch nodata" />
        {t(ui.layer === 'deforestation' ? 'map.noClearing' : 'map.noData')}
      </li>
    </ul>
  );
};

/** Each country's row of the table, its name in `nameOf`'s language. */
const useRows = (
  props: MapCardProps,
  landUse: LandUseCo2,
): ((nameOf: Map<string, string>) => TableRow[]) => {
  const { countries, intensities, result, state } = props;
  const allNames = useMemo(
    () => new Map(countries.map((c) => [c.iso3, [c.name.en, c.name.fr, c.iso3]])),
    [countries],
  );
  return (nameOf) =>
    tableRows(
      result?.countries ?? [],
      state.ui,
      (iso3) => ({ name: nameOf.get(iso3) ?? iso3, names: allNames.get(iso3) ?? [iso3] }),
      (c) => worstSource(intensities, c.iso3, state.options.scope),
      landUse,
    );
};

/** What the download panel saves: the layer, each chart, the scenario. */
const sourcesOf = (
  props: MapCardProps,
  rowsOf: (nameOf: Map<string, string>) => TableRow[],
  englishNames: Map<string, string>,
): DownloadSources => {
  const { result, state, climate, currentYear, meta } = props;
  return {
    map: () => (result ? mapCsv(rowsOf(englishNames), state.ui, state.scenario) : null),
    chart: (tab) =>
      chartCsv({
        tab,
        result,
        climate,
        scenario: state.scenario,
        options: state.options,
        currentYear,
        waste: props.waste,
      }),
    scenario: () =>
      scenarioJson({
        url: location.href,
        query: location.search,
        scenario: state.scenario,
        options: state.options,
        ui: state.ui,
        result,
        meta,
      }),
  };
};

/** Paints the map from the result and the layer chosen, each time either changes. */
const usePaint = (props: MapCardProps, names: Map<string, string>, landUse: LandUseCo2) => {
  const { t, locale, world, intensities, result, state } = props;
  const [map, mapRef] = useDrawn(() => choropleth(world, t('map.label')));
  const { ui } = state;
  const scope = state.options.scope;
  const values = useMemo(
    () => layerValues(result?.countries ?? [], ui, landUse),
    [result, ui, landUse],
  );
  const palette = useMemo(() => paletteOf(ui, values), [ui, values]);
  useEffect(() => {
    const byIso = new Map((result?.countries ?? []).map((c) => [c.iso3, c]));
    map.paint({
      fillOf: (iso3) => {
        const v = values.get(iso3);
        return v === null || v === undefined ? null : palette.scale(v);
      },
      tooltipOf: (iso3) =>
        tooltipModel(
          names.get(iso3) ?? iso3,
          byIso.get(iso3),
          ui,
          t,
          locale,
          worstSource(intensities, iso3, scope),
          landUse,
        ),
    });
  }, [map, result, ui, values, palette, names, t, locale, intensities, scope, landUse]);
  return { mapRef, palette };
};

const LEGEND_ITEM = 'inline-flex items-center gap-[5px]';

/** The panel the layer tabs control: the map and the table, both drawn from the layer. */
const LAYER_PANEL = 'map-layer-panel';

/** The note under the map: the layer's, or the waste layer's for the waste it shows. */
const noteKey = (ui: UiState): string =>
  ui.layer === 'waste' ? `map.notes.waste.${ui.wasteOf}` : `map.notes.${ui.layer}`;

const noteOf = (t: T, ui: UiState): string =>
  foodChoice(ui) ? `${t(noteKey(ui))} ${t('map.notes.foodChoice')}` : t(noteKey(ui));

const ViewTabs = ({ t, ui, setUi }: Pick<MapCardProps, 't' | 'setUi'> & { ui: UiState }) => (
  <IconTabs<UiState['mapView']>
    label={t('map.views.label')}
    prefix="map"
    tabs={MAP_VIEWS.map((v) => ({
      value: v,
      icon: v,
      label: <Steady text={t(`map.views.${v}`)} />,
    }))}
    value={ui.mapView}
    onChange={(v) => setUi((u) => ({ ...u, mapView: v }))}
  />
);

/** The map's choices: the layer, what changes, the gas and the food group. */
const MapControls = ({ t, ui, setUi }: Pick<MapCardProps, 't' | 'setUi'> & { ui: UiState }) => {
  const measure = measureOf(ui);
  return (
    <div className="map-controls flex min-w-0 flex-auto flex-wrap items-end gap-x-5 gap-y-3">
      <fieldset className="segmented m-0 w-full min-w-0 border-0 p-0" data-control="layer">
        <legend id="layer-legend" className="mb-1.5 p-0 text-[0.92rem] font-bold">
          {t('map.layer')}
        </legend>
        <ScrollTabs<Layer>
          t={t}
          prefix="layer"
          look="pill"
          labelledBy="layer-legend"
          tabs={LAYERS.map((v) => ({
            value: v,
            label: t(v === 'land' ? 'map.landUse' : `map.layers.${v}`),
          }))}
          value={ui.layer}
          onChange={(layer) => setUi((u) => ({ ...u, layer }))}
          controls={() => LAYER_PANEL}
        />
      </fieldset>
      <Segmented<UiState['changeOf']>
        name="changeOf"
        legend={t('map.changeOf')}
        options={CHANGE_OF.map((v) => ({ value: v, label: t(`map.layers.${v}`) }))}
        value={ui.changeOf}
        hidden={ui.layer !== 'change'}
        onChange={(changeOf) => setUi((u) => ({ ...u, changeOf }))}
      />
      <Segmented<SpeciesPer>
        name="speciesPer"
        legend={t('map.speciesPer.legend')}
        options={SPECIES_PER.map((v) => ({ value: v, label: t(`map.speciesPer.${v}`) }))}
        value={ui.speciesPer}
        hidden={ui.layer !== 'species'}
        onChange={(speciesPer) => setUi((u) => ({ ...u, speciesPer }))}
      />
      <Segmented<WasteOf>
        name="wasteOf"
        legend={t('map.wasteOf.legend')}
        options={WASTE_OF.map((v) => ({ value: v, label: t(`map.wasteOf.${v}`) }))}
        value={ui.wasteOf}
        hidden={ui.layer !== 'waste'}
        onChange={(wasteOf) => setUi((u) => ({ ...u, wasteOf }))}
      />
      <Segmented<FiresOf>
        name="firesOf"
        legend={t('map.firesOf.legend')}
        options={FIRES_OF.map((v) => ({ value: v, label: t(`map.firesOf.${v}`) }))}
        value={ui.firesOf}
        hidden={ui.layer !== 'fires'}
        onChange={(firesOf) => setUi((u) => ({ ...u, firesOf }))}
      />
      <Segmented<UiState['gas']>
        name="gas"
        legend={t('map.gas')}
        options={GAS_CHOICES.map((v) => ({ value: v, label: t(`gases.${v}`) }))}
        value={ui.gas}
        hidden={measure !== 'emissions'}
        onChange={(gas) => setUi((u) => ({ ...u, gas }))}
      />
      <div
        className={FIELD}
        data-control="group"
        hidden={measure !== 'production' && measure !== 'emissions'}
      >
        <label htmlFor="map-group" className={FIELD_LABEL}>
          {t('map.group')}
        </label>
        <select
          id="map-group"
          value={ui.group}
          onChange={(e) => setUi((u) => ({ ...u, group: e.target.value as UiState['group'] }))}
        >
          {GROUP_CHOICES.map((g) => (
            <option key={g} value={g}>
              {t(`groups.${g}`)}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};

/** The map card: a choropleth or a table of every country, its choices and its downloads. */
const MapCardView = (props: MapCardProps) => {
  const { t, locale, lang, countries, state, setUi } = props;
  const { ui } = state;
  const names = useMemo(
    () =>
      new Map([
        ...shapeNames(props.world, lang),
        ...countries.map((c): [string, string] => [c.iso3, c.name[lang] || c.name.en]),
      ]),
    [props.world, countries, lang],
  );
  const englishNames = useMemo(
    () =>
      new Map([
        ...shapeNames(props.world, 'en'),
        ...countries.map((c): [string, string] => [c.iso3, c.name.en]),
      ]),
    [props.world, countries],
  );
  const [downloading, setDownloading] = useState(false);
  const card = useRef<HTMLElement>(null);
  const figure = useRef<HTMLDivElement>(null);
  const landUse = useMemo(() => landUseCo2(props.landUse), [props.landUse]);
  const rowsOf = useRows(props, landUse);
  const { mapRef, palette } = usePaint(props, names, landUse);
  const legendTitle = legendTitleOf(t, ui, legendYears(ui, props));
  return (
    <section ref={card} className={MAP_CARD} aria-labelledby="map-title">
      <h2 id="map-title" className="visually-hidden">
        {t('map.title')}
      </h2>
      <div className="map-head mb-2 flex flex-col items-stretch gap-y-3">
        <div className="card-tools ml-auto flex flex-none items-center justify-end gap-2">
          <ViewTabs t={t} ui={ui} setUi={setUi} />
          {ui.mapView === 'map' && (
            <ChartZoom t={t} what="map" title={legendTitle} chart={() => figure.current} />
          )}
          <DownloadButton
            label={t('download.button')}
            className="download-toggle aria-expanded:border-accent aria-expanded:bg-accent-soft"
            aria-expanded={downloading}
            aria-controls="map-downloads"
            onClick={() => setDownloading(!downloading)}
          />
        </div>
        <MapControls t={t} ui={ui} setUi={setUi} />
      </div>
      <DownloadPanel
        t={t}
        locale={locale}
        meta={props.meta}
        folder={props.folder}
        files={props.files}
        sources={sourcesOf(props, rowsOf, englishNames)}
        mapImage={{
          name: (format) => mapFileName(ui, state.scenario, format),
          card: () => card.current,
          title: legendTitle,
        }}
        mapLicences={mapLicences(ui)}
        hidden={!downloading}
      />
      <div role="tabpanel" id={LAYER_PANEL} aria-labelledby={`layer-tab-${ui.layer}`}>
        <div
          role="tabpanel"
          id="map-panel-map"
          aria-labelledby="map-tab-map"
          hidden={ui.mapView !== 'map'}
        >
          <div ref={figure} className="map-figure">
            <div className="drawn" ref={mapRef} />
            <div className="legend-row mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
              <p className="legend-title m-0 text-[0.85rem] font-bold">{legendTitle}</p>
              <Legend t={t} locale={locale} ui={ui} palette={palette} />
            </div>
          </div>
        </div>
        <div
          role="tabpanel"
          id="map-panel-table"
          aria-labelledby="map-tab-table"
          hidden={ui.mapView !== 'table'}
        >
          <TableView
            key={ui.layer}
            t={t}
            locale={locale}
            rows={rowsOf(names)}
            spec={ui}
            caption={legendTitle}
          />
        </div>
        <p className="map-note m-0 mt-2 text-[0.82rem] text-muted">{noteOf(t, ui)}</p>
      </div>
    </section>
  );
};

/** The map card, the run's countries given their fires, which no lever changes, or one food's figures. */
export const MapCard = (props: MapCardProps) => {
  const { result, fires } = props;
  const food = foodChoice(props.state.ui);
  const shown = useMemo(
    () =>
      result && {
        ...result,
        countries: withFires(result.countries, fires).map((c) => (food ? foodCountry(c, food) : c)),
      },
    [result, fires, food],
  );
  return <MapCardView {...props} result={shown} />;
};
