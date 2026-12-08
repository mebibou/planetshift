# From emissions to temperature

Planetshift turns a change in emissions into a change in global temperature. It follows carbon dioxide, methane and nitrous oxide separately, through FaIR, a simple climate model used by the IPCC, instead of adding them up as "CO₂-equivalent". The app runs FaIR itself each time a control moves. In FaIR's median for the middle-of-the-road scenario, before any lever is applied, the world is 1.88 °C above 1850–1900 in 2050 and 2.59 °C in 2100. The app measures the levers' effect against a baseline like this one.

This page also explains the uncertainty band, the line for natural factors only, why 2023 and 2024 were so warm, the permafrost option, and the few places where Planetshift departs from FaIR.

## Why the gases are kept apart

Farming emits three greenhouse gases: carbon dioxide (CO₂), methane (CH₄) and nitrous oxide (N₂O). They do not warm the planet in the same way.

- **CO₂** builds up. A large part of each tonne stays in the air for centuries, so the warming it causes barely fades.
- **Methane** is short-lived. Over its first twenty years, each tonne warms about 80 times as much as a tonne of CO₂. But it is mostly gone within a few decades. Steady methane emissions hold the temperature up at a roughly constant level. Falling emissions let it come down again within decades.
- **N₂O** is in between. It lasts about a century.

The common shortcut adds the gases up as "CO₂-equivalent", using the 100-year global warming potential (GWP100). It then multiplies the total by the warming per tonne of CO₂ (the TCRE, the transient climate response to cumulative emissions). That treats a tonne of methane as if it stayed in the air like CO₂. The shortcut therefore:

- overstates the lasting warming from steady methane;
- understates the quick cooling when methane falls;
- gets the timing wrong for a diet change that takes effect within a decade or two.

So Planetshift carries each gas separately, from the emission factors to the temperature. It shows CO₂-equivalent only as a familiar number for display.

## How the app runs FaIR

FaIR's forward model is ported to TypeScript (`app/src/model/fair/`) and runs in the app's background worker. The port covers what Planetshift's runs use:

- the gas cycles of CO₂, methane, N₂O and the 40 halogenated gases, each with its lifetime scaling;
- methane's lifetime from its chemistry and the temperature (Thornhill et al. 2021);
- the forcing of the greenhouse gases (Meinshausen et al. 2020), of aerosols through radiation and clouds, ozone, stratospheric water vapour, soot on snow and ice, land use's albedo, the sun and volcanoes;
- the three-layer energy balance model.

On the same emissions, it gives every member's temperature within 6 × 10⁻⁹ °C of FaIR 2.2.5 itself, every year from 1750 to 2100. A test checks this on the three SSPs and on SSP2-4.5 with agriculture, air pollution or every emission taken out.

The app runs 50 of the 841 members (`pipeline/fair_members.csv`, shipped in `fair.json`). They were chosen to keep the full ensemble's median and 5–95% range on SSP1-2.6, SSP2-4.5 and SSP3-7.0, and on SSP2-4.5 without air pollution and with every emission stopped from 2025, every tenth year from 2030 to 2100. On those, the 50 stay within 0.024 °C of the 841. On the cases they were not chosen for, they stay within 0.034 °C in the years in between, 0.035 °C for the warming avoided by taking agriculture out, and 0.054 °C for the warming air pollution masks. Fifty members drawn at random are off by 0.17 °C. FaIR's internal variability is left off, in the app and in the pipeline's runs alike. It is the year-to-year noise the calibration adds to each member, and it moves a single year by up to a tenth of a degree. The app shows what the levers change, and that noise would blur those changes: every line would move up and down from year to year, and a subset of members would add its own sample of the noise to the 5–95% range.

The baseline is run once for each scenario and set of options, from 1750 to 2100: the SSP's emissions of every gas and aerosol, its land-use albedo and, with the default baseline, the farm emissions that population adds (see [Options](#method-options)). The levers then change CO₂, methane, N₂O and HFC-134a from the current year. Each member carries on from where the baseline stood at the start of that year, so only the years from now on are run again. That takes about 4 ms for the 50 members.

