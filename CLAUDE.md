# CLAUDE.md: AIP-PAGE, the AIP FS27 course website

`https://github.com/eth-aip-fs27/AIP-PAGE` (public, `main`), live at https://eth-aip-fs27.github.io/AIP-PAGE/

The participant facing site of AIP FS27, AI Project, ETH Zurich, spring semester 2027. Built on 2026-12-17 from
AINIT-PAGE (`eth-ainit-hs26/AINIT-PAGE`, commit `cab770b`): its code and look, AIP's content. Vite 5, React 18,
`react-router-dom` 6 and TypeScript 5; `base: './'` in `vite.config.ts` and hash routing are load bearing (the site
lives under the `/AIP-PAGE/` subpath). A push to `main` runs `.github/workflows/deploy.yml`: `npm ci`, then
`npm run build` (`scripts/sync-materials.mjs`, `tsc -b`, `vite build`), then GitHub Pages.

This repository is public, so this file is world-readable: no spreadsheet address or id, no e-mail address, no
absolute path of a machine, and nothing from the source repositories besides the names of the copied files and
their commits.

## Content

All content is one typed array, `src/data/weekends.ts` (types in `src/types.ts`). The calendar and the `.ics`
export are derived from it (`src/data/calendar.ts`, `src/lib/ics.ts`).

Source: the AIP FS27 master spreadsheet, sheet Course Syllabus, read on 2026-12-17; the topics worded as in the
info-session deck of 4 December 2026. Lecturers as the spreadsheet names them.

| # | Friday, Saturday | Lecturer | Topic | Agenda |
|---|---|---|---|---|
| 1 | 22, 23 January 2027 | Carlos | Statistical learning theory | on the site |
| 2 | 5, 6 February 2027 | Ami | Agentic AI | not out yet |
| 3 | 19, 20 February 2027 | Carlos | Retrieval-augmented generation | on the site |
| 4 | 5, 6 March 2027 | Ami | Post-training | not out yet |
| 5 | 19, 20 March 2027 | Carlos, Ami | Large-scale AI | not out yet |
| 6 | 16, 17 April 2027 | Carlos, Ami | Team presentations | not out yet |

- The lecturers of a weekend are its `theme` ("Lecturer: Carlos"); who gives a row is its `who`.
- Weekend 1: the agenda is Carlos's of 22 December 2026 ("Weekend 1's agenda" below), in the spreadsheet's time
  grid: each row ends where the next begins; Friday ends at 17:00, Saturday at 13:00 (the weekend template); the
  breaks at the spreadsheet's times. Rows of type `exercise` show "CX" before their title (the page adds it).
  "PyTorch" spelled so in both rows.
- Weekend 3: the spreadsheet's agenda ("Weekend 3's agenda" below).
- Weekends 2, 4, 5 and 6: date, lecturer and topic; the summary "The agenda is not out yet." and one `tba` row per day,
  shown as "To be announced". Their plans in the spreadsheet are drafts and stay off the site.
- Left out until there is data: office hours, polls, projects, Moodle, decks.

## Rooms

Carlos, 30 December 2026: "for each of them, pick the largest one and put it on the website", with space for 50 people.
The rooms are those that the Vorlesungsverzeichnis assigns to the course (277-0001-00, spring semester 2027), read that
day; the seats, in brackets, are those of ETH's Room Information. The site shows the largest room of each day, by name.

| # | Friday | Saturday | Smaller rooms assigned at the same time |
|---|---|---|---|
| 1 | RZ D 8 (80) | RZ D 8 (80) | |
| 2 | RZ D 8 (80) | RZ D 8 (80) | |
| 3 | RZ D 8 (80) | none assigned | |
| 4 | HG E 33.3 (50) | HG E 33.3 (50) | both days HG F 33.2 (14), HG F 33.3 (14) |
| 5 | HG E 33.3 (50) | HG E 33.3 (50) | Friday HG E 42 (32); Saturday HG F 33.2 (14), HG F 33.3 (14) |
| 6 | HG E 33.1 (50) | HG E 33.1 (50) | Friday HG E 42 (32); Saturday HG F 33.3 (14), HG F 33.4 (14) |

- Fields `fridayRoom` and `saturdayRoom` in `src/data/weekends.ts`. They show on the weekend's card, in the head of its page
  and in the head of each day. When only one day has a room, the label names the day ("Fri RZ D 8").

## Materials

Copies, byte for byte, of built pages, under `public/viz/we1/`, of the notebook of PyTorch 1 with its helper
files, under `public/exercises/we1/drw/`, and of the in-class project's notebook with its script, helper files and
rules sheet, under `public/exercises/we1/poker/`; of weekend 3, its pages, under `public/viz/we3/`, and its two
notebooks, under `public/exercises/we3/`, for review. `bash scripts/copy-materials.sh` recopies all of them from the
clones of `eth-aip-fs27/w1-cx-private`, `eth-aip-fs27/w1-lecture-material`, `eth-aip-fs27/w3-lecture-material` and
`eth-aip-fs27/setup`, which sit beside this
folder, compares each copy with `cmp` and prints each repository's commit. It copies what is committed at each
clone's HEAD (`git archive`), so uncommitted work in a clone stays off the site, and it names a clone whose copied
folders hold uncommitted changes. Recopy after every rebuild of a page.

| Copy, under `public/viz/we1/` | Source: repository, folder | Commit |
|---|---|---|
| `linear-algebra/06_recaps/`: the three recaps (below) | `w1-cx-private`, `06_recaps/` | `29a5b5e` |
| `linear-algebra/01_products/`: `01_products_1_inner.html`, `01_products_2_matvec.html`, `01_products_3_matmat.html`, `01_products_4_step.html`, `01_products_5_network.html`, `01_products_6_functions.html` | `w1-cx-private`, `01_products/` | `830d984` |
| `linear-algebra/02_live_coding/`: `02_live_coding_products.html`, `02_live_coding_market.html` | `w1-cx-private`, `02_live_coding/` | `830d984` |
| `linear-algebra/03_exercises/`: `03_exercises.html`, `03_exercises_1_inner.html`, `03_exercises_2_matvec.html`, `03_exercises_3_matmat.html`, `03_exercises_4_fee.html`, `03_exercises_5_network.html` | `w1-cx-private`, `03_exercises/` | `830d984` |
| `linear-algebra/05_market/`: `05_market_1_method.html`, `05_market_2_purchases.html`, `05_market_3_sgd.html`, `05_market_4_batches.html` | `w1-cx-private`, `05_market/` | `b3b8a91` |
| `pytorch-1/`: `index.html`, `1_problem.html`, `2_method.html`, `3_code.html`, `4_kaggle.html` | `w1-lecture-material`, `pytorch-1/` | `986d837` |
| `flop-poker/`: `index.html`, `0_game.html`, `1_problem.html`, `2_method.html`, `3_code.html`, `4_arena.html` | `w1-lecture-material`, `flop-poker/` | `4d54ada` |
| `babylonian-square-root/`: `index.html`, `1_guess.html`, `2_update.html`, `3_live_coding.html` | `w1-lecture-material`, `babylonian-square-root/` | `bc51d0f` |
| `babylonian-square-root-alt/`: `index.html`, `1_guess.html`, `2_method.html`, `3_live_coding.html` | `w1-lecture-material`, `babylonian-square-root-alt/` | `55bc910` |
| `quantum-computing/`: `index.html`, `0_cover.html`, `1_qubits.html`, `2_operators.html`, `3_entanglement.html`, `4_deutsch_jozsa.html`, `5_grover.html` | `w1-lecture-material`, `quantum-computing/` | `6d7cc8a` |

- The recaps: one page each that holds its pieces one at a time under a bar of their buttons, with one Full screen
  button. The bar and Next hold the main track: `06_recaps_1_linear_algebra.html`: parts 1 to 3;
  `06_recaps_2_neural_networks.html`: parts 4 to 6; `06_recaps_3_market.html`: the market's pages 1 to 4;
  `03_exercises/03_exercises.html`: exercises 1 to 5. Coding exercise session N is a detour from part N (page N):
  the button on that part's last frame opens it; Next on its last slide opens the part after, Back on its first
  frame the part's last frame (w1-cx-private G19, 21 December 2026). A piece opens at `#part-2`, `#session-2`,
  `#page-3` or `#exercise-4`; after `&`, the piece's own address (`#part-2&10.3`, `#session-2&step=4`); `&end` its
  last frame. Next after a recap's last piece opens the next recap in the room's order: linear algebra, neural
  networks; neural networks, the exercises. The market and the exercises end after their last piece.
- The recaps load the separate pages from `../01_products/`, `../02_live_coding/`, `../03_exercises/` and
  `../05_market/`, so all of them stay, in sibling folders. The agenda and the Materials list link the recaps,
  the Babylonian square root and its alternative version, PyTorch 1, quantum computing and flop poker only.
- The pages of the coding exercise sessions and the exercise pages load Python from cdn.jsdelivr.net. Offline, Run
  in a session shows the build's recorded run, and the exercise pages answer Run with "Python needs the network.";
  `?replay=solution` on an exercise page shows the build's run of the step's solution.
- The Babylonian square root: `index.html` holds parts 1 and 2 (`1_guess.html`, `2_update.html`) and the live
  coding (`3_live_coding.html`) one at a time under a bar of their buttons, with one Full screen button. A piece opens
  at `#part-1`, `#part-2` or `#session-1`, its own address after `&`. It finds its pieces by the folder's name, so the
  folder keeps the name `babylonian-square-root`. The live coding loads Python from cdn.jsdelivr.net; offline, Run
  shows the build's recorded run.
- The Babylonian square root, alternative version (Carlos, 23 December 2026, beside the current one to compare):
  `index.html` holds parts 1 and 2 (`1_guess.html`, `2_method.html`) and the live coding (`3_live_coding.html`) one at
  a time under a bar of their buttons, with one Full screen button; addresses as the current version's. It finds its
  pieces by the folder's name, so the folder keeps the name `babylonian-square-root-alt`. The live coding loads Python
  from cdn.jsdelivr.net; offline, Run shows the build's recorded run.
- PyTorch 1: `index.html` holds the problem (`1_problem.html`, scenes 1 to 8), the method (`2_method.html`, scene
  9), the code (`3_code.html`, the notebook's code in 12 steps, typed by itself) and Kaggle (`4_kaggle.html`, scenes
  10 to 16) one at a time under a bar of their buttons, with one Full screen button. A piece opens at `#part-1`,
  `#part-2`, `#session-1` or `#part-4`, its own address after `&`. Scene 16 links the notebook in Colab (a new tab).
  The pages load nothing from the network and show no data of the competition: the examples are invented, the scores
  are those of the published notebook's run of 24 December 2026.
- Quantum computing, the AI seminar: `index.html` opens with the cover (`0_cover.html`), then holds the five pages, from
  bits to qubit arrays (`1_qubits.html`), quantum operators (`2_operators.html`), entanglement (`3_entanglement.html`),
  the Deutsch-Jozsa algorithm (`4_deutsch_jozsa.html`) and Grover's algorithm (`5_grover.html`), one at a time under a
  bar of their buttons, with one Full screen button. A page opens at `#part-1` to `#part-5`, its own address after `&`. It finds its pages by the
  folder's name, so the folder keeps the name `quantum-computing`. The pages load nothing from the network.
- The notebook of PyTorch 1 (DRW Crypto Market Prediction) and its two helper files: `public/exercises/we1/drw/`
  (`drw_template.ipynb`, `drw_prepare.py`, `drw_finish.py`), from `setup`, `w1-pytorch/drw-template/`, commit
  `366b80f`. The agenda links the notebook as Colab opens it from this repository on GitHub (`DRW_NOTEBOOK` in
  `src/data/weekends.ts`); its first cell downloads the two helper files from the site. The data of the competition
  stays on Kaggle and Colab: its rules limit it to taking part in the competition.
