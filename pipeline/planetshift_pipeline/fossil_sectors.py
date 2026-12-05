"""The fossil fuels and industry cause split by sector: transport, energy supply, buildings and
industry. The history divides PRIMAP-hist's fuel burnt (1.A) by CEDS's shares of it; the
scenarios are RCMIP's sub-sectors, each joined to its history. What the parts miss of the cause's
emissions, or of its warming, goes to them by their size, so they always add up to the cause."""

from pathlib import Path

import numpy as np
import pandas as pd

from .climate_scenarios import GASES, harmonised, ssp_kg
from .sources import ceds, primap

FOSSIL_SECTORS = ("transport", "energySupply", "buildings", "industry")

CEDS_SPECIES = {"co2": "CO2", "ch4": "CH4", "n2o": "N2O"}
FUEL_BURNT = "1A"
CEDS_FUEL_BURNT = {
    "transport": ("1A3",),
    "energySupply": ("1A1",),
    "buildings": ("1A4", "1A5"),
    "industry": ("1A2",),
}
# PRIMAP-hist's fuel burnt, then the categories that go to one sector whole: fugitive emissions
# and CO₂ transport and storage to energy supply, industrial processes to industry.
PRIMAP_FUEL_BURNT = "1.A"
PRIMAP_WHOLE = {"energySupply": ("1.B", "1.C"), "industry": (primap.INDUSTRIAL_PROCESSES,)}

RCMIP_GAS = {"co2": "CO2", "ch4": "CH4", "n2o": "N2O"}
# RCMIP's fossil and industrial sub-sectors; CH₄'s Waste is the waste cause's, its CO₂ (burning
# waste) stays here. RCMIP does not split N₂O, whose shares are held from the last history year.
RCMIP_SECTORS = {
    "transport": ("Transportation Sector", "International Shipping", "Aircraft"),
    "energySupply": ("Energy Sector",),
    "buildings": ("Residential Commercial Other",),
    "industry": ("Industrial Sector", "Solvents Production and Application", "Waste"),
}
NOT_FOSSIL = {"ch4": ("Waste",)}


def shared_out(target: np.ndarray, parts: dict[str, np.ndarray]) -> dict[str, np.ndarray]:
    """The parts with what they miss of `target` added to each by its size (|part|), equally
    where they are all zero, so they add up to `target` exactly."""
    sizes = {k: np.abs(v) for k, v in parts.items()}
    total = sum(sizes.values())
    gap = target - sum(parts.values())
    weight = {
        k: np.divide(
            s, total, out=np.full_like(total, 1 / len(parts), dtype=float), where=total > 0
        )
        for k, s in sizes.items()
    }
    return {k: v + gap * weight[k] for k, v in parts.items()}


def fuel_burnt_shares(by_sector: pd.DataFrame, years: np.ndarray) -> dict[str, np.ndarray]:
    """Each sector's share of CEDS's fuel burnt (1A) on `years`, held before and after CEDS's
    years."""
    burnt = by_sector[by_sector.index.str.startswith(FUEL_BURNT)]
    total = burnt.sum().to_numpy()
    known = np.array(burnt.columns, dtype=int)

    def share(prefixes: tuple[str, ...]) -> np.ndarray:
        own = burnt[burnt.index.str.startswith(prefixes)].sum().to_numpy()
        values = np.divide(own, total, out=np.zeros(len(total)), where=total > 0)
        return np.interp(years, known, values)

    return {s: share(p) for s, p in CEDS_FUEL_BURNT.items()}


def history(
    primap_df: pd.DataFrame, shares: dict[str, np.ndarray], gas: str, years: np.ndarray
) -> dict[str, np.ndarray]:
    """kg/yr of `gas` by sector on `years`: PRIMAP-hist's fuel burnt by CEDS's shares, and the
    categories that go to one sector whole."""
    burnt = primap.world_kg(primap_df, PRIMAP_FUEL_BURNT, gas, years)
    return {
        s: burnt * shares[s]
        + sum(
            (primap.world_kg(primap_df, c, gas, years) for c in PRIMAP_WHOLE.get(s, ())),
            np.zeros(len(years)),
        )
        for s in FOSSIL_SECTORS
    }


def scenario(
    rcmip_df: pd.DataFrame, ssp: str, gas: str, years: np.ndarray
) -> dict[str, np.ndarray | None]:
    """kg/yr of `gas` by sector in the SSP, from RCMIP's sub-sectors; None for a sector RCMIP
    gives nothing for."""
    present = set(rcmip_df["Variable"])
    prefix = f"Emissions|{RCMIP_GAS[gas]}|MAGICC Fossil and Industrial|"

    def one(sector: str) -> np.ndarray | None:
        variables = [
            prefix + v
            for v in RCMIP_SECTORS[sector]
            if prefix + v in present and v not in NOT_FOSSIL.get(gas, ())
        ]
        return ssp_kg(rcmip_df, ssp, dict.fromkeys(variables, 1), years) if variables else None

    return {s: one(s) for s in FOSSIL_SECTORS}


def joined(years: np.ndarray, past: np.ndarray, future: np.ndarray | None, last: int) -> np.ndarray:
    """The history, then the scenario scaled to meet it in `last`; held where the scenario is
    missing or zero then."""
    usable = future is not None and future[years == last][0] != 0
    return harmonised(years, past, future if usable else None, last)


def sector_emissions(
    primap_df: pd.DataFrame,
    rcmip_df: pd.DataFrame,
    archive: Path,
    ssp: str,
    years: np.ndarray,
    last: int,
) -> dict[str, dict[str, np.ndarray]]:
    """kg/yr by sector and gas on `years`, each sector's history joined to its scenario; they
    add up to the cause only once `sector_removals` shares out what they miss."""
    past_years = years[years <= last]
    padding = np.zeros(len(years) - len(past_years))

    def one(gas: str) -> dict[str, np.ndarray]:
        shares = fuel_burnt_shares(ceds.global_by_sector(archive, CEDS_SPECIES[gas]), past_years)
        past = history(primap_df, shares, gas, past_years)
        future = scenario(rcmip_df, ssp, gas, years)
        return {
            s: joined(years, np.concatenate([past[s], padding]), future[s], last)
            for s in FOSSIL_SECTORS
        }

    by_gas = {g: one(g) for g in GASES}
    return {s: {g: by_gas[g][s] for g in GASES} for s in FOSSIL_SECTORS}


def sector_removals(
    fossil: dict[str, np.ndarray],
    sectors: dict[str, dict[str, np.ndarray]],
    species: dict[str, str],
) -> dict[str, dict[str, np.ndarray]]:
    """What to take out of FaIR's inputs for each sector, by FaIR specie: its emissions, with
    what they miss of the cause's removal `fossil` shared out, so the sectors take out exactly
    what the cause does. `species` names each gas's FaIR specie."""
    by_specie = {
        specie: shared_out(fossil[specie], {s: sectors[s][gas] for s in FOSSIL_SECTORS})
        for gas, specie in species.items()
        if specie in fossil
    }
    return {s: {sp: parts[s] for sp, parts in by_specie.items()} for s in FOSSIL_SECTORS}
