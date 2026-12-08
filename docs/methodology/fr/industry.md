# Bâtiments et industrie

À côté des transports et de l'électricité, deux parties de l'économie brûlent directement des combustibles fossiles. Dans les bâtiments, des chaudières au gaz et au fioul chauffent les pièces et l'eau, et des cuisinières servent à cuisiner. Dans l'industrie, l'acier et le ciment sont les plus gros émetteurs, suivis de la chimie. Planetshift propose ici cinq leviers. Les bâtiments efficaces réduisent le combustible et l'électricité qu'utilisent les bâtiments. Le chauffage propre remplace leurs chaudières. L'industrie propre couvre l'acier, le ciment et la chimie. « Autres industries » couvre le reste de l'industrie, sauf l'ammoniac. Le cinquième levier détruit le N₂O des usines d'acide nitrique et d'acide adipique. Adoptés en entier, le chauffage propre et l'industrie propre évitent chacun moins de 0,02 °C de réchauffement en 2050, et les autres industries seules ajoutent 0,001 °C de réchauffement. Les bâtiments efficaces en évitent environ 0,03 °C. En 2100, les bâtiments efficaces évitent environ 0,09 °C, le chauffage propre environ 0,06 °C, l'industrie propre environ 0,105 °C et les autres industries environ 0,035 °C. Les leviers qui consomment de l'électricité évitent bien plus de réchauffement quand cette électricité est propre (voir *Résultats* plus bas). Adopté en entier, le levier des acides nitrique et adipique évite 0,002 °C en 2050 et 0,006 °C en 2100.

## Comment ces émissions sont comptées

Comme celles des secteurs de l'[énergie et des transports](#method-sectors), ces émissions font partie du CO₂ fossile de chaque scénario. Elles ne s'y ajoutent pas, car les températures des scénarios les comprennent déjà.

Un levier en retire une part. Il consomme alors de l'électricité, dont le CO₂ est retranché de l'économie réalisée. La variation est convertie en réchauffement évité avec la même courbe de réponse au CO₂ que pour tous les autres leviers.

Brûler moins de combustible évite aussi le méthane qui fuit pendant sa production, ainsi que sa pollution de l'air. L'électricité consommée ajoute le méthane et la pollution de l'air du réseau. Le calcul est le même que pour les transports (voir *Le méthane et la pollution de l'air qui accompagnent le combustible* sur la page [Énergie et transport](#method-sectors)).

`industry.json` contient les données. Le code est dans `pipeline/planetshift_pipeline/industry.py`, et le module du levier dans `app/src/levers/industry/`.

## Les secteurs et leur avenir

Les émissions de chaque secteur partent d'un inventaire récent. Elles suivent ensuite la forme de la trajectoire du scénario, comme pour les transports. Ces trajectoires sont les émissions avec lesquelles tourne FaIR lui-même : RCMIP v5.1.0, les émissions harmonisées de CMIP6, par secteur CEDS.

- **Bâtiments** : le CO₂ du secteur *Residential Commercial Other* de RCMIP, ramené aux 2,68 milliards de tonnes de CO₂ fossile des combustibles résidentiels, commerciaux et institutionnels que donne CEDS pour 2022, sa dernière année, et porté à 2023 par la forme du scénario, comme le transport routier. C'est le combustible fossile brûlé sur place pour le chauffage, l'eau chaude et la cuisson. L'électricité et la chaleur de réseau qu'utilisent les bâtiments sont dans le secteur électrique. Le secteur de RCMIP contient aussi le carburant des machines agricoles et des bateaux de pêche. Le ramener à l'inventaire des bâtiments les laisse de côté (l'énergie des fermes a son propre levier).
- **Industrie** : le CO₂ du secteur *Industrial Sector* de RCMIP, ramené aux 9,0 milliards de tonnes de CO₂ direct de l'industrie estimés par l'AIE pour 2022, pris pour 2023. C'est le combustible brûlé dans les usines, et le CO₂ des procédés industriels comme la calcination du calcaire.

Émissions en milliards de tonnes de CO₂ par an (2023 / 2050 / 2100) :

| Secteur | SSP1-2.6 | SSP2-4.5 | SSP3-7.0 |
| --- | --- | --- | --- |
| Bâtiments | 2,69 / 2,57 / 1,30 | 2,61 / 2,40 / 1,64 | 2,70 / 2,75 / 1,78 |
| Industrie | 9,00 / 3,92 / 1,06 | 9,00 / 10,41 / 5,47 | 9,00 / 10,81 / 12,18 |

### L'acier, le ciment et la chimie dans l'industrie

Les scénarios ne détaillent pas l'industrie par produit. L'acier, le ciment et la chimie en sont donc des parts fixes, les mêmes chaque année et dans chaque scénario :

- **Acier** : 28,9 %. Ce sont les 2,6 milliards de tonnes de CO₂ direct de la sidérurgie en 2022 selon l'AIE, sur les 9,0 de l'industrie. Avec l'électricité qu'achètent les aciéries, l'empreinte du secteur est plus grande, environ 3,6 milliards de tonnes (worldsteel). Cette électricité est comptée dans le secteur électrique.
- **Ciment** : 28,7 %. La série ouverte du CO₂ de procédé des cimenteries du Global Carbon Budget (Andrew) donne 1,55 milliard de tonnes en 2023 (1,49 en 2024). Le CO₂ de procédé est celui que libère le calcaire quand il est calciné en clinker. La calcination représente environ 60 % du CO₂ direct d'une cimenterie, le combustible brûlé dans le four faisant le reste. Le ciment émet donc environ 2,6 milliards de tonnes directement, près des 2,4 de l'AIE.
- **Chimie** : 5,7 %. Les produits chimiques de base (éthylène, propylène, aromatiques, méthanol et ammoniac) ont émis environ 935 millions de tonnes de CO₂ direct en 2022, dont 45 % pour l'ammoniac (AIE, *Tracking Clean Energy Progress*, chimie). L'ammoniac est laissé de côté, ce qui laisse 0,51 milliard de tonnes pour le méthanol et les produits chimiques à haute valeur. L'ammoniac est la matière des engrais azotés. Son CO₂ n'est réduit que du côté de la ferme, par « Moins d'azote, mieux employé », dans le périmètre du berceau à la sortie de ferme (voir [Pratiques agricoles](#method-practices)), pour qu'aucune tonne ne soit réduite deux fois.

Le reste de l'industrie, environ 37 %, est l'ammoniac (4,7 %, réduit du côté de la ferme comme ci-dessus) et 32,0 % pour tout le reste. Ces 32,0 %, 2,9 milliards de tonnes de CO₂ en 2023, viennent de l'industrie manufacturière légère (machines, véhicules, textile, bois), de l'agroalimentaire, du papier, de l'aluminium et des autres métaux non ferreux, du verre, de la céramique, des briques et de la chaux, de la chimie autre que les produits de base, des mines et de la construction. Le levier « Autres industries » les réduit.

## Bâtiments efficaces

Ce levier réduit l'énergie dont les bâtiments ont besoin pour les mêmes services. L'isolation et de meilleures fenêtres réduisent la chaleur qu'ils perdent, et des appareils, un éclairage et une climatisation efficaces consomment moins d'électricité. Le levier réduit à la fois le combustible brûlé dans les bâtiments et l'électricité qu'ils tirent du réseau.