The temperature, its range, the warming the levers avoid, the sea level and the ocean's pH all come from these runs. What the levers change besides those four gases is added from its own response: the energy levers' air pollution, aviation's contrails, the albedo of land that grows back and permafrost's release (see the levers' pages).

The app used to add up the response to each kilogram instead (below). For large changes, that sum differs from FaIR. With every lever in full on SSP2-4.5, FaIR gives 1.48 °C of warming avoided in 2100 from those four gases, where the sum gave 1.40 °C, because methane decays faster and the carbon sinks are less saturated once emissions fall.

## The temperature response to one kilogram

For each gas, the pipeline computes the absolute global temperature change potential (AGTP). It is how much warmer the world is, year by year, after one kilogram of the gas is emitted in year 0. The curve covers 0 to 200 years after the emission. The gases are CO₂, methane, N₂O and HFC-134a. HFC-134a stands in for the food cold chain's refrigerants (see [Emissions](#method-emissions), *After the farm*). FaIR's HFC-134a pulse is 10 kt.

The curves come from FaIR, a simple climate model used in the IPCC's Sixth Assessment Report (AR6). FaIR is run with 841 sets of parameters, each consistent with the climate observed so far. The app keeps, for each year after the emission, the median of the 841 and their 5th and 95th percentiles.

### What the curves show

The table gives FaIR's median, with its 5–95% range, in °C per kg. Beside it are AR6's values for the same horizons. The 50- and 100-year values come from AR6's Table 7.SM.7. That table has no 20-year value, so the 20-year values are computed here from AR6's expressions.

| Gas | FaIR, 20 years | FaIR, 100 years | AR6, 20 / 50 / 100 years | Shape (FaIR) |
| --- | --- | --- | --- | --- |
| CO₂ | 3.7 × 10⁻¹⁶ (2.6–5.1) | 3.5 × 10⁻¹⁶ (2.0–5.3) | 4.95 × 10⁻¹⁶ / 4.28 × 10⁻¹⁶ / 3.95 × 10⁻¹⁶ | rises over about 11 years, then stays nearly flat |
| CH₄ | 3.2 × 10⁻¹⁴ (2.1–4.7) | 3.8 × 10⁻¹⁵ (1.4–9.8) | 2.59 × 10⁻¹⁴ / 4.73 × 10⁻¹⁵ / 2.12 × 10⁻¹⁵ | peaks after 6 years, a tenth of the peak by 100 years |
| N₂O | 1.7 × 10⁻¹³ (1.1–2.4) | 1.1 × 10⁻¹³ (0.7–1.8) | 1.47 × 10⁻¹³ / 1.24 × 10⁻¹³ / 9.19 × 10⁻¹⁴ | peaks after 12 years, decays over a century |

At 100 years, FaIR's CO₂ curve is 12% below AR6's and its N₂O curve 15% above. Its methane curve is about twice AR6's, close to AR6's value at 50 years. "The AR6 alternative" below explains why.

### How the app uses the curves

The temperature itself comes from FaIR run in the app (above). The curves still do three things:

- **They split FaIR's total.** The warming avoided is split between the causes, the gases and the lever families in proportion to each one's sum of responses, so the parts add up to FaIR's total (see [Levers](#method-levers), *Reading the breakdown*).
- **They are the AR6 option.** With the AR6 curves (below), the app adds up responses instead of running FaIR, on the scenario temperatures of the 841 members.
- **They are the fallback** of a build without `fair.json`.

For every year, the sum of responses adds up each gas's change times its AGTP for the years elapsed since. In symbols, with $\Delta E_{\text{gas}}(\tau)$ the change in a gas's emissions in year $\tau$:

$$
\Delta T(t) = \sum_{\text{gas}} \sum_{\tau \le t} \Delta E_{\text{gas}}(\tau) \cdot \mathrm{AGTP}_{\text{gas}}(t - \tau)
$$

This sum is exact for a model whose response is proportional to its input, and close to FaIR when the change is small compared with the world's emissions.

Each AGTP value is the change in a calendar year's mean temperature from a year's worth of emission spread evenly over that year. AGTP(0) is therefore the same-year effect.

The build checks this sum against FaIR itself. Adding up agriculture's historical emissions with the curves gives agriculture's warming in 2010–2019 within about 4% of what FaIR gives when it is run with and without those emissions.

### How the curves are computed

The ensemble is FaIR's published calibrated and constrained ensemble (fair-calibrate v1.4.1). Each of its 841 sets of parameters is consistent with the observed warming, ocean heat uptake and CO₂ concentrations, and with AR6's assessed ranges of climate sensitivity and aerosol forcing.

Each member is run twice on the SSP2-4.5 scenario, the middle-of-the-road future, with emissions for every gas and aerosol. One run is as published. The other adds an extra pulse of one gas emitted in 2035. The difference in temperature, divided by the mass of the pulse, is that member's AGTP.

The pulses are 1 billion tonnes of CO₂, 1 million tonnes of methane and 0.1 million tonnes of N₂O. Each is under 3% of a year's emissions of the gas, so the response stays proportional. Each is also far above rounding error.

The build runs these checks:

- **Proportional**: a pulse ten times larger gives an AGTP within 0.2% of the small one, for every gas.
- **Stable in time**: pulses in 2025, 2035 and 2045 give curves within 4% (CO₂), 5% (CH₄) and 2% (N₂O) of each other. The 2035 curve is kept, because 2035 is in the middle of the years the app's diet shift covers.
- **Methane is biogenic.** Fossil methane adds CO₂ when it breaks down. Methane from cattle, manure and rice does not, because plants took its carbon from the air a few months before. FaIR does not turn methane into CO₂, which a test confirms: with the effect of warming on carbon uptake switched off, a methane pulse leaves the CO₂ concentration exactly unchanged. With that effect on, as in the curves, the warming from a methane pulse slows the uptake of CO₂ already in the air. This is a real climate-carbon feedback, and AR6 includes it in its metrics too.
- **Methane's indirect effects are on**: the extra ozone and stratospheric water vapour that methane makes, and the way methane's lifetime changes with its own concentration, temperature and other gases.
- CO₂ pulses are fossil CO₂ (FaIR's "CO₂ FFI"), not land-use CO₂, which in FaIR also changes surface albedo.

### The AR6 alternative

Under *Other options*, you can switch the curves to the analytic expressions of IPCC AR6 Chapter 7, in its supplementary material, section 7.SM.5. They combine:

- a fixed CO₂ impulse response;
- a two-timescale climate response;
- each gas's radiative efficiency at 2019 concentrations, with its rapid adjustments;
- methane's ozone and water vapour, and N₂O's effect on methane;
- a climate-carbon feedback.

Every constant is the one AR6's own code used for its Table 7.SM.7. The pipeline reproduces that table's AGTP at 50 and 100 years within 0.2% for all three gases. AR6 gives a single curve, so its median and its 5th and 95th percentiles are the same. Its curves for an instantaneous pulse are averaged the same way as FaIR's: an emission spread over year 0, and the mean over each calendar year.

The two give curves of similar size. At 20 years, FaIR's median is 0.75 times AR6's for CO₂, 1.2 times for methane and 1.1 times for N₂O. They differ more at long horizons: FaIR's methane curve at 50 and 100 years is about twice AR6's. That tail does not come from FaIR's carbon cycle, because it stays with the climate-carbon feedback switched off. It comes from the slower part of FaIR's climate response, which is larger in the calibrated ensemble than in AR6's two-timescale fit. For a diet shift up to 2050, the first few decades matter most, and there the two are close.

## The uncertainty band

The band around the temperature is the 5–95% range across the 50 members FaIR runs. The band around the warming avoided is the same range of each member's own warming avoided, the baseline's run less the scenario's. It covers the uncertainty in the climate's response: climate sensitivity, ocean heat uptake, the carbon cycle, methane chemistry and forcing. What the levers change besides the four gases adds to the range through the pulse responses, and so do the ends of the levers' own ranges (a lever's uncertain cut or electricity use). The lower ends are added together, and so are the higher ends.

It does not cover the uncertainty in the emissions per tonne of food, in diets or in feed, which is likely larger. The real range is therefore wider than the one shown. The AR6 option has no band.

## Natural factors only

The temperature chart can show the warming from natural factors only. It is the temperature FaIR gives when every human emission is held at its 1750 level, so that only the sun and volcanoes change the climate.

Over 2010–2019 it gives +0.05 °C (+0.03 to +0.09). IPCC AR6 (WG1 SPM A.1.3, Figure SPM.2) assesses the change from natural drivers between 1850–1900 and 2010–2019 at −0.1 to +0.1 °C. A test checks that the median lies inside that range.

The line dips after large eruptions, such as Krakatoa in 1883, and stays near zero after 2050. Its range is the spread of the members' responses to the sun and volcanoes. It is at most 0.14 °C wide in any year since 1900.

It is labelled "natural factors only", not "a world without humans". Land cover and everything before 1750 are left as they are, and people had already warmed the 1850–1900 baseline slightly. The future solar and volcanic forcing is a placeholder. A large eruption would cool the world by a few tenths of a degree for one to three years, and no one can forecast one.

### How the line is computed

`climate.json` carries the line as `naturalOnly`. It uses the same ensemble and the same natural forcing as every other run, from 1850 to 2100, relative to 1850–1900, as a median and a 5–95% range. Each emitted gas is set to the calibration's pre-industrial emissions, which leave its concentration at its 1750 value, and CO₂ emissions are set to zero.

Forcing is the change in the energy the Earth keeps, which warms it. The natural forcing comes from fair-calibrate v1.4.1. It is the file that FaIR's example publishes beside the calibration, with each year's mean stored at the end of the year.

- **Volcanoes.** The volcanic forcing is the Indicators of Global Climate Change 2022 series. It gives the stratospheric aerosol optical depth to the end of 2022, with the Hunga Tonga eruption's sulphate and water vapour in 2022. It is held at its 2022 value for 2023, then brought linearly to its long-term mean, zero, by 2032.
- **The sun.** The solar forcing is the CMIP6 solar dataset (SOLARIS-HEPPA 3.2): observed to 2014, then its projection. In the projection, solar cycle 25 peaks in 2024 at +0.09 W/m². This is what Forster et al. (2025) found from observations for 2024: +0.09 W/m², against −0.02 W/m² at the 2019 minimum. The observed cycle peaked in October 2024, with a smoothed sunspot number of 161, against 116 for cycle 24. The forcing was therefore left as it is (see "Why 2023 and 2024 were so warm" below).

## The scenario baselines

Under each future, the total temperature curve comes from FaIR run on one of three Shared Socioeconomic Pathways (SSPs), history included:

- SSP1-2.6: strong mitigation;
- SSP2-4.5: middle of the road, the default;
- SSP3-7.0: regional rivalry, high emissions.

The app shows the median and the 5–95% range relative to 1850–1900. The table gives FaIR's own values on the 50 members the app runs. The row below each gives the full 841 members, as the pipeline runs them. The app's baseline adds the forcing of the 2020 shipping rule to them, 0.04 °C today (see "Why 2023 and 2024 were so warm").

| Scenario | 2015–2024 | 2050 | 2100 |
| --- | --- | --- | --- |
| SSP1-2.6 | 1.18 °C (1.00–1.35) | 1.79 °C (1.38–2.30) | 1.77 °C (1.25–2.55) |
| 841 members | 1.19 °C (0.99–1.36) | 1.78 °C (1.36–2.30) | 1.75 °C (1.25–2.56) |
| SSP2-4.5 | 1.18 °C (1.00–1.35) | 1.88 °C (1.51–2.31) | 2.59 °C (1.93–3.55) |
| 841 members | 1.19 °C (0.99–1.36) | 1.88 °C (1.50–2.30) | 2.61 °C (1.92–3.58) |
| SSP3-7.0 | 1.18 °C (1.00–1.35) | 1.86 °C (1.51–2.24) | 3.45 °C (2.67–4.46) |
| 841 members | 1.19 °C (0.99–1.36) | 1.86 °C (1.51–2.25) | 3.47 °C (2.67–4.43) |

Observed warming over 2015–2024 is 1.27 °C in HadCRUT5 and 1.33 °C in Berkeley Earth, both re-baselined here to their own 1850–1900 means. The app's FaIR median is 0.09 °C below HadCRUT5, and the 841 members' median 0.08 °C below it. HadCRUT5 lies inside both 5–95% ranges. Indicators of Global Climate Change 2024, which combines four records, assesses 2015–2024 at 1.24 °C (1.11–1.35) (Forster et al. 2025). Tests check FaIR's median against HadCRUT5 and against this assessment. The 2100 values are close to AR6's assessed best estimates for 2081–2100: 1.8, 2.7 and 3.6 °C (Table SPM.1).

### Where these runs and the observed lines come from

Up to 2022, the emissions are the history FaIR's calibration 1.4.1 was constrained on, as FaIR v2.2.5 publishes it with its example scenarios. After that they are the SSPs of RCMIP v5.1.0. The gap between the two in 2022 fades out over 15 years, rather than the SSP being scaled, so a series that crosses zero keeps its sign. RCMIP's own history differs: its land-use CO₂ is 190 billion tonnes of carbon over 1750–2019, against 245 in the calibration's, and its 1750 methane is 19 Mt, against the calibration's pre-industrial 38 Mt. Land use's albedo change is prescribed from RCMIP's albedo forcing for each SSP, which follows the land cleared at the time. It is not derived from cumulative land-use CO₂. Each calendar year is the mean of FaIR's values at its start and end.

The observed lines are the Met Office HadCRUT5 analysis (global annual series, complete years only) and Berkeley Earth Land + Ocean (annual, air temperature over sea ice). Each is shifted so that its 1850–1900 mean is zero. Choosing one changes only the observed line, not the runs. Berkeley Earth's other variant, with water temperature under sea ice, gives 1.20 °C over 2015–2024. It is not used. Berkeley Earth prefers the air variant, which it finds describes the change at the surface more naturally.

### For comparison: recent warming, targets and carbon budgets

- **Human-induced warming.** Forster et al. (2026) put human-induced warming at 1.37 °C in 2025, rising by about 0.27 °C a decade.
- **Single years.** WMO put 2024 at 1.55 ± 0.13 °C above 1850–1900, the first calendar year above 1.5 °C, and 2025 at 1.44 ± 0.13 °C. A warming level, in the IPCC's sense, is a 20-year average: "the occurrence of individual years with global surface temperature change above a certain level does not imply that this global warming level has been reached" (AR6 Synthesis Report, SPM, footnote 28).
- **The Paris Agreement.** Its goal (Article 2.1(a)) is to hold warming "well below 2°C above pre-industrial levels" and to pursue efforts to limit it to 1.5 °C.
- **Where current policies lead.** Current policies lead to about 2.6 to 2.8 °C by 2100: 2.7 °C for the Climate Action Tracker (November 2026) and 2.8 °C in the UNEP Emissions Gap Report 2026. This is close to SSP2-4.5's 2.59 °C here. With all pledges kept, net zero included, warming reaches about 2.1 °C.
- **Remaining carbon budgets.** For a 50% chance of staying under 1.5, 1.7 and 2 °C, the remaining CO₂ budgets are 130, 500 and 1,050 Gt from the start of 2026 (Forster et al. 2026). The Global Carbon Budget 2025 gives 170, 525 and 1,055 Gt as of January 2026. These budgets assume a pathway for the other gases, so they cannot be compared one for one with levers that mostly cut methane.

## Why 2023 and 2024 were so warm

HadCRUT5 puts 2023 at 1.48 °C and 2024 at 1.55 °C above 1850–1900 (Berkeley Earth: 1.54 and 1.62 °C). FaIR's SSP2-4.5 median gives 1.29 and 1.33 °C, with 5–95% ranges of 1.08–1.49 and 1.10–1.53 °C. The two years are 0.18 and 0.22 °C above the median. 2023 is at the top of its range, and 2024 is just above it.

Several factors together explain the gap. FaIR includes some of them and not others. With the shipping effect, El Niño and the cloud changes added, the observed temperatures of the two years are what the literature expects. No single factor accounts for all of 2023.

### The trend: in the model

The greenhouse gases, above all fossil CO₂, and the slow decline of air pollution are in FaIR's emissions. They make the median rise by about 0.25 °C a decade. This is the part a choice of levers can change.

### El Niño and La Niña: averaged out

El Niño and La Niña are swings of the tropical Pacific. They move a single year's global temperature by about a tenth or two of a degree, a few months after the Pacific peaks. FaIR's median averages them out.

2023 began in La Niña, after three La Niña winters, and ended in a strong El Niño. 2024 is an El Niño year. Raghuraman et al. (2024) measured a rise of 0.29 ± 0.04 °C from 2022 to 2023. In 64 climate models run without any change in forcing, they found that a jump of more than 0.25 °C happens in 1.6% of years, and in 10.3% when a long La Niña turns into El Niño. They conclude that the spike itself needs no human cause, while the underlying warming is human. Forster et al. (2025) give up to 0.25 °C for such a switch in the year of transition.

The temperature chart marks El Niño and La Niña years on the observed line (see "El Niño and La Niña years" below).

### The sun: in the model

Solar cycle 25 is in the forcing (see "Natural factors only" above). Against the sun held at its 2019 minimum, it adds 0.02 °C to 2023, 0.025 °C to 2024 and 0.03 °C to 2025 in FaIR's median. This is close to Forster et al.'s (2025) 0.03 °C (0.01–0.05) and 0.04 °C (0.02–0.07).

### The Hunga Tonga eruption: a small cooling

The January 2022 eruption put about 0.5 Tg of sulphur dioxide and some 146 Tg of water vapour into the stratosphere. The water vapour warms and the sulphate cools.

- The APARC assessment (2025) finds the sulphate's forcing about ten times the water vapour's in the first two years: a net −0.4 ± 0.1 W/m² over those years. It finds a cooling of about 0.05 °C, too small to tell from natural variability.
- A multi-model study gives −0.19 ± 0.06 W/m² for 2022–2023 (Quaglia et al. 2026).
- Forster et al. (2025) estimate −0.02 °C with FaIR.

The volcanic forcing here falls by 0.10 W/m² in 2022 and stays there in 2023. In FaIR, this cools 2023–2025 by 0.01–0.015 °C against the forcing of 2021 held to 2024. The eruption did not cause the warmth. The natural-only line stays at 0.04–0.05 °C through 2020–2025: the solar rise is partly offset by the eruption and by the volcanic forcing returning to its mean.

### The 2020 limit on sulphur in ships' fuel: missing from the scenarios

From 1 January 2020, the International Maritime Organization cut the sulphur allowed in ships' fuel from 3.5% to 0.5%. Shipping's sulphur dioxide fell from 10.4 Mt in 2019 to 2.0 Mt in 2020, by 81% (CEDS, in Forster et al. 2025). Sulphur from ships makes clouds brighter, which cools. Less of it warms.

The scenarios do not have this step. RCMIP gives SSP2-4.5's international shipping one value every five years: 9.2 Mt in 2015, 4.2 Mt in 2020 and 2.5 Mt in 2030. The cut is therefore spread from 2015 on (5.2 Mt in 2019, 3.7 Mt in 2023). SSP1-2.6 has 4.5 Mt in 2020, and SSP3-7.0 has 9.2 Mt, with no cut at all.

On its own, FaIR barely responds to the rule. With shipping held at 9.2 Mt to 2019 and cut by 80% from 2020, FaIR warms 2023–2025 by only 0.002–0.003 °C (0.001–0.005) more. There are two reasons:

- FaIR already has half the cut.
- Its aerosol response depends on the world's total sulphur dioxide, about 80 Mt, with no account of where it is emitted. Ships' sulphur brightens clouds over clean ocean air far more per tonne.

The published estimates of the forcing are larger:

- 0.12 W/m², with about 0.04 °C realised by 2023 in FaIR (Gettelman et al. 2024);
- 0.139 ± 0.019 W/m² and 0.046 ± 0.010 °C on average over 2020–2029 in UKESM1 (Jordan and Henry 2024);
- 0.14 ± 0.07 W/m² and 0.08 ± 0.03 °C after about three years in CESM2 (Quaglia and Visioni 2024);
- 0.2 ± 0.11 W/m² over the oceans and about 0.16 °C after some seven years (Yuan et al. 2024).

Forster et al. (2025) review them at 0.08–0.14 W/m², about 0.03 °C in 2023 and 0.04 °C in 2024 with FaIR. Hansen et al. (2025) argue for about 0.5 W/m² and a climate sensitivity near 4.5 °C, an outlier in that review.

### The darker planet: not in the median

Goessling, Rackow and Jung (2025) find that human warming and the onset of El Niño fall about 0.2 °C short of 2023's temperature. A record-low planetary albedo closes that gap. The Earth reflected less sunlight, mostly because there were fewer low clouds in the northern mid-latitudes and the tropics. They leave open whether this is internal variability, cleaner air (ships' among it) or a low-cloud feedback emerging with warming. Schmidt (2024), in a Nature comment, made the same point: about 0.2 °C of 2023 was unexplained by the known factors, which even together did not account for it.