- Flop poker, the opening of the in-class project: `index.html` holds the game (`0_game.html`, scenes 1 to 4), the AI
  (`1_problem.html`, scenes 5 to 8), the method (`2_method.html`, scenes 9 and 10), the code (`3_code.html`, the
  template's code in 12 steps, typed by itself) and the arena (`4_arena.html`, scenes 11 to 15) one at a time under a
  bar of their buttons, with one Full screen button. A piece opens at `#part-0`, `#part-1`, `#part-2`, `#session-1` or
  `#part-4`, its own address after `&`. It finds its
  pieces by the folder's name, so the folder keeps the name `flop-poker`. Scene 15 links the notebook in Colab and
  the script (a new tab). The pages load nothing from the network; the scores are those of a run of the published
  template. The arena, its address and the teams' tokens stay off the site.
- The in-class project's notebook (flop poker), the script it is built from and its three helper files:
  `public/exercises/we1/poker/` (`poker_template.ipynb`, `poker_template.py`, `flop_poker.py`, `poker_prepare.py`,
  `poker_finish.py`), with the data of a rehearsal of the arena (`data_rehearsal.npz`, which the notebook takes while no
  data file of the arena lies beside it), from `setup`, `w1-project/template/`, commit `eb118ef`. The agenda links the notebook as Colab
  opens it from this repository on GitHub (`POKER_NOTEBOOK` in `src/data/weekends.ts`) and the script as a file of
  this site (`POKER_SCRIPT`); the notebook's first cell, and the script's, download the three helper files from the
  site.
- The rules sheet of flop poker, one A4 page: `public/exercises/we1/poker/flop_poker_rules.pdf`, from `setup`,
  `w1-project/rules/rules.pdf`, commit `e6b8669`, linked beside the notebook (`POKER_RULES`; Carlos, 23 December 2026:
  "Course site"); a click saves the file. It gives the order of the morning without times.
- Weekend 3, a sketch for Carlos's review (24 December 2026: "publish it on the website so I can review it"):
  `public/viz/we3/matchmaker-sketch/index.html`, one file, from `w3-lecture-material`, `similarity/sketch/`, commit
  `a5e82f4`. Linked on weekend 3's page; its 18 slides load nothing from the network, its two exercises (`#19`, `#20`) load
  Python from cdn.jsdelivr.net (Pyodide 0.27.8) as they open; it asks search engines to leave it out.
- Weekend 3, the sketch on contrastive learning (speed dating, then the useless shop), for Carlos's review (24 December
  2026: "publish on the website as soon as they have something I can review"):
  `public/viz/we3/contrastive-learning-sketch/` (`index.html` and the pages `1_speed_dating.html`,
  `2_speed_dating_training.html`, `3_useless_shop.html`, `softmax.html`, `4_useless_shop_training.html`,
  `softmax_rows.html`; the speed dating's two scenes stand on `1_speed_dating.html`, the shop's two on
  `3_useless_shop.html`, and the addresses of the old second and fourth page lead to their slides there), from `w3-lecture-material`,
  `contrastive-learning/sketch/`, commit `c29d980`. Linked on weekend 3's page; its files load nothing from other
  hosts and ask search engines to leave them out.
- Weekend 3, the sketch on HNSW (Lonely Socks AG), for Carlos's review (24 December 2026: "publish on the website as
  soon as they have something I can review"): `public/viz/we3/hnsw-sketch/` (`index.html`, `1_lonely_socks.html`,
  `2_the_search.html`, `3_building_the_map.html`, `2_the_search_in_python.html`, `3_building_the_map_in_python.html`),
  from `w3-lecture-material`, `hnsw/sketch/`, commit `6e8775d`. One page with all parts and one chip (Carlos, 24 December 2026:
  "merge all the chips into one and all the visualizations into one"); the other five files lead its old addresses to
  the same slide. It loads nothing from other hosts and asks search engines to leave it out.
- Weekend 3, the sketch on agentic RAG (The lost parcels), for Carlos's review (25 December 2026: "Yes, do a first
  sketch with simple drawings and animations"): `public/viz/we3/agentic-rag-sketch/index.html`, one page with all its
  parts and one chip, from `w3-lecture-material`, `agentic-rag/sketch/`, commit `52d8a69`. Its chip stands in the row of the
  lecture Agentic RAG. It is told with the dogs of the search page; the version with two lists is in the archive of
  `w3-lecture-material` (29 December 2026: "We keep the version with the dogs, archive the other one"), and
  `public/viz/we3/dogs-agentic-rag-sketch/index.html` leads the old address of the version with the dogs to the same
  slide of the page. The page's bar links the video game, `game.html` beside it (29 December 2026: "a "video game"
  version where you can answer the questions from the customers"), which has no chip. They load nothing from other hosts
  and ask search engines to leave them out. A new version: that folder's `source/check/publish.sh`.
- The sketch of the page on search on a map (Where is the sausage?), for Carlos's review (28 December 2026: "I don't know where
  to place it yet, but so have it around"): `public/viz/we3/sausage-sketch/index.html`, one page with five parts, an
  exercise session ("Your turn", slides 31 to 36: the participant runs the two algorithms by clicking) and two optional parts, from
  `w3-lecture-material`, `graph-search/sketch/`, commit `09fbf04`. Its chip stands first in the row Friday 10:00, Search algorithms and agentic RAG.
  Beside it the alternative version without fog (29 December 2026: "Produce an alternative version where there is no fog. You see
  the whole map at once and put it on the website"): `public/viz/we3/sausage-sketch-alt/index.html`, `whole-map.html` in the same
  folder of `w3-lecture-material`, same commit, the same slides and clicks, with a chip of its own after the first one. One source builds both: a
  change recopies both. They load nothing from other hosts and ask search engines to leave them out.
- Weekend 3, the exercise on agentic RAG, for Carlos's review (25 December 2026: "Build it"): a notebook with five tasks,
  its two helper files and the notes with the language model's replies: `public/exercises/we3/lost-parcels/`
  (`lost_parcels.ipynb`, `parcels_prepare.py`, `parcels_finish.py`, `parcels.json`), from `w3-lecture-material`,
  `agentic-rag/notebook/`, commit `9a01db1`. Weekend 3's page links the notebook, as Colab opens it, in the row Friday
  14:00; its first cell downloads the other three files from here. A new version: that folder's `dev/publish.sh`.
- Weekend 3, the opening of the in-class competition WattBot (Carlos, 24 December 2026: "Now prepare a visualization
  explaining the competition, just as the DRW competition in weekend 1"): `public/viz/we3/wattbot/` (`index.html`,
  `1_problem.html`, `2_method.html`, `3_code.html`, `4_kaggle.html`), from
  `w3-lecture-material`, `competition/page/`, commit `4073265`. `index.html` holds the four pieces one at a time under a bar; a
  piece opens at `#part-1`, `#part-2`, `#session-1` or `#part-4`. The pages load nothing from other hosts and ask search
  engines to leave them out. A new version: that folder's `publish.sh`.
- Weekend 3, the notebook of the in-class competition (WattBot: questions to 119 papers), for Carlos's review (24
  December 2026: "Lets do wattbot"), with its three helper files and two data files, and the texts of the competition's
  pages on Kaggle as one page (`kaggle.html`): `public/exercises/we3/wattbot/` (`wattbot_template.ipynb`,
  `wattbot_prepare.py`, `wattbot_finish.py`, `wattbot_metric.py`, `papers.csv`, `practice.csv`, `kaggle.html`), from
  `w3-lecture-material`, `competition/`: `template/`, `data/` and `kaggle/`, commit `f88e1ef`. Weekend 3's page links the
  notebook, as Colab opens it; the notebook downloads its five files from here and the papers from arXiv's public copy.
  The hidden questions and their answers stay off the site.
- Nothing else of those repositories is copied. `public/` holds these copies and `favicon.svg`.

## Weekend 1's agenda

Carlos, 22 December 2026 (dictated): Friday 08:00 "Recap: linear algebra and neural networks", 10:00 stochastic
gradient descent, 12:00 the competition with the PyTorch 1 visualization, 14:00 the competition continued, 15:00 to
17:00 quantum computing; Saturday 08:00 to 10:00 flop poker, 10:30 to 13:00 one block "Project work", nothing else
in it. Foundation models and PyTorch 2 left weekend 1's agenda. The master spreadsheet holds the same rows.

AI seminars (Carlos, 22 December 2026): a special block, this time on quantum computing, highlighted in a colour of
its own. A row whose title starts with "AI seminar" gets the class `srow--seminar` (`src/lib/seminar.ts`): a purple
tint, a purple bar at its left and a purple title; the hover preview colours its title. The master spreadsheet has
the same rule, a conditional format on text that starts with "AI seminar".

| Row | Chips, left to right |
|---|---|
| Friday 08:00, Recap: linear algebra and neural networks | Linear algebra, Neural networks |
| Friday 09:00, CX Recap: linear algebra and neural networks | Exercises 1 to 5 |
| Friday 10:00, Stochastic gradient descent | Babylonian square root, Babylonian square root, alternative version, Market |
| Friday 10:30, Coffee break | |
| Friday 11:00, CX Stochastic gradient descent | |
| Friday 12:00, PyTorch 1 | Visualization |
| Friday 13:00, Lunch break | |
| Friday 14:00, CX PyTorch 1 | Notebook |
| Friday 15:00, AI seminar: quantum computing | Visualization |
| Friday 15:30, Coffee break | |
| Friday 16:00, AI seminar: quantum computing | none: one chip, at 15:00 (Carlos, 29 December 2026) |
| Saturday 08:00, Flop poker (Project, Carlos) | Visualization |
| Saturday 09:00, CX Flop poker | Notebook, Script, Rules |
| Saturday 10:00, Coffee break | |
| Saturday 10:30, Project work (Project) | |

Placement of the chips is the coordinator's call (Carlos, 18 December 2026: "put this into the website, wherever you
consider pertinent"). The old part 7 (any curve) and exercise 7 are archived (w1-cx-private R16, 24 December 2026);
round 6 (28 December 2026) archived part 5, the layer: the neural network is part 5, the eight functions are part 6.
Carlos, 19 December 2026: one chip per recap. Carlos, 20 December 2026: the recaps' main track holds the
visualizations, and a coding exercise session is a detour from its part. Linear algebra: parts 1 to 3; Neural
networks: parts 4 to 6; Market: the market's pages 1 to 4. No chip and no Materials entry for a session. Each chip is
also in the weekend's Materials list: Recaps, Visualizations, Coding exercises.

## Weekend 3's agenda

The master spreadsheet's rows, read on 25 December 2026, after Carlos's change of that evening: "I updated the master
spreadsheet. This is the new truth". Carlos, 24 December 2026: "I'm looking for the chips and the weekend schedule
there." Every page or notebook of weekend 3 that can be opened gets a chip in its row and an entry in the Materials
list, sketches too. The spreadsheet's agenda still changes: read it again before editing these rows.

Carlos, 29 December 2026: first the search algorithms, then agentic RAG, then HNSW. The two topics changed places
together with their exercises, in the spreadsheet and here.

| Row | Chips, left to right |
|---|---|
| Friday 08:00, Contrastive learning and cosine similarity | Matchmaker, Speed dating, The useless shop |
| Friday 09:00, CX Contrastive learning | |
| Friday 10:00, Search algorithms and agentic RAG | Where is the sausage?, Where is the sausage? Alternative version, The lost parcels |
| Friday 10:30, Coffee break | |
| Friday 11:00, CX Agentic RAG | Notebook |
| Friday 12:00, HNSW | Lonely Socks AG |
| Friday 13:00, Lunch break | |
| Friday 14:00, CX HNSW | |
| Friday 15:00, AI seminar | |
| Friday 15:30, Coffee break | |
| Friday 16:00, AI seminar | |
| Saturday 08:00, WattBot (Project) | Visualization; the notebook's one chip is at 09:00 (Carlos, 29 December 2026) |
| Saturday 09:00, CX WattBot | Notebook |
| Saturday 10:00, Coffee break | |
| Saturday 10:30, Project work (Project, TAs) | |

## Changes to AINIT-PAGE's code

- `Session.who`, shown after a row's type tag (`.srow__who`).
- The `.ics`: the weekends as all-day events, and the rows of every agenda that is out as timed events in
  Europe/Zurich (a VTIMEZONE; lines folded at 75 octets). Breaks included, `tba` rows left out.
- `calendarMonths` derived from the weekends; the day heads' dates from `startISO`; `viz(n, name, page)` takes a page
  of a folder, `index.html` by default, as on BMAI-PAGE.
- No hover preview for a weekend without a lecture or project row.
- Removed: the office hours page, its data, client and styles, the Apps Script, `docs/`, the hero's buttons, every
  AINIT material; `public/favicon.svg` redrawn with the letters AIP.
- Text in ASCII punctuation: commas in place of the middle dots, hyphens in the date ranges.

## History

- 2026-12-17: the site built and published (AIP-PAGE `039cf94`), the module at w1-cx-private `ab76c6b`.
- 2026-12-17: round 2 of the module copied, w1-cx-private `7d53767`: Full screen on the visualization, the
  prompt in the live coding, the numeral whole, Out shows only what the code prints, matrices one row per line.