À adoption complète, les bâtiments consomment 42 % d'énergie de moins que dans le scénario. Le chiffre vient du sixième rapport d'évaluation du GIEC (groupe de travail III, chapitre 9, section 9.6.2 et figure 9.16). Le chapitre regroupe des études ascendantes de toutes les régions. Il trouve que les technologies et pratiques d'efficacité énergétique pourraient éviter 5,6 milliards de tonnes de CO₂ en 2050, soit 42 % des émissions de référence des bâtiments. Le chapitre présente ses estimations comme basses. Sa référence est le scénario des politiques actuelles de l'AIE de 2019. Ses émissions comptent à la fois le combustible brûlé dans les bâtiments et l'électricité et la chaleur qu'ils consomment. Dans l'ordre du chapitre, l'efficacité vient après la sobriété, qui évite 10 % de plus, et avant l'énergie renouvelable produite sur place, qui évite 9 %. La sobriété comprend moins de surface par personne. Aucune des deux ne fait partie de ce levier.

Planetshift applique les 42 % aux deux parts des émissions des bâtiments :

- **Combustible** : le CO₂ direct des bâtiments (voir *Les secteurs et leur avenir* plus haut) baisse de 42 % × l'adoption.
- **Électricité** : les bâtiments consomment la moitié de l'électricité mondiale (AIE, *Special Report on Buildings Efficiency*, 2026). Le CO₂ du secteur électrique (voir [Énergie et transport](#method-sectors)) baisse de 42 % × 0,5 × l'adoption, sur le réseau qui reste après l'électricité renouvelable. Avec l'électricité renouvelable en entier, l'électricité économisée aurait été propre. L'économiser n'évite alors aucun CO₂.

L'essentiel de l'économie porte sur l'électricité. En 2035 sous SSP2-4.5, l'adoption complète économise 0,9 milliard de tonnes du CO₂ du combustible des bâtiments et 2,9 milliards de tonnes de celui du réseau.

Le chauffage propre agit ensuite sur le combustible qui reste après l'efficacité. Ses pompes à chaleur remplacent des chaudières qui brûlent 42 % de moins, donc elles consomment aussi 42 % d'électricité de moins. Aucune tonne n'est réduite deux fois.

**Par personne.** Sous le curseur, l'efficacité des bâtiments indique combien de m² de bâtiments actuels par personne sont rénovés pour consommer 42 % d'énergie en moins. Les bâtiments du monde avaient 273 milliards de m² de surface de plancher en 2024 (PNUE 2026, p. 28). Les données du modèle comptent 8,09 milliards de personnes cette année-là, soit 34 m² par personne. La lecture est la part du levier multipliée par 34 m². Elle utilise la surface d'aujourd'hui, pas celle du SSP. C'est une moyenne mondiale sur tout le monde.

Les chiffres sont dans `app/src/levers/industry/efficiency.json`.

## Chauffage propre

Ce levier remplace les chaudières par des pompes à chaleur, et les cuisinières au gaz par des plaques à induction. Il supprime le CO₂ du combustible, mais consomme de l'électricité. Le CO₂ de cette électricité dépend du réseau, comme pour un véhicule électrique.

Sur le réseau mondial actuel, qui émet 0,48 kg de CO₂ par kWh, une pompe à chaleur économise environ 29 % du CO₂ d'une chaudière au gaz (1 − 1,49 × 0,48). C'est proche du constat de l'AIE : une pompe à chaleur économise « au moins 20 %, même avec une électricité produite au gaz ». Sur un réseau propre, elle économise tout ce CO₂.

### L'électricité que consomme une pompe à chaleur

`heatPumpKwhPerKgCo2` est l'électricité nécessaire par kilogramme de CO₂ de chaudière évité. C'est le rendement de la chaudière, divisé par le coefficient de performance saisonnier (COP, la chaleur fournie par unité d'électricité) de la pompe à chaleur et par le CO₂ du combustible par kWh. Ces facteurs sont de 0,202 kg/kWh pour le gaz naturel et de 0,267 kg/kWh pour le fioul domestique, d'après les facteurs par défaut du GIEC de 56,1 et 74,1 t de CO₂ par TJ.

- Médiane : 1,49 kWh/kg, pour une chaudière au gaz à 90 % remplacée par une pompe à chaleur de COP saisonnier 3. Le rapport *The Future of Heat Pumps* de l'AIE (2022) estime les pompes à chaleur trois à cinq fois plus efficaces qu'une chaudière au gaz.
- Bas de la fourchette : 0,80 kWh/kg, pour une chaudière au fioul à 85 % remplacée par une pompe à chaleur de COP 4.
- Haut de la fourchette : 1,88 kWh/kg, pour une chaudière au gaz à condensation à 95 % remplacée par une pompe à chaleur de COP 2,5, comme dans les climats froids.

Le CO₂ qu'économise le chauffage propre est le CO₂ des bâtiments × (1 − `heatPumpKwhPerKgCo2` × l'intensité du réseau).

### La fabrication des pompes à chaleur

Fabriquer une pompe à chaleur émet plus que fabriquer une chaudière, et son fluide frigorigène fuit. Mitsubishi Electric donne ces émissions pour ses pompes à chaleur air-eau selon la méthode CIBSE TM65. Ses chiffres supposent une durée de vie de 15 ans, avec 2 % du fluide qui fuit chaque année. Elles sont de 1 362 kg CO₂e pour une pompe à chaleur de 8,5 kW au R32, 1 294 kg pour une de 5 kW au R32 et 808 kg pour une de 8 kW au propane (R290). Une pompe à chaleur fonctionne 2 000 heures à pleine puissance par an (Sevindik et al. 2021). Sur ses 15 ans de vie, elle fournit donc sa puissance × 2 000 × 15 kWh de chaleur.

`heatPumpMakingKgPerKgCo2` divise ces émissions par le CO₂ qu'une chaudière aurait émis pour fournir la même chaleur :

- Médiane : 0,024 kg par kg évité, pour la pompe à chaleur de 8,5 kW au R32 face à une chaudière au gaz à 90 %.
- Bas de la fourchette : 0,011, pour la pompe à chaleur de 8 kW au propane face à une chaudière au fioul à 85 %.
- Haut de la fourchette : 0,041, pour la pompe à chaleur de 5 kW au R32 face à une chaudière au gaz à condensation à 95 %.

Le modèle compte ces émissions comme du CO₂ de l'industrie et les répartit également sur la durée de vie des pompes à chaleur, comme pour les véhicules électriques (voir [Énergie et transport](#method-sectors)). Ces émissions comptées, le chauffage propre évite quelques pour cent de réchauffement de moins. Les émissions de la fabrication de la chaudière qui n'est plus achetée ne sont pas retranchées. Le fluide frigorigène est compté en CO₂e, bien que le R32 reste bien moins longtemps dans l'air que le CO₂. Les pompes à chaleur des *Autres industries* ne sont pas comptées.

