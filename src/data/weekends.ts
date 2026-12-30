import type { Weekend } from '../types';

/**
 * Single source of truth for all AIP FS27 weekend content.
 *
 * Dates, lecturers and topics: the AIP FS27 master spreadsheet, sheet Course
 * Syllabus, read on 2026-12-17; the topics worded as in the info-session deck of
 * 4 December 2026. The agenda of weekend 1: Carlos, 22 December 2026, in the
 * spreadsheet's time grid and breaks. Each row ends where the next begins;
 * Friday ends at 17:00, Saturday at 13:00 (src/data/calendar.ts). The agenda of
 * weekend 3: the spreadsheet's, read on 24 December 2026, with a chip for all that
 * can be opened, sketches too (Carlos, that day). The plans of weekends 2, 4, 5
 * and 6 in the sheet are drafts and stay off the site: their agendas show as not
 * out yet. The rooms: the largest one the Vorlesungsverzeichnis assigns to the course
 * on each day, read on 30 December 2026 (CLAUDE.md, "Rooms").
 *
 * To update content, edit the objects below. Each weekend has a Friday and a
 * Saturday agenda plus a `resources` list (the Materials list).
 */
const ORG = 'eth-aip-fs27';

/** Name of a public repository in the eth-aip-fs27 organisation that materials are read from. */
export type PublicRepo = string;

/** Direct file link into a public repo, for slides and handouts. */
export const raw = (repo: PublicRepo, path: string): string =>
  `https://raw.githubusercontent.com/${ORG}/${repo}/main/${path}`;

/** Notebook in a public repo, opened in Google Colab. */
export const colab = (repo: PublicRepo, path: string): string =>
  `https://colab.research.google.com/github/${ORG}/${repo}/blob/main/${path}`;

/** File shown in GitHub's own viewer, for a notebook or PDF to preview in-page. */
export const github = (repo: PublicRepo, path: string): string =>
  `https://github.com/${ORG}/${repo}/blob/main/${path}`;

/**
 * Placeholder for material that has not been uploaded yet. Renders greyed out
 * as "Soon" instead of a link, so an agenda can go live before its files do.
 */
export const SOON = '#';

/**
 * A lecture deck hosted by THIS site, from `public/slides/we<n>/`: a copy of a
 * PDF from the course's source repositories (CLAUDE.md).
 *
 * BASE_URL keeps the link working after a change to `base` in vite.config.ts.
 * Under hash routing the document URL is always the site root, so a relative
 * href resolves correctly from any route.
 */
export const deck = (n: number, file: string): string =>
  `${import.meta.env.BASE_URL}slides/we${n}/${file}`;

/**
 * A page hosted by this site, from `public/viz/we<n>/<name>/`: a copy of a
 * built visualization, coding exercise session or exercise page (CLAUDE.md, "Materials").
 * Each one opens with no build step and carries its own fonts and scripts.
 * `page` is the file in the folder, `index.html` by default.
 */
export const viz = (n: number, name: string, page = 'index.html'): string =>
  `${import.meta.env.BASE_URL}viz/we${n}/${name}/${page}`;

/** A notebook or page hosted by this site, from `public/exercises/we<n>/`. */
export const exercise = (n: number, file: string): string =>
  `${import.meta.env.BASE_URL}exercises/we${n}/${file}`;

/**
 * A weekend's "download all" ZIP, from `downloads/`. scripts/sync-materials.mjs
 * writes it to public/downloads/ (not committed) before every `npm run dev` and
 * `npm run build`, from the weekend's agenda; see the `download` field.
 */
export const downloadZip = (file: string): string =>
  `${import.meta.env.BASE_URL}downloads/${file}`;

/**
 * The linear algebra module of weekend 1 and the market: folders side by side under
 * public/viz/we1/linear-algebra/. A recap is one page that holds its pieces one at a time and loads them from
 * ../01_products/, ../02_live_coding/, ../03_exercises/ and ../05_market/; `#part-2`, `#session-2`, `#page-3` or
 * `#exercise-4` opens a piece, `&` and the piece's own address after it a place in the piece. Its main track holds
 * the parts or pages; coding exercise session N is a detour from part N, opened from its last frame.
 */
