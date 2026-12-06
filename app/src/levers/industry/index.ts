import { departs, departuresOf } from '../../config';
import { bandRecord } from '../../model/bands';
import {
  airPollutionPaths,
  airPollutionWarming,
  coemissionsOf,
  hasCoEmissions,
  coGases,
} from '../energy/coemissions';
import { forcingResponseOf } from '../energy/model';
import { gasesBySector } from '../energy/bySector';
import { anyAdopted, lever } from '../define';
import type { LeverModule } from '../types';
import { industrySpec } from './spec';
import { ACID_N2O_LEVER, acidN2oPath, withAcidN2o } from './acidN2o';
import { leaksOf } from '../fossilMethane/model';
import { INDUSTRY_LEVERS, industryPaths, type IndustryLever } from './model';

const ID = 'industry';
const KEYS: Record<IndustryLever, string> = {
  efficientBuildings: 'eb',
  cleanHeating: 'ch',
  cleanIndustry: 'ci',
  otherIndustry: 'oi',
};
const LEVERS = INDUSTRY_LEVERS.map((id) => lever(ID, id, KEYS[id]));

/**
 * The direct fossil CO₂ of buildings' heating and of industry, with the methane and air
 * pollution that come with it; not farming. Its levers draw on the grid the energy module's renewable
 * electricity leaves, from sectors.json, and read coemissions.json, which the energy module loads.
 */
export const industry: LeverModule = {
  ...industrySpec,
  hooks: {
    world: ({ prepared, options, adoption, currentYear, shareOf }, { years, tYears }) => {
      const { industry, sectors, climate } = prepared.data;
      const coemissions = coemissionsOf(prepared.data);
      const paths = bandRecord((band) =>
        industryPaths(
          industry,
          sectors,
          coemissions,
          adoption,
          options.ssp,
          band,
          years,
          shareOf,
          leaksOf(prepared.data.fossilmethane, adoption, options.ssp, shareOf),
        ),
      );
      const acid = acidN2oPath(
        prepared.data.acidn2o,
        adoption(ACID_N2O_LEVER),
        options.ssp,
        years,
        shareOf(ACID_N2O_LEVER),
      );
      const gases = bandRecord((band) =>
        coGases(paths[band].co2, paths[band].co, departs(prepared.data, 'fossilMethaneCo2')),
      );
      const bySector = () => {
        const split = gasesBySector(coemissions, options.ssp, years, paths.median.co, gases.median);
        return { ...split, industry: withAcidN2o(split.industry, acid) };
      };
      return {
        extraEmissions: bandRecord((band) => withAcidN2o(gases[band], acid)),
        bySector,
        warmingByCause:
          anyAdopted(adoption, LEVERS) && hasCoEmissions(coemissions)
            ? {
                airPollution: bandRecord((band) =>
                  airPollutionWarming(
                    airPollutionPaths(
                      coemissions,
                      options.ssp,
                      band,
                      years,
                      paths[band].co,
                      departuresOf(prepared.data).noxMethane,
                    ),
                    currentYear,
                    forcingResponseOf(sectors, band),
                    climate,
                    options.climate,
                    band,
                    tYears,
                  ),
                ),
              }
            : {},
      };
    },
  },
};