**Par personne.** Sous le curseur, le chauffage propre indique les kWh de chaleur qu'une personne reçoit de pompes à chaleur plutôt que de chaudières chaque année, l'année où le levier est complet. C'est sa part × (1 − la part des bâtiments efficaces × 42 %) × le CO₂ direct des bâtiments dans le SSP cette année-là × 4,46 kWh de chaleur par kg (une chaudière au gaz à 90 % : 0,90 / 0,202), divisé par la population mondiale. À 100 % en 2050 dans SSP2-4.5, c'est environ 1 100 kWh par personne et par an. C'est une moyenne mondiale sur tout le monde. Le CO₂ des bâtiments comprend la cuisson. La page du levier compte les pompes à chaleur qui fournissent cette chaleur, à 17 000 kWh chacune par an (voir *Ce dont les leviers ont besoin* dans [Énergie et transport](#method-sectors)).

## Industrie propre

Un seul levier couvre l'acier, le ciment et la chimie : la part de leur production faite de façon propre. À adoption complète sur un réseau propre, il retire 56 % du CO₂ de l'industrie : 26 % pour l'acier, 26 % pour le ciment et 5 % pour la chimie. Sur le réseau actuel, il en retire environ 31 %.

Les procédés propres consomment de l'électricité. De l'hydrogène produit avec l'électricité d'un réseau qui brûle encore du charbon économise peu. Au haut de la fourchette d'électricité, sur le réseau de SSP3-7.0, la part de l'acier peut ajouter du CO₂. La fourchette probable le montre.

### Acier

À adoption complète, le CO₂ direct de l'acier baisse de 90 % (90–97 %). Les chiffres viennent de l'*Iron and Steel Technology Roadmap* de l'AIE (2020) :

- Dans le scénario de développement durable de l'AIE, le CO₂ direct par tonne d'acier brut baisse de 90 % d'ici 2070 (p. 54). C'est la médiane.
- La réduction par fusion avec captage du carbone émettrait environ 90 % de moins qu'un haut fourneau (p. 92), et dans les filières de l'AIE avec captage, 90 % du CO₂ est capté (note de la figure 2.11, p. 107). C'est le bas de la fourchette.
- La ferraille fondue au four électrique émet sur place 0,04 t de CO₂ par tonne d'acier brut, contre 1,2 t pour un haut fourneau (tableau p. 42), soit 97 % de moins. C'est le haut de la fourchette.
- Le fer réduit à l'hydrogène produit avec une électricité propre donnerait un acier primaire sans émissions (p. 93).

La réduction directe à l'hydrogène demande 3,48 MWh d'électricité par tonne d'acier liquide, surtout pour produire l'hydrogène, et évite 1,82 t de CO₂ par rapport à un haut fourneau (Vogl et al. 2018) : la filière hydrogène consomme donc 1,9 kWh par kg évité. La ferraille au four électrique demande 0,67 MWh par tonne (même étude), soit 0,4 kWh/kg. La médiane, 1,5 kWh/kg, tire trois quarts de la baisse de l'hydrogène et un quart d'un plus grand usage de ferraille. La fourchette va de 0,4 (tout en ferraille) à 2,2 (une électrolyse moins efficace).

### Ciment

À adoption complète, chaque four capte son CO₂, de procédé comme de combustion. Voldsund et al. (2019) comparent six technologies de captage sur le même four de référence, pour le projet européen CEMCAP. Toutes évitent 90 à 93 % du CO₂ à la cheminée (leur tableau 14). Le CO₂ direct du ciment baisse donc de 90 % (90–93 %).

L'électricité vient des tableaux 14 et 15 de la même étude, par kg de clinker :

- Le captage en oxycombustion, celui qui demande le moins d'énergie primaire par kg évité, fait passer la consommation électrique de l'usine de 474 à 1 094 kJ, moins les 83 kJ qu'il produit. Il ramène le CO₂ à la cheminée de 846 à 88 g. Cela fait 0,20 kWh par kg évité, la médiane et le bas de la fourchette.
- La liquéfaction assistée par membranes, l'autre technique de captage qui ne consomme que de l'électricité, utilise 1 491 kJ et laisse 84 g. Cela fait 0,37 kWh/kg, le haut de la fourchette.

Les autres technologies demandent de la vapeur produite au gaz, ou brûlent plus de charbon, ce que ce levier ne compte pas. Les substituts du clinker, comme l'argile calcinée et le calcaire, réduisent aussi le CO₂ du ciment. Ils sont laissés de côté, car le captage sur chaque four retire déjà le CO₂ qu'ils réduiraient.

### Chimie

L'AIE nomme deux voies pour les produits chimiques de base : l'hydrogène électrolytique et le captage du carbone (CCUS). Dans sa feuille de route Net Zero, 93 % des produits chimiques de base sont faits avec des émissions quasi nulles en 2050 : 56 % de la production avec le CCUS et 28 % avec l'hydrogène électrolytique (AIE 2023, *Primary chemicals*, CC BY 4.0). À adoption complète, le CO₂ direct de la chimie baisse de 80 % (60–93 %). Le haut de la fourchette est le chiffre de 93 % de l'AIE. La médiane et le bas sont un jugement de Planetshift, non vérifié à une source.

- **L'hydrogène électrolytique**, avec du carbone capté comme matière première, consomme plus de 18,1 PWh d'électricité bas carbone pour réduire de 3,5 milliards de tonnes de CO₂e par an (Kätelhön et al. 2019), soit 5,2 kWh par kg évité. C'est le haut de la fourchette.
- **Le CCUS** est supposé consommer la même électricité que le captage en oxycombustion sur un four de cimenterie, 0,20 kWh par kg évité (Voldsund et al. 2019). Aucune source ouverte ne le donne pour les usines chimiques. C'est le bas de la fourchette.

La médiane, 1,9 kWh/kg, pondère les deux voies à deux contre un, comme les 56 % et 28 % de l'AIE.

### La formule

