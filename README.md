# SismoApp V3 (web)

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.24859745.svg)](https://doi.org/10.5281/zenodo.24859745)

*English below · [version française plus bas](#version-française)*

## Purpose

SismoApp computes the **equivalent static seismic action** of a building under the Algerian codes
**RPA 99 / Version 2003** and **RPA 2024** (DTR B C 2-48) and under **Eurocode 8** (EN 1998-1,
lateral force method, recommended values). It distributes the base shear over the storeys, checks
inter-storey drifts, P-Δ effects, seismic joints and accidental torsion, and **compares the three codes
on the same project**. It is the web version of `SismoApp V2.0.xlsm` (Excel/VBA, Yahia Daani, Master
Structures 2023–2024, Université Larbi Tébessi – Tébessa), rewritten with thirteen corrections and
covered by automated tests.

Intended users: structural engineers, design offices, control bodies, teachers and civil-engineering
students. Results must be checked by a qualified engineer.

## Installation

None. Download or clone the repository (or the
[latest release](https://github.com/Goudfay/SismoApp/releases)) and open **`src/index.html`** in a
current browser (Chrome, Edge, Firefox). No server, no build step, no internet connection needed.

Only to run the tests: [Node.js](https://nodejs.org) 18 or later.

## Use

1. Choose the code at the top right (**RPA 99/2003**, **RPA 2024** or **EC8**) and the language (**FR / EN**).
2. Work through the screens on the left, in the order of a calculation note:
   **R-A-W** (zone from wilaya and commune, behaviour factor, seismic weight) → **Quality factor** and
   regularity → **Period & D** → **Spectrum & ν** → **Storeys** (heights, weights and elastic
   displacements per level; a block can be pasted from Excel or ETABS) → summary of the base shear and
   of the check V<sub>t</sub> ≥ 0.8 V.
3. **Comparison** computes the same project under the three codes, with ratios to RPA 99/2003, charts and CSV export.
4. **Print the report** produces the calculation note (save it as PDF from the print dialog).
5. Inputs are kept in the browser automatically; **Save / Open** writes and reads a project `.json` file.

**Worked example:** open `examples/R5_Tipaza.json` with **Open** — a six-level reinforced-concrete
building in the wilaya of Tipaza (data from an anonymised design-office calculation note). Expected base
shear: 3 593.06 kN (RPA 99/2003), 4 620.78 kN (RPA 2024), 5 109.52 kN (EC8). Storey weights are taken
equal (W/6) and the unobserved quality criteria (1, 5, 6) are assumed so as to reproduce Q = 1.20.

## Repository layout

```
src/                    the application
  index.html            interface (open this file)
  css/styles.css        styles + print layout
  js/data.js, rpa.js    RPA 99/2003: data tables and calculation engine
  js/data-2024.js, rpa2024.js   RPA 2024: zoning by commune (Annex A), tables, engine
  js/data-ec8.js, ec8.js        Eurocode 8 (recommended values): tables, engine
  js/storeys.js         code-agnostic storey module: distribution, drifts, P-Δ, joint, torsion
  js/app.js             state, inputs, rendering, charts, three-code comparison, CSV
  js/report.js          printable calculation notes
  js/i18n.js, i18n-en.js        French / English interface
  js/zoom.js            zoom / pan of the RPA 2024 zoning map
  assets/               logo, zoning maps, regularity figures
  vendor/               Chart.js 4.4.1 (MIT)
examples/R5_Tipaza.json worked example of the SoftwareX article
tests/                  44 automated tests of the engines
LICENSE.txt             MIT licence
CITATION.cff, .zenodo.json      citation metadata
```

The calculation engines (`rpa.js`, `rpa2024.js`, `ec8.js`, `storeys.js`) are pure functions without
access to the page; the same files run in the browser and under Node.js.

## Tests

```
node --test tests/
```

44 tests: zoning of the 58 wilayas, code tables, spectrum branches and lower bounds, period rules,
behaviour factors, storey distribution, P-Δ, joints, torsion, drift utilisation, and the base shears of
the worked example.

## Scope and limitations

Equivalent static method only, plus checks on modal results entered by the user. Not implemented:
modal response spectrum analysis, coupling-beam / pier checks (RPA 99/2003 Art. 7.7.2), the RPA 2024
vertical spectrum, large lightly reinforced walls and composite structures (EC8). Eurocode 8 uses the
recommended values (no Algerian National Annex).

## How to cite

Daani, Y., Goudjil, F. *SismoApp: browser-based equivalent static seismic analysis under RPA 99/2003,
RPA 2024 and Eurocode 8*. Zenodo. https://doi.org/10.5281/zenodo.24859745 (all versions).

## Licence

MIT — see [LICENSE.txt](LICENSE.txt). © 2026 Yahia Daani, Fayçal Goudjil. Chart.js (`src/vendor/`): MIT.

Contact: f.goudjil@univ-tebessa.dz

---

## Version française

Calcul sismique par méthode statique équivalente selon **RPA 99 / Version 2003**,
**RPA 2024** (DTR B C 2-48) ou **Eurocode 8** (EN 1998-1, méthode des forces latérales) — version web de `SismoApp V2.0.xlsm` (Excel/VBA, DAANI Yahia,
Master Structures 2023-2024, Université Larbi Tébessi — Tébessa).

## Lancer

Double-cliquer sur `src/index.html` (Chrome, Edge ou Firefox). Aucun serveur, aucune
installation, fonctionne hors ligne. Les saisies sont gardées automatiquement
dans le navigateur ; **Enregistrer / Ouvrir** sauvegarde un projet en `.json`.
Le code de calcul se choisit en haut à droite : **RPA 99/2003**, **RPA 2024** ou **EC8**.

## Écrans

| Écran | RPA 99/2003 | RPA 2024 |
|---|---|---|
| R-A-W | zone, A (zone × groupe), R (17 systèmes), W = W<sub>G</sub> + βW<sub>Q</sub> | zone 0–VI (Annexe A), A (zone), I (groupe), R (26 systèmes, pondération a/b/c), W = W<sub>G</sub> + ψW<sub>Q</sub> |
| Q | 6 critères P<sub>q</sub> + vérifications de régularité (Art. 3.5.1) | QF selon la catégorie (Tableau 3.18), critères § 3.7.1 |
| Période & D | T empirique (min avec 0,09h/√D cas 3–4), T retenue, ξ, η, site ⇒ D | T<sub>emp</sub> = C<sub>T</sub>h<sub>N</sub><sup>3/4</sup>, T<sub>0</sub> (Tableau 4.4), site S/T1/T2/T3, spectre type 1/2 ⇒ S<sub>ad</sub>(T<sub>0</sub>), λ, conditions de la méthode statique |
| Spectre & ν | spectre (Formule 4.13), ν ≤ 0,30 | spectre de calcul (Eqn. 3.15, ≥ 0,2·A·I), comparaison avec 2003, ν ≤ 0,35 |
| Étages | F<sub>t</sub>, F<sub>i</sub>, V<sub>k</sub> ; δ<sub>k</sub> = R·δ<sub>ek</sub>, Δ<sub>k</sub> ≤ 1 % h<sub>e</sub> ; P-Δ ; joint 15 + δ1 + δ2 ≥ 40 mm | δ<sub>k</sub> = (R/QF)·δ<sub>ek</sub>, ν<sub>A</sub>·Δ<sub>k</sub> ≤ 0,5–1 % h<sub>k</sub> selon matériau ; P-Δ ; joint max(√(δ1²+δ2²), 40 mm) |
| Résumé | V = A·D·Q·W/R ; V<sub>t</sub> ≥ 0,8 V | V = λ·S<sub>ad</sub>(T<sub>0</sub>)·W ; V<sub>t</sub> ≥ 0,8 V (V avec T<sub>emp</sub>) |

### Eurocode 8 (EN 1998-1, valeurs recommandées)

| Écran | EC8 |
|---|---|
| R-A-W | a<sub>gR</sub> (donnée du projet, bouton « A·g RPA 2024 » en approximation), classe d'importance γ<sub>I</sub>, type de spectre ; béton / acier, DCL / DCM / DCH, type structural, α<sub>u</sub>/α<sub>1</sub>, α<sub>0</sub> ⇒ q = q<sub>0</sub>·k<sub>w</sub> ≥ 1,5 ; masse ψ<sub>E</sub> = φ·ψ<sub>2</sub> |
| Régularité | plan / élévation ⇒ Tableau 4.1 (modèle, méthode, q réduit de 20 %, α<sub>u</sub>/α<sub>1</sub> moyen) |
| Période | T<sub>1</sub> = C<sub>t</sub>·H<sup>3/4</sup> (0,085 / 0,075 / 0,050) ou T calculée ; sol A–E (S, T<sub>B</sub>, T<sub>C</sub>, T<sub>D</sub>) ; condition T<sub>1</sub> ≤ min(4T<sub>C</sub> ; 2 s) |
| Spectre & ν | S<sub>d</sub>(T) Eqn. 3.13–3.16 (≥ 0,2·a<sub>g</sub>) ; ν<sub>d</sub> = N<sub>Ed</sub>/(A<sub>c</sub>·f<sub>cd</sub>) ≤ 0,65 (DCM) / 0,55 (DCH) |
| Étages | F<sub>i</sub> = F<sub>b</sub>·z<sub>i</sub>m<sub>i</sub>/Σ (sans force en tête) ; d<sub>s</sub> = q·d<sub>e</sub> ; ν·d<sub>r</sub> ≤ 0,5 / 0,75 / 1 % h ; θ ≤ 0,10 / 0,20 / 0,30 ; joint √(Δ1²+Δ2²) |
| Résumé | F<sub>b</sub> = λ·S<sub>d</sub>(T<sub>1</sub>)·m |

Pas d'Annexe nationale algérienne : valeurs recommandées de l'EN 1998-1. Les spectres (Tab. 3.2/3.3),
C<sub>t</sub>, λ, q<sub>0</sub> béton DCM (Tab. 5.1), ν<sub>d</sub> ≤ 0,65 et les seuils de θ ont été recoupés avec le
*Guide IStructE pour la conception parasismique des bâtiments en acier ou en béton selon l'EC8*
(Tableaux 8.3, 9.5, 10.1). Non repris : analyse modale,
murs de grandes dimensions faiblement armés, structures mixtes.

**Imprimer la notice** génère la note de calcul (A4) du code choisi, sections
étages comprises : utiliser « Enregistrer au format PDF » dans la fenêtre d'impression.

Page **Étages** : saisir h<sub>e</sub>, W<sub>i</sub>, δ<sub>ek,x</sub>, δ<sub>ek,y</sub> (mm) par niveau, ou coller un
bloc depuis Excel / ETABS (Ctrl+V dans la première case). Options : W pour V =
Σ W<sub>i</sub> ; V<sub>k</sub> pour P-Δ saisi depuis l'analyse dynamique.

**Torsion accidentelle** (page Étages, les trois codes) : e = max(0,05 L ; e théorique) pour RPA 2003
(Art. 4.2.7) et RPA 2024 (§ 4.2.7) ; e<sub>ai</sub> = ±0,05 L<sub>i</sub> pour l'EC8 (§ 4.3.2), doublée avec deux
modèles plans (§ 4.3.3.1(8)). L = dimension ⟂ à l'action (L<sub>y</sub> pour X, L<sub>x</sub> pour Y, page
Période & D). Résultats : M<sub>i</sub> = e·F<sub>i</sub> par niveau, M<sub>t,k</sub> = e·V<sub>k</sub> par étage, et pour l'EC8
le facteur δ = 1 + 0,6·x/L<sub>e</sub> (1,2 avec deux modèles plans) d'un élément à la distance x.

**Langue FR / EN** : sélecteur à gauche de « CHOISIR LE CODE ». Toute l'interface, les messages, les
graphiques et la note de calcul passent en anglais (dictionnaire `src/js/i18n-en.js`, moteur `src/js/i18n.js`) ;
les nombres suivent la langue (0,30 / 0.30). Les données saisies (nom du projet, lieu) ne sont pas traduites.

**Comparaison des codes** (menu « Comparaison ») : le même projet calculé selon RPA 99/2003, RPA 2024 et
EC8, avec rapports au RPA 99/2003. Lignes : action sismique (au rocher, avec effet de site, plateau du
spectre), réduction effective (R/Q, R/QF, q), période, ordonnée spectrale, λ, V/W et V par direction,
méthode statique applicable, F<sub>t</sub>, part du dernier niveau, facteur et déplacement au sommet,
utilisation inter-étages, θ max, joint, torsion accidentelle, ν et sa limite. Graphiques : spectres
superposés, V/W, profils V<sub>k</sub>, utilisation inter-étages par niveau. Option « Aligner les données
EC8 » : sol ← site (S1–S4 → A–D), classe ← groupe (1A–3 → IV–I), a<sub>gR</sub> ← A·g RPA 2024, C<sub>t</sub> et
type de spectre. Export CSV et section facultative dans la note de calcul (tableau et graphiques :
spectres, V/W, V<sub>k</sub> et utilisation inter-étages en X et Y).

## Corrections par rapport à V2.0 (conformité RPA 99/2003)

1. **Période empirique** : V2.0 prenait min(C<sub>T</sub>h<sub>N</sub><sup>3/4</sup>, 0,09h<sub>N</sub>/√D) pour
   les cas 1–2 et C<sub>T</sub> seul pour 3–4. L'Art. 4.2.4 dit l'inverse.
2. **Période retenue** : règle appliquée (CGS, Taleb ; même tableau que la feuille
   *Notice* de V2.0) : T<sub>ana</sub> ≤ T<sub>emp</sub> ⇒ T<sub>emp</sub> ; entre les deux ⇒ T<sub>ana</sub> ; ≥ 1,3T<sub>emp</sub> ⇒ 1,3T<sub>emp</sub>.
3. **R** : « Voiles porteurs » R = 3,5 (V2.0 : 5) ; « 4a » R = 5 (V2.0 : 4b, R = 4).
4. **ν en kN** : facteur ×10 manquant dans V2.0.
5. **Groupes d'usage** : libellés 1A, 1B, 2, 3.
6. **Ouled Djellal** : zone I au lieu de 0.
7. **Q** : critères 5 et 6 affichés ; ⚠ si la vérification de régularité échoue.
8. **Vt ≥ 0,8 V** : facteur de majoration affiché.
9. **Système avec voiles** : le % de charges verticales sert d'aide, sans changer la catégorie.

Feuille *Notice* de V2.0 (sections étages) :

10. **F<sub>t</sub>** plafonné à 0,25 V (V2.0 le mettait à 0).
11. **F<sub>i</sub>** = (V − F<sub>t</sub>)·W<sub>i</sub>h<sub>i</sub>/Σ (V2.0 répartissait V + F<sub>t</sub> − F<sub>t</sub>).
12. **P-Δ** : P<sub>k</sub> = poids des niveaux k et au-dessus (V2.0 : poids du seul niveau k).
13. R et déplacements ne sont plus écrits en dur dans les formules.

Non repris : onglets expérimentaux Reports / e-mail / Load Data,
vérification des linteaux/trumeaux (Art. 7.7.2), spectre vertical RPA 2024.

## Exemple

`examples/R5_Tipaza.json` : bâtiment R+5 en béton armé (portiques contreventés par voiles),
wilaya de Tipaza — l'exemple de l'article SoftwareX. L'ouvrir avec **Ouvrir** : V = 3 593,06 kN
(RPA 99/2003), 4 620,78 kN (RPA 2024), 5 109,52 kN (EC8) ; voir la page **Comparaison**.
Données tirées d'une note de calcul de bureau d'études (anonymisée) ; poids des niveaux égaux (W/6)
et critères de Q non observés (1, 5, 6) supposés pour retrouver Q = 1,20. `tests/example.test.js`
vérifie ces valeurs.

## Structure

```
src/index.html          interface (blocs .c03 / .c24 selon le code)
src/css/styles.css      styles (palette de V2.0) + impression
src/js/data.js          RPA 99/2003 : zones, A, R, β, Pq, ξ, CT, sites
src/js/rpa.js           moteur RPA 99/2003
src/js/data-2024.js     RPA 2024 : zonage Annexe A (58 wilayas, communes), A, I, S/T1/T2/T3, R, QF, CT, limites
src/js/rpa2024.js       moteur RPA 2024
src/js/data-ec8.js      EC8 : γI, sols A–E (types 1/2), q0/αu·α1/kw, Ct, ψ2/φ, limites
src/js/ec8.js           moteur EC8 (forces latérales)
src/js/storeys.js       étages (commun) : distribution, déplacements, P-Δ, Rayleigh
src/js/app.js           état, liaison des champs, rendu, graphiques, export
src/js/report.js        notes de calcul (2003, 2024, EC8)
src/js/i18n.js, i18n-en.js  traduction FR → EN
src/js/zoom.js          zoom / déplacement de la carte RPA 2024
src/vendor/             Chart.js 4.4.1 (MIT)
src/assets/             logo, cartes de zonage 2003 et 2024, figures de régularité
examples/               projets d'exemple (.json, bouton « Ouvrir »)
tests/                  tests :  node --test tests/
```

## Licence

MIT — voir [LICENSE.txt](LICENSE.txt). © 2026 Yahia Daani, Fayçal Goudjil. Chart.js (src/vendor/) : MIT.