FaIR has no clouds of its own. The cloud feedback is part of each member's climate sensitivity, and a cloud change from internal variability is not in its median.

### The shipping rule, added outside FaIR

Matching the published forcing means adding a forcing term outside FaIR's calibrated ensemble, whose aerosol strength was constrained on the observed warming without it. Planetshift adds this term as a departure from FaIR. A fork can turn it off (`shippingSulphur2020`, see "Where Planetshift departs from FaIR" below).

What it adds, and its effect:

- **The forcing.** From 2020 it adds an effective radiative forcing of 0.12 W/m². This is Gettelman et al.'s (2024) estimate, the one made with FaIR. Its likely range is 0.08–0.14 W/m², the range Forster et al. (2025) give in their review of the estimates above. Yuan et al.'s 0.2 W/m², over the oceans only, and Hansen et al.'s 0.5 are left outside it.
- **Over time.** Each year the forcing follows the scenario's international shipping CO₂ relative to 2020, because the sulphur no longer emitted is in proportion to the fuel burnt.
- **Into temperature.** It is turned into temperature with FaIR's response to a year of forcing (see [Energy and transport](#method-sectors)). The low end is paired with the 5% response and the high end with the 95%. The result is added to the baseline temperature, and so to the scenario's.
- **The effect.** On SSP2-4.5 it warms 2023 by 0.034 °C (0.014–0.056), 2024 by 0.037 °C (0.015–0.062) and 2030 by 0.048 °C (0.018–0.085). This is close to Forster et al.'s 0.03 and 0.04 °C for 2023 and 2024, and to Jordan and Henry's 0.046 °C over 2020–2029. By 2050 and 2100 it adds 0.056 and 0.069 °C on SSP2-4.5, 0.044 and 0.030 on SSP1-2.6, whose ships burn less fuel, and 0.060 and 0.053 on SSP3-7.0.
- **What it leaves unchanged.** It leaves the warming the levers avoid unchanged. FaIR's own runs are left as they are: the scenario temperatures in the table above, the AGTP curves and the causes of warming do not include it.

