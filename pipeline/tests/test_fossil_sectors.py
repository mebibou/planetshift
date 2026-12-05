import numpy as np
import pandas as pd
import pytest

from planetshift_pipeline import climate, fossil_sectors


def test_shared_out_adds_up_to_the_target_by_the_parts_sizes():
    parts = {"a": np.array([3.0, -2.0]), "b": np.array([1.0, 2.0])}
    shared = fossil_sectors.shared_out(np.array([8.0, 4.0]), parts)
    assert shared["a"] + shared["b"] == pytest.approx([8.0, 4.0])
    assert shared["a"] == pytest.approx([6.0, 0.0])


def test_shared_out_splits_equally_where_every_part_is_zero():
    shared = fossil_sectors.shared_out(np.array([2.0]), {"a": np.zeros(1), "b": np.zeros(1)})
    assert shared["a"] == pytest.approx([1.0])


def test_fuel_burnt_shares_read_the_1a_sectors_and_hold_outside_ceds_years():
    frame = pd.DataFrame(
        {1970: [1.0, 3.0, 0.0, 0.0, 5.0], 1971: [2.0, 2.0, 0.0, 0.0, 5.0]},
        index=["1A3b_Road", "1A1a_Electricity-public", "1A2a_Steel", "1A4b_Residential", "2A1"],
    )
    shares = fossil_sectors.fuel_burnt_shares(frame, np.array([1960, 1970, 1971, 1990]))
    assert shares["transport"] == pytest.approx([0.25, 0.25, 0.5, 0.5])
    assert sum(shares.values()) == pytest.approx([1.0] * 4)


def test_sectors_take_out_exactly_what_the_cause_does():
    fossil = {"CO2 FFI": np.array([10.0, 12.0]), "CH4": np.array([4.0, 4.0])}
    sectors = {
        s: {"co2": np.array([2.0, 2.0]), "ch4": np.array([0.5, 1.5]), "n2o": np.zeros(2)}
        for s in fossil_sectors.FOSSIL_SECTORS
    }
    removed = fossil_sectors.sector_removals(
        fossil, sectors, {"co2": "CO2 FFI", "ch4": "CH4", "n2o": "N2O"}
    )
    for specie, values in fossil.items():
        assert sum(r[specie] for r in removed.values()) == pytest.approx(values)
    assert all("N2O" not in r for r in removed.values())


def test_sector_contributions_replace_the_cause_and_add_up_to_it():
    years = np.arange(1850, 1903)
    rng = np.random.default_rng(0)
    full = rng.random((len(years), 3)) + 2
    runs = {"full": full} | {
        climate.sector_key(s): full - 0.1 * (i + 1) * (years[:, None] - 1849) / 50
        for i, s in enumerate(fossil_sectors.FOSSIL_SECTORS)
    }
    by_cause = {"fossilIndustry": rng.random((len(years), 3)), "agriculture": np.ones((53, 3))}
    parts = climate.sector_contributions(years, runs, by_cause)
    assert "fossilIndustry" not in parts
    assert parts["agriculture"] is by_cause["agriculture"]
    total = sum(parts[s] for s in fossil_sectors.FOSSIL_SECTORS)
    assert total == pytest.approx(by_cause["fossilIndustry"])
