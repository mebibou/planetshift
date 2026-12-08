# Leviers

Chaque levier est la part adoptée d'un changement, de 0 à 100 %, atteinte en entier l'année choisie en haut du panneau. Les leviers se chevauchent : ensemble, ils évitent un peu moins de réchauffement que la somme de ce que chacun évite seul. Le résumé partage ce chevauchement à parts égales entre eux.

## Ce qu'est un levier

Chaque moyen de limiter le réchauffement que propose Planetshift est un levier, et aucun n'est privilégié. Les leviers couvrent l'énergie et le transport, les bâtiments et l'industrie, ce que mangent les gens, les pratiques agricoles, moins de nourriture gaspillée, la fin du défrichement des forêts, le remouillage de la tourbe drainée, le carbone stocké dans les terres agricoles et le captage direct dans l'air.

Chaque levier est un curseur de 0 à 100 %, qui fixe la part adoptée. Le curseur principal de l'alimentation est la part des aliments d'origine animale remplacés par des végétaux. Chaque levier se met en place progressivement à partir d'aujourd'hui et est entièrement en place l'année choisie en haut du panneau, *Tous les leviers en place en*. Le captage direct dans l'air fait exception : il suit un calendrier propre, car ses usines mettent des décennies à se construire (voir [Captage direct dans l'air](#method-dac)).

## Comment le panneau les regroupe

La section **Leviers** d'Explorer range les leviers sous la cause du réchauffement sur laquelle chacun agit surtout (voir [Causes du réchauffement climatique](#method-link)). Chaque cause a aussi sa propre page. Elle montre le réchauffement qu'éviterait à lui seul chacun de ses leviers. Dans le panneau, le nom d'une cause renvoie à sa page.

- [combustibles fossiles et industrie](#levers-fossil-fuels) : énergie et transport, bâtiments et industrie, fuites de méthane ;
- [agriculture](#levers-farming) : alimentation, pratiques agricoles, gaspillage alimentaire ;
- [usage des terres](#levers-land-use) : déforestation, carbone dans les terres agricoles ;
- [déchets](#levers-waste) : décharges et eaux usées ;
- [autres émissions humaines](#levers-other-emissions) : la réduction des HFC, le captage direct dans l'air.

Les causes sont classées selon le réchauffement que chacune cause à l'horizon du graphique dans le scénario choisi, si bien que les combustibles fossiles viennent en premier. Au sein d'une cause, les groupes sont classés selon le réchauffement que chacun éviterait seul et en entier : c'est le chiffre affiché à côté. Cet ordre est recalculé quand on change une option ou l'horizon, ou quand les données changent. Il n'est jamais recalculé pendant qu'on déplace un curseur, pour que les groupes restent en place pendant le glissement.

Chaque groupe est un volet, fermé à l'ouverture de la page. Il a un bouton qui met tous ses leviers à 100 % et un autre qui les remet à zéro.

### Un groupe peut agir sur plus d'une cause

L'alimentation change les émissions agricoles, qui comptent dans l'agriculture. Elle change aussi le défrichement lié à ce qui est produit et les terres qu'elle libère : elle agit donc sur la déforestation et la repousse, qui comptent dans l'usage des terres. Moins de gaspillage fait de même.

Le réchauffement évité d'un tel groupe est réparti entre les causes selon le gaz et sa source :

- le méthane, le protoxyde d'azote et le CO₂ des fermes comptent dans l'agriculture ;
- le CO₂ du défrichement, le CO₂ et le N₂O de la tourbe drainée, le méthane de la tourbe remouillée, la repousse et le carbone stocké dans les terres agricoles comptent dans l'usage des terres ;
- le CO₂ fossile et le forçage de l'aviation hors CO₂ comptent dans les combustibles fossiles et l'industrie. Le forçage est la variation de l'énergie que la Terre retient, qui la réchauffe (voir [Des émissions à la température](#method-climate)).

Après aujourd'hui, le graphique Causes du réchauffement retire la part de chaque cause de la bande de cette cause. Le résumé liste les parts sous les mêmes causes, avec les mêmes noms et les mêmes couleurs.

## Les groupes de leviers

**Pratiques agricoles** (voir [Pratiques agricoles](#method-practices)). Six pratiques réduisent chacune une partie d'une ou plusieurs sources des émissions d'un produit :

- les additifs alimentaires et la sélection agissent sur le méthane entérique des bovins, le méthane que les bovins rejettent en digérant ;
- la gestion des effluents agit sur le méthane et le protoxyde d'azote du fumier stocké ;
- les rizières drainées agissent sur le méthane du riz ;
- « moins d'azote, mieux employé », inhibiteurs compris, agit sur le protoxyde d'azote des engrais ;
- l'énergie propre agit sur le CO₂ des carburants.

Pour un pays, un produit et un gaz, la part des émissions supprimée est une somme sur les sources : la part de la source dans ce gaz (`breakdown.json`) multipliée par la part supprimée de cette source. Une pratique supprime adoption × la part applicable dans le pays × la réduction. Une pratique limitée à certains groupes d'aliments n'agit que sur ces groupes. Les additifs, par exemple, n'agissent que sur les bovins. Les pratiques réduisent les émissions de la production après le changement de régime. Leur effet est donc leur réduction sur la production actuelle, plus leur réduction sur la production que le changement de régime modifie.

**Gaspillage alimentaire** (voir [Pertes et gaspillage](#method-waste)). Il y a deux leviers :

- le gaspillage après les magasins réduit l'offre alimentaire dont un pays a besoin du levier × sa part de gaspillage, après le changement de régime ;
- les pertes avant les magasins réduisent la part de pertes de chaque produit.

Moins d'offre demande moins de production, qui occupe moins de terres et émet moins. La variation passe par la même chaîne d'approvisionnement que le changement de régime, alimentation animale comprise. Ce que les gens mangent ne change pas : les protéines et les calories affichées sont celles du régime.

**Substitution d'aliments végétaux** (voir [Comment un changement de régime devient un changement de production](#method-shift)). Après le changement de régime, deux leviers remplacent une part du riz et des huiles de palme et de palmiste que l'on mange. Le remplacement garde les mêmes calories et se fait par les autres céréales et les autres huiles végétales du pays. La production des substituts, leurs émissions, leurs terres et leur défrichement passent par la même chaîne d'approvisionnement que le changement de régime.

**Déforestation** (voir [Déforestation](#method-deforestation)). Défricher la forêt pour l'agriculture libère environ 2 Gt de CO₂ par an (`deforestation.json`, par pays et par produit). Le modèle garde ce montant annuel constant et n'en compte que la variation. Le défrichement lié à un produit varie avec la production de ce produit dans le pays où la forêt est défrichée. Se détourner du bœuf réduit donc, par le commerce, le défrichement pour les pâturages au Brésil, même avec le levier à 0. Cette variation est bornée entre zéro et le double du défrichement actuel. Le levier empêche ensuite sa part du défrichement qui reste. Ces deux effets sont des variations de CO₂, et ils entrent dans la réponse du climat comme les autres. Le CO₂ des sols organiques drainés, environ 0,8 Gt par an, et leur N₂O, environ 0,34 Mt, varient eux aussi avec la production. Les terres que la production libère sont supposées remises en eau, et une terre remise en eau émet du méthane. Le levier de remouillage des tourbières remet en eau sa part des terres drainées qui restent : leur CO₂ et leur N₂O s'arrêtent et leur méthane commence.

**Carbone dans les terres agricoles** (voir [Carbone stocké dans les terres agricoles](#method-removals)). Les couverts végétaux, les arbres dans les fermes, le biochar et la poudre de roche, qui est expérimentale, stockent du CO₂. La quantité stockée est adoption × la plus grande part des terres que la pratique peut atteindre (`maxShare`) × les hectares de cultures, de prairies ou des deux une fois le changement complet × le taux du pays. Chaque hectare stocke du carbone pendant `years` ans à partir de l'année où la pratique y commence. Les couverts et les arbres saturent après 20 ans. Le biochar et la poudre de roche continuent de stocker du carbone jusqu'en 2100.

**Captage direct dans l'air** (voir [Captage direct dans l'air](#method-dac)). Des usines captent le CO₂ de l'air et le stockent sous terre, selon le calendrier de l'AIE, jusqu'à environ 0,65 Gt par an en 2050 et 3,3 Gt en 2100, à l'échelle du curseur. Le CO₂ de leur électricité, sur le réseau que laisse l'électricité renouvelable, et celui de leur construction sont retranchés de ce qu'elles stockent.

**Énergie et transport** (voir [Énergie et transport](#method-sectors)). Six leviers agissent sur le CO₂ fossile du scénario choisi dans *Autres options* :

- voitures électriques et camions électriques : leur CO₂ d'échappement, moins l'électricité qu'ils tirent du réseau ;
- moins d'avion : le CO₂ de l'aviation et son forçage hors CO₂ ;
- carburant d'aviation propre : le CO₂ de l'aviation seulement ;
- transport maritime propre ;
- électricité renouvelable : le CO₂ du secteur électrique, et avec lui l'intensité du réseau dont dépendent les véhicules électriques et les centres de données, y compris la demande supplémentaire des centres de données de l'IA quand on la compte dans *Autres options*.

Leur variation de CO₂ est traduite en température avec la courbe du CO₂. La variation du forçage de l'aviation hors CO₂ est traduite avec la réponse de la température au forçage. Réduire le combustible réduit aussi le méthane qui fuit pendant sa production et la pollution de l'air que produit sa combustion. Ces leviers agissent donc aussi sur la pollution de l'air. Celle-ci refroidit la planète et masque une partie du réchauffement : moins de pollution masque moins de réchauffement. Cela ajoute du réchauffement les premières décennies, et le méthane économisé le compense à peu près.

**La repousse est une option, pas un groupe de leviers.** La repousse naturelle sur les terres libérées capte aussi du carbone, en plus des quatre pratiques du carbone dans les terres agricoles. Elle se règle dans *Autres options* (*Terres libérées*), pas comme un groupe de leviers (voir [Terres](#method-land)). Elle agit sur les terres que libèrent le changement de régime et la baisse du gaspillage. Le défrichement évité est du CO₂ non émis par une forêt qui reste debout. Il ne libère aucune terre. Les deux ne comptent donc jamais le même hectare.

## Comment les leviers se combinent

- **Les pratiques sur une même source se multiplient au lieu de s'additionner.** Deux pratiques qui suppriment 30 % et 20 % du méthane entérique en suppriment ensemble 1 − 0,7 × 0,8 = 44 %, pas 50 %.
- **Les leviers agissent l'un après l'autre.** La baisse du gaspillage agit sur le régime après le changement. Les pratiques agissent sur la production qui reste après les deux. Le levier de déforestation agit sur le défrichement qui reste après le changement et la baisse du gaspillage. Chaque levier fait donc un peu moins combiné que seul. La répartition ci-dessous partage ce chevauchement à parts égales.
- **Les effets sur une production qui change croissent plus vite que la montée en charge.** L'effet complet des leviers monte linéairement avec le changement de régime. Certains leviers agissent sur la variation de production : les pratiques sur le cheptel et les cultures que le changement et la baisse du gaspillage ont modifiés, le levier de déforestation sur le défrichement qu'ils ont modifié. Cette part monte comme les deux. Avec une part r du chemin parcourue, le r × réduction du levier agit sur r × la variation, si bien qu'elle croît comme r².
- **Le stockage agit sur les terres qui restent une fois le changement complet.** Un changement qui libère des cultures en laisse moins pour les couverts végétaux. Le stockage monte linéairement : à mi-chemin, il compte des terres que le changement n'a pas encore libérées ou occupées.
- **Les leviers d'énergie se combinent entre eux, pas avec les leviers agricoles.** L'électricité renouvelable fait économiser davantage aux véhicules électriques et aux centres de données. Moins d'avion et le carburant propre agissent chacun sur le CO₂ de l'aviation que l'autre laisse, si bien que les deux à 50 % en suppriment 75 %.

## Lire la répartition

Le résumé donne le réchauffement évité à l'année choisie sous chaque cause sur laquelle agissent les leviers, la plus grande d'abord. Pour chaque cause, il donne ce que les leviers en évitent, puis la part de chaque groupe de leviers. Un groupe qui agit sur deux causes apparaît sous les deux, avec sa part de chacune. Les parts s'additionnent exactement au total. Les causes s'additionnent aux réductions que montre le graphique Causes du réchauffement.

### Pourquoi les parts sont des valeurs de Shapley

Les leviers se chevauchent. Moins de gaspillage sur un régime déjà changé économise moins que sur le régime actuel. Les pratiques réduisent moins sur un troupeau plus petit. La repousse a besoin des terres que libèrent un changement de régime ou moins de gaspillage.

Une façon de partager le total serait de compter les groupes tour à tour : l'un d'abord, puis le suivant sur ce qui reste. Le chevauchement irait alors à celui qui vient après. L'ordre déciderait donc du levier qui paraît le plus grand.

Planetshift utilise plutôt la **valeur de Shapley**, une règle de la théorie des jeux pour partager équitablement un résultat commun. La part d'un groupe est la moyenne de ce qu'il ajoute aux groupes comptés avant lui, sur tous les ordres dans lesquels les groupes actifs pourraient être comptés. Cette règle a quatre propriétés :

- les parts s'additionnent au total ;
- un groupe qui n'ajoute rien n'obtient rien ;
- deux groupes qui agissent de la même façon obtiennent la même part ;
- lister les groupes dans un autre ordre ne change rien.

Un levier qui n'agit qu'avec un autre partage cet effet commun à moitié avec lui. La repousse sur les terres libérées est un tel levier.

**Exemple.** Avec la moitié des aliments d'origine animale remplacés par des végétaux (alimentation à 50 %), la repousse naturelle activée et le pergélisol désactivé, la somme des réponses de chaque gaz (voir [Climat](#method-climate)) donne ces médianes du réchauffement évité en 2100 :

| Groupes actifs | Réchauffement évité en 2100 |
| --- | --- |
| Alimentation seule | 0,1688 °C |
| Repousse seule | 0 (elle ne libère aucune terre) |
| Alimentation et repousse | 0,1830 °C |

L'effet commun de la repousse est de 0,1830 − 0,1688 = 0,0142 °C. La valeur de Shapley le partage à parts égales entre les deux. La repousse obtient 0,0071 °C et l'alimentation 0,1688 + 0,0071 = 0,1759 °C. Avec le pergélisol activé, la variation de son rejet est répartie en plus de ces parts (voir plus bas). Le résumé met ensuite les parts à l'échelle pour qu'elles s'additionnent au réchauffement évité que donne FaIR (voir *Répartir le total de FaIR* plus bas).

### Comment Planetshift les calcule vite

Calculée directement, la valeur de Shapley demande une exécution du modèle pour chaque ensemble de groupes actifs. Cela fait 2ⁿ exécutions pour n groupes : 256 avec les huit groupes actifs. Sur les données réelles, cela prend des secondes, alors qu'un mouvement de curseur ne dispose que de quelques centièmes de seconde.

Planetshift s'appuie plutôt sur la façon dont les groupes interagissent. Les groupes agricoles n'interagissent que par la production qu'ils changent. L'alimentation et la baisse du gaspillage changent ce qui est produit. Les pratiques, la déforestation, la repousse, le carbone dans les terres agricoles, les décharges et eaux usées, et la réduction des HFC agissent sur la production que ces deux-là laissent, mais pas les uns sur les autres. La valeur de n'importe quel ensemble de groupes agricoles se lit donc à partir d'un passage des émissions agricoles pour les groupes de production de cet ensemble : aucun, l'alimentation, le gaspillage, ou les deux. Cela fait au plus quatre passages, trois de plus que l'exécution elle-même. Chaque passage est conservé et réutilisé tant qu'on déplace des curseurs qui ne le changent pas.

Les groupes hors de l'agriculture (énergie et transport, bâtiments et industrie, fuites de méthane, captage direct dans l'air) interagissent entre eux par le réseau que laisse l'électricité renouvelable, et par le méthane par kg de combustible que laissent les leviers sur les fuites. Ils n'interagissent pas avec l'agriculture. Leur valeur est leurs propres émissions, recalculées avec les leviers de l'autre groupe à zéro.

Un test vérifie, sur les données de test et sur les données réelles, que cela donne les valeurs de Shapley des exécutions complètes à neuf chiffres près, sur la somme des réponses de chaque gaz.

### Répartir le total de FaIR

Le réchauffement évité vient de FaIR lancé dans l'application, dont la réponse n'est pas proportionnelle aux émissions (voir [Climat](#method-climate)). Ses valeurs de Shapley demanderaient de lancer FaIR sur chaque ensemble de groupes actifs, jusqu'à 256 simulations. Cela prend environ une seconde à chaque mouvement de curseur. Les parts sont donc les valeurs de Shapley sur la somme des réponses, toutes multipliées par le même facteur pour s'additionner au total de FaIR. Les causes et les gaz sont répartis de la même façon, année par année.

Sur les données réelles, cela reste à 0,017 °C des valeurs de Shapley de FaIR lancé sur chaque ensemble de groupes, 1,2 % du total, avec tous les leviers au maximum sur SSP2-4.5 en 2100. Le plus grand écart est celui de l'énergie et du transport : 0,570 °C contre 0,553 °C. Avec un seul groupe actif, les deux sont identiques.

### Une méthode envisagée et écartée

Une seconde méthode a été envisagée : l'effet de chaque groupe seul, mis à l'échelle pour que les parts s'additionnent au total. Elle demande les mêmes passages, donc n'est pas plus rapide. Elle est aussi moins équitable. Un groupe dont l'effet dépend d'un autre n'obtiendrait rien : la repousse seule ne libère aucune terre, elle disparaîtrait donc de la répartition, et son captage serait donné à l'alimentation et au gaspillage. Le chevauchement est aussi partagé en proportion de la taille plutôt qu'à parts égales. Sur les données réelles avec tous les groupes actifs, les deux méthodes diffèrent jusqu'à un quart de la part d'un groupe.

### Le pergélisol et le CO₂e dans la répartition

Avec le pergélisol activé, la variation de ce qu'il libère est répartie entre les groupes, et entre les causes, en proportion de la taille du réchauffement évité par chacun, quel qu'en soit le signe. Les parts s'additionnent donc toujours.

Une répartition selon les valeurs signées ne fonctionnerait pas. Une part qui ajoute du réchauffement prendrait une part négative. Les leviers de l'énergie évitent du réchauffement sous les combustibles fossiles et en ajoutent sous la pollution de l'air. Là où les deux se compensent presque (jusque vers 2040), chaque part prendrait plusieurs fois la variation entière. Répartie selon la taille, aucune part ne bouge de plus que la variation elle-même.

Les émissions évitées en CO₂e l'année où les leviers sont en place sont réparties de la même façon. Le CO₂e, ou équivalent CO₂, additionne les gaz avec des poids sur 100 ans (voir [Des émissions à la température](#method-climate)). Ces émissions laissent de côté le forçage de l'aviation hors CO₂ et le pergélisol, qui ne sont pas des émissions d'un levier.

### La répartition par aliment

Le résumé partage aussi l'alimentation entre les aliments animaux qu'elle déplace, la substitution d'aliments végétaux entre les aliments qu'elle remplace, et le gaspillage et les pratiques agricoles par groupe d'aliments. La part de chaque aliment vient de celle de son groupe, cause par cause :

1. Chaque aliment vaut ce que son groupe éviterait s'il déplaçait cet aliment seul, en entier, multiplié par la part déplacée. C'est le chiffre affiché à côté de chaque aliment animal dans le panneau, ramené au curseur. Pour le gaspillage et les pratiques agricoles, un groupe d'aliments vaut la part de la variation des émissions à la ferme du groupe de leviers qui vient de ses produits, dans le calcul. Cette part est faite de la production dont moins de gaspillage n'a plus besoin, selon le groupe de chaque produit cultivé ou élevé, et de ce que les pratiques retirent des émissions de chaque produit. L'aliment du bétail dont un cheptel plus petit n'a plus besoin compte donc dans les cultures dont il est fait. Le défrichement, et le reste qui n'a pas de produit, est réparti selon la taille de la part de chaque groupe d'aliments dans l'agriculture.
2. Chaque aliment reçoit sa valeur, et le reste de la part de son groupe est réparti entre les aliments selon la taille de leur valeur, comme la variation du pergélisol. Les aliments d'un groupe s'additionnent donc exactement à sa part, pour chaque cause, en 2050, en 2100 et en CO₂e.

Un aliment qui ajoute du réchauffement dans une cause garde son signe. Remplacer le riz, par exemple, évite le méthane des rizières dans l'agriculture. Il ajoute un peu après la ferme, sous les combustibles fossiles et l'industrie, où les autres céréales sont transformées et transportées.

La valeur des aliments est calculée une fois par aliment en entier. Elle est gardée tant que les options, la rampe et les réglages **Maintenus égaux**, **Remplacés par** et **Où** de l'alimentation ne changent pas, donc déplacer un curseur ne fait que la multiplier. Les interactions entre aliments, comme un cheptel plus petit qui demande moins du même aliment du bétail, sont comptées dans le reste qui est réparti. Une valeur de Shapley entre aliments demanderait un calcul pour chaque ensemble d'aliments, jusqu'à 64 pour l'alimentation, à chaque mouvement.

Le graphique Réchauffement évité peut montrer le réchauffement évité empilé par ces aliments, année par année. Chaque année est répartie de la même façon qu'en 2050 et 2100. La part de chaque groupe cette année-là reçoit sa part de la rétroaction et est ramenée au total de FaIR, puis elle est partagée entre ses aliments. Le reste du total revient aux autres leviers.

## Pourquoi certains leviers sont incertains

Les fourchettes des pratiques (une réduction basse et haute) et du stockage (un taux bas et haut) alimentent la fourchette probable du réchauffement évité, avec la réponse du climat. Le bas de la fourchette prend la plus petite réduction et le captage le plus lent. Pour les leviers d'énergie, le bas de la fourchette prend le plus d'électricité par kilogramme de CO₂ d'échappement évité, le moins de forçage hors CO₂ par kilogramme de CO₂ de l'aviation et la plus faible demande des centres de données.

Une partie de l'incertitude n'est pas dans la fourchette :

- La possibilité d'adopter une pratique dans un pays (`applicable`) est un jugement.
- Le carbone du sol est difficile à mesurer et peut être reperdu.
- Le lien entre déforestation et production est une lecture des empreintes de consommation, pas une loi. Le défrichement suit les routes, les prix et l'application du droit autant que la demande.
- Moins gaspiller libère de l'argent dépensé pour autre chose. Le modèle ne compte pas cet effet rebond.
- Les leviers sont des parts d'adoption, pas des politiques. Le modèle dit ce qu'ils éviteraient, pas ce qu'il faudrait pour y arriver.

## Jusqu'où chaque levier peut aller

La page Méthodologie de chaque levier a un tableau de jusqu'où et à quel rythme il peut plausiblement aller. Les chiffres viennent du GT3 de l'AR6 du GIEC, de la Net Zero Roadmap de l'AIE (mise à jour 2023) et de son Global Methane Tracker 2026, de l'amendement de Kigali, et des cibles 12.3 et 6.3 des objectifs de développement durable de l'ONU. Ils sont dans `app/src/levers/feasibility.ts`.

- **Part plausible.** Les 100 % du modèle sont le maximum technique d'un levier, parfois bien au-delà de toute trajectoire évaluée : le changement d'alimentation à 100 % met fin à tout élevage. La part est ce que les sources en jugent plausible.
- **Atteinte en.** L'adoption monte en ligne droite de 2026 jusqu'à la part plausible cette année-là, et pas plus vite.
- **Coût.** Les tranches de coût par tonne de CO₂e évitée du GT3 de l'AR6 du GIEC (tableau 12.3, et tableau 12.6 pour le retrait de carbone). Le poids d'une tranche dans l'effort est son milieu divisé par 100 : 0,05 sous zéro, 0,1 pour 0 à 20 USD, 0,35 pour 20 à 50 USD, 0,75 pour 50 à 100 USD, 1,5 pour 100 à 200 USD et 2,5 au-delà de 200 USD. Les changements de comportement, que le GIEC ne chiffre pas, ont un poids de 0,5.
- **Limite.** La limite d'une technologie est physique : le renouvellement des équipements et le rythme de construction. Celle d'un changement de comportement peut être dépassée, avec un effort qui monte vite.

Les curseurs vont toujours jusqu'à 100 %, et ces chiffres ne changent pas un calcul des leviers réglés à la main. L'onglet Objectifs s'en sert (ci-dessous). Certains d'entre eux sont fragiles. Aucune source ne traite le remplacement du riz ou de l'huile de palme comme un moyen de réduire les émissions : leurs parts sont provisoires. Le GIEC ne donne pas de tranche de coût pour les véhicules électriques, le transport maritime propre, le carburant d'aviation de synthèse, le chauffage propre ni l'énergie des fermes : leurs tranches de coût sont déduites. Les sources divergent sur le captage direct du CO₂ dans l'air : la médiane du GIEC est de 0,02 Gt par an en 2050, et celle de l'AIE d'environ 1 Gt.

## Des scénarios qui atteignent un objectif

L'onglet Objectifs du panneau fonctionne à l'inverse de l'onglet Leviers. Vous fixez un objectif, et la recherche construit des scénarios qui l'atteignent. Le code est dans `app/src/model/goals.ts` et `app/src/model/goalSearch.ts`, et la recherche tourne dans le worker du modèle.

**L'objectif.** Vous en choisissez un parmi quatre. La recherche lit chacun comme un seul nombre sur un calcul.

- **En 2050 ou 2100** : un réchauffement sous un niveau l'année choisie sous *Résultats jusqu'en*. La recherche lit la moyenne sur 20 ans du réchauffement médian autour de cette année, par rapport à 1850–1900, comme sous *Ce que signifie le réchauffement*. Pour 2050, ce sont 2040–2059. Pour 2100, ce sont 2090–2100, les dernières années que le calcul couvre.
- **Pic** : le réchauffement médian le plus haut sur une année jusqu'en 2100 reste sous un niveau. Le pic est passé en 2090. Si le réchauffement de 2100 dépasse de plus de 0,005 °C son maximum jusqu'en 2090, il monte encore. Le calcul manque alors l'objectif d'au moins cette hausse.
- **Rythme** : à partir de 2040, le réchauffement ne monte pas plus vite qu'un nombre de °C par décennie. La recherche lit le réchauffement médian le plus rapide sur 20 ans, de 2040–2059 à 2081–2100. Le réchauffement sur 20 ans est la pente d'une droite des moindres carrés ajustée aux valeurs de chaque année.
- **Zéro net** : les émissions nettes mondiales de CO₂, fossiles et usage des terres comme sous *Émissions*, restent à zéro ou en dessous d'une année choisie jusqu'en 2100. La recherche lit la valeur la plus haute qu'elles atteignent à partir de cette année, en Gt par an. Les autres gaz à effet de serre ne sont pas pris en compte. Dans SSP2-4.5, avec chaque levier à sa part et à son rythme plausibles, le CO₂ net atteint zéro en 2073. L'ensemble des gaz à effet de serre n'atteint pas zéro d'ici 2100.

Changer l'objectif, l'année sous *Résultats jusqu'en* ou les leviers tenus relance la recherche une demi-seconde plus tard.

**Les leviers que la recherche peut utiliser.** La recherche peut donner toute valeur à chaque levier, le garder à la valeur qu'il a dans l'onglet Leviers, ou ne pas l'utiliser. La base, le remplacement et le lieu du changement d'alimentation, et les options de méthode, viennent du scénario en cours.

**Jusqu'où et à quel rythme.** Une technologie ne va pas au-delà de sa part plausible (voir « Jusqu'où chaque levier peut aller »). Un changement de comportement peut dépasser sa part, jusqu'à 100 %. Au-delà de sa part, son effort monte cinq fois plus vite. La réponse nomme ce changement. Chaque levier monte jusqu'à sa valeur à son rythme plausible, en ligne droite à partir de 2026. Il atteint sa part l'année de son adoption complète, et la moitié de sa part à mi-chemin.

**L'effort.** L'effort d'un levier est w × T × (x + x²). Ici x est son adoption divisée par sa part plausible, w le poids de sa tranche de coût, et T les Gt de CO₂e par an qu'il évite à cette part. Pour un changement de comportement au-delà de sa part, 4 × (x − 1)² s'ajoute. Le carré rend les dernières étapes d'un levier les plus difficiles. La recherche répartit donc l'effort sur plusieurs leviers. L'effort d'une réponse est sa part de l'effort de tous les leviers à leur part plausible. La carte le donne en mots : faible jusqu'à 25 %, modéré jusqu'à 60 %, élevé jusqu'à 100 %, et très élevé au-delà. Tous les leviers à la moitié de leur part font 37,5 %.

**La recherche.**

1. La recherche calcule d'abord le scénario avec les seuls leviers gardés. Elle calcule ensuite chaque levier qu'elle peut régler, seul et à sa part plausible : une trentaine de calculs. Chacun donne le gain du levier, la variation de la mesure de l'objectif par unité d'adoption, et les tonnes qu'il évite.
2. Si les effets des leviers s'additionnaient comme lorsqu'ils agissent seuls, le moindre effort qui comble l'écart placerait chaque levier au point où la pente de son effort, divisée par son gain, est la même pour tous. La recherche trouve cette pente par dichotomie.
3. Les leviers se recouvrent. En moyenne, leur effet commun est inférieur de 0,03 °C à la somme de leurs effets séparés. La recherche calcule le scénario et mesure l'écart à l'objectif. Elle corrige ensuite l'écart visé par un pas de sécante. Elle s'arrête dès qu'un calcul atteint l'objectif : au plus une demi-tolérance au-dessus, et moins d'une tolérance en dessous. La tolérance est de 0,01 °C pour un niveau ou un pic, de 0,002 °C par décennie pour un rythme et de 0,1 Gt par an pour le zéro net. Pour le zéro net, la recherche vise une demi-tolérance sous zéro. Un calcul qui atteint l'objectif atteint donc le zéro net l'année choisie. Elle s'arrête au plus tard après cinq calculs.

Chaque calcul est la première partie d'un calcul complet, le réchauffement sans la répartition par famille. Une recherche fait une quarantaine de calculs, en une à trois secondes.

**Trois réponses.**

- **Le moindre coût** : comme ci-dessus.
- **Le plus de choix personnels** : l'alimentation, le gaspillage alimentaire, l'avion, le remplacement du riz et de l'huile de palme, la voiture électrique, l'efficacité des bâtiments et le chauffage propre comptent chacun pour un vingtième de leur effort. La recherche les utilise donc en premier.
- **Le plus de technologie** : ces leviers restent à 20 % au plus.

Un levier que vous gardez ou n'utilisez pas est le même dans toutes les réponses.

**Probabilité.** Un objectif sur le réchauffement vise une probabilité que vous choisissez : 50 %, 66 % ou 90 %. Elle est de 66 % au départ. Elle vient de la fourchette climatique, prise comme une loi normale autour de la médiane. La fourchette à 5–95 % s'étend sur 1,645 écart-type de chaque côté de la médiane. Pour 66 %, la recherche place le réchauffement médian 0,41 écart-type sous le niveau, l'année que lit l'objectif. Pour 90 %, elle le place 1,28 écart-type sous le niveau. Pour 50 %, la médiane est sur le niveau. Vers 2050 dans SSP2-4.5, 66 % place la médiane environ 0,1 °C sous le niveau. Quand aucun mélange n'atteint l'objectif avec cette probabilité, le titre de la carte indique cette probabilité.

Pour un rythme, l'écart-type vient des pentes des courbes à 5 % et à 95 % sur les 20 ans où la médiane monte le plus vite. Là aussi, ces pentes sont prises à 1,645 écart-type de chaque côté de la pente de la médiane. C'est une approximation. L'application garde les courbes à 5 % et à 95 %, pas les calculs climatiques qui les produisent. Ces courbes suivent surtout les calculs les moins et les plus sensibles. Leurs pentes donnent donc une approximation de la fourchette des pentes des calculs eux-mêmes.

Le zéro net n'a pas de probabilité. Le modèle traite comme certaines les émissions que les leviers retirent. La fourchette climatique ne porte que sur le réchauffement que ces émissions causent.

Quand aucun mélange des leviers permis n'atteint l'objectif, chaque réponse montre le calcul trouvé par la recherche qui s'en approche le plus. Quand les leviers gardés atteignent déjà l'objectif, les réponses n'ajoutent aucun levier.

Chaque réponse sépare ses leviers entre ce que les gens choisissent et ce que les entreprises et les États rendent possible. Choisir une réponse règle les leviers et leur calendrier. L'onglet Leviers montre alors ces réglages.

## Hypothèses

- Chaque levier, l'alimentation comprise, monte linéairement de l'année en cours à l'année *Tous les leviers en place en*, puis reste constant.
- Les réductions des pratiques s'appliquent aux émissions de la production avec le changement de régime et les autres leviers. Le scénario de référence garde les pratiques actuelles.
- La réduction d'une pratique sur une source se combine de façon multiplicative avec celles des autres. Le bas du réchauffement évité prend le bas de sa fourchette.
- Un produit sans répartition par source prend celle du monde, sinon celle de l'autre périmètre. Sans l'une ni l'autre, les pratiques n'agissent pas sur lui.
- Le CO₂ de la déforestation est un flux constant, non multiplié par la population. Il varie avec la variation relative de la production de chaque produit dans le pays (entre −100 % et +100 %), et le levier empêche sa part de ce qui reste.
- Le stockage agit sur les terres une fois le changement complet et dure `years` ans à partir de l'adoption de chaque hectare. Le taux est celui du pays, sinon celui du monde.
- La répartition est la valeur de Shapley de chaque groupe sur les groupes actifs, répartie par cause. La variation du pergélisol est répartie en proportion de la taille de chaque part.
- Les leviers d'énergie retirent une part du CO₂ de chaque secteur dans le scénario choisi dans *Autres options*, en montant comme le changement de régime. Ils ne changent pas les émissions agricoles. L'électricité utilisée dans les fermes suit le réseau du SSP choisi, pas Électricité renouvelable.
- Un fichier de levier manquant laisse ses leviers sans effet, affichés comme indisponibles.