Pour l'acier, le ciment et la chimie, `cut` est la part du CO₂ direct de chacun qui disparaît à adoption complète, et `kwhPerKgCo2` l'électricité consommée par kilogramme évité. Le CO₂ qu'économise l'industrie propre est le CO₂ de l'industrie × la somme, sur l'acier, le ciment et la chimie, de part × réduction × (1 − kWh par kg × l'intensité du réseau).

Aucun levier de cette page ne compte le CO₂ de la fabrication des électrolyseurs, des chaudières électriques ou des installations de captage. Seul le chauffage propre compte le CO₂ de la fabrication de ses pompes à chaleur (voir *La fabrication des pompes à chaleur*).

## Autres industries

Ce levier réduit le reste de l'industrie sans l'ammoniac, 32,0 % du CO₂ direct de l'industrie. Il coupe ce reste en deux, comme la *Net Zero Roadmap* de l'AIE (2023). L'électricité fournit la chaleur à basse température. L'hydrogène et la bioénergie fournissent la chaleur à haute température. À adoption complète sur un réseau propre, il retire 30 % du CO₂ de l'industrie. Sur le réseau actuel, il en ajoute plutôt environ 2 %, car l'électricité qu'il consomme émet plus de CO₂ que le combustible qu'elle remplace.

### La chaleur à basse température

L'industrie manufacturière légère, l'agroalimentaire et le tabac, et la pâte et le papier ont émis 9,7 %, 1,9 % et 1,1 % du CO₂ direct de l'industrie en 2016 (GIEC, AR6, groupe III, chapitre 11, section 11.4.1.4). L'essentiel de leur combustible est brûlé pour la chaleur et le séchage (même section). Environ 75 % de la chaleur qu'utilisent ces industries est sous 200 °C (AIE 2025, *Can low-temperature heat in factories be electrified competitively?*). Les pompes à chaleur du marché fournissent 100 à 150 °C, et jusqu'à 280 °C est faisable (GIEC, même section). Ensemble, ces trois industries émettent 12,7 % du CO₂ de l'industrie. La chaleur sous 200 °C représente donc 12,7 % × 75 % = 9,5 % du CO₂ de l'industrie, soit 29,7 % du reste.

À adoption complète, des pompes à chaleur fournissent toute cette chaleur. Elles consomment la même électricité par kg évité que dans les bâtiments : 1,49 kWh/kg (0,80–1,88, voir *Chauffage propre*). Le commentaire de l'AIE retient un coefficient de performance de 3,5 pour l'industrie. Cette valeur est dans la plage de 2,5 à 4 que couvre la fourchette ci-dessus. Sur le réseau actuel, les pompes à chaleur économisent 29 % du CO₂ de cette chaleur.

### Le reliquat

Les 70,3 % restants sont la chaleur au-dessus de 200 °C, le CO₂ de procédés comme les anodes de carbone de l'aluminium, la chaux et le verre, et le carburant des engins. À adoption complète, le levier en retire 90 % (78–99 %). Les trois chiffres viennent de Madeddu et al. (2020) :

- Médiane, 90 % : les industries les moins intensives en CO₂, comme le papier, le bois et le textile, émettent 40 % du CO₂ industriel de l'UE. Des technologies établies peuvent les électrifier presque entièrement. Cela réduit le CO₂ industriel de 36 %, soit 90 % de leur propre CO₂.
- Bas de la fourchette, 78 % : la part de l'énergie industrielle de l'UE que des technologies établies peuvent électrifier.
- Haut de la fourchette, 99 % : la part de la chaleur industrielle électrifiable avec des technologies encore en développement.

L'électricité ne peut pas retirer le CO₂ de procédé (Madeddu et al. 2020). La réduction de 90 % s'applique quand même au CO₂ de procédé, ce qui la surestime un peu.

La figure 2.21 de la *Net Zero Roadmap* de l'AIE (mise à jour 2023, chapitre 2, *Industry*, p. 87) montre l'énergie qu'utilise en 2050, dans le scénario Net Zero, l'*Other industry* : l'industrie légère et l'industrie non spécifiée. Dans ce scénario, l'hydrogène et la bioénergie fournissent la chaleur à haute température (même section, p. 88). Le graphique ne donne pas de chiffres. Ils sont lus sur ses barres, à environ 0,2 EJ près. Cela fait 35,7 EJ d'électricité, 1,3 EJ d'hydrogène, 10,2 EJ de bioénergie solide moderne et 6,7 EJ d'autres renouvelables, soit 53,9 EJ d'énergie bas carbone en tout. Les 0,2 EJ de chaleur et 0,4 EJ de pétrole de l'*Other industry* sont laissés de côté.

Cette électricité alimente aussi les pompes à chaleur qui fournissent la chaleur sous 200 °C, que ce levier compte déjà. Elles sont retirées du mélange en quatre étapes :

1. La chaleur sous 200 °C représente 29,7 % du combustible que brûle le reste de l'industrie (voir *La chaleur à basse température*).
2. Une pompe à chaleur de COP saisonnier 3 qui remplace une chaudière à 90 % consomme 0,90 / 3 = 0,30 kWh d'électricité par kWh de combustible, comme dans *Chauffage propre*.
3. L'électricité, l'hydrogène et la bioénergie remplacent les 70,3 % restants du combustible kWh pour kWh. Les pompes à chaleur utilisent donc 0,297 × 0,30 / (0,297 × 0,30 + 0,703) = 11,3 % des 53,9 EJ, soit 6,1 EJ.
4. Sans les pompes à chaleur, l'énergie du reliquat est de 47,8 EJ : 62,0 % d'électricité, 2,7 % d'hydrogène, 21,3 % de bioénergie et 14,0 % d'autres renouvelables.

L'électricité consomme 3,92 kWh par kg évité. Madeddu et al. trouvent qu'électrifier avec des technologies établies ne réduit le CO₂ que sur un réseau sous 255 g par kWh. Chaque kg évité demande donc 1 / 0,255 = 3,92 kWh. L'hydrogène est produit par électrolyse sur le réseau. Dans le scénario Net Zero, 15 000 TWh d'électricité produisent 80 % des 420 Mt d'hydrogène de 2050 (même rapport, chapitre 2, p. 78). Cela fait 44,6 kWh par kg d'hydrogène, soit 1,34 kWh d'électricité par kWh d'hydrogène (33,3 kWh par kg). Brûlé à la place du gaz, l'hydrogène consomme 1,34 / 0,202 = 6,64 kWh par kg de CO₂ évité. La bioénergie et les autres renouvelables ne consomment pas d'électricité du réseau. Par kg évité, le reliquat consomme :

- Médiane : 2,61 kWh/kg, 62,0 % × 3,92 + 2,7 % × 6,64.
- Bas de la fourchette : 1,65 kWh/kg, si le combustible remplacé est du charbon brûlé avec un rendement de 85 % : 2,50 kWh/kg pour l'électricité et 3,93 pour l'hydrogène. Le facteur du charbon est celui du GIEC, 94,6 t de CO₂ par TJ pour le charbon bitumineux. Cela fait 0,341 kg de CO₂ par kWh de charbon.
- Haut de la fourchette : 2,94 kWh/kg, si le combustible remplacé est du gaz brûlé avec un rendement de 90 % : 4,46 kWh/kg pour l'électricité et 6,64 pour l'hydrogène.

Ce mélange est celui de toute l'*Other industry* en 2050, et il s'applique au reliquat chaque année. Le CO₂ de la bioénergie brûlée est biogénique et compté nul, et les terres qu'elle occupe ne sont pas comptées.

Sur le réseau actuel, le reliquat ajoute du CO₂ : son économie nette est de 90 % × (1 − 2,61 × 0,48) = −23 % de son CO₂ direct. Il n'économise du CO₂ que sur un réseau sous 0,38 kg par kWh. Le réseau de SSP2-4.5 émet 0,42 kg par kWh en 2030, 0,32 en 2040 et 0,27 en 2050. Celui de SSP3-7.0 reste autour de 0,5 kg par kWh et monte à 0,55 en 2100.

### La formule

`industryRest` dans `industry.json` contient le reste : `share` (32,0 %), `lowHeat` (29,7 %), `cut` et `kwhPerKgCo2` du reliquat. Le CO₂ qu'économisent les autres industries est le CO₂ de l'industrie × part × (lowHeat × (1 − `heatPumpKwhPerKgCo2` × l'intensité du réseau) + (1 − lowHeat) × réduction × (1 − kWh par kg × l'intensité du réseau)).

## N₂O des acides nitrique et adipique

Le troisième levier réduit un gaz qu'aucun combustible n'émet. La fabrication de l'acide nitrique et de l'acide adipique rejette du protoxyde d'azote (N₂O) comme sous-produit. L'acide nitrique sert surtout à faire des engrais azotés, et l'acide adipique du nylon. CEDS en compte 0,667 million de tonnes en 2022 : 0,397 de l'acide adipique (`2B3_Chemicals-Adipic-acid`) et 0,270 de l'acide nitrique (`2B2_Chemicals-Nitric-acid`). La Chine en émet 69 %, surtout par l'acide adipique. Les États-Unis en émettent 8 %, Singapour 5 %, l'Égypte 3 % et l'Inde 2 %. Ailleurs, beaucoup d'usines réduisent déjà leur N₂O. Les chiffres de CEDS sont les émissions qui restent après cette réduction.

Après 2022, les deux suivent le N₂O des combustibles fossiles et de l'industrie du scénario (RCMIP v5.1.0, *MAGICC Fossil and Industrial*), rapporté à 2023. Les fuites de méthane suivent de la même façon le méthane de l'énergie du scénario. Les scénarios ne donnent pas de trajectoire propre à ces deux acides. Émissions en millions de tonnes de N₂O par an (2023 / 2050 / 2100) :

| | SSP1-2.6 | SSP2-4.5 | SSP3-7.0 |
| --- | --- | --- | --- |
| Acides adipique et nitrique | 0,667 / 0,536 / 0,564 | 0,667 / 0,724 / 0,502 | 0,667 / 0,852 / 1,126 |

Ce N₂O fait partie du N₂O de chaque scénario, donc le réchauffement du scénario le compte déjà. Le levier en retire une part. À 100 %, chaque usine détruit son N₂O :

- **Acide adipique** : 95,5 % de son N₂O disparaît. La destruction thermique brûle les gaz de procédé, ce qui transforme 98,5 % de leur N₂O en azote. Le GIEC suppose qu'elle fonctionne 97 % du temps (Lignes directrices 2006, volume 3, tableau 3.4 : 98,5 % × 97 %). La destruction catalytique en retire moins : 92,5 % du N₂O, en fonctionnant 89 % du temps.
- **Acide nitrique** : 72,2 % de son N₂O disparaît. Une usine à haute pression émet 9 kg de N₂O par tonne d'acide, contre 2,5 kg pour une usine qui réduit son N₂O (Refinement 2019 des Lignes directrices 2006, volume 3, tableau 3.3). Cette réduction se fait avec des catalyseurs dans le brûleur, et avec des catalyseurs ou des unités de réduction sur les gaz de queue. Les estimations de l'EPA américaine sont plus hautes, 80 à 95 % pour ces mesures (*Global Mitigation of Non-CO₂ Greenhouse Gases: 2010–2030*, 2013, chapitre IV.1). Planetshift retient les facteurs d'inventaire du GIEC, parce qu'ils donnent ce qu'émettent en moyenne les usines équipées.

À 100 %, le levier retire 86 % du N₂O qu'émettent aujourd'hui les deux acides. Il ne consomme pas d'électricité. Le gaz que brûle la destruction thermique n'est pas compté. Les données sont dans `acidn2o.json`. Le code du pipeline est `pipeline/planetshift_pipeline/acid_n2o.py`, et celui du levier `app/src/levers/industry/acidN2o.ts`.

## Méthane et pollution de l'air

Brûler des combustibles fossiles émet aussi du méthane et des polluants de l'air. CEDS donne ce qui accompagnait chaque kilogramme de CO₂ en 2022 :

- **Combustibles fossiles des bâtiments** : 5,6 g de méthane, surtout des fuites pendant la production du gaz qu'ils brûlent, 1,1 g de SO₂, 0,10 g de carbone noir, 0,12 g de carbone organique et 1,0 g de NOx. Le bois et la bouse brûlés pour cuisiner produisent une grande part de la suie des bâtiments. Ils sont laissés de côté, car aucun levier ne les remplace.
- **Usines d'acier et de ciment** : 2,1 g de méthane, 1,4 g de SO₂ et 1,4 g de NOx. Le méthane est plus bas que dans les autres secteurs, parce que leur CO₂ de procédé vient du calcaire, pas d'un combustible brûlé.
- **Électricité** : 4,1 g de méthane, 2,3 g de SO₂ et 1,5 g de NOx par kg de CO₂ du réseau. Ces valeurs baissent à mesure que l'électricité renouvelable rend le réseau plus propre.

Chaque levier réduit les co-émissions de son secteur au même rythme que le CO₂ qu'il retire. L'électricité qu'il consomme ajoute les co-émissions du secteur électrique. La méthode, le forçage par kg et leur évolution dans le temps sont sur la page [Énergie et transport](#method-sectors).

## Dans l'application

Le volet **Bâtiments et industrie** de la section Leviers compte cinq curseurs. Chacun règle la part adoptée. Comme pour tous les leviers, cette part monte de l'année en cours jusqu'à l'année réglée par *Tous les leviers en place en* (`app/src/levers/industry/model.ts`).

Dans la répartition par levier du résumé, tout l'effet de ces leviers compte sous *Bâtiments et industrie*. Cela comprend l'économie supplémentaire qu'apporte l'électricité renouvelable à ces leviers quand les deux sont activés. L'électricité renouvelable seule est comptée sous *Énergie et transport*. Les émissions agricoles, la carte et la bande de l'agriculture du graphique Causes du réchauffement ne changent pas.

### Le calcul de chaque année

Chaque année $y$, chaque adoption $a$ a déjà suivi sa montée, et $g$ est l'intensité du réseau dans le scénario choisi. Le réseau sur lequel puisent ces leviers est $g' = g\,(1 - a_{\text{re}})$, où $a_{\text{re}}$ est le levier « Électricité renouvelable » du volet [Énergie et transport](#method-sectors) :

- Bâtiments efficaces (`eb`) économisent $s \times \text{CO}_2\text{ des bâtiments} + s \times e \times \text{CO}_2\text{ de l'électricité} \times (1 - a_{\text{re}})$, avec $s = a \times p$, $p$ = `potential` (0,42) et $e$ = `electricityShare` (0,5).
- Chauffage propre (`ch`) économise $a \times (1 - s) \times \text{CO}_2\text{ des bâtiments} \times (1 - k\,g')$, avec $k$ = `heatPumpKwhPerKgCo2`.
- Industrie propre (`ci`) économise $a \times \text{CO}_2\text{ de l'industrie} \times \sum_{i} \text{part}_i \times \text{réduction}_i \times (1 - k_i\,g')$ sur $i$ dans l'acier, le ciment et la chimie, avec $k_i$ = `kwhPerKgCo2`.
- Autres industries (`oi`) économise $a \times \text{CO}_2\text{ de l'industrie} \times s \times \left(h\,(1 - k\,g') + (1 - h) \times \text{réduction} \times (1 - k_r\,g')\right)$, avec $s$ la part du reste, $h$ sa chaleur à basse température, $k$ = `heatPumpKwhPerKgCo2` et $k_r$ le `kwhPerKgCo2` du reliquat.
- N₂O des acides nitrique et adipique (`an`) économise $a \times (0{,}955\,N_{\text{adipique}}(y) + 0{,}722\,N_{\text{nitrique}}(y))$ de N₂O, avec $N$ le N₂O de chaque acide dans le scénario (`abated` et `emissions` dans `acidn2o.json`). Il n'a pas de fourchette propre.

Les variations de CO₂ vont à FaIR, que lance l'application (voir la [page sur la température](#method-climate)). Ce qui les accompagne est traité comme pour les transports :

- le CO₂ de la production du combustible (pour l'acier, celui de ses fours à coke et de ses mines de charbon), le méthane et le N₂O, sous *combustibles fossiles et industrie* ;
- la pollution de l'air, monoxyde de carbone et composés organiques volatils compris, sous sa propre cause.

La fourchette probable est la fourchette de 5 à 95 % des membres de FaIR. S'y ajoute, par les réponses aux impulsions, ce que changent les bornes de chaque réduction et de chaque consommation d'électricité : l'AGTP à 95 % avec le haut de chaque réduction et le bas de chaque consommation d'électricité, l'AGTP à 5 % avec les extrémités opposées.

## Résultats

Le tableau donne le réchauffement évité en °C : la médiane, puis la fourchette probable entre parenthèses. Chaque levier est à 100 % de 2026 à 2035, sur les données réelles et SSP2-4.5 avec les options par défaut. Les chiffres comptent le CO₂ de l'approvisionnement, le méthane, le N₂O et la pollution de l'air qui accompagnent le combustible. Chaque case donne ensuite le chiffre du CO₂ seul.

| Leviers | 2050 | 2100 |
| --- | --- | --- |
| Chauffage propre | 0,012 (0,001–0,035) ; CO₂ seul 0,007 | 0,059 (0,036–0,109) ; CO₂ seul 0,042 |
| Industrie propre | 0,016 (−0,005 à 0,070) ; CO₂ seul 0,028 | 0,105 (0,052–0,225) ; CO₂ seul 0,104 |
| Électricité renouvelable seule | 0,093 (0,051–0,187) ; CO₂ seul 0,090 | 0,277 (0,163–0,460) ; CO₂ seul 0,228 |
| Chauffage propre avec électricité renouvelable | 0,113 (0,062–0,224) ; CO₂ seul 0,104 | 0,356 (0,215–0,585) ; CO₂ seul 0,286 |
| Industrie propre avec électricité renouvelable | 0,122 (0,066–0,260) ; CO₂ seul 0,130 | 0,412 (0,247–0,703) ; CO₂ seul 0,357 |
| Bâtiments efficaces | 0,028 (0,017–0,054) ; CO₂ seul 0,025 | 0,092 (0,060–0,147) ; CO₂ seul 0,074 |
| Bâtiments efficaces avec chauffage propre | 0,036 (0,020–0,072) ; CO₂ seul 0,030 | 0,127 (0,081–0,210) ; CO₂ seul 0,099 |
| Bâtiments efficaces avec électricité renouvelable | 0,104 (0,058–0,206) ; CO₂ seul 0,098 | 0,313 (0,187–0,516) ; CO₂ seul 0,255 |
| Bâtiments efficaces avec chauffage propre et électricité renouvelable | 0,116 (0,064–0,229) ; CO₂ seul 0,107 | 0,359 (0,217–0,589) ; CO₂ seul 0,289 |
| Autres industries | −0,001 (−0,010 à 0,032) ; CO₂ seul 0,005 | 0,035 (0,015–0,092) ; CO₂ seul 0,037 |
| Autres industries avec électricité renouvelable | 0,107 (0,058–0,224) ; CO₂ seul 0,110 | 0,347 (0,203–0,587) ; CO₂ seul 0,295 |

Le chauffage propre gagne aux co-émissions dès le départ. Le gaz qu'il ne brûle plus aurait laissé fuir du méthane, et brûler du gaz émet peu de SO₂.

L'industrie propre perd plus d'un tiers de son effet de 2050 aux co-émissions. Le SO₂ de leurs usines refroidit le climat, donc le supprimer réchauffe. Les filières hydrogène consomment aussi beaucoup d'électricité du réseau, dont elles ajoutent le CO₂ et le méthane. En 2100, son effet avec les co-émissions égale à peu près celui de son seul CO₂. Le CO₂ des fours à coke et le CO qu'émettent les fours sont comptés avec le charbon qui n'est plus brûlé, et ils compensent cette perte.

Les autres industries réchauffent un peu, seules, au début. Électrifier la chaleur des usines sur un réseau qui brûle encore des combustibles fossiles ajoute le CO₂ et le méthane du réseau. Il retire aussi le SO₂ des usines, qui a un effet refroidissant. Sur SSP2-4.5, elles ajoutent 0,001 °C en 2050, alors qu'elles évitent 0,005 °C en ne comptant que le CO₂. En 2100, quand le réseau du scénario n'émet plus de CO₂, elles évitent 0,035 °C. Sur SSP1-2.6, elles évitent 0,001 °C en 2050 et 0,016 °C en 2100. Sur SSP3-7.0, dont le réseau reste au-dessus de 0,5 kg par kWh, elles ajoutent 0,006 °C en 2050 et 0,034 °C en 2100. Avec l'électricité renouvelable, le levier évite du réchauffement dès le départ.

Avec l'électricité renouvelable en entier, le chauffage propre y ajoute 0,019 °C en 2050 et 0,079 °C en 2100. L'industrie propre y ajoute 0,028 et 0,135 °C, et les autres industries 0,014 et 0,070 °C (0,008 et 0,023 sur SSP1-2.6, 0,010 et 0,062 sur SSP3-7.0). Sur un réseau propre, chaque levier économise plus que lorsqu'il agit seul.

Les effets sont petits en 2050, pour deux raisons. Le CO₂ évité s'accumule lentement. Et sur le réseau actuel, l'électricité que consomment les procédés propres annule une grande partie de ce qu'ils économisent.

Sous SSP2-4.5, les bâtiments efficaces évitent plus que le chauffage propre, car l'essentiel de ce qu'ils économisent est de l'électricité. Sous SSP1-2.6, ils évitent 0,028 °C en 2050 et 0,050 °C en 2100. Sous SSP3-7.0, ils évitent 0,029 °C en 2050 et 0,166 °C en 2100, car le réseau y reste plus carboné et chaque kWh économisé évite plus de CO₂. Avec le chauffage propre et l'électricité renouvelable en entier, les bâtiments efficaces n'ajoutent que 0,003 °C, en 2050 comme en 2100. Après les pompes à chaleur et un réseau propre, il reste peu d'énergie fossile à économiser.

Adopté en entier, le levier du N₂O des acides nitrique et adipique évite 0,0019 °C (0,0012–0,0026) en 2050 et 0,0056 °C (0,0033–0,0086) en 2100 avec SSP2-4.5, 0,0015 et 0,0051 °C avec SSP1-2.6, et 0,0020 et 0,0071 °C avec SSP3-7.0. Une fois en place, il évite environ 0,6 million de tonnes de N₂O par an. Le N₂O reste dans l'air environ un siècle, donc le réchauffement qu'il évite continue de croître jusqu'en 2100. Adopté avec l'industrie propre, il ajoute à peu près ce qu'il évite seul, car les deux ne se recoupent pas.

## Autres industries

Certaines industries n'ont pas de levier à elles. Soit les scénarios ne leur donnent pas de trajectoire et il n'existe pas d'année de base ouverte d'où partir, soit leurs émissions sont surtout de l'électricité, que le levier « Électricité renouvelable » couvre déjà. Leur CO₂ direct est quand même réduit, comme partie du reste de l'industrie que réduit « Autres industries » :

- **L'aluminium** : 1,11 à 1,12 milliard de tonnes de CO₂e en 2022–2023, électricité comprise (JRC, fiche *Aluminium*, d'après l'International Aluminium Institute). L'essentiel est l'électricité des fonderies, que l'électricité renouvelable atteint déjà : un levier propre la compterait deux fois. Son CO₂ direct, celui de la chaleur des raffineries d'alumine et des anodes de carbone des fonderies, est dans le reste de l'industrie.
- **Les plastiques** : 1,8 milliard de tonnes de CO₂e sur leur cycle de vie en 2019 (OCDE, *Global Plastics Outlook*, 2022), réparties entre la chimie, l'électricité et les déchets. Les scénarios ne leur donnent pas de trajectoire, et il n'existe pas d'année de base ouverte pour eux ; leur fabrication est dans la part de la chimie.
- **Le textile et l'habillement** : 0,944 milliard de tonnes de CO₂e en 2023, dont 55 % pour la production des matières (Apparel Impact Institute, *Taking Stock* 2025). L'essentiel est l'électricité et la chaleur des filatures et des usines d'Asie. Les scénarios ne leur donnent pas de trajectoire, et il n'existe pas d'année de base ouverte pour eux. La chaleur des filatures est dans le reste de l'industrie.
- **La construction** : ses émissions intrinsèques sont surtout celles de l'acier et du ciment, que l'industrie propre couvre déjà.

## Jusqu'où et à quel rythme

Le modèle peut pousser chaque levier jusqu'à 100 %, son maximum technique. Le tableau donne la part de ce maximum que les sources jugent plausible et l'année où elle pourrait être atteinte. Il donne aussi le coût par tonne de CO₂e évitée, dans les tranches de coût du GT3 de l'AR6 du GIEC. Un chiffre en italique est déduit d'une source plutôt que donné par elle. Un chiffre provisoire n'a pas encore de source. Une limite physique vient du renouvellement des équipements ou du rythme de construction. La limite d'un changement de comportement peut être dépassée, à un coût qui monte vite. [Leviers](#method-levers) explique comment lire ces chiffres.

| Levier | Part plausible des 100 % | Atteinte en | Coût par tonne de CO₂e | Limite |
| --- | --- | --- | --- | --- |
| Bâtiments efficaces | 80 % | 2050 | *20 à 50 USD* | physique |
| Chauffage propre | *70 %* | *2050* | *50 à 100 USD* | physique |
| Industrie propre | 90 % | 2050 | 50 à 100 USD | physique |
| Autres industries | *80 %* | *2050* | 20 à 50 USD | physique |
| N₂O des acides nitrique et adipique | *100 %* | *2030* | 0 à 20 USD | physique |

Sources du tableau : [GIEC AR6 GT3, chapitre 12, tableaux 12.3 et 12.6](https://www.ipcc.ch/report/ar6/wg3/downloads/report/IPCC_AR6_WGIII_Chapter12.pdf) ; [AIE, Net Zero Roadmap, mise à jour 2023](https://iea.blob.core.windows.net/assets/9a698da4-4002-4e53-8ef3-631d8971bf84/NetZeroRoadmap_AGlobalPathwaytoKeepthe1.5CGoalinReach-2023Update.pdf).

## Hypothèses

- Le CO₂ direct des bâtiments suit la forme de son scénario, ramené aux 2,68 milliards de tonnes de CEDS en 2022. Celui de l'industrie suit la forme de son scénario, ramené aux 9,0 milliards de tonnes de l'AIE en 2023.
- L'acier, le ciment et la chimie (sans l'ammoniac) représentent 28,9 %, 28,7 % et 5,7 % du CO₂ direct de l'industrie, chaque année et dans chaque scénario.
- Une pompe à chaleur demande 1,49 kWh par kg de CO₂ de chaudière évité, chaque année. Pompes à chaleur et chaudières ne deviennent pas plus efficaces avec le temps.
- L'acier, le ciment et la chimie propres réduisent de 90 %, 90 % et 80 % leur CO₂ direct à adoption complète. Ils consomment 1,5, 0,20 et 1,9 kWh d'électricité par kg évité, sur le réseau qui reste après l'électricité renouvelable.
- L'efficacité réduit de 42 % le combustible des bâtiments et leur électricité à adoption complète, chaque année et dans chaque scénario. Les bâtiments consomment la moitié de l'électricité, donc le CO₂ du réseau baisse de 21 %. L'étape d'efficacité du GIEC comprend peut-être déjà des pompes à chaleur. Le chauffage propre n'agit que sur le combustible qui reste après l'efficacité. Aucune tonne n'est donc comptée deux fois.
- Le reste de l'industrie sans l'ammoniac représente 32,0 % du CO₂ direct de l'industrie, et la chaleur sous 200 °C 29,7 % de ce reste, chaque année et dans chaque scénario. « Autres industries » confie toute cette chaleur à des pompes à chaleur, qui consomment 1,49 kWh par kg évité. Le levier retire 90 % du reliquat avec le mélange de 2050 de l'AIE pour l'*Other industry*, moins ses pompes à chaleur : 62,0 % d'électricité à 3,92 kWh par kg évité, 2,7 % d'hydrogène électrolytique à 6,64 kWh par kg et 35,3 % de bioénergie et d'autres renouvelables. En moyenne, cela fait 2,61 kWh par kg.
- La fabrication des pompes à chaleur des bâtiments ajoute 0,024 kg de CO₂e de l'industrie par kg de CO₂ de chaudière évité, fuites de fluide frigorigène comprises. La fabrication des équipements de l'industrie propre et des autres industries n'est pas comptée.
- Le N₂O des acides nitrique et adipique est celui de CEDS pour 2022. Après 2023, il suit le N₂O des combustibles fossiles et de l'industrie du scénario. À adoption complète, 95,5 % de celui de l'acide adipique et 72,2 % de celui de l'acide nitrique disparaissent, dans tous les pays, années et scénarios. Utiliser moins d'engrais dans les fermes ne réduit pas la quantité d'acide nitrique produite.
- Ce qui accompagne le combustible des bâtiments et de l'industrie (le CO₂ de sa production, le méthane, le N₂O et la pollution de l'air) suit les rapports de CEDS en 2022 par kg de leur CO₂ fossile, CO₂ de procédé compris pour l'industrie ; les usines chimiques prennent les rapports de l'industrie, que CEDS tire des usines de fer, d'acier, de ciment et de chaux. Ces rapports évoluent avec les facteurs d'émission du scénario. L'électricité consommée ajoute les co-émissions du réseau (voir [Énergie et transport](#method-sectors)).

## Sources

- Protocole RCMIP v5.1.0, émissions des SSP par secteur : [doi:10.5281/zenodo.4589756](https://doi.org/10.5281/zenodo.4589756). Licence : CC BY-SA 4.0.
- Community Emissions Data System (CEDS), v_2024_07_08 : [doi:10.5281/zenodo.12803197](https://doi.org/10.5281/zenodo.12803197). Licence : CC BY 4.0.
- Andrew, R. M. Global CO₂ emissions from cement production, la série du Global Carbon Budget, version 260830 : [doi:10.5281/zenodo.22178444](https://doi.org/10.5281/zenodo.22178444) ; méthode dans Andrew (2019), Earth System Science Data 11, 1675–1710. Licence : CC BY 4.0.
- AIE (2023). Tracking Clean Energy Progress 2023 : bâtiments, industrie, sidérurgie, ciment, chimie, [iea.org/reports/tracking-clean-energy-progress-2023](https://www.iea.org/reports/tracking-clean-energy-progress-2023). Licence : CC BY 4.0.
- AIE (2023). Net Zero Roadmap : Primary chemicals, [iea.org/reports/primary-chemicals](https://www.iea.org/reports/primary-chemicals). Licence : CC BY 4.0.
- Kätelhön, A., Meys, R., Deutz, S., Suh, S. et Bardow, A. (2019). Climate change mitigation potential of carbon capture and utilization in the chemical industry. PNAS 116, 11187–11194, [doi:10.1073/pnas.1821029116](https://doi.org/10.1073/pnas.1821029116).
- PNUE (2026). Global Status Report for Buildings and Construction 2025–2026, Paris, ISBN 978-92-807-4283-1 : 273 milliards de m² de surface de plancher en 2024 (p. 28).
- Apparel Impact Institute (2025). Taking Stock of Progress Against the Roadmap to Net Zero.
- JRC (2026). Fiche Aluminium (JRC144120), [publications.jrc.ec.europa.eu](https://publications.jrc.ec.europa.eu/repository/handle/JRC144120).
- GIEC (2022). Climate Change 2022: Mitigation of Climate Change, groupe de travail III, chapitre 9, Buildings, section 9.6.2 et figure 9.16, [ipcc.ch/report/ar6/wg3/chapter/chapter-9](https://www.ipcc.ch/report/ar6/wg3/chapter/chapter-9/).
- AIE (2026). Special Report on Buildings Efficiency, résumé exécutif, [iea.org/reports/special-report-on-buildings-efficiency](https://www.iea.org/reports/special-report-on-buildings-efficiency). Licence : CC BY 4.0.
- AIE (2023). Net Zero Roadmap: A Global Pathway to Keep the 1.5 °C Goal in Reach, mise à jour 2023, chapitre 2, *Industry*, [iea.org/reports/net-zero-roadmap-a-global-pathway-to-keep-the-15-0c-goal-in-reach](https://www.iea.org/reports/net-zero-roadmap-a-global-pathway-to-keep-the-15-0c-goal-in-reach). Licence : CC BY 4.0.
- AIE (2025). Can low-temperature heat in factories be electrified competitively?, commentaire, [iea.org/commentaries/can-low-temperature-heat-in-factories-be-electrified-competitively](https://www.iea.org/commentaries/can-low-temperature-heat-in-factories-be-electrified-competitively). Licence : CC BY 4.0.
- GIEC (2022). Climate Change 2022: Mitigation of Climate Change, groupe de travail III, chapitre 11 : Industry, section 11.4.1.4, [ipcc.ch/report/ar6/wg3/chapter/chapter-11](https://www.ipcc.ch/report/ar6/wg3/chapter/chapter-11/).
- Madeddu, S., Ueckerdt, F., Pehl, M., Peterseim, J., Lord, M., Kumar, K. A., Krüger, C. et Luderer, G. (2020). The CO₂ reduction potential for the European industry via direct electrification of heat supply (power-to-heat). Environmental Research Letters 15, 124004, [doi:10.1088/1748-9326/abbd02](https://doi.org/10.1088/1748-9326/abbd02). Licence : CC BY 4.0.
- Mitsubishi Electric (2024). Embodied Carbon in the Built Environment: An Overview, p. 33, pompes à chaleur résidentielles, calculs CIBSE TM65 de niveau intermédiaire, [les.mitsubishielectric.co.uk](https://les.mitsubishielectric.co.uk).
- Sevindik, S., Spataru, C., Domenech Aparisi, T. et Bleischwitz, R. (2021). A comparative environmental assessment of heat pumps and gas boilers towards a circular economy in the UK. Energies 14, 3027, section 2.2.1, [doi:10.3390/en14113027](https://doi.org/10.3390/en14113027). Licence : CC BY 4.0.
- AIE (2022). The Future of Heat Pumps, [iea.org/reports/the-future-of-heat-pumps](https://www.iea.org/reports/the-future-of-heat-pumps). Licence : CC BY 4.0.
- AIE (2020). Iron and Steel Technology Roadmap, [iea.org/reports/iron-and-steel-technology-roadmap](https://www.iea.org/reports/iron-and-steel-technology-roadmap) : CO₂ direct par tonne des principales filières (tableau p. 42), scénario de développement durable (p. 54), réduction par fusion avec captage et réduction à l'hydrogène (p. 92–93).
- GIEC (2006). Lignes directrices pour les inventaires nationaux de gaz à effet de serre, volume 2, chapitre 1, tableau 1.4 : facteurs d'émission de CO₂ par défaut pour la combustion, gaz naturel, gazole et fioul, et autre charbon bitumineux.
- GIEC (2006). Lignes directrices pour les inventaires nationaux de gaz à effet de serre, volume 3, chapitre 3, tableau 3.4 : facteurs par défaut de la production d'acide adipique, [ipcc-nggip.iges.or.jp](https://www.ipcc-nggip.iges.or.jp/public/2006gl/vol3.html).
- GIEC (2019). 2019 Refinement to the 2006 IPCC Guidelines for National Greenhouse Gas Inventories, volume 3, chapitre 3, tableau 3.3 : facteurs par défaut de la production d'acide nitrique, [ipcc-nggip.iges.or.jp](https://www.ipcc-nggip.iges.or.jp/public/2019rf/vol3.html).
- US EPA (2013). Global Mitigation of Non-CO₂ Greenhouse Gases: 2010–2030, chapitre IV.1, production d'acide nitrique et d'acide adipique, [epa.gov](https://www.epa.gov/sites/default/files/2016-06/documents/mac_report_2013-iv_industrial.pdf). Œuvre du gouvernement américain, dans le domaine public.
- Vogl, V., Åhman, M. et Nilsson, L. J. (2018). Assessment of hydrogen direct reduction for fossil-free steelmaking. Journal of Cleaner Production 203, 736–745, [doi:10.1016/j.jclepro.2018.08.279](https://doi.org/10.1016/j.jclepro.2018.08.279).
- Voldsund, M., Gardarsdottir, S. O., De Lena, E. et al. (2019). Comparison of technologies for CO₂ capture from cement production, part 1: technical evaluation. Energies 12, 559, tableaux 14 et 15, [doi:10.3390/en12030559](https://doi.org/10.3390/en12030559). Licence : CC BY 4.0.
- worldsteel. Indicateurs de durabilité (CO₂ par tonne d'acier, électricité comprise).