const linearAlgebra = (page: string): string => viz(1, 'linear-algebra', page);
/** Parts 1 to 3 of the visualization; coding exercise sessions 1 to 3 as detours. */
const LINEAR_ALGEBRA = linearAlgebra('06_recaps/06_recaps_1_linear_algebra.html');
/** Parts 4 to 6 (the carrier's fee, the neural network, eight functions, the universal approximation theorem);
 * sessions 4 and 5 as detours. */
const NEURAL_NETWORKS = linearAlgebra('06_recaps/06_recaps_2_neural_networks.html');
/** The market, a supermarket: pages 1 to 4; coding exercise sessions 1 to 3 as detours from pages 1 to 3. */
const MARKET = linearAlgebra('06_recaps/06_recaps_3_market.html');
/** Exercises 1 to 5. */
const EXERCISES = linearAlgebra('03_exercises/03_exercises.html');
const BABYLONIAN = viz(1, 'babylonian-square-root');
/** The Babylonian square root, alternative version (Carlos, 23 December 2026), beside the current one to compare. */
const BABYLONIAN_ALT = viz(1, 'babylonian-square-root-alt');
/**
 * PyTorch 1: index.html holds the problem, the method, the code and Kaggle one at a time; `#part-1`, `#part-2`,
 * `#session-1` or `#part-4` opens a piece, `&` and the piece's own address after it a place in the piece.
 */
const PYTORCH_1 = viz(1, 'pytorch-1');
/**
 * Quantum computing, the AI seminar: index.html opens with its cover, then holds the five pages (qubits, operators,
 * entanglement, Deutsch-Jozsa, Grover) one at a time; `#part-1` to `#part-5` opens a page, `&` and the page's own address
 * after it a place in it. One chip in the agenda, at 15:00 (Carlos, 29 December 2026: "not at every hour").
 */
const QUANTUM = viz(1, 'quantum-computing');
/**
 * The notebook of PyTorch 1 (DRW Crypto Market Prediction), opened in Colab from this repository on GitHub. Its
 * first cell downloads its two helper files from this site, public/exercises/we1/drw/.
 */
const DRW_NOTEBOOK =
  'https://colab.research.google.com/github/eth-aip-fs27/AIP-PAGE/blob/main/public/exercises/we1/drw/drw_template.ipynb';
/**
 * Flop poker, the in-class competition: index.html holds the game, the AI, the method, the code and the arena
 * one at a time; `#part-0`, `#part-1`, `#part-2`, `#session-1` or `#part-4` opens a piece, `&` and the piece's own
 * address after it a place in the piece.
 */
const FLOP_POKER = viz(1, 'flop-poker');
/**
 * The notebook of flop poker, opened in Colab from this repository on GitHub. Its first cell
 * downloads its three helper files from this site, public/exercises/we1/poker/; without a data file of the arena
 * the notebook takes the rehearsal's, data_rehearsal.npz, from the same folder.
 */
const POKER_NOTEBOOK =
  'https://colab.research.google.com/github/eth-aip-fs27/AIP-PAGE/blob/main/public/exercises/we1/poker/poker_template.ipynb';
/** The notebook as the script it is built from, for Claude Code or a terminal: `python3 poker_template.py`. */
const POKER_SCRIPT = exercise(1, 'poker/poker_template.py');
/** The rules sheet of flop poker, one A4 page (Carlos, 23 December 2026: on the course site, beside the notebook). */
const POKER_RULES = exercise(1, 'poker/flop_poker_rules.pdf');

/** Weekend 3, sketches for Carlos's review: the Matchmaker (cosine similarity). */
const MATCHMAKER = viz(3, 'matchmaker-sketch');
/**
 * Weekend 3, the sketch on contrastive learning: index.html lists its scenes. Scene 1 (speed dating) goes on to its
 * training, then to scene 3 (the useless shop) and its training; each scene is a page of its own.
 */
