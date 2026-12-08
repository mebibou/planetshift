# Levers

Each lever is the share of a change that is adopted, from 0 to 100%, reached in full by the year set at the top of the panel. Levers overlap, so together they avoid a little less warming than the sum of what each avoids alone. The summary shares that overlap out evenly between them.

## What a lever is

Every way Planetshift offers to limit warming is a lever, and none is preferred over another. The levers cover energy and transport, buildings and industry, what people eat, farm practices, less food wasted, an end to clearing forest, the rewetting of drained peat, carbon stored in farmland, and direct air capture.

Each lever is a slider from 0 to 100%, which sets the share adopted. The diet's main slider is the share of animal foods moved to plant foods. Every lever ramps up from today and is fully in place in the year set at the top of the panel, *All levers fully in place by*. Direct air capture is the exception: it follows a path of its own, because its plants take decades to build up (see [Direct air capture](#method-dac)).

## How the panel groups them

The **Levers** section of Explore groups the levers under the cause of warming each mainly acts on (see [Causes of global warming](#method-link)). Each cause also has its own page. It shows how much warming each of its levers would avoid by itself. In the panel, the name of a cause links to its page.

- [fossil fuels and industry](#levers-fossil-fuels): energy and transport, buildings and industry, methane leaks;
- [farming](#levers-farming): diet, farm practices, food waste;
- [land use](#levers-land-use): deforestation, carbon in farmland;
- [waste](#levers-waste): landfills and wastewater;
- [other human emissions](#levers-other-emissions): the HFC phase-down, direct air capture.

The causes are ordered by how much warming each one causes by the chart's horizon, under the chosen scenario, so fossil fuels come first. Within a cause, the groups are ordered by the warming each would avoid alone and in full, which is the figure shown beside it. That order is worked out again when you change an option or the horizon, or when the data change. It is never worked out while you move a slider, so the groups stay in place while you drag.

Each group is a fold, closed when the page opens. It has one button that sets all its levers to 100% and one that resets them.

### A group can act on more than one cause

The diet changes farm emissions, which count under farming. It also changes the clearing tied to what is produced and the land it frees, so it acts on deforestation and regrowth, which count under land use. Less waste does the same.

The avoided warming of such a group is split by cause according to the gas and its source:

- farm methane, nitrous oxide and CO₂ count in farming;
- the CO₂ of forest clearing, the CO₂ and N₂O of drained peat, the methane of rewetted peat, regrowth and carbon stored in farmland count in land use;
- fossil CO₂ and aviation's non-CO₂ forcing count in fossil fuels and industry. Forcing is the change in the energy the Earth keeps, which warms it (see [From emissions to temperature](#method-climate)).

After today, the Causes of warming chart takes each cause's part off that cause's band. The summary lists the parts under the same causes, with the same names and colours.

## The lever groups

**Farm practices** (see [Farm practices](#method-practices)). Six practices each cut part of one or more sources of an item's emissions:

- feed additives and breeding act on cattle's enteric methane, the methane cattle breathe out as they digest;
- manure management acts on the methane and nitrous oxide of stored manure;
- drained paddies act on rice methane;
- nitrogen efficiency, inhibitors included, acts on the nitrous oxide of fertilisers;
- clean energy acts on the CO₂ of fuel.

For a country, item and gas, the share of the emissions removed is a sum over sources: the source's share of the gas (`breakdown.json`) times the share removed from that source. A practice removes adoption × the applicable share in the country × the reduction. A practice limited to some food groups acts on those groups only. Feed additives, for example, act on cattle only. Practices cut the emissions of production after the shift. Their effect is therefore their cut on today's production, plus their cut on the production the shift changes.

**Food waste** (see [Food loss and waste](#method-waste)). There are two levers:

- waste after shops lowers the food supply a country needs by the lever × its waste share, after the diet shift;
- losses before shops lower each item's loss share of supply.

Less supply needs less production, which uses less land and emits less. The change goes through the same supply chain as the shift, feed included. What people eat does not change, so the protein and calories shown are those of the diet.

**Plant food swaps** (see [How a shift becomes production changes](#method-shift)). After the diet shift, two levers replace a share of the rice and of the palm and palm kernel oil people eat. The replacement keeps the same calories and uses the country's other cereals and other vegetable oils. The substitutes' production, emissions, land and clearing go through the same supply chain as the diet shift's.

**Deforestation** (see [Deforestation](#method-deforestation)). Clearing forest for farming releases about 2 Gt of CO₂ a year (`deforestation.json`, by country and item). The model keeps this yearly amount constant and counts only its change. The clearing tied to an item moves with the item's production in the country where the forest is cleared. A shift away from beef therefore lowers pasture clearing in Brazil, through trade, even with the lever at 0. This change is capped between none and double today's clearing. The lever then prevents its share of the clearing that is left. Both are changes in CO₂, and they go into the climate response like any other. The CO₂ of drained organic soils, about 0.8 Gt a year, and their N₂O, about 0.34 Mt, move with production too. The land production frees is taken to be rewetted, and rewetted land emits methane. The peat rewetting lever rewets its share of the drained land that is left: its CO₂ and N₂O stop and its methane starts.

**Carbon in farmland** (see [Carbon stored in farmland](#method-removals)). Cover crops, trees on farms, biochar and rock dust, which is experimental, store CO₂. The amount stored is adoption × the largest share of the land the practice can reach (`maxShare`) × the hectares of cropland, pasture or both once the shift is complete × the country's rate. Each hectare stores carbon for `years` years from the year the practice starts on it. Cover crops and trees saturate after 20 years. Biochar and rock dust keep storing carbon until 2100.

**Direct air capture** (see [Direct air capture](#method-dac)). Plants take CO₂ from the air and store it underground, on the IEA's path to about 0.65 Gt a year in 2050 and 3.3 Gt in 2100, scaled by the slider. Their electricity's CO₂, on the grid that renewable electricity leaves, and the CO₂ of building them are subtracted from what they store.

**Energy and transport** (see [Energy and transport](#method-sectors)). Six levers act on the fossil CO₂ of the scenario chosen under *Other options*:

- electric cars and electric trucks: their tailpipe CO₂, less the electricity they draw on the grid;
- less flying: aviation's CO₂ and its non-CO₂ forcing;
- clean aviation fuel: aviation's CO₂ only;
- clean shipping;
- renewable electricity: the electricity sector's CO₂, and with it the grid's intensity that electric vehicles and data centres draw on, including the extra demand of AI data centres when it is counted under *Other options*.

Their CO₂ change is turned into temperature with the CO₂ curve. The change in aviation's non-CO₂ forcing is turned into temperature with the temperature response to forcing. Cutting the fuel also cuts the methane leaked while producing it and the air pollution from burning it. So these levers act on air pollution too. Air pollution cools the planet and masks part of the warming, so less of it masks less warming. This adds warming in the first decades, and the methane saved about offsets it.

**Regrowth is an option, not a lever group.** Natural regrowth on freed farmland also takes up carbon, in addition to the four practices of carbon in farmland. It is set under *Other options* (*Freed farmland*), not as a lever group (see [Land](#method-land)). It acts on the land that the shift and less waste free. Avoided clearing is CO₂ not emitted by forest that stays standing. It frees no land. The two therefore never count the same hectare.

## How levers combine

- **Practices on the same source multiply rather than add.** Two practices that remove 30% and 20% of enteric methane remove 1 − 0.7 × 0.8 = 44% together, not 50%.
- **Levers act one after the other.** Less waste acts on the diet after the shift. Practices act on the production left after both. The deforestation lever acts on the clearing left after the shift and less waste. Each lever therefore does a little less when combined than alone. The breakdown below shares that overlap out evenly.
- **Effects on a changing production grow faster than the ramp.** The levers' full effect ramps in linearly with the shift. Some levers act on the change in production: practices on the herd and crops that the shift and less waste changed, and the deforestation lever on the clearing they changed. That part ramps in as both do. With a share r of the way reached, the lever's r × cut acts on r × the change, so it grows as r².
- **Removals act on the farmland left once the shift is complete.** A shift that frees cropland leaves less for cover crops. Removals ramp in linearly, so mid-ramp they count land the shift has not yet freed or used.
- **Energy levers combine with each other, not with the farming levers.** Renewable electricity makes electric vehicles and data centres save more. Less flying and clean fuel each act on the aviation CO₂ the other leaves, so both at 50% cut 75% of it.

## Reading the breakdown

The summary shows the warming avoided at the chosen year under each cause the levers act on, biggest first. For each cause it shows what the levers avoid of it, then the part of each lever group. A group acting on two causes appears under both, with its part of each. The parts add up exactly to the total. The causes add up to the reductions the Causes of warming chart shows.

### Why the parts are Shapley values

Levers overlap. Less waste on a diet that has already shifted saves less than on today's diet. Practices cut less on a smaller herd. Regrowth needs the land that a shift or less waste frees.

One way to share the total would be to count the groups in turn: one first, then the next on what is left. That gives the overlap to whichever group comes later. The order would then decide which lever looks bigger.

Planetshift uses the **Shapley value** instead, a rule from game theory for sharing a joint result fairly. A group's part is the mean of what it adds to the groups counted before it, over every order in which the acting groups could be counted. This rule has four properties:

- the parts add up to the total;
- a group that adds nothing gets nothing;
- two groups that act alike get the same part;
- listing the groups in another order changes nothing.

A lever that only acts together with another shares that joint effect half and half with it. Regrowth on freed land is such a lever.

**Worked example.** With half of animal foods shifted to plants (diet at 50%), natural regrowth on and permafrost off, the sum of each gas's response (see [Climate](#method-climate)) gives these medians of the warming avoided in 2100:

| Groups acting | Warming avoided in 2100 |
| --- | --- |
| Diet alone | 0.1688 °C |
| Regrowth alone | 0 (it frees no land) |
| Diet and regrowth | 0.1830 °C |

The joint effect of regrowth is 0.1830 − 0.1688 = 0.0142 °C. The Shapley value splits it equally between the two. Regrowth gets 0.0071 °C and the diet gets 0.1688 + 0.0071 = 0.1759 °C. With permafrost on, the change in its release is shared out on top of these parts (see below). The summary then scales the parts so that they add up to the warming avoided that FaIR gives (see *Sharing out FaIR's total* below).

### How Planetshift computes them quickly

Computed directly, the Shapley value needs one run of the model for every set of acting groups. That is 2ⁿ runs for n groups: 256 with all eight groups acting. On the real data that takes seconds, and a slider move has only a few hundredths of a second.

Instead, Planetshift makes use of how the groups interact. Farming's groups interact only through the production they change. The diet and less waste change what is produced. Practices, deforestation, regrowth, carbon in farmland, landfills and wastewater, and the HFC phase-down act on the production those two leave, but not on each other. So the worth of any set of farming groups is read from one pass of the farm emissions for the production groups in that set: none, the diet, less waste, or both. That is at most four passes, three more than the run itself. Each pass is kept and reused while you move sliders that do not change it.

The groups outside farming (energy and transport, buildings and industry, methane leaks, direct air capture) interact with each other through the grid that renewable electricity leaves, and through the methane per kg of fuel that the leak levers leave. They do not interact with farming. Their worth is their own emissions, recomputed with the other group's levers off.

A test checks, on the fixtures and on the real data, that this gives the Shapley values of full runs to nine digits, on the sum of each gas's response.

### Sharing out FaIR's total

The warming avoided comes from FaIR run in the app, which does not respond in proportion to the emissions (see [Climate](#method-climate)). Its Shapley values would need FaIR run on every set of acting groups, up to 256 runs. That takes about a second for each move of a slider. So the parts are the Shapley values on the sum of responses, each scaled by the same factor so that they add up to FaIR's total. The causes and the gases are shared out the same way, year by year.

On the real data, this stays within 0.017 °C of the Shapley values of FaIR run on every set of groups, 1.2% of the total, with every lever in full on SSP2-4.5 in 2100. The largest gap is energy and transport's: 0.570 °C, against 0.553 °C. With one group acting, the two are the same.

### A method considered and not used

A second method was considered: each group's effect alone, scaled so the parts add up to the total. It needs the same passes, so it is no faster. It is also less fair. A group whose effect depends on another would get nothing: regrowth alone frees no land, so it would vanish from the breakdown, and its uptake would be given to the diet and less waste. The overlap is also shared in proportion to size rather than evenly. On the real data with every group acting, the two methods differ by up to a quarter of a group's part.

### Permafrost and CO₂e in the breakdown

With permafrost on, the change in its release is shared out between the groups, and between the causes, in proportion to the size of each one's avoided warming, whatever its sign. The parts therefore still add up.

Sharing by the signed values would not work. A part that adds warming would take a negative share. The energy levers avoid warming under fossil fuels and add some under air pollution. Where the two nearly cancel (until about 2040), each part would take many times the whole change. Shared by size, no part moves by more than the change itself.

The avoided emissions in CO₂e in the year the levers are complete are shared out the same way. CO₂e, or CO₂-equivalent, adds the gases up with 100-year weights (see [From emissions to temperature](#method-climate)). These emissions leave out aviation's non-CO₂ forcing and permafrost, which are not emissions of a lever.

### The breakdown by food

The summary also splits the diet by the animal foods it shifts, the plant food swaps by the foods they swap, and less waste and the farm practices by food group. Each food's part comes from its group's part, cause by cause:

1. Each food is worth what its group would avoid if it moved that food alone, in full, times the share of it moved. This is the figure beside each animal food in the panel, scaled to the slider. For less waste and the farm practices, a food group is worth the part of the lever group's change in farm emissions that comes from its items, in the run. That part is made of the production less waste no longer needs, by the group of each item grown, and of what the practices cut from each item's emissions. The feed a smaller herd no longer needs therefore counts in the crops it is made of. Clearing, and the rest that has no item, is shared out by the size of each food group's part in farming.
2. Each food gets its worth, and the rest of its group's part is shared out between the foods by the size of their worth, as the permafrost change is. The foods of a group therefore add up exactly to its part, in each cause, in 2050, in 2100 and in CO₂e.

A food that adds warming in a cause keeps its sign. Swapping rice, for example, avoids the methane of paddies in farming. It adds a little after the farm, under fossil fuels and industry, where the other cereals are processed and carried.

The foods' worth is computed once per food in full. It is kept while the options, the ramp and the diet's **Kept equal**, **Replaced by** and **Where** settings are unchanged, so moving a slider only scales it. The interactions between foods, such as a smaller herd needing less of the same feed, are counted in the rest that is shared out. A Shapley value over the foods would need a run for every set of foods, up to 64 for the diet, on every move.

The Warming avoided chart can show the warming avoided stacked by these foods, year by year. Each year is split the same way as 2050 and 2100. Each group's part that year takes its share of the feedback and is scaled to FaIR's total, then it is shared between its foods. The rest of the total is the other levers.

## Why some levers are uncertain

The ranges of the practices (a low and high reduction) and of the removals (a low and high rate) feed the likely range of the warming avoided, with the climate response. The low end takes the smaller reduction and the slower uptake. For the energy levers, the low end takes the most electricity per kilogram of tailpipe CO₂ avoided, the least non-CO₂ forcing per kilogram of aviation CO₂, and the lowest data-centre demand.

Some uncertainty is not in the range:

- Whether a practice can be adopted in a country (`applicable`) is a judgement.
- Soil carbon is hard to measure and can be lost again.
- Deforestation's tie to production is a reading of consumption-based footprints, not a law. Clearing follows roads, prices and enforcement as much as demand.
- Wasting less frees money that is spent on something else. The model leaves out this rebound.
- The levers are adoption shares, not policies. The model says what they would avoid, not what it would take to reach them.

## How far each lever can go

Each lever's Methodology page has a table of how far and how fast it can plausibly go. The figures come from IPCC AR6 WGIII, the IEA's Net Zero Roadmap (2023 update) and Global Methane Tracker 2026, the Kigali Amendment, and the UN's SDG targets 12.3 and 6.3. They are kept in `app/src/levers/feasibility.ts`.

- **Plausible share.** The model's 100% is a lever's technical maximum, sometimes far beyond any assessed pathway. At 100%, the diet shift ends all animal farming. The share is how much of it the sources find plausible.
- **Reached by.** Adoption rises in a straight line from 2026 to the plausible share in that year, and no faster.
- **Cost.** IPCC AR6 WGIII's bands of cost per tonne of CO₂e avoided (Table 12.3, and Table 12.6 for carbon removal). A band's weight in the effort is its midpoint divided by 100: 0.05 below zero, 0.1 for USD 0–20, 0.35 for USD 20–50, 0.75 for USD 50–100, 1.5 for USD 100–200 and 2.5 above USD 200. Behaviour changes, which IPCC does not cost, have a weight of 0.5.
- **Limit.** A technology's limit is physical. It comes from stock turnover and build-out. A behaviour change's limit can be passed, at an effort that rises steeply.

The sliders still go to 100%, and these figures do not change a run of the levers set by hand. The Goals tab uses them (below). Some of them are weak. No source treats replacing rice or palm oil as a way to cut emissions, so their shares are placeholders. IPCC gives no cost band for electric vehicles, clean shipping, synthetic aviation fuel, clean heating or farm energy, so their cost bands are inferred. The sources disagree on direct air capture. IPCC's median is 0.02 Gt a year in 2050, and the IEA's is about 1 Gt.

## Scenarios that reach a goal

The panel's Goals tab works in the opposite direction to the Levers tab. You set a goal, and the search builds scenarios that reach it. The code is in `app/src/model/goals.ts` and `app/src/model/goalSearch.ts`, and the search runs in the model's worker.

**The goal.** You pick one of four. The search reads each one as a single number on a run.

- **In 2050 or 2100**: warming below a level in the year chosen under *Results up to*. The search reads the 20-year mean of the median warming around that year, above 1850–1900, as *What the warming means* does. For 2050 that is 2040–2059. For 2100 it is 2090–2100, the years the run has.
- **Peak**: the highest median warming in any year up to 2100 stays below a level, and the peak is over by 2090. If warming in 2100 is more than 0.005 °C above its highest up to 2090, it is still rising. The run then misses the goal by at least that rise.
- **Pace**: from 2040, warming rises no faster than a set number of °C a decade. The search reads the fastest median warming over any 20 years, from 2040–2059 to 2081–2100. The warming over each 20 years is the slope of a least-squares line fitted to each year's value.
- **Net zero**: the world's net CO₂ emissions, fossil and land use as under *Emissions*, stay at or below zero from a chosen year to 2100. The search reads the highest they reach from that year on, in Gt a year. Other greenhouse gases are left out. Under SSP2-4.5, with every lever at its plausible share and pace, net CO₂ reaches zero in 2073. All greenhouse gases together don't reach zero by 2100.

Changing the goal, the year under *Results up to* or the levers held starts a new search half a second later.

**Which levers the search can use.** The search can set each lever to any value, keep it at the value it has in the Levers tab, or not use it. The diet's basis, replacement and where, and the method options, come from the current scenario.

**How far and how fast.** A technology goes no further than its plausible share (see "How far each lever can go"). A behaviour change can go past its share, up to 100%. Beyond its share, its effort rises five times as steeply. The answer names the behaviour change. Each lever rises to its value at its plausible pace, in a straight line from 2026. It reaches its share in its full-adoption year, and half its share halfway to that year.

**Effort.** A lever's effort is w × T × (x + x²). Here x is its adoption divided by its plausible share, w is its cost band's weight, and T is the Gt of CO₂e a year it avoids at that share. For a behaviour change past its share, 4 × (x − 1)² is added. The squared term makes the last part of a lever the hardest. The search therefore spreads the effort over several levers. An answer's effort is its share of the effort of every lever at its plausible share. The card shows it in words: low up to 25%, moderate up to 60%, high up to 100%, and very high beyond. With every lever at half its share, the effort is 37.5%.

**The search.**

1. The search runs the scenario with only the kept levers, then each lever it can set alone at its plausible share. That is about 35 runs. Each run gives the lever's gain, which is the change in the goal's measure per unit of adoption. It also gives the tonnes the lever avoids.
2. If the levers' effects added up as they do alone, the least effort that closes the gap would set each lever so that its effort's slope divided by its gain is the same for all. The search finds that slope by bisection.
3. Levers overlap, so their combined effect is smaller than the sum of their effects alone, by 0.03 °C on average. The search runs the scenario and measures how far the result is from the goal. It then corrects the gap it aims for with a secant step. It stops once a run is on the goal: at most half a tolerance over it, and less than one tolerance under it. The tolerance is 0.01 °C for a level or a peak, 0.002 °C a decade for a pace, and 0.1 Gt a year for net zero. For net zero, the search aims half a tolerance below zero, so a run on the goal reaches net zero by the chosen year. The search stops after five runs at most.

Each run computes the warming, the first part of a full run, without the breakdown by family. A search makes about 40 runs and takes one to three seconds.

**Three answers.**

- **Lowest cost**: as above.
- **Most personal choices**: the diet, food waste, flying, the rice and palm oil swaps, electric cars, building efficiency and clean heating each count for one twentieth of their effort. The search therefore uses them first.
- **Most technology**: those levers stay at 20% at most.

A lever you keep or don't use is the same in every answer.

**Likelihood.** A goal on the warming is aimed at a likelihood you set: 50%, 66% or 90%. The default is 66%. The likelihood comes from the climate range, taken as a normal spread around the median. The 5–95% range is 1.645 standard deviations on each side of the median. For 66%, the search puts the median warming 0.41 standard deviations below the level, in the year the goal reads. For 90%, it puts the median 1.28 standard deviations below the level. For 50%, the median sits on the level. Around 2050 under SSP2-4.5, 66% puts the median about 0.1 °C below the level. When no mix reaches the goal at that likelihood, the card's headline gives the likelihood.

For a pace, the spread comes from the slopes of the 5% and 95% lines over the 20 years in which the median rises fastest. Those slopes are again taken as 1.645 standard deviations on each side of the median's slope. This is an approximation. The app keeps the 5% and 95% lines, not the climate runs that produce them. Those lines mostly follow the least and most sensitive runs. Their slopes therefore approximate the range of the runs' own slopes.

Net zero has no likelihood. The model treats the emissions the levers cut as certain. The climate range only covers the warming those emissions cause.

When no mix of the allowed levers reaches the goal, each answer shows the run the search found that came closest. When the kept levers already meet the goal, the answers add no lever.

Each answer separates the levers people choose from the levers firms and governments make possible. Choosing an answer sets the levers and their timings. The Levers tab then shows them.

## Assumptions

- Every lever, the diet included, ramps in linearly from the current year to the year *All levers fully in place by*, and holds after.
- Farm-practice reductions apply to the emissions of production after the shift and the other levers. The baseline keeps today's practices.
- A practice's reduction on the same source combines multiplicatively with the others'. The low end of the warming avoided takes the low end of its range.
- An item without a split by source takes the world's split, or else the other scope's. Without either, practices do not act on it.
- Deforestation CO₂ is a constant stream, not scaled with population. It moves with each item's relative production change in the country (between −100% and +100%), and the lever prevents its share of what is left.
- Removals act on the land once the shift is complete and store for `years` years from each hectare's adoption. The rate is the country's, or else the world's.
- The breakdown is each group's Shapley value over the acting groups, split by cause. The permafrost change is shared out in proportion to the size of each part.
- Energy levers cut a share of each sector's CO₂ in the scenario chosen under *Other options*, ramping in like the shift. They do not change farm emissions. The electricity used on farms follows the chosen SSP's grid, not Renewable electricity.
- A missing lever file leaves its levers without effect, shown as not available.
