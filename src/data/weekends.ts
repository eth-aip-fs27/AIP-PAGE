import type { Weekend } from '../types';

/**
 * Single source of truth for all AIP FS27 weekend content.
 *
 * Dates, lecturers, topics and the agenda of weekend 1: the AIP FS27 master
 * spreadsheet, sheet Course Syllabus, read on 2026-12-17; the topics worded as in
 * the info-session deck of 4 December 2026. Each row ends where the next begins;
 * Friday ends at 17:00, Saturday at 13:00 (src/data/calendar.ts). The plans of
 * weekends 2 to 6 in the sheet are drafts and stay off the site: their agendas
 * show as not out yet.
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
 * built visualization, live coding or exercise page (CLAUDE.md, "Materials").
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
 * public/viz/we1/linear-algebra/, since the pages link each other by
 * ../01_products/, ../02_live_coding/, ../03_exercises/ and ../05_market/.
 */
const linearAlgebra = (page: string): string => viz(1, 'linear-algebra', page);
const PART_1 = linearAlgebra('01_products/01_products_1_inner.html');
const PART_2 = linearAlgebra('01_products/01_products_2_matvec.html');
const PART_3 = linearAlgebra('01_products/01_products_3_matmat.html');
const PART_4 = linearAlgebra('01_products/01_products_4_step.html');
const PART_5 = linearAlgebra('01_products/01_products_5_layer.html');
const PART_6 = linearAlgebra('01_products/01_products_6_network.html');
const PART_7 = linearAlgebra('01_products/01_products_7_curve.html');
/** The live coding page; `#session-1` to `#session-7` open a session. */
const LIVE_CODING = linearAlgebra('02_live_coding/02_live_coding_products.html');
const EXERCISE_1 = linearAlgebra('03_exercises/03_exercises_1_inner.html');
const EXERCISE_2 = linearAlgebra('03_exercises/03_exercises_2_matvec.html');
const EXERCISE_3 = linearAlgebra('03_exercises/03_exercises_3_matmat.html');
const EXERCISE_4 = linearAlgebra('03_exercises/03_exercises_4_fee.html');
const EXERCISE_5 = linearAlgebra('03_exercises/03_exercises_5_layer.html');
const EXERCISE_6 = linearAlgebra('03_exercises/03_exercises_6_network.html');
const EXERCISE_7 = linearAlgebra('03_exercises/03_exercises_7_curve.html');
const BABYLONIAN = viz(1, 'babylonian-square-root');
/** The market of Ur, page 1: Nanni's method (gradient descent on one purchase). */
const MARKET_1 = linearAlgebra('05_market/05_market_1_method.html');
/** The market, page 2: many purchases (Ea-nasir's ledger, the mean loss, every entry at once). */
const MARKET_2 = linearAlgebra('05_market/05_market_2_purchases.html');
/** The market, page 3: SGD (one purchase per step, an epoch, the race against full batch). */
const MARKET_3 = linearAlgebra('05_market/05_market_3_sgd.html');
/** The market, page 4: mini-batches (batches, the batch's loss, steps per epoch). */
const MARKET_4 = linearAlgebra('05_market/05_market_4_batches.html');
/** The market's live coding page; `#session-1` to `#session-3` open a session. */
const LIVE_CODING_MARKET = linearAlgebra('02_live_coding/02_live_coding_market.html');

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
    summary: '',
    // The materials on the agenda are a default: the block of each is still Carlos's decision (CLAUDE.md).
    friday: [
      {
        time: '08:00',
        title: "Intro and Vapnik's statistical learning theory",
        type: 'lecture',
        who: 'Carlos',
        // The visualization, parts 1 to 6, and the live coding, sessions 1 to 6, in the order of the room.
        links: [
          { label: 'Inner product', url: PART_1 },
          { label: 'Live coding 1', url: `${LIVE_CODING}#session-1` },
          { label: 'Matrix-vector product', url: PART_2 },
          { label: 'Live coding 2', url: `${LIVE_CODING}#session-2` },
          { label: 'Matrix-matrix product', url: PART_3 },
          { label: 'Live coding 3', url: `${LIVE_CODING}#session-3` },
          { label: 'Activation', url: PART_4 },
          { label: 'Live coding 4', url: `${LIVE_CODING}#session-4` },
          { label: 'Layer', url: PART_5 },
          { label: 'Live coding 5', url: `${LIVE_CODING}#session-5` },
          { label: 'Neural network', url: PART_6 },
          { label: 'Live coding 6', url: `${LIVE_CODING}#session-6` },
        ],
      },
      {
        time: '09:00',
        title: 'Intro and recap',
        type: 'exercise',
        links: [
          { label: 'Exercise 1', url: EXERCISE_1 },
          { label: 'Exercise 2', url: EXERCISE_2 },
          { label: 'Exercise 3', url: EXERCISE_3 },
          { label: 'Exercise 4', url: EXERCISE_4 },
          { label: 'Exercise 5', url: EXERCISE_5 },
          { label: 'Exercise 6', url: EXERCISE_6 },
        ],
      },
      {
        time: '10:00',
        title: 'SGD and universal approximation',
        type: 'lecture',
        who: 'Carlos',
        // The market (gradient descent, SGD) and its session, then part 7 of the module, any curve, and its session.
        links: [
          { label: 'Babylonian square root', url: BABYLONIAN },
          { label: 'Market 1', url: MARKET_1 },
          { label: 'Market live coding 1', url: `${LIVE_CODING_MARKET}#session-1` },
          { label: 'Market 2', url: MARKET_2 },
          { label: 'Market live coding 2', url: `${LIVE_CODING_MARKET}#session-2` },
          { label: 'Market 3', url: MARKET_3 },
          { label: 'Market live coding 3', url: `${LIVE_CODING_MARKET}#session-3` },
          { label: 'Market 4', url: MARKET_4 },
          { label: 'Any curve', url: PART_7 },
          { label: 'Live coding 7', url: `${LIVE_CODING}#session-7` },
        ],
      },
      { time: '10:30', title: 'Coffee break', type: 'break' },
      {
        time: '11:00',
        title: 'SGD and universal approximation',
        type: 'exercise',
        links: [{ label: 'Exercise 7', url: EXERCISE_7 }],
      },
      { time: '12:00', title: 'Foundation models', type: 'lecture', who: 'Carlos' },
      { time: '13:00', title: 'Lunch break', type: 'break' },
      { time: '14:00', title: 'Foundation models', type: 'exercise' },
      { time: '15:00', title: 'PyTorch 1', type: 'lecture', who: 'Carlos' },
      { time: '15:30', title: 'Coffee break', type: 'break' },
      { time: '16:00', title: 'PyTorch 1', type: 'exercise' },
    ],
    saturday: [
      { time: '08:00', title: 'PyTorch 2', type: 'lecture', who: 'Carlos' },
      { time: '09:00', title: 'PyTorch 2', type: 'exercise' },
      { time: '10:00', title: 'Coffee break', type: 'break' },
      { time: '10:30', title: 'In-class project', type: 'project', who: 'TAs' },
      { time: '11:00', title: 'In-class project', type: 'exercise' },
      { time: '12:00', title: 'In-class project', type: 'exercise' },
    ],
    resources: [
      { group: 'Visualizations', label: 'Linear algebra, part 1: the inner product', url: PART_1 },
      { group: 'Visualizations', label: 'Linear algebra, part 2: the matrix-vector product', url: PART_2 },
      { group: 'Visualizations', label: 'Linear algebra, part 3: the matrix-matrix product', url: PART_3 },
      { group: 'Visualizations', label: 'Linear algebra, part 4: the activation', url: PART_4 },
      { group: 'Visualizations', label: 'Linear algebra, part 5: the layer', url: PART_5 },
      { group: 'Visualizations', label: 'Linear algebra, part 6: the neural network', url: PART_6 },
      { group: 'Visualizations', label: 'Linear algebra, part 7: any curve', url: PART_7 },
      { group: 'Visualizations', label: 'Babylonian square root', url: BABYLONIAN },
      { group: 'Visualizations', label: "The market, page 1: Nanni's method", url: MARKET_1 },
      { group: 'Visualizations', label: 'The market, page 2: many purchases', url: MARKET_2 },
      { group: 'Visualizations', label: 'The market, page 3: SGD', url: MARKET_3 },
      { group: 'Visualizations', label: 'The market, page 4: mini-batches', url: MARKET_4 },
      { group: 'Live coding', label: 'Session 1: carts as lists; the inner product', url: `${LIVE_CODING}#session-1` },
      {
        group: 'Live coding',
        label: 'Session 2: matrices as lists of lists; the matrix-vector product',
        url: `${LIVE_CODING}#session-2`,
      },
      { group: 'Live coding', label: 'Session 3: the matrix-matrix product', url: `${LIVE_CODING}#session-3` },
      { group: 'Live coding', label: 'Session 4: the step and the shipping fee', url: `${LIVE_CODING}#session-4` },
      { group: 'Live coding', label: 'Session 5: the layer', url: `${LIVE_CODING}#session-5` },
      { group: 'Live coding', label: 'Session 6: the neural network', url: `${LIVE_CODING}#session-6` },
      { group: 'Live coding', label: 'Session 7: any curve', url: `${LIVE_CODING}#session-7` },
      { group: 'Live coding', label: "The market, session 1: Nanni's method", url: `${LIVE_CODING_MARKET}#session-1` },
      { group: 'Live coding', label: 'The market, session 2: the ledger', url: `${LIVE_CODING_MARKET}#session-2` },
      { group: 'Live coding', label: 'The market, session 3: SGD', url: `${LIVE_CODING_MARKET}#session-3` },
      { group: 'Coding exercises', label: 'Exercise 1: the inner product', url: EXERCISE_1 },
      { group: 'Coding exercises', label: 'Exercise 2: the matrix-vector product', url: EXERCISE_2 },
      { group: 'Coding exercises', label: 'Exercise 3: the matrix-matrix product', url: EXERCISE_3 },
      { group: 'Coding exercises', label: 'Exercise 4: the shipping fee', url: EXERCISE_4 },
      { group: 'Coding exercises', label: 'Exercise 5: the layer', url: EXERCISE_5 },
      { group: 'Coding exercises', label: 'Exercise 6: the neural network', url: EXERCISE_6 },
      { group: 'Coding exercises', label: 'Exercise 7: any curve', url: EXERCISE_7 },
    ],
  },
  {
    id: 'we2',
    number: 2,
    title: 'Agentic AI',
    theme: 'Lecturer: Ami',
    dates: '5-6 February 2027',
    startISO: '2027-02-05',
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
    summary: 'The agenda is not out yet.',
    friday: [NOT_OUT_YET],
    saturday: [NOT_OUT_YET],
    resources: [],
  },
  {
    id: 'we4',
    number: 4,
    title: 'Post-training',
    theme: 'Lecturer: Ami',
    dates: '5-6 March 2027',
    startISO: '2027-03-05',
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
 * share one; keeps the two-room form so a split only needs the data file changed.
 */
export const weekendRoom = (w: Weekend): string | undefined => {
  const { fridayRoom: fri, saturdayRoom: sat } = w;
  if (fri && sat) return fri === sat ? fri : `Fri ${fri}, Sat ${sat}`;
  return fri ?? sat;
};