const CONTRASTIVE = viz(3, 'contrastive-learning-sketch');
const SPEED_DATING = viz(3, 'contrastive-learning-sketch', '1_speed_dating.html');
const USELESS_SHOP = viz(3, 'contrastive-learning-sketch', '3_useless_shop.html');
/** Weekend 3, the sketch on search on a map, from random search to beam search: one page with all its parts. */
const SAUSAGE = viz(3, 'sausage-sketch');
/** Its alternative version without fog: the whole map on every click (Carlos, 29 December 2026). */
const SAUSAGE_ALT = viz(3, 'sausage-sketch-alt');
/** Weekend 3, the sketch on HNSW: one page with all its parts. */
const HNSW = viz(3, 'hnsw-sketch');
/** Weekend 3, the sketch on agentic RAG: one page with all its parts. */
const LOST_PARCELS = viz(3, 'agentic-rag-sketch');
/**
 * Weekend 3, the exercise on agentic RAG, opened in Colab from this repository on GitHub. Its first cell downloads its
 * helper files and the notes from this site, public/exercises/we3/lost-parcels/.
 */
const LOST_PARCELS_NOTEBOOK =
  'https://colab.research.google.com/github/eth-aip-fs27/AIP-PAGE/blob/main/public/exercises/we3/lost-parcels/lost_parcels.ipynb';
/** The opening of weekend 3's in-class competition (WattBot): the problem, the method, the code, Kaggle, on one page. */
const WATTBOT = viz(3, 'wattbot');
/**
 * The notebook of weekend 3's in-class competition (WattBot), opened in Colab from this repository on GitHub. Its
 * first cell downloads its helper and data files from this site, public/exercises/we3/wattbot/.
 * Its links carry keepWithGames: the visualization's last scene names the notebook, and the page would leave them off.
 * One chip in the agenda, on the Saturday 09:00 row (Carlos, 29 December 2026: "Keep only 09:00").
 */
const WATTBOT_NOTEBOOK =
  'https://colab.research.google.com/github/eth-aip-fs27/AIP-PAGE/blob/main/public/exercises/we3/wattbot/wattbot_template.ipynb';

/** One row per day for a weekend whose agenda is not out yet: the chip "To be announced". */
const NOT_OUT_YET = { time: '', title: '', type: 'tba' } as const;

