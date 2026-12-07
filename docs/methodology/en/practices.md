# Farm practices

Besides changing what people eat, you can cut emissions where food is grown. Planetshift lets you apply six farm practices. For each one, this page gives what farmers do, what it cuts and by how much, and where it can be adopted. Adopted in full wherever they apply, the six together avoid about 0.7 billion tonnes of CO₂-equivalent a year at the farm gate, and 1.0 billion from cradle to farm gate. That is between the IPCC's estimate at a cost of up to \$100 per tonne and its estimate of what is technically possible (see *All practices together* below).

## How a practice is described

Each practice acts on one or more sources of emissions on the farm. For each practice, `practices.json` holds:

- which sources and gases it acts on;
- which food groups, when it is limited to some;
- how much it cuts the emissions it reaches on a farm that adopts it: a median, with a low and a high value;
- in each country, the share of those emissions that could adopt it (the applicable share).

The cut a practice makes in a country is the adoption you set × the applicable share × the reduction (see [Levers](#method-levers)). The parameters, each with one line of reasoning and its citation, are in `pipeline/practices.csv`. The code is `pipeline/planetshift_pipeline/practices.py`. CO₂-equivalent (CO₂e) adds the gases up with their 100-year warming weights, GWP100 (see [From emissions to temperature](#method-climate)).

## Feed additives

**What farmers do.** They add a methane inhibitor to the daily ration. The best studied is 3-nitrooxypropanol (3-NOP), which blocks the last enzyme that methane-making microbes in the rumen use. Red seaweed (*Asparagopsis*), nitrates and oils work in a similar way, less consistently.

**What it cuts.** Enteric methane of dairy cattle and beef: the methane made by microbes in the rumen, the first stomach, as the animal digests. A meta-analysis of 14 dairy trials finds 3-NOP cuts methane by 33% at the usual dose (Kebreab et al. 2023). Another, over dairy and beef trials, finds 39.0% (± 5.4) in dairy cattle and 22.2% (± 3.3) in beef cattle (Dijkstra et al. 2018). Beef cattle eat more fibre and respond less. Planetshift uses 28% (20–38%).

**Where it applies.** The additive must be eaten every day, so only animals fed a ration in a barn or a feedlot can take it. Planetshift assumes the share of the targeted methane that could adopt it is:

- 45% in high-income countries, where most dairy cows are housed or fed a mixed ration and beef is finished in feedlots, though the cow-calf herds graze;
- 15% in upper-middle-income countries (25% in China, whose dairy has moved to large housed farms);
- 7% in lower-middle-income and 3% in low-income countries, where herds are pastoral or kept by smallholders without a daily ration;
- less in high-income grazing countries: 5% in New Zealand, 10% in Uruguay, 15% in Australia, 20% in Ireland.

**Caveats.** Grazing animals cannot be dosed today. Slow-release boluses are being tested. The effect may fade with time in some trials, and the safety and acceptance of the additive differ between countries. The additive costs money and does not raise yield, so farmers need a policy or a price to adopt it.

## Breeding and better feed

**What farmers do.** They feed better forage (younger grass, more digestible silage), balance the ration, and breed animals that grow or give milk faster or that make less methane for the same feed.

**What it cuts.** Enteric methane per kilogram of milk or meat of cattle, sheep and goats. A meta-analysis of 430 studies finds that a higher feeding level, younger grass and less forage in the diet cut methane intensity by 12% on average. Planetshift uses 12% (5–20%). The high end of that range adds breeding where the productivity gap is large.

**Where it applies.** Almost everywhere:

- 50% of the targeted methane in high-income countries, where diets and genetics are already near the best;
- 70% in middle-income countries, which have the largest gap and some means to close it;
- 60% in low-income countries, where feed, breeding services and advice are scarce.

**Caveats.** The cut is per tonne of product. If herds keep their size while producing more, the total does not fall. More concentrate feed means more crops grown, whose emissions Planetshift counts on the crops. Feed additives and breeding act on the same methane, so their combined effect is less than their sum.

## Manure management

**What farmers do.** They collect and treat stored manure. The measures include anaerobic digesters that burn the methane or turn it into energy, gas-tight or crusted covers on slurry stores, slurry acidification, separation of solids, and emptying the pits under the animals often.

**What it cuts.** Methane and nitrous oxide from manure management (housing and storage) of all livestock. It does not reach manure dropped on pasture or spread on fields. A meta-analysis of 89 studies of liquid manure chains finds that frequent removal, digesters and acidification cut methane by 29–74% and N₂O by 21–55%. Planetshift uses 45% (25–70%).

**Where it applies.** Manure must be collected and stored on farms large enough for a digester or a covered store:

- 60% of the targeted emissions in high-income countries;
- 40% in upper-middle-income countries (45% in China, whose pigs are now mostly in large farms with slurry);
- 20% in lower-middle-income and 10% in low-income countries, where manure is mostly dried, kept in small heaps or burnt as fuel.

**Caveats.** A digester leaks some methane, and the digestate can lose more ammonia when spread. Covers cut ammonia more than methane. Most of the manure methane comes from liquid systems of dairy cattle and pigs. Dry manure emits little.

## Rice paddies drained

**What farmers do.** They drain their paddies during the season instead of keeping them flooded. They drain them once, in mid-season, or several times, letting the water drop below the soil surface before flooding again (alternate wetting and drying, AWD).

**What it cuts.** Methane from rice paddies. The IPCC scales methane by 0.71 for a single drainage and by 0.55 for multiple drainages, relative to continuous flooding. Drying the soil raises nitrous oxide (N₂O). A meta-analysis finds that non-continuous flooding cuts methane by 53% and raises N₂O by 105%. In CO₂-equivalents, the two together fall by 44%. The data contract (the format of `practices.json`) has one reduction per practice, so Planetshift nets the N₂O increase into the methane cut. It uses 45% of the paddy methane (25% for a single drainage, 55% at the low end of the IPCC's range for multiple drainages).

**Where it applies.** Only irrigated paddies where farmers control the water, and that are still kept flooded:

- 70% in the United States and Egypt;
- 60% in Pakistan, Vietnam, Italy and Spain;
- 50% in Indonesia, the Philippines and Brazil;
- 45% in India and Bangladesh;
- 35% in China (irrigated, but mid-season drainage is already common);
- 30% in Korea and 20% in Japan (where it is the norm);
- 25% in Thailand, 20% in Myanmar, 15% in Cambodia and 10% in Laos;
- 5–15% in sub-Saharan Africa, where rice is mostly rainfed;
- elsewhere, 50% in high-income, 40% in upper-middle-income, 35% in lower-middle-income and 10% in low-income countries.

**Caveats.** Netting N₂O into methane uses CO₂-equivalents over 100 years. This slightly understates the near-term effect of the methane cut. Drying too far lowers yields. Where FAOSTAT already counts drained paddies, the methane left to cut is smaller than assumed.

## Less nitrogen, better used

**What farmers do.** They give crops the nitrogen they need and no more. The measures include soil and plant testing, the right rate, split applications at the right time, placement near the roots, enhanced-efficiency fertilisers, nitrification inhibitors, and legumes in the rotation. An inhibitor (DCD, DMPP, nitrapyrin) added to the fertiliser slows the turning of ammonium into nitrate, from which N₂O is made.

**What it cuts.** N₂O from synthetic fertiliser on the field, CO₂ from urea, and the emissions of making the fertiliser that is no longer bought. A synthesis of 1,521 field observations finds that eleven such measures together cut fertiliser use by 21% and nitrogen losses by 32% at equal or higher yields. Where nitrogen is in excess, N₂O falls faster than the rate, as its response to nitrogen is not linear. Inhibitors on top cut direct N₂O by 0.2–4.5 kg of N₂O-N per hectare (8–57%), but they raise ammonia losses by 3–65%, and the ammonia later adds indirect N₂O. Counting it, their net effect ranges from a cut of 4.5 to a rise of 0.5 kg of N₂O-N per hectare (Lam et al. 2017). They therefore widen only the high end. Planetshift uses 25% (12–40%).

**Where it applies.** Where more nitrogen is spread than crops take up:

- 80% of the targeted emissions in China and 70% in India, which have the largest surpluses;
- 60% in upper-middle-income, 50% in high-income and lower-middle-income countries;
- 20% in low-income countries and in western, eastern and middle Africa, where soils get too little nitrogen and better yields need more.

**Caveats.** The making of inputs in `breakdown.json` also holds pesticides, machinery and plastics, which the practice does not reduce. Applying the same cut to all of it overstates the effect a little. Ammonia, from which nitrogen fertiliser is made, is left out of Clean industry (see [Buildings and industry](#method-industry)), so the making of fertiliser is cut only here, in the cradle-to-farm-gate scope. Residues of the inhibitor DCD were found in milk in New Zealand in 2013, which stopped its use there. Inhibitors cost more than the fertiliser saved in most places, and work less in warm, dry soils.

## Clean farm energy

**What farmers do.** They burn less fuel (efficient engines, pumps and heating), and run pumps, heating and some machines on electricity or biofuels.

**What it cuts.** The CO₂ of the fuel burnt on farms and of making that fuel. The lever leaves the electricity farms already use. Its CO₂ follows the chosen SSP's grid over the years (see [The shift](#method-shift)). All of it is in the cradle-to-farm-gate scope. At the farm gate the lever has no effect, because that scope counts only the farm's biological processes. FAO's review of energy-smart food systems and the IPCC's assessment describe efficiency and renewable energy as the main levers. Planetshift uses 50%: 25% for efficiency alone, 80% with electric or biofuel machinery throughout.

**The electricity it adds.** Beyond the first 25%, which is efficiency, the cut switches pumps, heating and machines to electricity, and the grid's CO₂ for that electricity is added back. An engine turns about 35% of its fuel into work and an electric motor about 90% of its electricity, so 0.11 kWh replaces a MJ of fuel (Planetshift's estimate). Each country's fuel CO₂ per MJ is that of its on-farm fuel in FAOSTAT's *Emissions from energy use in agriculture*, in its latest year. Its grid starts from the world's grid in the chosen SSP, times its own grid's carbon intensity over the world's in Ember's yearly electricity data (CC BY 4.0), in their latest year: 0.09 for France, 0.84 for the United States, 1.29 for Poland and 1.45 for India. Ember counts life-cycle CO₂e and the SSP counts the CO₂ of burning fuel, so Ember only says how countries compare. This assumes the two measures scale together between countries, which overstates the CO₂ of very clean grids. Bermuda, Micronesia, the Marshall Islands, Timor-Leste and Tuvalu, which Ember does not cover, take their grid against the world's from FAOSTAT's on-farm electricity instead. A country without FAOSTAT's figures takes those of the model's countries together. In 2026 on SSP2-4.5, the grid adds back 0.68 kg of CO₂ per kg of fuel CO₂ switched across the world: 0.06 in France, 0.59 in the United States and 1.03 in India, where switching raises emissions.

**The grid gets cleaner.** Each country's grid then falls at the pace of the SSP's world grid: on SSP2-4.5, from 0.45 kg of CO₂ per kWh in 2026 to 0.27 in 2050 and none in 2100. The CO₂ added back falls with it, year by year. Adopted in full, the lever cuts 168 Mt of CO₂ a year in 2035, rather than the 226 Mt of the fuel alone.

**Where it applies.**

- 80% of the targeted emissions in high-income countries, where grids and capital are available;
- 70% in upper-middle-income countries, where electric pumps and machinery are within reach;
- 50% in lower-middle-income and 40% in low-income countries, with diesel pumps and tractors and less grid access.

**Caveats.** Heavy machinery is the hardest to switch. Every country's grid falls at the world's pace, as the SSPs' grids are given for the world only. [Renewable electricity](#method-sectors) does not clean the electricity farms switch to, because the levers outside farming are kept from acting on farm emissions, so that each family's share of the warming avoided can be counted on its own. All the fuel switched is charged as electricity, though some tractors would run on biofuel. FAOSTAT counts fossil fuels only, and no source gives a share of biofuel on farms.

## All practices together

With every practice adopted in full, wherever it applies, the model avoids about 0.7 billion tonnes of CO₂-equivalent a year (GWP100) at the farm gate, and 1.0 billion from cradle to farm gate, where clean farm energy and the making of fertiliser count. The IPCC's sixth assessment (Working Group III, chapter 7, Table 7.3) puts the potential of reducing agriculture's methane and nitrous oxide at 0.6 (0.3–1.3) billion tonnes a year at up to \$100 per tonne of CO₂-equivalent. It puts the technical potential at 1.7 billion tonnes. Planetshift's full adoption lies between the two.

## How emissions are split by source

A practice needs to know which part of an item's emissions it acts on. Feed additives, for example, reach the methane from a cow's rumen, not from its manure. `breakdown.json` therefore splits every intensity of `intensities.json` (the emissions per tonne of each food) into ten sources, for every country, item, scope and gas:

- enteric fermentation;
- manure management;
- rice paddies;
- synthetic fertiliser;
- organic fertiliser;
- crop residues;
- fuel;
- electricity;
- the making of inputs;
- other.

### What the split shows for the world

The two scopes are defined on the [Emissions per tonne of food](#method-emissions) page. *Cradle to farm gate* is the default. *Farm gate* (biological processes only) leaves out the farm's energy use and the making of fertilisers and pesticides.

| Gas, at the farm gate | World total in the model | Main sources |
| --- | --- | --- |
| Methane | 138 Mt | 71% enteric fermentation (98 Mt), 15% rice (21 Mt), 7% manure management (9 Mt), 5% animals not raised for food (6 Mt), 2% crop residues |
| Nitrous oxide | 8.4 Mt | 48% organic fertiliser, that is manure on pasture and on fields (4.0 Mt), 35% synthetic fertiliser (2.9 Mt), 7% residues, 5% manure management, 3% other, 2% animals not raised for food |
| CO₂ | 152 Mt | urea (117 Mt) and, in other, liming (35 Mt); the fuel burnt on farms counts from cradle to farm gate |

FAOSTAT's totals for 2024 are 106, 25 and 10 Mt for the first three sources of methane. From cradle to farm gate, CO₂ rises to 1,881 Mt, with fuel at 587 Mt (burning it on farms and making it), electricity at 332 Mt, and the making of inputs at 836 Mt.

### How each tier is split

The split follows the tier that set the intensity. The tiers rank the sources of an intensity. A lower tier is more precise (see [Emissions per tonne of food](#method-emissions)):

- **HESTIA** (tiers 1 and 2): each emission term the intensity sums is given a source by its id: `EntericFermentation` enteric, `Excreta` manure, `FloodedRice` rice, `InorganicFertiliser` and `UreaHydrolysis` synthetic fertiliser, `OrganicFertiliser` organic fertiliser, `CropResidue…` residues, `FuelCombustion` fuel, counted in the cradle-to-farm-gate scope only. The background emissions of producing fuel are fuel, and those of producing electricity are electricity. Those of every other input (fertilisers, pesticides, machinery, plastics) are the making of inputs. Lime, aquaculture, waste treatment and the rest are other (see [Emission intensities from HESTIA](#method-hestia)).
- **FAOSTAT** (tier 3): the allocation that sets the intensity already keeps its processes apart. Enteric fermentation is enteric. Manure management (housing and storage) is manure. Manure left on pasture and manure applied to soils are organic fertiliser, since both are nitrogen deposited on soils. Rice cultivation is rice and synthetic fertilisers are synthetic fertiliser. Crop residues and their burning are residues. On-farm energy use is split between electricity and fuel by the electricity share of each country's on-farm energy emissions in FAOSTAT's *Emissions from energy use in agriculture* (the latest year; the model's countries together where a country has none). Heat counts with fuel. Fertiliser and pesticide manufacturing are the making of inputs.
- **Published LCA** (tier 4), that is life-cycle assessment studies: the FAOSTAT split of the same item in the country, or else in the world (see [Emission intensities from published LCA data](#method-literature)).
- **Proxies** (tier 5): the split of the proxy item in the same country. A processed item takes the split of its primary items, weighted by the emissions each brings per tonne of the product.

### When a gas has no split

If a gas still has no split, it takes the first split found in this order:

1. the FAOSTAT split of the item in the country;
2. the FAOSTAT split of the item in the world;
3. HESTIA's world split;
4. the same for its primary items and proxies;
5. the item's world split;
6. "other".

`world[item]` is each item's split over all countries, weighted by their emissions of it (intensity × production less processing). To keep the file small, a country's item is left out when the country does not produce it, or when its split equals the world's. The app then reads the world's. Shares are rounded to three decimals and add up to 1.

## How far and how fast

The model can take each lever to 100%, its technical maximum. The table gives the share of that maximum the sources find plausible and the year it could be reached. It also gives the cost per tonne of CO₂e avoided, in IPCC AR6 WGIII's cost bands. A figure in italics is inferred from a source rather than given by one. A placeholder has no source yet. A physical limit comes from stock turnover or build-out. A behaviour change's limit can be passed, at a cost that rises steeply. [Levers](#method-levers) explains how these figures are read.

| Lever | Plausible share of 100% | Reached by | Cost per tonne of CO₂e | Limit |
| --- | --- | --- | --- | --- |
| Feed additives | 25% | *2035* | *USD 50–100* | physical |
| Breeding and better feed | 25% | *2050* | *USD 0–20* | physical |
| Manure management | 33% | *2040* | *USD 50–100* | physical |
| Rice paddies drained | 67% | *2040* | *USD 0–20* | physical |
| Less nitrogen, better used | 67% | *2040* | *USD 0–20* | physical |
| Clean farm energy | *80%* | *2050* | *USD 50–100* | physical |

Sources for the table: [IPCC AR6 WGIII Chapter 7](https://www.ipcc.ch/report/ar6/wg3/downloads/report/IPCC_AR6_WGIII_Chapter07.pdf); [IPCC AR6 WGIII Chapter 12, Tables 12.3 and 12.6](https://www.ipcc.ch/report/ar6/wg3/downloads/report/IPCC_AR6_WGIII_Chapter12.pdf); [IEA Net Zero Roadmap, 2023 update](https://iea.blob.core.windows.net/assets/9a698da4-4002-4e53-8ef3-631d8971bf84/NetZeroRoadmap_AGlobalPathwaytoKeepthe1.5CGoalinReach-2023Update.pdf).

## Assumptions

- One reduction per practice applies to every source and gas it targets. The N₂O increase of drained paddies is netted into the methane cut in CO₂-equivalents over 100 years.
- Applicable shares are judgements from the farming systems of each income group and region, with a value of its own for the countries named above. A country takes its own value, else its region's, else its income group's (World Bank), else the world's.
- Practices acting on the same source (feed additives with breeding and feed) should be combined multiplicatively, not added.
- Manure left on pasture and manure applied to soils count as organic fertiliser, not manure, so manure management does not reach them.
- The making of inputs is one source, so nitrogen efficiency also cuts the making of pesticides and machinery.
- Literature and proxy intensities take the FAOSTAT split of their item. A processed item takes its primary items' split. Items without any split are counted as "other".
- A country's split of an item it does not produce is the world's.

## Sources

- Kebreab, E. et al. (2023). A meta-analysis of effects of 3-nitrooxypropanol on methane production, yield, and intensity in dairy cattle. Journal of Dairy Science 106, 927–936: <https://doi.org/10.3168/jds.2022-22211>.
- Dijkstra, J. et al. (2018). Short communication: Antimethanogenic effects of 3-nitrooxypropanol depend on supplementation dose, dietary fiber content, and cattle type. Journal of Dairy Science 101: <https://doi.org/10.3168/jds.2018-14456>.
- Arndt, C. et al. (2022). Full adoption of the most effective strategies to mitigate methane emissions by ruminants can help meet the 1.5 °C target by 2030 but not 2050. PNAS 119, e2111294119: <https://doi.org/10.1073/pnas.2111294119>.
- Gerber, P. J. et al. (2013). Tackling climate change through livestock: a global assessment of emissions and mitigation opportunities. FAO: <https://www.fao.org/3/i3437e/i3437e.pdf>.
- Sajeev, E. P. M., Winiwarter, W., Amon, B. (2018). Greenhouse gas and ammonia emissions from different stages of liquid manure management chains: abatement options and emission interactions. Journal of Environmental Quality 47, 30–41: <https://doi.org/10.2134/jeq2017.05.0199>.
- IPCC (2019). 2019 Refinement to the 2006 IPCC Guidelines for National Greenhouse Gas Inventories, volume 4, chapter 5, table 5.12: <https://www.ipcc-nggip.iges.or.jp/public/2019rf/vol4.html>.
- Jiang, Y. et al. (2019). Water management to mitigate the global warming potential of rice systems: a global meta-analysis. Field Crops Research 234, 47–54: <https://doi.org/10.1016/j.fcr.2019.02.010>.
- Gu, B. et al. (2023). Cost-effective mitigation of nitrogen pollution from global croplands. Nature 613, 77–84: <https://doi.org/10.1038/s41586-022-05481-8>.
- Shcherbak, I., Millar, N., Robertson, G. P. (2014). Global metaanalysis of the nonlinear response of soil nitrous oxide (N₂O) emissions to fertilizer nitrogen. PNAS 111, 9199–9204: <https://doi.org/10.1073/pnas.1322434111>.
- Nabuurs, G.-J. et al. (2022). Agriculture, Forestry and Other Land Uses (AFOLU). In IPCC AR6, Working Group III, chapter 7 (Table 7.3, mitigation potentials by measure): <https://doi.org/10.1017/9781009157926.009>.
- Lam, S. K. et al. (2017). Using nitrification inhibitors to mitigate agricultural N₂O emission: a double-edged sword? Global Change Biology 23, 485–489: <https://doi.org/10.1111/gcb.13338>.
- FAO (2011). Energy-smart food for people and climate. Issue paper: <https://www.fao.org/3/i2454e/i2454e.pdf>.
- FAOSTAT, Emissions from Crops, Emissions from Livestock and Emissions totals: <https://www.fao.org/faostat/en/#data/GT>, CC BY 4.0.
- HESTIA aggregated impact assessments, release v1.3 (2026-11-17): <https://hestia.earth/data>, CC BY 4.0.
- World Bank country and lending groups: <https://datahelpdesk.worldbank.org/knowledgebase/articles/906519>, CC BY 4.0.