- 2026-12-17: the Babylonian square root page recopied, w1-lecture-material `dc90f80`: part numbers in its
  bar to jump between its three parts, the minimal look, new fonts and the Rosetta background (`img/`).
- 2026-12-17: round 3 of the module copied, w1-cx-private `23c8759`: the items as sticker drawings
  (bottles, a coffee bag, a pawn), each with its initial on its left; larger heads.
- 2026-12-17: part 4 of the module, the activation, copied, w1-cx-private `c738f60`: page 4 (the shipping fee
  with the step), session 4, exercise 4; on the agenda after Live coding 3 and Exercise 3.
- 2026-12-17: the minimal pass of parts 1 to 3 copied, w1-cx-private `f51250d`: one or two sentences on screen
  at a time, a remark a scene of its own; 28 scenes in all.
- 2026-12-17: part 5 of the module, the layer, copied, w1-cx-private `68eac52`: page 5 (the fee as a chain),
  session 5, exercise 5; chips "Layer", "Live coding 5", "Exercise 5".
- 2026-12-17: part 6 of the module, the neural network, copied, w1-cx-private `6db52cd`: page 6 (two layers),
  session 6, exercise 6; chips "Neural network", "Live coding 6", "Exercise 6".
- 2026-12-17: the Babylonian square root page recopied, w1-lecture-material `aa181a7`: part 2 each guess then its
  update, part 3 one column per Next, part 4 Python (`js/scenes/40-code.js`, `fonts/lmmono10-regular.otf`).
- 2026-12-17: part 7 of the module, any curve, copied, w1-cx-private `c11b5e7`: page 7 (step lamps on one input
  follow a curve), session 7, exercise 7; chips "Any curve", "Live coding 7" in the 10:00 row, "Exercise 7" in
  the 11:00 row.
- 2026-12-18: the gradient descent page copied, w1-lecture-material `f19e3ae`: part 1 tells the story (2 gur of
  barley cost 7 shekels of silver); chip "Gradient descent" after "Babylonian square root" in the 10:00 row.
- 2026-12-18: the gradient descent page taken off the site, archived in w1-lecture-material `56db1f6` (Carlos: "we
  have to archive the current visualizations for gradient descent because I have a new concept").
- 2026-12-18: the market of Ur, page 1 (Nanni's method: gradient descent on one purchase), copied, w1-cx-private
  `893c88c`; chip "The market" after "Babylonian square root" in the 10:00 row; parts 1 to 7 recopied with the kit's
  motions. The page's last button opens the market's live coding page, which comes next.
- 2026-12-18: the module and the market recopied, w1-cx-private `70ccb1e`: on an iPhone or an iPad the pages show
  each click at once, without motions (`?motion=1` plays them); the market's page 1 closed on an iPhone after scene 1.
- 2026-12-18: the module and the market recopied, w1-cx-private `9b2fc3d`: motions play on iPhones and iPads again,
  each drawing layer of a page cut to its ink (the market's heaviest click in WebKit at 3x: 152 MB of bitmaps, was
  2081 MB); a scene's first click fades in its new ink.
- 2026-12-18: the market's live coding page, session 1 (Nanni's method in 9 steps), copied, w1-cx-private `879b8b3`;
  chip "Market live coding 1" after "The market" in the 10:00 row. Its last button opens the market's page 2,
  which comes next.
- 2026-12-18: the market's live coding page recopied, w1-cx-private `e22d9be`: its buttons to the market's pages 2
  to 4 left out until those pages are built (each gave a 404).
- 2026-12-18: the market's page 1 recopied, w1-cx-private `17a2b51`: its last scene, A.16, plays round 1 click by click
  and rounds 2 to 30 as a movie, theta hat's entries changing round by round (Carlos: "I want to see in the last part
  how theta changes at each iteration"); 73 clicks.
- 2026-12-18: the market's live coding page recopied, w1-cx-private `73427d6`: session 1, steps 10 to 12 (section
  C), two goods round by round on a heat map of the loss with its two slices, then the sealed prices; every page
  recopied with the kit's heat map (setup `0a99ecf`).
- 2026-12-18: the market's page 2 (many purchases: Ea-nasir's ledger, the mean loss, every entry at once) copied,
  w1-cx-private `b75789d`; chips "Market 1" (was "The market") and "Market 2" after "Market live coding 1" in the
  10:00 row; every page recopied with the kit's clip of a layer's motion (setup `7465d11`). Page 2's last button
  opens the market's live coding session 2, one slide until it is built.
- 2026-12-19: the market's live coding page recopied, w1-cx-private `b3472fb`: session 2, the ledger in Python, steps
  1 to 7 (section E: predictions, the mean loss, one hop per entry, all at once, 300 epochs, the seal broken); chip
  "Market live coding 2" after "Market 2" in the 10:00 row. Its steps 8 to 10 (Ea-nasir's full ledger) come next.
- 2026-12-19: the market's live coding page recopied, w1-cx-private `5a784d6`: session 2, steps 8 to 10 (section F,
  Ea-nasir's full ledger of 200 purchases of 20 goods as a wall of cells, 100 epochs run live, the 20 prices found
  against the sealed ones); every page recopied with the kit's wall (setup `5441f6e`).
- 2026-12-19: the market's pages 3 and 4 copied, w1-cx-private `d3202ff`: page 3 (SGD: one purchase per step, an
  epoch as a movie of 200 steps, the race against full batch) and page 4 (mini-batches, fades only); chips "Market 3"
  and "Market 4" after "Market live coding 2" in the 10:00 row. Page 3's last button opens the market's live coding
  session 3, one slide until it is built; page 4's opens part 7, any curve.
- 2026-12-19: the market's live coding page recopied, w1-cx-private `ebbd4b2`: session 3, SGD in Python (one purchase
  per step on the wall of 200 purchases, a step of SGD, 5 epochs raced against full batch, the 20 prices found against
  the sealed ones); chip "Market live coding 3" between "Market 3" and "Market 4" in the 10:00 row. The market's four
  pages and three sessions are complete.
- 2026-12-19: parts 1 to 7 of the module recopied, w1-cx-private `2bc4aca`: parts 1 to 3 with the market's motions
  (stickers and entries pop in, each cost of page 1 by its pairs lighting up and their products flying to it, the
  entries of Xu and XU flying from their tubes to their places); parts 4 to 7 unchanged on screen.
- 2026-12-19: parts 1 to 7 of the module recopied, w1-cx-private `9aa21e5`: parts 4 to 7 with the market's motions (the
  lamps turn in on their places, a lamp that lights later turning from 0 to 1; the lines of the chains, the curve and
  the stairs draw on; the miss pulses; the results fly from their tubes to their boxes); parts 1 to 3 unchanged.
- 2026-12-19: the live coding pages, the exercises and the Babylonian square root recopied, w1-cx-private `fc7f2cc`,
  w1-lecture-material `72990f2`: one expected action in the foot (Run active only while code waits to run, the button
  beside it Skip, then Next; the expected button solid), Type types the whole cell, Full screen on an iPad (the
  Fullscreen API in place of the Home Screen card); the Babylonian page's Full screen button; the pages of scenes
  unchanged.
- 2026-12-19: the market's pages and its live coding page recopied, w1-cx-private `7e59dd0`: page 1 anew (eps = 1;
  the loss of the guess a scene of its own; the card from A.8 on; the hop's plot to scale; 17 scenes, 87 clicks); the
  market 34 scenes; session 1 with eps = 1 and `random.choice`.
- 2026-12-19: the live coding pages and the exercises recopied, w1-cx-private `7002602`: the Full screen button also
  on a computer whose browser window is full screen or that runs the page as an installed app.
- 2026-12-20: the market's live coding page, the market's pages and the exercises recopied, w1-cx-private `1951822`:
  session 1's pictures anew (the card of Nanni's method; theta . x pair by pair; the hop's plot to scale; step 9's run
  plays the prices round by round and ends on the envelope; steps 10 to 12 with quadratic slices, theta, x and y, rounds
  2 to 20 played, the sealed prices beside the found ones); the products' live coding page and the exercises with the
  shell's new order of leaving parts.
- 2026-12-20: the market's live coding page, the market's pages and the exercises recopied, w1-cx-private `a71c46b`:
  the runs of sessions 2 and 3 play epoch by epoch, then the sealed prices beside the found ones; theta one column of
  20 on the wall; page 3's theta hat one column of 20, the sealed theta beside it in G.4; the shell paints the picture
  before a step still; the products' live coding page and the exercises with that shell.
- 2026-12-20: the recaps copied from w1-cx-private `1a05084`: chips "Linear algebra" and "Neural networks" in the 08:00
  row, "Exercises 1 to 6" in the 09:00 row, "Market" after "Babylonian square root" in the 10:00 row, in place of the
  chips of the parts, the sessions, exercises 1 to 6 and the market's pages; "Any curve" and "Live coding 7" in the
  neural networks' recap. The Materials list links the same pages; the separate pages stay, as the recaps load them.
- 2026-12-21: every page recopied, w1-cx-private `a96f148`: the kit of round 4's R1 (setup b2280e6) inlined, its
  new colours, goods and icons used by no page yet.
- 2026-12-21: `scripts/copy-materials.sh` copies the Babylonian square root from w1-lecture-material `72990f2` while
  its new version is built there; the copy on the site unchanged.
- 2026-12-21: the notebook of PyTorch 1 and its two helper files copied, setup `af85a49`: chip "Notebook" in the
  16:00 row (CX PyTorch 1), which opens it in Colab; in the Materials list under Coding exercises (Carlos: "publish
  them"). The model without dropout; the setup steps in the notebook's first cell.
- 2026-12-21: every page recopied, w1-cx-private `61fd046`: round 4's R4, the goods of Ur (oil, raisins, stool),
  shekels, purchases and the carrier in the parts, the sessions and the exercises.
- 2026-12-21: the Babylonian square root copied anew, w1-lecture-material `1214cdc`, in AIP's kit: parts 1 to 3 and a
  live coding whose loop plays line by line, held by `index.html` (Carlos: "Convert everything into the visual style
  format that we have for the AIP"); `css/`, `js/`, `fonts/` and `img/` removed.
- 2026-12-21: every page recopied, w1-cx-private `a254145` (G19): the coding exercise sessions off the recaps' main
  track, detours from their parts; "Coding exercise session N" on screen; Materials and weekends.ts comments and
  labels.
- 2026-12-21: the Babylonian square root's live coding recopied, w1-lecture-material `2990e88`: the label 47 above
  the squares, a line from it to the square of 47, clear of every square's edge; one marked row in the play.
- 2026-12-21: every page recopied, w1-cx-private `f0a7cf7` (F1): Back and Next faded per click; the coding exercise
  sessions' Prompt row inside the margin in a recap's frame.
- 2026-12-21: every page recopied, w1-cx-private `0dd7225`: the kit of round 4's R2 (the inner product motion, the
  dimension lines) inlined, used by no page yet.
- 2026-12-21: every page recopied, w1-cx-private `cd053bd` (G20): the market's page 1 with the inner product motion and
  the envelope's reveal; page 2 anew (two purchases, the heat map, a guess, the losses, the toy run).
- 2026-12-21: every page recopied, w1-cx-private `b03857e`: the kit of round 4's R3 (the stack) inlined, used by no
  page yet.
- 2026-12-21: every page recopied, w1-cx-private `d2fd1bb` (R5): parts 1 to 3 with the math first, the inner product
  motion, dimension lines and the icons of the totals.
- 2026-12-21: every page recopied, w1-cx-private `4b542f9` (R6): sessions 1 to 3 and exercises 1 to 3 with rings,
  fast inner products and dimension lines.
- 2026-12-22: every page recopied, w1-cx-private `8911d44` (R7): parts 4 and 5 in rows on the stack (the lamps
  below the row, the charges v a row, the step phi); sessions 4 and 5 and exercises 4 and 5 alike.
- 2026-12-22: every page recopied, w1-cx-private `2b5d056` (R8): parts 6 and 7 in rows on the stack, sessions 6
  and 7 and exercises 6 and 7 alike; the kit without `DL.Chain` (setup `4289b4b`) inlined.
- 2026-12-22: PyTorch 1's visualization copied, w1-lecture-material `e14888f`: `public/viz/we1/pytorch-1/` (the
  problem, the method, the code, Kaggle); chip "Visualization" in the Friday 15:00 row, Materials under
  Visualizations. `drw_prepare.py` recopied from setup `737db6e` (its seed comment without dropout).