export const weekends: Weekend[] = [
  {
    id: 'we1',
    number: 1,
    title: 'Statistical learning theory',
    theme: 'Lecturer: Carlos',
    dates: '22-23 January 2027',
    startISO: '2027-01-22',
    fridayRoom: 'RZ D 8',
    saturdayRoom: 'RZ D 8',
    summary: '',
    // Carlos's agenda of 22 December 2026 (CLAUDE.md, "Weekend 1's agenda").
    friday: [
      {
        time: '08:00',
        title: 'Recap: linear algebra and neural networks',
        type: 'lecture',
        who: 'Carlos',
        // The recaps of the module: parts 1 to 3 and parts 4 to 6; the coding exercise sessions as detours.
        links: [
          { label: 'Linear algebra', url: LINEAR_ALGEBRA },
          { label: 'Neural networks', url: NEURAL_NETWORKS },
        ],
      },
      {
        time: '09:00',
        title: 'Recap: linear algebra and neural networks',
        type: 'exercise',
        links: [
          { label: 'Exercises 1 to 5', url: EXERCISES },
        ],
      },
      {
        time: '10:00',
        title: 'Stochastic gradient descent',
        type: 'lecture',
        who: 'Carlos',
        // The Babylonian square root and its alternative version, then the market's recap (gradient descent, SGD,
        // mini-batches).
        links: [
          { label: 'Babylonian square root', url: BABYLONIAN },
          { label: 'Babylonian square root, alternative version', url: BABYLONIAN_ALT },
          { label: 'Market', url: MARKET },
        ],
      },
      { time: '10:30', title: 'Coffee break', type: 'break' },
      { time: '11:00', title: 'Stochastic gradient descent', type: 'exercise' },
      {
        time: '12:00',
        title: 'PyTorch 1',
        type: 'lecture',
        who: 'Carlos',
        links: [{ label: 'Visualization', url: PYTORCH_1 }],
      },
      { time: '13:00', title: 'Lunch break', type: 'break' },
      {
        time: '14:00',
        title: 'PyTorch 1',
        type: 'exercise',
        links: [{ label: 'Notebook', url: DRW_NOTEBOOK }],
      },
      // An AI seminar: a row whose title starts with "AI seminar" is highlighted (src/lib/seminar.ts).
      {
        time: '15:00',
        title: 'AI seminar: quantum computing',
        type: 'lecture',
        who: 'Carlos',
        links: [{ label: 'Visualization', url: QUANTUM }],
      },
      { time: '15:30', title: 'Coffee break', type: 'break' },
      {
        time: '16:00',
        title: 'AI seminar: quantum computing',
        type: 'lecture',
        who: 'Carlos',
      },
    ],
    saturday: [
      {
        time: '08:00',
        title: 'Flop poker',
        type: 'project',
        who: 'Carlos',
        links: [{ label: 'Visualization', url: FLOP_POKER }],
      },
      {
        time: '09:00',
        title: 'Flop poker',
        type: 'exercise',
        links: [
          { label: 'Notebook', url: POKER_NOTEBOOK },
          { label: 'Script', url: POKER_SCRIPT },
          { label: 'Rules', url: POKER_RULES },
        ],
      },
      { time: '10:00', title: 'Coffee break', type: 'break' },
      { time: '10:30', title: 'Project work', type: 'project' },
    ],
    resources: [
      { group: 'Recaps', label: 'Linear algebra: parts 1 to 3', url: LINEAR_ALGEBRA },
      { group: 'Recaps', label: 'Neural networks: parts 4 to 6', url: NEURAL_NETWORKS },
      { group: 'Recaps', label: 'The market: pages 1 to 4', url: MARKET },
      { group: 'Visualizations', label: 'Babylonian square root', url: BABYLONIAN },
      { group: 'Visualizations', label: 'Babylonian square root, alternative version', url: BABYLONIAN_ALT },
      { group: 'Visualizations', label: 'PyTorch 1', url: PYTORCH_1 },
      { group: 'Visualizations', label: 'Quantum computing', url: QUANTUM },
      { group: 'Visualizations', label: 'Flop poker', url: FLOP_POKER },
      { group: 'Coding exercises', label: 'Exercises 1 to 5', url: EXERCISES },
      { group: 'Coding exercises', label: 'PyTorch 1: the notebook, in Colab', url: DRW_NOTEBOOK },
      { group: 'Coding exercises', label: 'Flop poker: the notebook, in Colab', url: POKER_NOTEBOOK },
      { group: 'Coding exercises', label: 'Flop poker: the script', url: POKER_SCRIPT },
      { group: 'Coding exercises', label: 'Flop poker: the rules', url: POKER_RULES },
    ],
  },
  {
    id: 'we2',
    number: 2,
    title: 'Agentic AI',
    theme: 'Lecturer: Ami',
    dates: '5-6 February 2027',
    startISO: '2027-02-05',
    fridayRoom: 'RZ D 8',
    saturdayRoom: 'RZ D 8',
    summary: 'The agenda is not out yet.',
    friday: [NOT_OUT_YET],
    saturday: [NOT_OUT_YET],
    resources: [],
  },
  {
    id: 'we3',
    number: 3,
    title: 'Retrieval-augmented generation',
    theme: 'Lecturer: Carlos',
    dates: '19-20 February 2027',
    startISO: '2027-02-19',
    fridayRoom: 'RZ D 8',
    // Saturday, 20 February 2027: the Vorlesungsverzeichnis lists no room.
    summary: '',
    // The master spreadsheet's rows of 29 December 2026 (CLAUDE.md, "Weekend 3's agenda").
    friday: [
      {
        time: '08:00',
        title: 'Contrastive learning and cosine similarity',
        type: 'lecture',
        who: 'Carlos',
        links: [
          { label: 'Matchmaker', url: MATCHMAKER },
          { label: 'Speed dating', url: SPEED_DATING },
          { label: 'The useless shop', url: USELESS_SHOP },
        ],
      },
      { time: '09:00', title: 'Contrastive learning', type: 'exercise' },
      {
        time: '10:00',
        title: 'Search algorithms and agentic RAG',
        type: 'lecture',
        who: 'Carlos',
        links: [
          { label: 'Where is the sausage?', url: SAUSAGE },
          { label: 'Where is the sausage? Alternative version', url: SAUSAGE_ALT },
          { label: 'The lost parcels', url: LOST_PARCELS },
        ],
      },
      { time: '10:30', title: 'Coffee break', type: 'break' },
      {
        time: '11:00',
        title: 'Agentic RAG',
        type: 'exercise',
        links: [{ label: 'Notebook', url: LOST_PARCELS_NOTEBOOK }],
      },
      {
        time: '12:00',
        title: 'HNSW',
        type: 'lecture',
        who: 'Carlos',
        links: [{ label: 'Lonely Socks AG', url: HNSW }],
      },
      { time: '13:00', title: 'Lunch break', type: 'break' },
      { time: '14:00', title: 'HNSW', type: 'exercise' },
      { time: '15:00', title: 'AI seminar', type: 'lecture' },
      { time: '15:30', title: 'Coffee break', type: 'break' },
      { time: '16:00', title: 'AI seminar', type: 'lecture' },
    ],
    saturday: [
      {
        time: '08:00',
        title: 'WattBot',
        type: 'project',
        links: [{ label: 'Visualization', url: WATTBOT }],
      },
      {
        time: '09:00',
        title: 'WattBot',
        type: 'exercise',
        links: [{ label: 'Notebook', url: WATTBOT_NOTEBOOK, keepWithGames: true }],
      },
      { time: '10:00', title: 'Coffee break', type: 'break' },
      { time: '10:30', title: 'Project work', type: 'project', who: 'TAs' },
    ],
    resources: [
      { group: 'Visualizations', label: 'Cosine similarity: the Matchmaker', url: MATCHMAKER },
      { group: 'Visualizations', label: 'Contrastive learning: speed dating', url: SPEED_DATING },
      { group: 'Visualizations', label: 'Contrastive learning: the useless shop', url: USELESS_SHOP },
      { group: 'Visualizations', label: 'Contrastive learning: the list of its scenes', url: CONTRASTIVE },
      { group: 'Visualizations', label: 'Search on a map: where is the sausage?', url: SAUSAGE },
      { group: 'Visualizations', label: 'Search on a map: where is the sausage? Alternative version', url: SAUSAGE_ALT },
      { group: 'Visualizations', label: 'Agentic RAG: the lost parcels', url: LOST_PARCELS },
      { group: 'Visualizations', label: 'HNSW: Lonely Socks AG', url: HNSW },
      { group: 'Visualizations', label: 'The in-class competition: WattBot', url: WATTBOT },
      { group: 'Coding exercises', label: 'Agentic RAG: the notebook, in Colab', url: LOST_PARCELS_NOTEBOOK },
      { group: 'Coding exercises', label: 'WattBot: the notebook, in Colab', url: WATTBOT_NOTEBOOK, keepWithGames: true },
    ],
  },
  {
    id: 'we4',
    number: 4,
    title: 'Post-training',
    theme: 'Lecturer: Ami',
    dates: '5-6 March 2027',
    startISO: '2027-03-05',
    fridayRoom: 'HG E 33.3',
    saturdayRoom: 'HG E 33.3',
    summary: 'The agenda is not out yet.',
    friday: [NOT_OUT_YET],
    saturday: [NOT_OUT_YET],
    resources: [],
  },
  {
    id: 'we5',
    number: 5,
    title: 'Large-scale AI',
    theme: 'Lecturers: Carlos, Ami',
    dates: '19-20 March 2027',
    startISO: '2027-03-19',
    fridayRoom: 'HG E 33.3',
    saturdayRoom: 'HG E 33.3',
    summary: 'The agenda is not out yet.',
    friday: [NOT_OUT_YET],
    saturday: [NOT_OUT_YET],
    resources: [],
  },
  {
    id: 'we6',
    number: 6,
    title: 'Team presentations',
    theme: 'Lecturers: Carlos, Ami',
    dates: '16-17 April 2027',
    startISO: '2027-04-16',
    fridayRoom: 'HG E 33.1',
    saturdayRoom: 'HG E 33.1',
    summary: 'The agenda is not out yet.',
    friday: [NOT_OUT_YET],
    saturday: [NOT_OUT_YET],
    resources: [],
  },
];

export const getWeekend = (id: string): Weekend | undefined =>
  weekends.find((w) => w.id === id);

/**
 * Room label for a weekend. Collapses to a single room when Friday and Saturday
 * share one; otherwise each room stands with its day, also when only one day has one.
 */
export const weekendRoom = (w: Weekend): string | undefined => {
  const { fridayRoom: fri, saturdayRoom: sat } = w;
  if (fri && fri === sat) return fri;
  return [fri && `Fri ${fri}`, sat && `Sat ${sat}`].filter(Boolean).join(', ') || undefined;
};