With it off, the scenarios keep their own ships' SO₂, cut from 2015 on, and FaIR's response to it.

### El Niño and La Niña years

The dots on the observed line come from NOAA's Oceanic Niño Index (ONI). The index is a three-month running mean of the sea surface temperature anomaly in the Niño 3.4 region of the tropical Pacific (5°N–5°S, 120°–170°W). It comes from the ERSSTv6 analysis, relative to centred 30-year base periods. NOAA calls an El Niño or La Niña episode when the index stays at or beyond +0.5 or −0.5 °C for five overlapping seasons in a row.

Planetshift needs one label per calendar year. A year's value is the mean of the twelve seasons centred from the October before to September (SON of the year before to ASO), since the global temperature follows the Pacific by about three months. The year is an El Niño year at +0.5 °C or more, a La Niña year at −0.5 °C or less, and neutral otherwise.

This rule was chosen over two others:

- the winter season alone (DJF), which would call 2023 a La Niña year (−0.55 °C) although El Niño warmed its second half;
- the calendar year's mean, which misses the lag.

It gives 13 El Niño and 16 La Niña years from 1951, the first year with the autumn before it. 1998, 2015, 2016, 2019 and 2024 are El Niño years, 2021 and 2022 La Niña years, and 2023 (+0.14 °C) is neutral.

Since February 2026, NOAA's official index is the Relative ONI, which subtracts the warming of the whole tropics. The ONI is kept for its long record, and because it is the index the studies above use.

## Permafrost

The ground of the Arctic and of high mountains holds about twice as much carbon as the air. It is frozen in soil that has not thawed for thousands of years. As the world warms, more of it thaws and microbes break down the organic matter. The carbon comes out as CO₂ and, where the soil is waterlogged, as methane. More warming means more release, which means more warming: a feedback.

Planetshift offers this feedback as an option, on by default. When it is on, the future is warmer without any lever, and the warming the levers avoid is slightly larger, because less warming means less thaw.

### The figures from AR6

IPCC AR6 (Working Group I, Chapter 5, Box 5.1, Section 5.4.3 and Figure 5.29) assesses the release by 2100 per °C of global warming:

- as CO₂: 18 PgC (billion tonnes of carbon) per °C, 3.1 to 41 (5–95% range);
- as methane: a feedback of 2.8 PgCeq per °C, 0.7 to 7.3.

PgCeq is not methane's carbon. It is the CO₂ carbon that would have the same effect, the unit AR6 uses to compare non-CO₂ feedbacks with the carbon cycle. At the 100-year global warming potential (27 for methane), a kilogram of carbon emitted as methane (1.34 kg of CH₄) counts as about 9.8 kg of carbon as CO₂. The methane released is therefore about 0.28 PgC per °C (0.07 to 0.74).

`climate.json` gives the two together under `permafrost`:

- 18.3 × 10¹² kg of carbon per °C (3.2 to 41.7 × 10¹²), adding the ends of the two ranges;
- 1.6% of it released as methane (`ch4Share`, 0.28 ÷ 18.3);
- `releaseYears`, 20: the time over which a degree's release is spread.

The 2.8 is not methane's carbon. Read that way, the methane would be ten times too large (13.5% of the carbon), and the baseline's permafrost warming in 2050 would be about 0.10 °C instead of about 0.02 °C on SSP2-4.5. Methane is under 2% of the carbon, but still about two fifths of the feedback's warming in 2050 (0.009 of 0.024 °C), because each kilogram warms so much more in its first decades.

### How the model uses it

The feedback is the *Permafrost* switch under *Other options*, on by default (`pf=off` in the address turns it off). When it is on, the model (`app/src/levers/permafrost/`, a lever module called by `run.ts`) runs it twice: once on the scenario's baseline temperature, and once on the temperature with the levers applied.

1. Each year, the rise in temperature since the year before commits `kgCPerDegree` × that rise of carbon. This carbon is released evenly over the next `releaseYears` years. Summing over the past gives each year's release. A fall in temperature commits nothing back, because thawed carbon does not refreeze. Only the release from the current year on is counted, but it includes what the warming of the 20 years before commits. The release before today is in the observed record FaIR is constrained on.
2. Of each year's release, `ch4Share` is methane (kg C × 16/12 kg CH₄) and the rest is CO₂ (kg C × 44/12 kg CO₂).
3. The baseline's own release is convolved with the AGTP curves and added to the baseline temperature, so switching the feedback on warms the future without any lever. The scenario's release minus the baseline's is a change in CO₂ and methane emissions like any other. It is convolved with the CO₂ and CH₄ AGTP curves and added to the warming change. Warming avoided by the levers means less thaw, so the feedback makes the avoided warming slightly larger.
4. The range pairs the low `kgCPerDegree` with the 5% temperature and AGTP curves, and the high one with the 95%. The baseline's band therefore widens upwards.
5. In the summary's breakdown by lever, the change in release is shared out in proportion to the size of each lever group's avoided warming, whatever its sign (see the Levers page).

The baseline temperature is FaIR's scenario temperature (`scenarioTemperature`, each band with its own), with the population baseline's adjustment and the data centres' extra electricity added. The change from the levers is the model's own result. The feedback is therefore computed from the temperature it then changes. One pass is enough: the feedback on the feedback is a few percent of an already small term.

### When the carbon is released

Spreading a degree's release over 20 years means the carbon released by a given year is about what the warming of a decade earlier commits. For a world warming steadily, the release by 2100 is therefore close to AR6's per-degree figure applied to the warming of about 2090.

That lag of about a decade is a simplification. In reality, thaw goes on for centuries after the warming, and AR6 notes that much of the release committed this century comes after 2100.

With the 20-year spread, the release from 2026 to 2100 on SSP2-4.5 is about 27 PgC. This is close to AR6's 18 PgC per °C times the warming still to come (about 1.4 °C). Spreading over 50 or 100 years changes the 2050 effect by less than 0.01 °C, because a longer spread also brings in older warming. The rule may front-load the release a little: observation-based budgets put today's permafrost region close to neutral.

### Why it adds little by 2100

The feedback adds about 0.02 °C to the baseline in 2050 and 0.05 °C in 2100 on SSP2-4.5 (medians). In 2100 it adds 0.03 °C on SSP1-2.6 and 0.06 °C on SSP3-7.0, where there is more warming to thaw the ground. The range is wide: in 2100 on SSP2-4.5 it runs from under 0.01 °C to 0.24 °C, as the high end pairs AR6's largest release per degree with the warmest climate response.

The median is small for four reasons:

- Most of the release comes after 2100. Permafrost carbon thaws and decomposes over centuries, and the model stops in 2100. The feedback grows after that, even if emissions stop.
- Only the warming still to come counts, because the release before today is in the observed record. That gives the 27 PgC above, about 100 Gt of CO₂, or two and a half years of today's fossil CO₂ emissions.
- Abrupt thaw (collapsing ground, thermokarst lakes) is missing from most of the models behind AR6's figure, so it is not in the model either. It could add substantially to the release.
- The feedback is computed in one pass: the further thaw its own warming would cause is left out. That would add a few percent.

### Why it is a switch

- FaIR's carbon cycle already weakens the land and ocean sinks as the world warms. It is calibrated on Earth system models, most of which leave permafrost out. Adding permafrost on top is therefore mostly new. But the calibration's constraint on observed CO₂ may have absorbed a little of it, so a small part may be counted twice.
- Most of the Earth system models behind AR6's projections leave permafrost out. So do the emulator runs calibrated on them, the scenario temperatures and the AGTP curves here. Switching it on makes Planetshift's results differ from those published numbers.
- The range is wide, a factor of ten between its ends. The release's timing, its methane share and its response to a temperature that falls again are poorly known. Abrupt thaw (collapsing ground, thermokarst lakes) could add substantially to the release, and it is missing from most of the models behind the figure.

## Sea-level rise

The Sea level tab shows the rise each year to 2100 without and with the levers. The summary gives the rise the levers avoid by 2100. The rise follows a rate proportional to the warming above a balance temperature, dH/dt = a·(T − T₀), as in semi-empirical models of sea level. The rate is fitted to the medians of IPCC AR6 WG1 Table 9.9 for SSP1-2.6, SSP2-4.5 and SSP3-7.0 in 2030, 2050, 2090 and 2100, relative to 1995–2014. It is fitted against FaIR's median warming of each scenario. The fit gives a = 4.2 mm a year per °C and T₀ = 0.40 °C. A test checks that it stays within 4 cm of the table in every year and scenario. Each end of the table's likely range has its own fit, against the median warming. The rate's likely range is 3.4–5.7 mm a year per °C, with T₀ = 0.43 and 0.40 °C. Grinsted and Christensen (2021) find 0.40 m per century per °C (likely 0.35–0.44) in the observed record, close to this rate.

The rise is linear in the warming. So the rise avoided is the rate times the warming avoided, summed over the years to 2100, and T₀ drops out. If warming is 0.1 °C lower from 2050 on, after a linear ramp from 2025, the rise avoided is about 2.7 cm by 2100. Its likely range is the rate's likely range, applied to the median warming avoided.

This emulates AR6's projections for this century. It is not a model of sea level checked against history. Fitted to the future, it gives almost no rise over 1901–2018, while 0.20 m (very likely 0.15–0.25 m) was observed. Grinsted and Christensen describe the same gap between the projections and the observed record. The chart's observed line joins two records. The first is AR6's assessed tide-gauge record to 1992 (Cross-Chapter Box 9.1), already relative to 1995–2014. The second is NASA's satellite altimetry from 1993 (Willis, Hamlington and Fournier), shifted to its own 1995–2014 mean. The satellite series has no glacial isostatic adjustment, which leaves it about 0.3 mm a year below AR6's. Together they give 0.20 m over 1901–2018, as AR6 does, and 7.1 cm above 1995–2014 in 2025. The chart and the summary measure the rise from the 1900 level, 15.8 cm below the 1995–2014 mean in this record, so each of their values is 15.8 cm higher than the same rise relative to 1995–2014. Sea level keeps rising for centuries after the warming. So the rise the levers avoid keeps growing after 2100, and the figure leaves that out. Without the levers, the rise follows the same fit on the run's own baseline temperature, which includes Planetshift's departures from FaIR such as permafrost. On FaIR's warming alone, the fit gives 0.58 m (likely 0.46–0.78) by 2100 in SSP2-4.5, against Table 9.9's 0.56 m (0.44–0.76). Table 9.9 gives 0.44 m (0.32–0.62) in SSP1-2.6 and 0.68 m (0.55–0.90) in SSP3-7.0.