- 2026-12-22: every page recopied, w1-cx-private `195da20` (R9): the market on the kit's inner product (page 1:
  A.5 symbolic, A.9 fast; the market's live coding fast); the kit without the drawings aqua, kaffee and game, its
  `pairFly` an alias of the fast mode (setup `58f87cb`), inlined.
- 2026-12-22: the in-class project's flop poker copied. The visualization, w1-lecture-material `f6f1aa6`:
  `public/viz/we1/flop-poker/` (the problem, the method, the code, the arena); chip "Visualization" in the Saturday
  10:30 row, Materials under Visualizations. The notebook, its script and its three helper files, setup `64bab24`:
  `public/exercises/we1/poker/`; chips "Notebook" and "Script" in the Saturday 11:00 row, Materials under Coding
  exercises (the notebook's entry left off the page, as the visualization opens it). `copy-materials.sh` sections 5
  and 6.
- 2026-12-22: every page recopied, w1-cx-private `ca6703d` (R11): R10's layout defects fixed (the sessions' tabs,
  session 4's step 5, session 7's graph, the ten steps above Back and Next, exercises 5 and 7, scenes 18, 19, 37, 39,
  41 and 46); words, numbers and motions unchanged; the kit unchanged.
- 2026-12-22: weekend 1's agenda reworked to Carlos's of 22 December ("Weekend 1's agenda"): the recap at 08:00 and
  09:00 (Exercise 7 there), stochastic gradient descent at 10:00 and 11:00, PyTorch 1 at 12:00 and 14:00, quantum
  computing at 15:00 and 16:00; Saturday flop poker at 08:00 and 09:00, "Project work" at 10:30. Materials entries of
  flop poker named "Flop poker".
- 2026-12-22: flop poker recopied, w1-lecture-material `0fa6c48`: no clock time on the page (Carlos, 22 December
  2026): scene 8 without the clock, scene 10 without it; 99 clicks.
- 2026-12-22: the Babylonian square root recopied, w1-lecture-material `43143e6` (Carlos, 22 December 2026): scene 1
  "Babylonian square roots" first (the tablet YBC 7289); parts 2 and 3 one part, `2_update.html` (`3_rule.html`
  removed); the live coding `3_live_coding.html` (was `4_live_coding.html`), its guess `theta = 3`, its three parts on
  every step; `scripts/copy-materials.sh`, section 2, its files.
- 2026-12-22: every page recopied, w1-cx-private `4b25d15` (R13): the stool in Azure, painted, no brown (the kit's
  tokens Azure, AzureWord, AzureHalo; setup `102b731`), inlined; words, numbers and motions unchanged.
- 2026-12-22: the quantum computing rows renamed "AI seminar: quantum computing" and highlighted, with any row whose
  title starts with "AI seminar" (`src/lib/seminar.ts`, `.srow--seminar`, `--eth-purple`), as in the master
  spreadsheet.
- 2026-12-22: PyTorch 1's visualization recopied, w1-lecture-material `9b166a4`: no clock time on the page (Carlos,
  22 December 2026); scene 2 and scene 10 without one.
- 2026-12-22: the notebook of PyTorch 1 recopied, setup `e16ff3b`: the visible cells inline, without functions
  (Carlos, 22 December 2026); `show_results(predictions, labels)`, one plot; the submission's message without a
  duration.