## Ocean pH

The Ocean pH tab shows the pH of the surface ocean each year to 2100, modelled and modelled with levers. The ocean takes up part of the CO₂ in the air. The CO₂ it dissolves makes it more acidic, so its pH follows the CO₂ in the air, not the warming.

The CO₂ in the air comes from FaIR run in the app for the chosen scenario, median and 5–95% across the members: 421.3 ppm in 2024 and 541 ppm in 2100 in SSP2-4.5. With levers, it is the CO₂ of the same members run with the levers. Only CO₂ changes the pH. The levers that cut methane or N₂O change it a little too, through FaIR's feedback of temperature on the carbon cycle. Permafrost's release is left out.

pH comes from the chemistry of seawater in equilibrium with the air, on the total scale. The seawater is held at a salinity of 35, a total alkalinity of 2,300 µmol/kg (Jiang et al. 2019's global mean) and 18 °C. At fixed alkalinity, 1.5 °C of warming moves pH by less than 0.003, so the temperature is not taken from FaIR. The constants are Lueker et al. (2000) for carbonic acid, Dickson (1990) for boric acid, Weiss (1974) for CO₂'s solubility and fugacity, Millero (1995) for water, Lee et al. (2010) for total boron, and Weiss and Price (1980) for the water vapour in the air. At 280, 420, 560 and 900 ppm it gives 8.181, 8.036, 7.929 and 7.745. PyCO2SYS gives the same values with these constants to the third decimal, which a test checks.

On FaIR's CO₂, this gives a pH of 8.08 in 2000, against Jiang et al.'s 8.07 ± 0.02 from observations and models. From 1870–1899 to 2080–2099 it falls by 0.146, 0.228 and 0.321 in SSP1-2.6, SSP2-4.5 and SSP3-7.0. That is about a tenth less than CMIP6's Earth system models (0.16, 0.26 and 0.35; Kwiatkowski et al. 2020). Tests check that each fall stays within 0.05 of the matching CMIP6 value. In 2100 it gives 8.03 in SSP1-2.6, 7.94 in SSP2-4.5 and 7.82 in SSP3-7.0.

The chart's observed line is the Copernicus Marine Service's global mean surface pH. It is a yearly reconstruction from observations by LSCE, from 1985 (8.108) to 2025 (8.040), with a standard uncertainty of about 0.015. The model is slightly below it, within that uncertainty: it gives 8.082 against 8.087 in 2000, and 8.034 against 8.042 in 2024. The observed line is shown as published, not shifted to match the model.

In SSP2-4.5, every lever in full raises the 2100 pH from 7.94 to 8.06, near where it was in 2024 (8.03). Electric cars alone raise it by 0.012, and renewable electricity by 0.034. The full diet shift raises it by 0.011, through the forest that is no longer cleared and the warming it avoids. The pH's range comes from the CO₂'s range across the members: each end of the pH's range comes from the opposite end of the CO₂'s range.

## Net zero

The summary and the Emissions tab give the year the world's net emissions reach zero, without and with the levers: for all greenhouse gases together, weighted by GWP100, and for CO₂ alone. CO₂ has a year of its own because it builds up in the air: limiting warming needs net CO₂ to reach at least zero, with strong cuts in the other gases (AR6 WG1, SPM D.1). Methane and N₂O do not reach zero in any scenario, and their warming depends on how fast they are emitted, so they have no year of their own. The net-zero year is the first year from which net emissions stay at or below zero until 2100. A dip below zero that comes back up does not count.

These are the emissions FaIR runs. Each scenario's world emissions are RCMIP's. They are joined to the calibration's history up to 2022: fossil and industrial CO₂, CO₂ from land use, methane, N₂O, and the fluorinated gases that net-zero pledges count. Those are the Kyoto basket's HFCs, PFCs, SF₆ and NF₃. The CFCs and HCFCs of the Montreal Protocol are left out. Methane counts 27 times CO₂ and N₂O 273 times, as in the rest of the app. The fluorinated gases use their own AR6 GWP100 (WG1 Table 7.SM.7). With the default baseline, the farm emissions that population adds are included (see [Options](#method-options)). The levers then change each gas from the current year, carbon removal included. So in the year the levers are fully in place, emissions fall by the amount the summary says they avoid.

On SSP1-2.6, net CO₂ reaches zero in 2076 without the levers. AR6 puts it around 2070 (Synthesis Report, Box SPM.1). On SSP2-4.5 and SSP3-7.0, net CO₂ does not reach zero by 2100. Net greenhouse gases do not reach zero by 2100 in any of the three scenarios. On SSP2-4.5, with the diet shift at half and every energy, industry, methane, HFC, deforestation, landfill and direct air capture lever in full, net CO₂ reaches zero in 2055 and all greenhouse gases in 2091.

Some options change the baseline's warming without changing these emissions: the permafrost's release, the data centres' electricity beyond the SSP, and a number of people on Earth set in Options. That number scales every emission outside farming. The net-zero years leave them out. The summary says so when one of them is on.

## Where Planetshift departs from FaIR

Everything on this page and on the levers' pages is FaIR's arithmetic with its calibrated ensemble, except in a few places. There, Planetshift adds what FaIR leaves out, or replaces one of FaIR's coefficients with the literature's.

Each departure is a named switch in `planetshift.config.json`, the file a fork of Planetshift sets (see `docs/app.md`). The website uses the values below, and a fork can set each back to plain FaIR (the switches are not visible on the website).

| Departure | On this website | Plain FaIR | Explained in |
| --- | --- | --- | --- |
| Where NOx is emitted (`noxMethane`) | the chemistry models' own methane per kg of NOx on land and at sea (Hoor et al. 2009), carried by FaIR's change with the scenario; a fork can also share FaIR's coefficient between land and sea by their ratio, its world total kept (`hoor`) | one coefficient for every source | [Energy and transport](#method-sectors), [Limitations](#method-limitations) |
| Carbon monoxide's methane (`coMethane`) | FaIR's VOC coefficient shared between VOCs and CO in ACCMIP's ratio per Tg (Stevenson et al. 2013), with its effect in 2014 kept, and CO's methane given back to the chemistry models' NOx figures (`split`) | CO has no effect on methane's lifetime, and the VOCs carry it all | [Energy and transport](#method-sectors) |
| Fossil methane's CO₂ (`fossilMethaneCo2`) | cutting a kg of fossil methane with the energy and industry levers also cuts the 2.74 kg of CO₂ it would have become, counted in the year emitted, as in AR6's fossil-methane metrics (`on`) | no CO₂ is counted for the methane | [Energy and transport](#method-sectors) |
| Aviation's non-CO₂ effects (`aviationNonCo2`) | Lee et al. (2021)'s forcing, contrails included, cut by less flying | aviation's own NOx, SO₂ and soot through FaIR's coefficients; FaIR has no contrails | [Energy and transport](#method-sectors) |
| Permafrost (`permafrost`) | offered as an option, on by default | the option and its module left out | Permafrost, above |
| The 2020 shipping sulphur rule (`shippingSulphur2020`) | its published forcing, 0.12 (0.08–0.14) W/m² from 2020, added to the baseline | the scenarios' own ships' SO₂ through FaIR's world-wide aerosol response | Why 2023 and 2024 were so warm, above |

### What changes with plain FaIR

With every switch at its plain-FaIR value, on SSP2-4.5:

- less flying in full avoids 0.006 °C in 2050 and 0.043 °C in 2100, instead of 0.055 and 0.124, because most of its effect comes from contrails, which FaIR does not include;
- electric cars avoid 0.023 and 0.086 °C instead of 0.038 and 0.100, and in SSP3-7.0 add 0.034 °C by 2100 instead of avoiding 0.018;
- the six energy levers together avoid 0.154 and 0.538 °C instead of 0.246 and 0.666.

Without the shipping rule, the baseline is 0.037 °C cooler in 2024 and 0.069 °C cooler in 2100. The farm levers do not move.

## Assumptions

- The app runs FaIR on 50 of the calibrated ensemble's 841 members, chosen to keep its median and 5–95% range, without its internal variability. The pipeline's own runs (the causes of warming, the curves) use all 841 members, also without internal variability.
- The levers change FaIR's fossil CO₂, methane, N₂O and HFC-134a; everything else they change is added from its own response. The HFC phase-down's cut of every HFC is passed as the HFC-134a stream with the same forcing (see [HFC phase-down](#method-hfc)).
- AGTP curves come from pulses on SSP2-4.5 in 2035 and are used under every scenario and for every year. The curves from 2025 and 2045 are within 5%. They only split FaIR's total, except with the AR6 option.
- Agricultural methane is treated as biogenic: no CO₂ from its oxidation.
- CO₂ from farming (urea and liming) is treated as fossil CO₂ in FaIR.
- A year's emissions are spread evenly over the year. A calendar year's temperature is the mean of FaIR's values at its two ends.
- Observed series are re-baselined to their own 1850–1900 mean. HadCRUT5's current year is left out until it is complete.
- The natural forcing and the scenarios' aerosol emissions are used as published. The 2020 shipping rule adds 0.12 (0.08–0.14) W/m² from 2020 outside FaIR's ensemble, following each scenario's shipping fuel, to the baseline and the scenario alike (see "Why 2023 and 2024 were so warm").
- Permafrost releases 18.3 (3.2–41.7) PgC per °C of warming, 1.6% of it as methane, each degree's release spread over 20 years, and nothing back when the temperature falls. The feedback is on unless the switch is off.

## Sources

- FaIR, the Finite-amplitude Impulse Response climate model, v2.2.5: [github.com/OMS-NetZero/FAIR](https://github.com/OMS-NetZero/FAIR), [documentation](https://docs.fairmodel.net). Licence: Apache 2.0. The calibration files are read from its example data at tag v2.2.5.
- fair-calibrate v1.4.1, the calibrated, constrained parameter set: [doi:10.5281/zenodo.10566813](https://doi.org/10.5281/zenodo.10566813). Licence: CC BY 4.0.
- RCMIP protocol v5.1.0, SSP emissions after 2022: [rcmip.org](https://www.rcmip.org), [doi:10.5281/zenodo.4589756](https://doi.org/10.5281/zenodo.4589756), described in [doi:10.5194/gmd-13-5175-2020](https://doi.org/10.5194/gmd-13-5175-2020). Licence: CC BY-SA 4.0.
- FaIR calibration 1.4.1's emissions history, 1750–2022, as FaIR v2.2.5 publishes it with its example scenarios: [github.com/OMS-NetZero/FAIR](https://github.com/OMS-NetZero/FAIR/tree/v2.2.5/examples/data/calibrated_constrained_ensemble). Licence: CC BY 4.0.
- IPCC AR6 WG1 Chapter 7, *The Earth's Energy Budget, Climate Feedbacks and Climate Sensitivity*, and its supplementary material (7.SM.5, Table 7.SM.7): [doi:10.1017/9781009157896.009](https://doi.org/10.1017/9781009157896.009). The chapter's code: [github.com/IPCC-WG1/Chapter-7](https://github.com/IPCC-WG1/Chapter-7), MIT licence.
- The sources AR6 cites for its constants: the CO₂ impulse response, [doi:10.5194/acp-13-2793-2013](https://doi.org/10.5194/acp-13-2793-2013); the greenhouse gas forcing fits, [doi:10.5194/gmd-13-3571-2020](https://doi.org/10.5194/gmd-13-3571-2020); the climate-carbon feedback in emission metrics, [doi:10.5194/esd-8-235-2017](https://doi.org/10.5194/esd-8-235-2017).
- IPCC AR6 WG1 Chapter 5, *Global Carbon and other Biogeochemical Cycles and Feedbacks*, Box 5.1, Section 5.4.3 and Figure 5.29 (permafrost carbon feedback): [doi:10.1017/9781009157896.007](https://doi.org/10.1017/9781009157896.007).
- IPCC AR6 WG1 Chapter 9, *Ocean, Cryosphere and Sea Level Change*, Table 9.9 (sea-level projections) and Table 9.5 (the rise over 1901–2018): [doi:10.1017/9781009157896.011](https://doi.org/10.1017/9781009157896.011).
- NASA global mean sea level from satellite altimetry, Willis, J. K., Hamlington, B. D. and Fournier, S., version of 5 February 2026: [doi:10.5281/zenodo.7702314](https://doi.org/10.5281/zenodo.7702314). Licence: CC BY 4.0.
- Palmer, M. D. et al. (2023). Data for AR6 WG1 Cross-Chapter Box 9.1, Figure 1 (v20230523), assessed global mean sea level from tide gauges, NERC EDS Centre for Environmental Data Analysis: [doi:10.5285/c622adfeb4cc4ae181dc4cca82c2311c](https://doi.org/10.5285/c622adfeb4cc4ae181dc4cca82c2311c). Licence: CC BY 4.0.
- Jiang, L.-Q. et al. (2019). Surface ocean pH and buffer capacity: past, present and future. *Scientific Reports* 9, 18624: [doi:10.1038/s41598-019-55039-4](https://doi.org/10.1038/s41598-019-55039-4).
- Copernicus Marine Service, Global Ocean acidification: mean sea water pH time series and trend from Multi-Observations Reprocessing (`OMI_HEALTH_PH_GLOBAL_carbon_ph_area_averaged_mean`, version 202611): [doi:10.48670/moi-00224](https://doi.org/10.48670/moi-00224). Generated using E.U. Copernicus Marine Service Information; free reuse under the service's licence, with this credit.
- Kwiatkowski, L. et al. (2020). Twenty-first century ocean warming, acidification, deoxygenation, and upper-ocean nutrient and primary production decline from CMIP6 model projections. *Biogeosciences* 17, 3439–3470: [doi:10.5194/bg-17-3439-2020](https://doi.org/10.5194/bg-17-3439-2020).
- Seawater constants: Lueker, T. J., Dickson, A. G. and Keeling, C. D. (2000), *Marine Chemistry* 70, 105–119, [doi:10.1016/S0304-4203(00)00022-0](https://doi.org/10.1016/S0304-4203(00)00022-0); Dickson, A. G. (1990), *Deep-Sea Research A* 37, 755–766, [doi:10.1016/0198-0149(90)90004-F](https://doi.org/10.1016/0198-0149(90)90004-F); Weiss, R. F. (1974), *Marine Chemistry* 2, 203–215, [doi:10.1016/0304-4203(74)90015-2](https://doi.org/10.1016/0304-4203(74)90015-2); Millero, F. J. (1995), *Geochimica et Cosmochimica Acta* 59, 661–677, [doi:10.1016/0016-7037(94)00354-O](https://doi.org/10.1016/0016-7037(94)00354-O); Lee, K. et al. (2010), *Geochimica et Cosmochimica Acta* 74, 1801–1811, [doi:10.1016/j.gca.2009.12.027](https://doi.org/10.1016/j.gca.2009.12.027); Weiss, R. F. and Price, B. A. (1980), *Marine Chemistry* 8, 347–359, [doi:10.1016/0304-4203(80)90024-9](https://doi.org/10.1016/0304-4203(80)90024-9).
- Grinsted, A. and Christensen, J. H. (2021). The transient sensitivity of sea level rise. *Ocean Science* 17, 181–186: [doi:10.5194/os-17-181-2021](https://doi.org/10.5194/os-17-181-2021).
- HadCRUT5 v5.2.0.0, Met Office Hadley Centre and Climatic Research Unit: [metoffice.gov.uk/hadobs/hadcrut5](https://www.metoffice.gov.uk/hadobs/hadcrut5/). Licence: Open Government Licence v3.
- Berkeley Earth Land + Ocean, global annual summary: [berkeleyearth.org/data](https://berkeleyearth.org/data/), described in [doi:10.5194/essd-12-3469-2020](https://doi.org/10.5194/essd-12-3469-2020). Licence: CC BY-NC 4.0, non-commercial use only.
- IPCC AR6 WG1 Summary for Policymakers, A.1.3 and Figure SPM.2 (natural drivers −0.1 to +0.1 °C over 2010–2019) and D.1 (net-zero CO₂ to limit warming): [doi:10.1017/9781009157896.001](https://doi.org/10.1017/9781009157896.001).
- IPCC (2023). *Climate Change 2023: Synthesis Report*, Summary for Policymakers, footnote 28 (warming levels as 20-year averages) and Box SPM.1 (when SSP1-2.6 reaches net-zero CO₂): [doi:10.59327/IPCC/AR6-9789291691647.001](https://doi.org/10.59327/IPCC/AR6-9789291691647.001).
- Forster, P. M. et al. (2026). Indicators of Global Climate Change 2025. *Earth System Science Data* 18, 3889 (human-induced warming in 2025, remaining carbon budgets): [doi:10.5194/essd-18-3889-2026](https://doi.org/10.5194/essd-18-3889-2026).
- Forster, P. M. et al. (2025). Indicators of Global Climate Change 2024. *Earth System Science Data* 17, 2641–2680: [doi:10.5194/essd-17-2641-2025](https://doi.org/10.5194/essd-17-2641-2025).
- World Meteorological Organization, global temperature releases for 2024 (January 2025) and 2025 (14 January 2026): [wmo.int](https://wmo.int).
- United Nations (2015). Paris Agreement, Article 2.1(a): [unfccc.int](https://unfccc.int/process-and-meetings/the-paris-agreement).
- UNEP (2026). *Emissions Gap Report 2026*: [unep.org/emissions-gap-report-2026](https://www.unep.org/emissions-gap-report-2026).
- Climate Action Tracker (2026). Global update, 12 November 2026: [climateactiontracker.org](https://climateactiontracker.org).
- Friedlingstein, P. et al. Global Carbon Budget 2025. *Earth System Science Data* 18, 3211 (2026); Global Carbon Budget 2026, preprint, [doi:10.5194/essd-2026-895](https://doi.org/10.5194/essd-2026-895).
- NOAA Climate Prediction Center, Oceanic Niño Index (ERSSTv6): [cpc.ncep.noaa.gov](https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso/oni/v6/), the table read from [oni.ascii.txt](https://www.cpc.ncep.noaa.gov/data/indices/oni.ascii.txt). Public domain (US Government work); NOAA does not endorse this use.
- Smith, C. et al. (2024). fair-calibrate v1.4.1: calibration, constraining, and validation of the FaIR simple climate model for reliable future climate projections. *Geoscientific Model Development* 17, 8569–8592 (the solar and volcanic forcing): [doi:10.5194/gmd-17-8569-2024](https://doi.org/10.5194/gmd-17-8569-2024).
- Forster, P. M. et al. (2023). Indicators of Global Climate Change 2022: annual update of large-scale indicators of the state of the climate system and human influence. *Earth System Science Data* 15, 2295–2327 (the volcanic forcing): [doi:10.5194/essd-15-2295-2023](https://doi.org/10.5194/essd-15-2295-2023).
- Matthes, K. et al. (2017). Solar forcing for CMIP6 (v3.2). *Geoscientific Model Development* 10, 2247–2302: [doi:10.5194/gmd-10-2247-2017](https://doi.org/10.5194/gmd-10-2247-2017).
- SILSO, Royal Observatory of Belgium: solar cycle 25 reached its maximum in October 2024: [sidc.be](https://sidc.be/article/solar-cycle-25-reached-its-maximum-october-2024).
- Raghuraman, S. P. et al. (2024). The 2023 global warming spike was driven by the El Niño–Southern Oscillation. *Atmospheric Chemistry and Physics* 24, 11275–11283: [doi:10.5194/acp-24-11275-2024](https://doi.org/10.5194/acp-24-11275-2024).
- Goessling, H. F., Rackow, T. and Jung, T. (2025). Recent global temperature surge intensified by record-low planetary albedo. *Science* 387, 68–73: [doi:10.1126/science.adq7280](https://doi.org/10.1126/science.adq7280).
- Schmidt, G. (2024). Climate models can't explain 2023's huge heat anomaly — we could be in uncharted territory. *Nature* 627, 467: [doi:10.1038/d41586-024-00816-z](https://doi.org/10.1038/d41586-024-00816-z).
- Hansen, J. E. et al. (2025). Global warming has accelerated: are the United Nations and the public well-informed? *Environment: Science and Policy for Sustainable Development* 67(1): [doi:10.1080/00139157.2025.2434494](https://doi.org/10.1080/00139157.2025.2434494).
- Gettelman, A. et al. (2024). Has reducing ship emissions brought forward global warming? *Geophysical Research Letters* 51, e2024GL109077: [doi:10.1029/2024GL109077](https://doi.org/10.1029/2024GL109077).
- Jordan, G. and Henry, M. (2024). IMO2020 regulations accelerate global warming by up to 3 years in UKESM1. *Earth's Future* 12, e2024EF005011: [doi:10.1029/2024EF005011](https://doi.org/10.1029/2024EF005011).
- Quaglia, I. and Visioni, D. (2024). Modeling 2020 regulatory changes in international shipping emissions helps explain anomalous 2023 warming. *Earth System Dynamics* 15, 1527–1541: [doi:10.5194/esd-15-1527-2024](https://doi.org/10.5194/esd-15-1527-2024).
- Yuan, T. et al. (2024). Abrupt reduction in shipping emission as an inadvertent geoengineering termination shock produces substantial radiative warming. *Communications Earth & Environment* 5, 281: [doi:10.1038/s43247-024-01442-3](https://doi.org/10.1038/s43247-024-01442-3).
- APARC (2025). *The Hunga Volcanic Eruption Atmospheric Impacts Report*, APARC Report No. 11, WCRP-10/2025, Chapter 7 (climate impacts): [doi:10.34734/FZJ-2025-05244](https://doi.org/10.34734/FZJ-2025-05244).
- Quaglia, I. et al. (2026). Multi-model analysis of the impact of water vapor on the radiative forcing of volcanic aerosols after the 2022 Hunga Eruption. *Atmospheric Chemistry and Physics* 26, 7677–7704: [doi:10.5194/acp-26-7677-2026](https://doi.org/10.5194/acp-26-7677-2026).
- Jenkins, S., Smith, C., Allen, M. and Grainger, R. (2023). Tonga eruption increases chance of temporary surface temperature anomaly above 1.5 °C. *Nature Climate Change* 13, 127–129: [doi:10.1038/s41558-022-01568-2](https://doi.org/10.1038/s41558-022-01568-2).