- 2026-12-22: the Babylonian square root recopied, w1-lecture-material `a1bca7c` (Carlos, 22 December 2026,
  its `REQUEST.md` section 12): scenes 9 "A new guess from the old" and 10 "Five tables" (the rule theta_new =
  theta_old + alpha (y - theta_old x theta_old); Ana's table in full, the five tables to 6.856); the live coding one
  step, the loop, the rule on its picture; only this folder copied (the other folders' newer commits are their
  sessions' to publish).
- 2026-12-22: the market recopied, w1-cx-private `def0402` (G21): page 1's method named the Babylonian method; A.16 the
  whole nabla's step, then alpha's; A.17 round 2 with a positive nabla, the prices flying into the TeX row; A.18 theta*
  and theta hat with nearly the same price, too little data; session 1 and the market's recap with page 1's numbers;
  only this folder copied.
- 2026-12-22: `drw_prepare.py` of PyTorch 1's notebook recopied, setup `a21823c`: Kaggle's tool's notice of a newer
  version left out of the notebook's output; the notebook and `drw_finish.py` unchanged.
- 2026-12-22: the Babylonian square root recopied, w1-lecture-material `22a17bf` (Carlos, 22 December 2026): no blank
  frame between its pieces (the piece shown stays until the next one has drawn its first frame; the next piece loaded
  ahead), as PyTorch 1's holder; only this folder copied.
- 2026-12-22: the module recopied, w1-cx-private `0a3d6f4` (R15): the kit of setup `f09e612` inlined (the fee stack, the
  lamps' icons, the road, `S.eclipse`), the pages' words, numbers and motions unchanged; the live coding's Skip on a
  session's last frame ends a typing run or a play on the step; only this folder copied.
- 2026-12-22: the quantum computing visualization copied, w1-lecture-material `fb5fabd` (Carlos, 22 December 2026:
  "Let's finish, publish this into the website."): `public/viz/we1/quantum-computing/` (the holder and its five
  pages); chip "Visualization" in the Friday 15:00 and 16:00 rows (AI seminar: quantum computing), Materials under
  Visualizations; `copy-materials.sh` section 7; only this folder copied.
- 2026-12-22: PyTorch 1's visualization recopied, w1-lecture-material `6e85a37` (Carlos, 22 December 2026: "Please
  publish all this, always publish after changes from now on"): no blank between its pieces (the next piece shown
  once its first frame is drawn; the next piece loaded ahead); the order book's drawings as grey icons; the numbers
  of the inline notebook's run of 22 December; the code page without a duration and without the submission's date;
  only this folder copied.
- 2026-12-22: the Babylonian square root recopied, w1-lecture-material `55201a6` (Carlos, 22 December 2026): a grid
  in scene 4, cells of 1 inside the squares, cells of 0.1 in the corner seen 10 times larger; only this folder copied.
- 2026-12-22: the Babylonian square root recopied, w1-lecture-material `b044a46` (Carlos, 22 December 2026: "1, 2
  and 3"): each scene's number also in wedges; the tables of scenes 5 to 10 on clay tablets; scene 10's click 5, the
  square root of 47 in base 60, 6;51,20, in wedges; only this folder copied.
- 2026-12-22: the Babylonian square root recopied, w1-lecture-material `4526739` (Carlos, 22 December 2026: "The zoom
  is showing the grid at the exact same scale"): the corner seen 10 times larger shows the squares' cells of 1 10
  times larger, in place of cells of 0.1; only this folder copied.
- 2026-12-22: the Babylonian square root recopied, w1-lecture-material `76d7dc4` (Carlos, 22 December 2026: "Add the
  grid to slide 2 onwards"): the grid in scenes 2 and 3 as well; only this folder copied.
- 2026-12-22: the quantum computing visualization recopied, w1-lecture-material `357d044` (Carlos's review of 22
  December 2026): a separator before each part of every page; the qubit array's colours; page 2's emulator and lines
  to matrix; page 4's run; Grover's algorithm on a lock of three dials; only this folder copied.
- 2026-12-22: the module recopied, w1-cx-private `fa2172b` (RH): no blank between two pieces of a recap, the next piece
  loaded hidden under the shown one and shown once it has drawn its first frame, the next page of the engine loaded
  ahead; every page rebuilt with the new `piece.js`, words, numbers and motions unchanged; only this folder copied.
- 2026-12-22: the Babylonian square root recopied, w1-lecture-material `25f1228` (Carlos, 22 December 2026: "Yes, add
  it"): the grid of cells of 1 in the live coding's squares as well; only this folder copied.
- 2026-12-22: the Babylonian square root recopied, w1-lecture-material `ebef53a` (Carlos, 22 December 2026, its
  `REQUEST.md` section 17): scene 5 the update from each guess to the next; scene 6 each ideal update worked as 6.8557
  minus the guess, the result flying to its place; scene 8 the signs as lit cells; scene 9 vertical rules between Ana's
  columns; scene 10 without base 60; only this folder copied.
- 2026-12-22: flop poker recopied, w1-lecture-material `e0df871` (Carlos, 22 December 2026, its `REQUEST.md` section
  2): scenes 1 to 6 reworked from a review of how to teach the game (a recap of poker, whose cards are whose, the
  bets as rows of chips, each of the four actions played out on the table); 11 scenes, 106 clicks; no blank between
  its pieces, as PyTorch 1's holder; only this folder copied.
- 2026-12-22: the module recopied, w1-cx-private `5b052f7` (K1): the kit of setup `a1c29b0` inlined (colours by role,
  `DL.Wall`'s `shades`), the pages' words, numbers, colours and motions unchanged; only this folder copied.
- 2026-12-23: the quantum computing visualization recopied, w1-lecture-material `25350df` (Carlos, 23 December 2026,
  its `REQUEST.md` section 4): Grover's algorithm reworked (the electronic lock and its needle, applications, guessing
  against Grover's queries, Grover's idea with a counter of the queries of the lock, Grover's rotation one alpha at a
  time); 15 scenes, 61 clicks; the other four pages and the holder unchanged; only this folder copied.
- 2026-12-23: the poker notebook, its script and `poker_finish.py` recopied, setup `f30a66a`: the code inline, as DRW's
  notebook (Carlos, 22 December 2026): no `def` in the visible cells, `show_results(model)`; the visualization's code
  page still shows the version before; only this folder copied.
- 2026-12-23: the module recopied, w1-cx-private `359c41f` (CK): the kit's captions inlined; session 4, step "Price
  and weight", its sentence a caption beside the row x W; the pages' words, numbers and motions as before; only this
  folder copied.
- 2026-12-23: PyTorch 1's visualization recopied, w1-lecture-material `c1338d7`: the kit with the eclipse, the colours
  by role and the captions inlined; the pages look as before; only this folder copied.
- 2026-12-23: flop poker recopied, w1-lecture-material `65b2405`: weekend 1's conventions as in PyTorch 1 (the colours
  by role, a sentence about one object as a caption beside it, ReLU by the eclipse); 11 scenes, 108 clicks; the code
  page still shows the notebook before `f30a66a`; only this folder copied.
- 2026-12-23: the Babylonian square root, alternative version, copied, w1-lecture-material `7be7f19` (Carlos, 23 December
  2026: "Have it on the website together with the current version, because I want to compare the 2 of them"):
  `public/viz/we1/babylonian-square-root-alt/` (six guesses and their table; the method's four steps automated, L,
  nabla and the update; a live coding of five steps, the loop by indenting them); chip "Babylonian square root,
  alternative version" in the Friday 10:00 row after the current version's, Materials under Visualizations;
  `copy-materials.sh` section 8; only this folder copied.
- 2026-12-23: PyTorch 1's visualization recopied, w1-lecture-material `c5ec839`: an introduction to DRW for laymen
  (scenes 1 to 8), Kaggle anew (scenes 10 to 14), sentences as captions beside their objects, colours by role; only
  this folder copied.
- 2026-12-23: flop poker recopied, w1-lecture-material `8937983`: the code page on the notebook as published (`f30a66a`,
  its code inline) in 12 steps, the training loop in PyTorch 1's order; the arena's captions beside their objects; 11
  scenes and 12 steps, 108 clicks; only this folder copied.
- 2026-12-23: PyTorch 1's visualization recopied, w1-lecture-material `120b49b`: the method anew: each sentence
  beside its object, ReLU slid on top of the matrix; only this folder copied.
- 2026-12-23: the quantum computing visualization recopied, w1-lecture-material `15d2e2b` (its `REQUEST.md` section 5):
  page 5 with a scene of five dials, 32 alphas and four rotations (16 scenes, 69 clicks); Back shows a click complete at
  once on that page; the other four pages and the holder unchanged; only this folder copied.
- 2026-12-23: the quantum computing visualization recopied, w1-lecture-material `4a0a03f`: the captions of pages 1 to 3
  clear of the drawings, at most two sentences on screen; Back shows a click complete at once on every page; every page
  and the holder built at setup `6c4d51e`; scenes and clicks unchanged; only this folder copied.
- 2026-12-23: PyTorch 1's visualization recopied, w1-lecture-material `b663817`: the code page anew: a separator,
  the notebook's code inline, 13 steps; its labels at their place in Safari; only this folder copied.
- 2026-12-23: both Babylonian square roots recopied, w1-lecture-material `5c086a1`: the kit of setup 6c4d51e inlined
  (Back and Next fade per click, F1; the captions and the colours by role come to these pages next); words, numbers and
  motions as before; only these two folders copied.
- 2026-12-23: the module recopied, w1-cx-private `48af9fb` (CP): sentences about one object as captions beside it, on
  the products pages (34 of 84), the market's pages (22 of 55) and both live coding pages (32 sentences); words and
  clicks as before; only this folder copied.
- 2026-12-23: the quantum computing visualization recopied, w1-lecture-material `60baca5`: words that touched a line, a
  frame or a star moved clear on all five pages; the title slides' orbits flatter, above the foot's dots; the link
  between Alice and Bob dashed from the start; scenes and clicks unchanged; only this folder copied.
- 2026-12-23: flop poker recopied, w1-lecture-material `2d7e69d` (Carlos, 23 December 2026: "Keep but explain this in a
  couple of slides"): two scenes after the method, 8 "From predictions to profit" and 9 "Maximizing profit directly";
  the arena's scenes 10 to 13; 13 scenes and 12 steps, 117 clicks; in Safari the names W_1 to W_3 and l bar of the code
  page's picture now at their places; only this folder copied.
- 2026-12-23: PyTorch 1's visualization recopied, w1-lecture-material `43bbf03`: the code page's pictures anew:
  shuffling and mini-batches as in the SGD pages, zero_grad, backward and step drawn large; only this folder copied.
- 2026-12-23: the Babylonian square root recopied, w1-lecture-material `d336c48`: weekend 1's conventions (y Sky, theta
  Amber, theta x theta Mint; captions beside the tablet, the squares and, in the live coding, the square of area y);
  only this folder copied.
- 2026-12-23: the module recopied, w1-cx-private `cc92032` (R14): every inner product rings the pair at hand and veils
  the other entries, the fast plays walk, their lengths as before; a dimension line that changes length stays between
  its bars; only this folder copied.
- 2026-12-23: flop poker recopied, w1-lecture-material `666d1db`: the code page as PyTorch 1's (Carlos, 22 December 2026: "So
  it stays consistent with what was done in that part"): a separator before it, one training step large with the head
  hidden, the gradients beside each W, captions; 13 scenes, the separator and 12 steps, 118 clicks; only this folder
  copied.
- 2026-12-23: PyTorch 1's visualization recopied, w1-lecture-material `4727d26`: the review of the whole page (what
  DRW trades, what Kaggle and PyTorch are, two sentences as captions beside the price), the kit of setup 7330162;
  only this folder copied.
- 2026-12-23: the Babylonian square root's alternative version recopied, w1-lecture-material `701f77e`: weekend 1's
  conventions (y Sky, theta hat Amber, y hat Mint, L and R Rose; captions beside their objects in both parts and the
  live coding); only this folder copied.
- 2026-12-23: PyTorch 1's visualization recopied, w1-lecture-material `05fb4c1`: Back, an address or a reload shows
  its click at once (the kit of setup 12314c3); only this folder copied.
- 2026-12-23: the module recopied, w1-cx-private `2667047` (K2): Back, an address or a reload shows its click at
  once (the kit of setup 12314c3); only this folder copied.
- 2026-12-23: both Babylonian square roots recopied, w1-lecture-material `1891de1`: the kit of setup 12314c3 inlined
  (R14, the pair at hand in scene 9's inner product; K2, a jump shows its click at once); only these two folders
  copied.
- 2026-12-23: the module recopied, w1-cx-private `dcd6c73` (G22): the market's page 2 solves the toy on one screen
  (scenes 19 to 26, nothing erased; the Babylonian method's round 1 and its run to (2, 5)); page 4 without a time on
  screen; only this folder copied.
- 2026-12-23: the module recopied, w1-cx-private `6874808` (G24): the market's page 2 opens the envelope (the goal:
  theta hat must become its prices), three rounds of the Babylonian method on the ledger, five hops side by side, all
  at once; session 2 with eps = 1; only this folder copied.
- 2026-12-23: the module recopied, w1-cx-private `542a190` (G25): the market's page 3 opens at large scale (200
  purchases of 20 goods, the sealed prices at the upper right) and draws the loop of gradient descent (y hat, l, l
  bar, the back arrow tagged nabla); only this folder copied.
- 2026-12-23: flop poker recopied, w1-lecture-material `4061317`: PyTorch 1's corrections taken over, all 118 clicks
  reviewed and corrected, the kit of setup 12314c3; only this folder copied.
- 2026-12-23: the rules sheet of flop poker, setup `ea96dbf` (Carlos, 23 December 2026: "Course site"):
  `public/exercises/we1/poker/flop_poker_rules.pdf`, chip "Rules" in the Saturday 09:00 row beside Notebook and Script,
  "Flop poker: the rules" in the Materials list; `scripts/copy-materials.sh`, section 6, copies it with the notebook.
- 2026-12-23: the module recopied, w1-cx-private `b0fa088` (G26): the market's page 3 takes SGD step by step (one
  purchase out of the wall, its loss, its 20 nablas, its step, the row back; three steps on the plot); only this
  folder copied.
- 2026-12-23: the module recopied, w1-cx-private `53a5381` (G27): the market's page 3 ends on the race (full batch
  and SGD run to epoch 40 on the plot; after one epoch SGD 0.07, full batch 673; full batch needs 32 epochs); only
  this folder copied.
- 2026-12-24: PyTorch 1's visualization recopied, w1-lecture-material `eeb275d`, and its notebook with its helper
  files, setup `366b80f` (Carlos, 23 December 2026, its `REQUEST.md` section 7): the three data sets in colours of
  their own, the test set's moves sealed in Kaggle's envelope; the way of the data as arrows; an icon per cell; the
  imports, `shuffle` and slices in the code; the vectors of the prediction and the loss close up; the submission as
  a spreadsheet; the Pearson correlation on Kaggle's side; 16 scenes and 12 steps, 137 clicks; only these two
  folders copied.
- 2026-12-24: the Matchmaker sketch of weekend 3, setup `eb39071` (Carlos, 24 December 2026: "publish it on the website so
  I can review it"): `public/viz/we3/matchmaker-sketch/`, 15 slides, 110 clicks, reached by its address only;
  `copy-materials.sh` section 9; only this folder copied.
- 2026-12-24: PyTorch 1's visualization recopied, w1-lecture-material `3e97fec`: the caption of the method's ninth click
  breaks its lines in Safari as in Chrome; only this folder copied.
- 2026-12-24: PyTorch 1's visualization recopied, w1-lecture-material `227699c`: scenes 15 and 16 with the scores of the
  published notebook, run on Colab on 24 December 2026 (Carlos: "Yes"); only this folder copied.
- 2026-12-24: the Matchmaker sketch recopied, setup `a20f66f`: slide 8 ends on why it is called cosine (111 clicks); only
  this folder copied.
- 2026-12-24: flop poker recopied, w1-lecture-material `a402de8`, with its notebook, script, helper files and rules sheet and
  the data of the arena's rehearsal, setup `e6b8669` (Carlos, 23 December 2026, its `REQUEST.md` section 6): the rules of
  the game first, everything animated; three possible outcomes of one action side by side; the arena in rounds, after
  each one data file for all teams; the network 37, 32, 4; no validation data; 15 scenes and 12 steps, 129 clicks;
  only these two folders copied.
- 2026-12-24: flop poker's notebook, script and helper files recopied, setup `eb118ef`: a failed download goes through curl, so
  that the script starts on a Mac whose Python has no certificates (found by running the published script in an empty
  folder); only this folder copied.
- 2026-12-24: the notebook of weekend 3's competition (WattBot), setup `31ccb90`: `public/exercises/we3/wattbot/`, six
  files, reached by its address only; `copy-materials.sh` section 10; only this folder copied.
- 2026-12-24: the notebook of weekend 3's competition recopied, setup `40d8b2c`: replies without an answer line are read as NONE; only this
  folder copied.
- 2026-12-24: the notebook of weekend 3's competition recopied, setup `dbbbe8a`: the scoring reads the right value in other spellings; only this
  folder copied.
- 2026-12-24: the notebook of weekend 3's competition recopied, setup `865084b`: downloads go out under the script's own name; the scoring reads "1 200"; only this
  folder copied.
- 2026-12-24: the module recopied, w1-cx-private `efeb0f3` (G28): the market's page 4, a mini-batch of 20, its loop
  and its run to epoch 40 (scenes 42 to 44); only this folder copied.
- 2026-12-24: flop poker recopied, w1-lecture-material `6076b1c`, the corrections of the review of every click: what makes each
  combination and which of two equal ones wins; the arena's four results of a decision played out on the table; the board
  climbed, the loop from a change to the board, the course site's address on the last slide; 132 clicks; only this
  folder copied.
- 2026-12-24: the Matchmaker sketch recopied, setup `59b3241`, after Carlos's first review: slide 5 on the plane; slide 9 with
  its grid zoomed in and x = (2, 1); x with a circle for the vector scaled to length 1; slides 12 and 13 turn when held
  and dragged; 117 clicks; only this folder copied.
- 2026-12-24: the notebook of weekend 3's competition recopied, setup `db96394`: the scoring reads more spellings of a right value; only this
  folder copied.
- 2026-12-24: the notebook of weekend 3's competition recopied, setup `ac1fe06`: the scoring file's examples reworded; only this
  folder copied.
- 2026-12-24: the notebook of weekend 3's competition recopied, setup `2eb9543`: the scoring knows the names of units, plurals and lists in a sentence; only this
  folder copied.
- 2026-12-24: the module recopied, w1-cx-private `c67ecda` (G29): the market's page 4 ends on scene 45, Three ways,
  with no Next into part 7; the market's recap ends after page 4; only this folder copied.
- 2026-12-24: the notebook of weekend 3's competition recopied, setup `d18d92d`: the scoring reads more forms of a label in a list; only this
  folder copied.
- 2026-12-24: the module recopied, w1-cx-private `f50383b` (G30): the market's coding exercise session 3 drawn with page
  3's pictures (the wall, the loop, one purchase out and back, the race); the exercises rebuilt with the shell, their
  steps unchanged; only this folder copied.
- 2026-12-24: the module recopied, w1-cx-private `c7a161e` (R16): part 7 archived (page 7, session 7, exercise 7 and
  their copies here out), scene 41 (Sizes) out, page 6 ends on scene 40; the chip "Exercise 7", the resource "Exercise
  7: any curve" and `EXERCISE_7` out of `src/data/weekends.ts`, "Neural networks: parts 4 to 6";
  `scripts/copy-materials.sh` without page 7 and exercise 7; only this folder copied.
- 2026-12-24: weekend 3's competition recopied, setup `48efbc8`: the texts of the competition's pages on Kaggle as one page (kaggle.html); an example in the scoring file; only this
  folder copied.
- 2026-12-24: the module recopied, w1-cx-private `31971dd` (R17): each products page opens on its separator, "Part N",
  with the road; part 1 opens with the purchase's cost worked out before x_1 and u; the remarks of pages 1 to 3 still;
  only this folder copied.
- 2026-12-24: weekend 3's Matchmaker sketch recopied, setup `cf0132e`: slide 6 opens with four clicks on why the distance
  between two people is not enough; 121 clicks; only this file copied.
- 2026-12-24: the module recopied, w1-cx-private `d4b0a3e` (R18): part 4 anew, scenes 23 to 33: the carrier's rule,
  the limits subtracted from the matrix product, the lamps 1 or 0 with their icons below, the fee as a stack with v
  after the lamps' eclipse; the new numbers in the model, the shell's pages and the exercises; only this folder copied.
- 2026-12-24: weekend 3's sketch on contrastive learning, setup `4ddbac9`: the start page and scene 1 (speed dating, the
  ratings and the guesses; 7 slides, 42 clicks); scenes 2 to 4 follow; only these files copied.
- 2026-12-24: the module recopied, w1-cx-private `3e401e9` (R19 and R20): page 5 anew, scenes 34 to 42 (the fee from
  the answers, the row h, h . v, W v); page 6 with the fee stack, scenes 43 to 49, the new lamps by the fast eclipse;
  the foot 49 scenes; only this folder copied.
- 2026-12-24: Weekend 3, the sketch on contrastive learning: scene 3 of 4 joined (the useless shop's search, with the
  extra scene on the softmax), from setup `9e03b84`; scenes 2 and 4 follow.
- 2026-12-24: Weekend 3, the sketch on contrastive learning: scene 2 of 4 joined (the speed dating's training), from
  setup `c317051`; scene 4 follows.
- 2026-12-24: sketch on contrastive learning, from setup `7d22ab9`: repairs after a check of scenes 1 and 3 and the
  softmax page against the dictation (sentences, names of the people, joints between slides).
- 2026-12-24: sketch on contrastive learning, from setup `4b05b49`: scene 4 (the training of the shop's encoder); all
  four scenes are on the site.
- 2026-12-24: sketch on contrastive learning, from setup `fec528a`: scene 2 repaired after the check against the
  dictation.
- 2026-12-24: sketch on contrastive learning, from setup `7d7a8ae`: scene 4 repaired after the check against the
  dictation; ready for the review.
- 2026-12-24: sketch on contrastive learning, from setup `128a394`: the slides fit the window of a phone and an iPad
  (minimum-scale in the viewport tag).
- 2026-12-24: sketch on contrastive learning, from setup `80ff22e`: the nabla of a matrix stands on top of it (scenes 2
  and 4).
- 2026-12-24: weekend 3's agenda on the site ("Weekend 3's agenda"), from the master spreadsheet, with chips to the
  Matchmaker, the two stories on contrastive learning and WattBot's notebook, which no page linked before.
- 2026-12-24: sketch on contrastive learning, from setup `22dc936`: a tenth of the memory in Safari and on the iPhone;
  no change to see.
- 2026-12-24: weekend 3's Matchmaker sketch recopied, setup `e115ca6`: a scale from 1 to -1 turned by hand (slide 9), the
  ranking for Bob (slide 13), `len(x)` against the length (slide 10), a face and a colour each for Alice, Bob and Eve; 17
  slides, 133 clicks; only this file copied.
- 2026-12-24: the module recopied, w1-cx-private `8a0718e` (U4): part 7 anew, `01_products_7_functions.html`, scenes 50
  to 59 (eight functions, each with a network of 4 to 32 lamps), in recap 2 after part 6; page 6's last click opens it;
  the recap's label "Neural networks: parts 4 to 7"; `copy-materials.sh` copies 23 files to this folder; only this
  folder copied.
- 2026-12-24: Contrastive learning sketch, scene 4 made again after Carlos's review: the encoder is a neural network, a
  transformer; the nablas belong to its six matrices, not to the embeddings; scene 3 uses the network trained there,
  with a new question of the customer (setup `62c97da`).
- 2026-12-24: Weekend 3, the sketch on HNSW (Lonely Socks AG): scenes 1 and 2, chips at Friday 12:00, from setup
  `755fb95`.
- 2026-12-24: Weekend 3, the sketch on HNSW (Lonely Socks AG): scene 3, building the map, with its chip, from setup
  `5851dc3`.
- 2026-12-24: Weekend 3, the sketch on HNSW: repairs after an independent review, from setup `dfb2632`.
- 2026-12-24: the module recopied, w1-cx-private `97df89e` (R21 and R22): sessions 4 to 6 and exercises 4 to 6 draw the
  fee as a stack (the lamps, h . v, W v), the market's session pages rebuilt; the deck (frames 1 to 41) stays off the
  site; only this folder copied.
- 2026-12-24: the sketch on HNSW after Carlos's review: the walk from its entry point in a close-up, a list of three
  with one step a click, why a link is not needed, the limit M, every sock of the map with its four steps, a separator
  before each of the eight parts; the Python on two optional pages; setup `52125e9`.
- 2026-12-24: the sketch on HNSW (Lonely Socks AG) on one page, as Carlos asked: eight parts and an optional one with
  the Python, a button for every part, full screen from part to part; one chip and one entry in the materials; setup
  `fa4b142`.
- 2026-12-24: HNSW: the five old addresses lead to the same slide of the new page (Carlos: "correct and verify chips in
  the webpage"), setup `9bd1297`
- 2026-12-24: 24 December 2026, about 23:40: at every step of a walk the sock looked for sends out a wave and the
  nearest neighbour resonates; the ticks stand on the street; the six candidates come from a beam search; the network of
  socks can be held and moved (setup `57523ab`)
- 2026-12-24: weekend 3's chip "Speed dating" moved from Friday 10:00 to Friday 08:00, right of "Matchmaker" (Carlos: "Yes,
  move it").
- 2026-12-24: Weekend 3, the sketch on contrastive learning, after Carlos's review: the encoder reads a document about
  each product, not the product; slide 4.5 applies the softmax in one step, its button opens the optional scene
  `softmax_rows.html`; slide 4.9 goes on to the softmax, the pie chart and the ranking; setup `c98ac79`.
- 2026-12-25: the contrastive learning sketch, small repairs after a look at every published slide: a shorter first
  sentence on `softmax_rows.html`, more room for the words on slides 8 and 9 of `4_useless_shop_training.html`;
  `944bca4`.
- 2026-12-25: weekend 3's competition recopied, setup `0a7bc26`: the notebook's cells reordered, the search and the answers as two cells, shorter lines; only this
  folder copied.
- 2026-12-25: the module recopied, w1-cx-private `7e82cb0` (R23): sessions and exercises 1 to 3 draw on the compact
  panels, inside their regions; page 7's Back after a pick of x shows the click before with its lamps; the kit's fee row
  out; every check of round 5 once; only this folder copied.
- 2026-12-25: weekend 3's competition recopied, setup `fd41e7f`: the question of the visualization is among the first 50 practice questions; only this
  folder copied.
- 2026-12-25: weekend 3's WattBot pages recopied, setup `04a1c3d`: first publication: the problem, the method, the code, Kaggle, 152 clicks under one bar; only this
  folder copied.
- 2026-12-25: weekend 3's WattBot pages recopied, setup `6d13407`: the pages were cut off on phones and iPads; repaired, checked at eight sizes; only this
  folder copied.
- 2026-12-25 (Carlos: "Repair them"): weekend 1's 48 pages and weekend 3's Matchmaker recopied, w1-lecture-material `85ce5ef`,
  w1-cx-private `b8b4176`, setup `c763771`: they were cut off on phones and iPads; no scene changed; only these pages copied.
- 2026-12-25: weekend 3, the sketch on HNSW, setup commit `006c507`: Carlos's wishes of 25 December: the neighbours are
  marked before every wave, a drag turns the network in space, the links are chosen with waves, a new part on hubs,
  separators that name the operation; the old part 'Which links?' is archived.
- 2026-12-25: Weekend 3, the HNSW sketch: every sock has a picture and its word as its name (Ghost, Cup, Moon) instead
  of its length (Carlos, 25 December 2026: "Things"), setup `5a31cb7`.
- 2026-12-25: Weekend 3, the sketch on agentic RAG (The lost parcels), for Carlos's review: six parts, 19 slides, 87
  clicks, one chip at Friday 12:00 and one entry in the materials; `copy-materials.sh` section 14; only this folder
  copied; setup `457f8e9`.
- 2026-12-25: weekend 3's agenda as in the master spreadsheet after Carlos's change of that evening ("This is the new
  truth"): HNSW at Friday 10:00 with its exercise at 11:00, agentic RAG at 12:00 with its exercise at 14:00, WattBot and
  CX WattBot on Saturday; the chip "The useless shop" at Friday 08:00, the only lecture left on contrastive learning;
  weekend 1's Flop poker given by Carlos, as the spreadsheet says since 23 December.
- 2026-12-25: weekend 3, the notebook of CX Agentic RAG, "The lost parcels" (Carlos: "Build it"), setup `3d6d958`: five
  tasks, from one search to the search with two lists; chip "Notebook" at Friday 14:00, an entry in the materials;
  `copy-materials.sh` section 15; only this folder copied.
- 2026-12-25: Weekend 3, the sketch on agentic RAG: part 6 with the numbers of the exercise's notebook, 18, 47, 53 and
  75 of 108 customers (one search brings one note, one cabinet of 550 notes); setup `3d6d958`.
- 2026-12-25: weekend 3, the notebook of CX Agentic RAG, setup `bcf3776`: after a run on Colab: long texts in short
  lines; the check explains itself after a sock of one's own; a solved task stays solved.
- 2026-12-27: PyTorch 1's visualization recopied, w1-lecture-material `84d01a2` (Carlos, 27 December 2026: "It is taking ages
  to load the viz in my iphone"): light pages, 246 KB sent before the first slide in place of 772; on a slow connection
  "Loading" with a percent, and a piece whose connection broke is asked for again; no slide changed; only this folder copied.
- 2026-12-28 (Carlos, 27 December: "It is taking ages to load the viz in my iphone", "Yes, proceed." for every module):
  weekend 1's flop poker recopied, w1-lecture-material `f01972a`: light pages, no slide changed; 254 KB sent before the
  first slide in place of 811, on a slow connection (400 kbit/s) after 6.2 s in place of 17.6 s; "Loading" with a
  percent, and a piece whose connection broke is asked for again; only these pages copied.
- 2026-12-28 (Carlos, 27 December: "It is taking ages to load the viz in my iphone", "Yes, proceed." for every module):
  weekend 1's Babylonian square root and quantum computing recopied, w1-lecture-material `f01972a`: light pages, no
  slide changed; before the first slide 219 KB in place of 759 (Babylonian) and 173 in place of 335 (quantum), on a slow
  connection (400 kbit/s) after 5.4 s in place of 16.5 s and 4.5 s in place of 7.8 s; only these pages copied.
- 2026-12-28 (Carlos, 27 December: "It is taking ages to load the viz in my iphone", "Yes, proceed." for every module):
  weekend 3's Matchmaker, speed dating and the useless shop, Lonely Socks and The lost parcels recopied, setup
  `ff7294a`: light pages, no slide changed; each page sends 186 to 267 KB in place of 462 to 604; only these pages
  copied.
- 2026-12-28 (Carlos, 27 December: "It is taking ages to load the viz in my iphone", "Yes, proceed." for every module):
  weekend 1's linear algebra, neural networks, market and exercises recopied, w1-cx-private `f669bf9`: light pages, no
  slide changed; before the first slide 238 KB in place of 779 (linear algebra), 241 in place of 779 (neural networks),
  293 in place of 845 (market), on a slow connection (400 kbit/s) after 5.8, 5.9 and 7.0 s in place of 16.9, 16.9 and
  18.3 s; only these pages copied.
- 2026-12-28 (Carlos, 27 December: "It is taking ages to load the viz in my iphone", "Yes, proceed." for every module):
  weekend 3's WattBot pages recopied, setup `1594bbc`: light pages, no slide changed; before the first slide 263 KB in
  place of 808, on a slow connection (400 kbit/s) after 6.3 s in place of 17.5 s; only these pages copied.
- 2026-12-28 (Carlos, 27 December: "It is taking ages to load the viz in my iphone", "Yes, proceed." for every module):
  weekend 1's alternative version of the Babylonian square root recopied, w1-lecture-material `3d468eb`: light pages, no
  slide changed; before the first slide 217 KB in place of 755, on a slow connection (400 kbit/s) after 5.4 s in place
  of 16.4 s; only these pages copied.
- 2026-12-28 (Carlos, 28 December, on the sketch of the market's page 2: "YEs, integrate both sketches into the current
  visualizations"): the market's page 2 recopied, w1-cx-private `8611da4`, 70 clicks in place of 75: axes with units and
  a cross at the lowest loss on the map, the dot moves only after its loss is computed (slides 24 to 26), one theta hat
  with five triangles growing out of its entries (slide 33), the step of all entries (slide 34); the recap opens the
  same page.
- 2026-12-28 (Carlos, 27 December: "It is taking ages to load the viz in my iphone", "Yes, proceed." for every module):
  weekend 1's Babylonian square root recopied, w1-lecture-material `c850f4a`: light pages, no slide changed; KaTeX after
  the page's own scripts: the first slide needs 147 KB in place of 219 (759 before 28 December); at 400 kbit/s and 400
  ms it stands after 3.9 s in place of 5.4 s (16.5 s); only these pages copied.
- 2026-12-28 (Carlos, 27 December: "It is taking ages to load the viz in my iphone", "Yes, proceed." for every module):
  weekend 1's PyTorch 1 recopied, w1-lecture-material `d1d89ca`: light pages, no slide changed; KaTeX after the page's
  own scripts: the first slide needs 173 KB in place of 246 (772 before 27 December); at 400 kbit/s and 400 ms it stands
  after 4.5 s in place of 6.0 s (16.8 s); only these pages copied.
- 2026-12-28 (Carlos, 28 December, on the sketch of linear algebra's round 6: "YEs, integrate both sketches into the
  current visualizations"): `01_products` recopied, w1-cx-private `eb25359`: parts 1 to 3 open with Anna, Marco and
  their carts (slides 2, 10 and 18); a coin, a cart and a cast-iron weight as signs on all seven pages; 61 slides in
  place of 59; KaTeX after the first slide: 151 to 156 KB before it in place of 217 to 220.
- 2026-12-28 (Carlos, 27 December: "It is taking ages to load the viz in my iphone", "Yes, proceed." for every module):
  weekend 1's flop poker and quantum computing recopied, w1-lecture-material `4d54ada`: light pages, no slide changed;
  KaTeX after the page's own scripts: the first slide needs 183 KB (flop poker) and 102 KB (quantum computing) in place
  of 254 and 173 (811 and 335 before 28 December); at 400 kbit/s and 400 ms it stands after 4.7 s and 3.1 s in place of
  6.2 s and 4.5 s (17.6 s and 7.8 s); only these pages copied.
- 2026-12-28 (the same sketch): `01_products` recopied, w1-cx-private `a6e7e19`: part 4 opens with Anna, Marco, Lea and
  the carrier, the fee as a diagram, and the three fees (slides 26 to 30); 65 slides in place of 61.
- 2026-12-28 (Carlos, 27 December: "It is taking ages to load the viz in my iphone", "Yes, proceed." for every module):
  weekend 1's alternative version of the Babylonian square root recopied, w1-lecture-material `87e2567`: light pages, no
  slide changed; KaTeX after the page's own scripts: the first slide needs 146 KB in place of 217 (755 before 28
  December); at 400 kbit/s and 400 ms it stands after 3.9 s in place of 5.4 s (16.4 s); only these pages copied.
- 2026-12-28 (Carlos, 27 December: "It is taking ages to load the viz in my iphone", "Yes, proceed." for every module):
  weekend 3's Lonely Socks and The lost parcels recopied, setup `416cf2e`: light pages, no slide changed; KaTeX after
  the pages' own scripts: the first slide needs 192 KB (Lonely Socks) and 126 KB (The lost parcels) in place of 267 and
  200 (604 and 462 before 28 December); at 400 kbit/s and 400 ms it stands after 4.4 s and 3.0 s (12.9 s and 9.9 s);
  only these pages copied.
- 2026-12-28 (Carlos: "compute the inner product in front of the participant so they can see it"): weekend 3's Matchmaker sketch
  recopied, setup `87236c2`: slide 9 shows the coordinates of Bob and of the moving vector and computes their inner product for the
  same direction, the right angle and the opposite direction; 139 clicks in place of 133; KaTeX after the page's own scripts:
  the first slide needs 153 KB in place of 216; only this page copied.
- 2026-12-28 (Carlos: "Yes"): weekend 3's Matchmaker sketch recopied, setup `001b074`: slide 9 opens with one sentence more, that
  (0.45, 0.89) is Bob's (1, 2) scaled to length 1; only this page copied.
- 2026-12-28 (the same sketch as `a6e7e19`): `01_products` recopied, w1-cx-private `d761759`: part 4, scenes 31 to 37 in place of
  nine: the fee with matrices, the small diagram beside the stack, "What we built is a neural network with two layers."; the
  module has 63 scenes; the addresses `#part-1` to `#part-7` stay.
- 2026-12-28: PyTorch 1's visualization recopied, w1-lecture-material `986d837` (Carlos, 27 December 2026, its `REQUEST.md`
  section 11; 28 December on the sketch: "Build it"): slide 8 ends on the mission, "build a model that takes a vector x and
  outputs a prediction of y", with its diagram, then the evaluation on X_test and the comparison with y_test (3 clicks);
  slide 9 opens from there; 140 clicks; only this folder copied.
- 2026-12-28 (Carlos, 27 December: "It is taking ages to load the viz in my iphone", "Yes, proceed." for every module):
  weekend 3's speed dating and the useless shop recopied, setup `c14f770`: light pages, no slide changed; KaTeX after
  the pages' own scripts: the first slide of speed dating needs 122 KB in place of 195 (517 before 28 December); at 400
  kbit/s and 400 ms it stands after 3.9 s in place of 4.5 s (11.1 s); only these pages copied.
- 2026-12-28 (Carlos, 27 December: "It is taking ages to load the viz in my iphone", "Yes, proceed." for every module):
  weekend 3's WattBot pages recopied, setup `bb725cb`: light pages, no slide changed; KaTeX after the page's own
  scripts: the first slide needs 190 KB in place of 263 (808 before 28 December); at 400 kbit/s and 400 ms it stands
  after 4.9 s in place of 6.3 s (17.5 s); only these pages copied.
- 2026-12-28 (Carlos, 27 December: "Archive part 5"): the linear algebra module renumbered, w1-cx-private `206e13d`:
  the layer archived, the neural network part 5 with session 5 and exercise 5, the functions part 6; the chips "Exercises
  1 to 5" and "Neural networks: parts 4 to 6"; the letters b and c beside the stack of part 4; the coin in the sessions
  and the exercises (no formula library in them; 153 to 157 KB, as before). The old
  addresses `#part-7`, `#session-6`, `#exercise-6` open the first piece of their recap. The pages `01_products_5_layer.html`,
  `01_products_6_network.html`, `01_products_7_functions.html`, `03_exercises_5_layer.html`, `03_exercises_6_network.html`
  are gone.
- 2026-12-28 (Carlos, 27 December: "simply present the entire neural network. Don't explain it part by part because it's
  getting too complicated."): part 5 anew, w1-cx-private `adc0f9f`: the carrier's new rule, the diagram with a third
  question, the whole network with its three layers, the three purchases at once. The module has 52 scenes: part 5 is
  scenes 38 to 42, part 6 scenes 43 to 52; the addresses `#part-1` to `#part-6` stay. Session 5 and exercise 5 with the
  pages' words.
- 2026-12-28 (Carlos, 27 December: "Show 3 the most relatable ones, and then offer a menu where the person can explore on
  their own each of the scenarios"): part 6, w1-cx-private `a45cdc6`: three curves of everyday life (scenes 44 to 47), then
  the menu (scene 48); the eight functions lie beside the road (`#part-6&49` to `#part-6&56`). The module has 48 scenes.
  A fee of 0 is lit on scene 42 and in exercise 4.
- 2026-12-28 (the last block of the round of 27 December): w1-cx-private `3008dc5`. The market's four pages: 202 to 210 KB in
  place of 272, the first slide no longer waits for the formula library, no slide changed. Scene 43 says "We calculate
  networks of lamps that follow curves of everyday life.". Another coding session opens also while the last picture of the
  one before still plays. An exercise starts anew in a browser that kept code from before (`v3`).
- 2026-12-28 (two spots in the coding sessions): w1-cx-private `2e09ac9`. "Purchase 1 costs 75 shekels, purchase 2 costs
  30 shekels." and its like in sessions 2, 3 and 4; the products of a matrix and one column (session 2, exercise 2) stand
  clear of the bar below them.
- 2026-12-28 (Carlos: "The donkey has to go. [...] We need to bring this a bit more modern."; "Make sure that colors are
  assigned to distinctive units or meanings."; "I want to see the entire network architecture."): w1-cx-private
  `65c2973`. A delivery van and francs in the parts, the sessions and the exercises. In the fee and the network: White the
  price, Lime the weight, Amber v, Lilac c, Mint y, Rose the second layer. Scenes 45 to 47 draw x, W, b, the lamps, v, c
  and y in twelve clicks each. The market's pages: the new kit, no word changed.
- 2026-12-28 (Carlos: "No, modernize it. I don't want reference to Babylonian market. I want francs, I want products,
  and I want people."): w1-cx-private `d1fa5d4`. The market is a supermarket: Anna, Marco and Lea buy bagels, sodas,
  coffees, apples and muffins; the receipt shows only the total in francs, the unit prices are in a sealed envelope. Its
  pages, its coding sessions and its recap; the numbers and the clicks as before. The other pages: the new kit, no word
  changed.
- 2026-12-28 (one colour per meaning, in motion too): w1-cx-private `54e21f3`. The products of the weights fly in
  Lime, the colour of the weight (scene 21, session 3, exercises 1 to 3); on the market's page 3 the products of a
  prediction fly in Mint (scenes 36 and 37). Before, in White.
- 2026-12-28: the speed dating of the contrastive learning sketch reworked after Carlos's review of 28 December 2026
  (setup `cff8e2d`): the ratings first, then the target from -1 to 1, the mission in Carlos's words, the two matrices
  named from the first guess on, the guessed ratings beside the actual ones; both scenes on one page of 14 slides, Back
  goes one click back across the pages.
- 2026-12-28 (Carlos, nine points on the sketch): weekend 3's Matchmaker sketch recopied, setup `4c26ce4`: people projected one by one
  (slide 2), the pairs formed after karaoke is gone (3), the inner product as a tag on the link between two people (5), Ivan on
  slides 6 to 8, the inner products computed from the coordinates (8), new chess values (14 to 16), a summary (18), two exercises
  in Python behind buttons on slides 13 and 16; 18 slides, 155 clicks in place of 17 and 139; only this page copied.
- 2026-12-28: Weekend 3, the sketch on HNSW after Carlos's two reviews of 28 December, setup commit `0c2f023`: a short
  introduction with the same problem in RAG; somebody carries the sock in every search; ticks and units on the axes; a
  new sock in three steps, with the rule for its links first; "Adding many socks" is optional.
- 2026-12-28: Carlos's review of the contrastive learning sketch, the useless shop (setup `50625d9`): the encoder's
  weights are shown as pure randomness (dice fill the empty matrices), said again before the ideal output and before the
  training; the ideal matrix Y answers the question what should come out after the training; in the update a copy of
  each nabla lands on its matrix, as in weekend 1, on the speed dating's page, too.
- 2026-12-28: Weekend 3, the sketch on HNSW, setup commit `8cef17e`: the list of three says its rule first, what a tick
  means, and where the list goes on while the walk was stuck; the socks fly to the right height of the row.
- 2026-12-28: The contrastive learning sketch: the useless shop's search and training on one page (setup `b788812`;
  Carlos: "Yes."), so that full screen stays on; the training starts with the last picture of the search; the old
  address of the training leads to its slides; the click counter no longer runs into "14 of 16".
- 2026-12-28: Weekend 3, the sketch on HNSW, setup commit `6963fbc`: on a turned map the names of the sock kinds keep
  clear of the socks.
- 2026-12-28: the sketch of the page on search on a map (Where is the sausage?), setup commit `78331c1`: `public/viz/we3/sausage-sketch/`,
  46 slides, 282 clicks, from random-first search to beam search, reached by its address only.
- 2026-12-28: Weekend 1, the market, w1-cx-private commit `3c1453e`: on page 2 the guess of the two purchases starts at 4
  and 2 francs, before at 2 and 2, where the bagel's price was right from the start; the run takes 130 rounds.
- 2026-12-29: the sketch of the page on search on a map, setup commit `7b9695c`, after Carlos's review: the spread is a pack of dogs
  that divides, a paw print as soon as a dog arrives, a red dotted arrow from the grill to every pack that smells; 285 clicks.
- 2026-12-29: the sketch of the page on search on a map, setup commit `c63ebde`, after Carlos's second review: the pack has one icon
  at every place, and the steps have indentation, written-out jumps and arrows; 290 clicks. It is linked now: chip "Where is the
  sausage?" at weekend 3's Friday 10:00 before Lonely Socks AG, and an entry in the Materials before HNSW's.
- 2026-12-29: Weekend 1, the linear algebra module recopied, w1-cx-private commit `ce741d6`: in coding exercise sessions 1 to 5
  each step shows its picture first, then its code, session 1 begins with the prices; Anna's and Marco's heads before
  their rows of X; the customer with the cart beside the fee; the lamps under a layer's numbers before they glide over
  them; part 6: a slide with step, ReLU and sigmoid lamps, and each function with a network of its own, two to four layers.
- 2026-12-29: Weekend 3, the sketch on agentic RAG: a video game beside the page, `game.html`, linked by "Play the game"
  in its bar: eleven customers, a search by keywords, an answer field (setup `bbf86a7`).
- 2026-12-29: Weekend 3, the sketch on agentic RAG (Carlos: "I want something more visual for part 2. An encoder appears
  and uses the query to find a matching doc", "Skip the part on "which name first?""): an encoder finds the note, a
  language model reads it, first for the town, then for the named entities, which go back to the encoder; five parts, 16
  slides, 84 clicks; the video game in the page's colours (setup `33ff80e`).
- 2026-12-29: Weekend 3, the sketch on agentic RAG: the game's Back finds its slide also when the page's address carries
  a query (setup `411ea15`).
- 2026-12-29: weekend 3, the notebook of CX Agentic RAG, setup `571c597`: its search is an encoder now, the one of the
  page; two notes have new words
- 2026-12-29: The lost parcels: two notes have new words (box Arnika, the scales), the same in the exercise and in the
  game
- 2026-12-29: weekend 3, the notebook of CX Agentic RAG, setup `ac7763e`: the embedding's first numbers with four
  decimals
- 2026-12-29: weekend 3's HNSW page recopied, setup `2fc791b`: lines in the neighbours' colour grow from the sock where
  a search stands, then the neighbours are marked, then the wave starts; Next pulses once a click has played (Carlos, 29
  December)
- 2026-12-29: weekend 3's Matchmaker sketch recopied, setup `17efb4e`: Next is grey while a click plays and pulses once
  the picture stands (Carlos, 29 December)
- 2026-12-29: weekend 3's speed dating and useless shop recopied, setup `8492820`: Next is grey while a click plays and
  pulses once the picture stands (Carlos, 29 December)
- 2026-12-29: weekend 3's The lost parcels recopied, setup `8492820`: Next is grey while a click plays and pulses once
  the picture stands (Carlos, 29 December)
- 2026-12-29: the sketch of the page on search on a map, setup commit `56dd3b0`, after Carlos's third review: fog in every walkthrough, beam
  search in a larger city, shortest-first search (Dijkstra) optional at the end; 47 slides, 326 clicks.
- 2026-12-29: weekend 3's WattBot pages recopied, setup `9b995c1`: Next is grey while a click plays and pulses once the picture stands (Carlos, 29 December); only this
  folder copied.
- 2026-12-29: weekend 1's quantum computing visualization recopied, w1-lecture-material `6d7cc8a`: it opens with a cover
  (`0_cover.html`; Carlos, 29 December: "Make a nice portrait page for the quantum computing visualization"); its chip
  stands on the Friday 15:00 row only ("you only need to put the chip once on the website, not at every hour"); only this
  folder copied.
- 2026-12-29: weekend 3's agenda: the WattBot notebook has one chip, on the Saturday 09:00 row (Carlos, 29 December:
  "Keep only 09:00").
- 2026-12-29: weekend 1's linear algebra module recopied, w1-cx-private `fcb71d8` (R35; Carlos, 29 December): phi, ReLU and
  sigmoid stand under their lamps; scene 50, after the menu: the universal approximation theorem. 50 scenes, the functions
  beside the road `#part-6&51` to `#part-6&58`; only this folder copied.
- 2026-12-29 (Carlos, on the sketch's slide 8): weekend 3's Matchmaker sketch recopied, setup `10c8fb0`: for each pair first the angle,
  then the inner product; a question to the room; the cosine as the reveal, with the name cosine similarity, which left slide 6;
  18 slides, 157 clicks in place of 155; only this page copied.
- 2026-12-29 (Carlos's review, "One step at a time, one after the other, please"): weekend 3's sketch "Where is the sausage?" recopied,
  setup `ca91e38`: one click is one step of the algorithm, first the light, then the map; no lengths of streets before the optional part
  on shortest-first search, which introduces them (slide 39); Next is grey while a click plays and pulses once the picture stands; the
  bar on one line at 1024 px; 49 slides, 594 clicks in place of 47 and 326; only this page copied.
- 2026-12-29: (Carlos's review) weekend 3's sketch "Lonely Socks AG" recopied, setup `8ac1f9c`: in part 2 every question
  of the person waits for the next click, and the socks have their pinks from the first picture on; 35 slides, 224
  clicks. Parts 4 to 7 with the dogs of the search page follow.
- 2026-12-29: Weekend 3, The lost parcels, setup `3d17650`: an alternative version, told with the dogs of the search
  page (Carlos: "We're going to create an alternative version", "map this as much as possible to the search with the
  dogs"): 17 slides, 133 clicks, a folder and a chip of its own. In both versions the second prompt is seen at once to
  be another task than the first, and when Dave's order slip comes back the search stops: "From here on we run in
  circles." (16 slides, 85 clicks).
- 2026-12-29: Carlos's second review of the useless shop (setup `747a1f9`): all twelve products and the five sentences
  of the introduction are new ("Try to make it funnier"), with new questions, documents and numbers in search and
  training; the encoder has a die on its head wherever it is random and its cap wherever it is trained; 106 clicks as
  before
- 2026-12-29 (Carlos, "Produce an alternative version where there is no fog. You see the whole map at once and put it on the
  website"): weekend 3, "Where is the sausage?", an alternative version, setup `519705f`: `public/viz/we3/sausage-sketch-alt/`,
  49 slides, 594 clicks, the whole map on every click; a chip at Friday 10:00 after the first version's, an entry in the Materials.
  The first version recopied from the same commit, its pictures unchanged.
- 2026-12-29 (Carlos, "First, we do the agentic RAG, and then we do HNSW [...] before agentic RAG, we have then the search
  algorithms"; "yes, change the master sheet and the site like this"): weekend 3's Friday in the new order, the spreadsheet
  first, then this site: 10:00 search algorithms and agentic RAG, 11:00 its exercise, 12:00 HNSW, 14:00 its exercise; the
  Materials list in the same order.
- 2026-12-29: (Carlos's review) weekend 3's sketch "Lonely Socks AG" recopied, setup `d6106d9`: parts 4 to 7 are told
  with the dogs of the search page: a pack at one place on the highway, at three places at most on the street, at six
  for a new sock; a little grill stands at the place of the sock, paw prints in place of ticks; the greedy search is
  out; 40 slides, 479 clicks.
- 2026-12-29 (Carlos, "I want this interactive visualization so that participants get used to the flow of these two algorithms"):
  weekend 3, "Where is the sausage?", both versions recopied, setup `c07ef31`: a new part, "Your turn", between beam search and the
  exercises in Python: six cities in which the participant clicks through spread-first search and beam search, first with the
  steps, then without them, then in the fog; 55 slides, 600 clicks; the other slides are unchanged.
- 2026-12-29: Weekend 3, The lost parcels, setup `efd51cf`: one page again, told with the dogs of the search page; the
  version with the two lists went into the archive of `setup` (Carlos: "We keep the version with the dogs, archive the
  other one"), one chip, and the former address of the version with the dogs leads to the page. From Reto the driver on
  the search runs by itself ("do it at fast speed and automatically"), the algorithm is hidden behind a button and comes
  in a pane at the side, and at the end the fog clears and the entire graph appears. 17 slides, 97 clicks. The video
  game follows the pack.
- 2026-12-30: Weekend 1, the first block in a new look, part 1 (Carlos: "the effects more vivid, and the presentation more
  eye-catching"), w1-cx-private commit `b686f86`, the six pages of `01_products/`: the shop that opens in the morning, the goods that
  fall from the shelf into Anna's cart, a till that counts to 75, new signs for the goods, the coin, the weight, the cart and the
  van; on every page Next is grey while a click plays and pulses once the picture stands. Words, numbers, slides, clicks and
  addresses as before. Parts 2 to 6 follow.
- 2026-12-30: Weekend 1, linear algebra and neural networks, w1-cx-private commit `cab97d4`: parts 2 and 3 in the new look (round 10).
- 2026-12-30: Weekend 1, linear algebra and neural networks, w1-cx-private commit `0454f98`: round 10, part 4, scenes 25 to 37: the carrier's fee as a circuit whose light runs from the numbers through the questions into the total; new drawings, new motions; words, numbers and clicks as before
- 2026-12-30: Weekend 1, linear algebra and neural networks, w1-cx-private commit `160612a`: part 5 (scenes 38 to 42) in its new look: the lights of the street come on, the van is loaded on a scale, light runs through the three layers and as a wave for three purchases; words, numbers, clicks and addresses as before.
- 2026-12-30: Weekend 1, linear algebra and neural networks, w1-cx-private commit `bbffd2f`: part 6 in its new look: the sun draws the length of the day over Zurich, six cars brake along their curve, a lamp per function, eight worlds; pages 1 to 5 lighter again.
- 2026-12-30: Weekend 1, linear algebra and neural networks, w1-cx-private commit `94f5f41`: the frame round a layer has its whole edge again, the measure of epsilon on slide 50 stands in front of the curve, the label of the largest gap keeps clear of the pictures.
- 2026-12-30: Weekend 1, linear algebra and neural networks, w1-cx-private commit `7ce5262`: numbers and newcomers find free ground on slides 13, 20, 27, 31, 34, 45 and 50 (round 10).
- 2026-12-30: Weekend 1, linear algebra and neural networks, w1-cx-private commit `28a9c7c`: the shop's floor runs out softly in the recaps; every word at least 4.5 to 1 against its ground (slides 13, 14, 20, 21, 45 and two functions)
- 2026-12-30: Weekend 1, linear algebra and neural networks, w1-cx-private commit `28a9c7c`: the coding sessions and the exercises show the new signs of the goods, the coin and the weight; the market's pages carry the renewed kit, their pictures the same
- 2026-12-30: Weekend 1, linear algebra and neural networks, w1-cx-private commit `1b12cac`: the pages carry only the formulas they show; 155 to 170 KB before the first slide
- 2026-12-30: Weekend 1, linear algebra and neural networks, w1-cx-private commit `29a5b5e`: the holders of the three recaps with this round's kit; every boundary, full screen, phone and tablet checked
- 2026-12-30: Weekend 1, linear algebra and neural networks, w1-cx-private commit `0656b47`: the size of X stands clear of Marco's cart (slides 23 and 24)
- 2026-12-30: a room for each day ("Rooms"): the largest one that the Vorlesungsverzeichnis assigns to the course, RZ D 8 for
  weekends 1 to 3, HG E 33.3 for weekends 4 and 5, HG E 33.1 for weekend 6; Saturday, 20 February 2027, has none yet.
- 2026-12-30: Weekend 1, the market in the look of the first block (Carlos: "move to the next block that is almost final in this module, and then produce and do the same work for them"), w1-cx-private commit `6c9ba38`: the shelf lights up and the goods leap into Anna's cart, the till prints, five dark price displays slip out of the sealed envelope; the loss is a rack of lamps, the guess a lantern that walks into a valley at night, chance a light that runs over the entries; 200 people, one or twenty of them drawn, the loop as a circuit. On every page Next is grey while a click plays and pulses once the picture stands. Words, numbers, formulas, slides, clicks and addresses as before; 161 to 188 KB before the first slide (202 to 209 before).
- 2026-12-30: Weekend 1, the Babylonian square root in the look of the first block (Carlos: "produce and do the same work for them"), built from his dictation of 27 December, w1-lecture-material commit `bc51d0f`: the tablet as a relief under a light that wanders, the area 47 as tiles, the guess a pane of glass; the log of guess, square and update from the first guess on; the slide "The method", its diagram a circuit with light in its wires; "What is the ideal update?" with five persons and a lantern at the root; Ana alone with the formula in the diagram, then five tables; in the live coding Next types one line, Back takes a press back, Reset empties the cell. 11 scenes, 95 clicks.
- 2026-12-30: Weekend 1, the alternative version of the Babylonian square root in the same look, w1-lecture-material commit `55bc910`: part 1 with the current version's drawings, the method as a circuit of four steps, the loss as a slope at night with a lantern at the guess, the whole valley, the step of alpha down the slope. Words, numbers, formulas, slides and clicks as before; in scene 13 the marks of the small hop leave as the picture opens to the whole valley.
- 2026-12-30: Weekend 1, the market, w1-cx-private commit `cf14064`: slide 27 opens without two empty layers, 142 MB less on an iPhone; everything else as before
- 2026-12-30: weekend 3's material has a repository of its own, `w3-lecture-material` (Carlos: "I want that the material for
  weekend 3 is deposited in a separate git repo, following the same convention as weekend 1"). `scripts/copy-materials.sh`
  copies it from there, "Materials" names its commits; no page and no notebook changed. The commits of `setup` in the
  lines above on weekend 3 are those of the time before.
- 2026-12-30: the market's slides 27 and 42 open with less memory on an iPhone, from w1-cx-private `b3b8a91`
- 2026-12-30: the market's sessions with the new signs of the goods; the first block, the sessions and the exercises with the kit of the market's look, from w1-cx-private `830d984`
