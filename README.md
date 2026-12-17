# AIP FS27 course website

Course website for **AIP FS27, AI Project** (ETH Zurich, spring semester 2027), live at
https://eth-aip-fs27.github.io/AIP-PAGE/

A static, Moodle-style site listing the six course weekends, each with its Friday and Saturday agenda, its
topic and lecturers and its material links, plus a calendar view with `.ics` and Google Calendar export.

## Commands

```bash
npm ci                          # install the dependencies of package-lock.json
npm run dev                     # scripts/sync-materials.mjs, then the dev server at http://localhost:5173
npm run build                   # scripts/sync-materials.mjs, tsc -b (type-check), vite build into dist/
npm run preview                 # serve the production build locally
bash scripts/copy-materials.sh  # recopy the materials of weekend 1 (see Materials)
```

`npm run build` is the correctness gate: it type-checks with `tsc -b` before bundling.

## Editing content

All course content lives in [`src/data/weekends.ts`](src/data/weekends.ts) as a single typed `Weekend[]`
array. Pages and components render from that array, so updating an agenda or adding a material means editing
only that file. The source of the content: the AIP FS27 master spreadsheet, sheet Course Syllabus.

A row of an agenda has a `time`, a `title`, a `type` (`lecture`, `exercise` for a CX row, `project`, `break`,
`tba`), `who` (as the spreadsheet names them) and its links. A CX row's title is written without "CX": the
page adds it. A weekend whose agenda is not out yet has one `tba` row per day, shown as "To be announced".

New material goes on the agenda row where it is used, as a chip, **and** in the `resources` field at the
bottom, the weekend's Materials list. Helpers at the top of `src/data/weekends.ts`:

```ts
viz(1, 'babylonian-square-root')                                  // public/viz/we1/babylonian-square-root/index.html
viz(1, 'linear-algebra', '01_products/01_products_1_inner.html')  // another page of a folder
deck(2, '<file>.pdf')                                             // PDF for download at public/slides/we2/<file>.pdf
colab('<repository>', '<file>.ipynb')                             // notebook of a public repository of eth-aip-fs27, in Colab
SOON                                                              // not uploaded yet, renders greyed out
```

Links set to `SOON` render as "Soon" instead of a clickable link, so an agenda can go live before its materials
exist.

The calendar is derived: [`src/data/calendar.ts`](src/data/calendar.ts) builds the weekends from each
weekend's `startISO` and the rows of every agenda that is out as timed events (each row ends where the next
begins; Friday ends at 17:00, Saturday at 13:00), and `src/lib/ics.ts` turns those into the download. Do not
hand-maintain calendar events.

## Materials

The pages of the visualizations, live coding sessions and exercises are copies, served under
`public/viz/we<N>/`. `bash scripts/copy-materials.sh` recopies those of weekend 1 from the clones of their
source repositories, which sit beside this folder, checks each copy with `cmp` and prints each repository's
commit. Run it after every rebuild of a page in its repository. [`CLAUDE.md`](CLAUDE.md) lists each copy with
its source and commit.

On weekend 1's agenda the materials sit by default, until Carlos decides the block of each: the visualization,
parts 1 to 3, and the live coding, sessions 1 to 3, on Friday 08:00 in the order of the room (part 1, session 1,
part 2, session 2, part 3, session 3); exercises 1 to 3 on Friday 09:00, CX Intro and recap; the Babylonian square
root on Friday 10:00, SGD and universal approximation. Each is also in the weekend's Materials list.

## Numbered materials

A weekend with a `download` field numbers its decks and visualizations in the order of its agenda and offers
them in one ZIP at the top of its page ([`src/lib/materials.ts`](src/lib/materials.ts)).
[`scripts/sync-materials.mjs`](scripts/sync-materials.mjs) runs before every `npm run dev` and
`npm run build`: it checks such a weekend's agenda against `public/` and writes its ZIP to
`public/downloads/`. No weekend uses it yet. `public/downloads/` and `src/data/generated/` are written by every
build and are not committed.

## Deployment

Pushing to `main` runs `.github/workflows/deploy.yml`, which runs `npm ci` and `npm run build` and publishes
`dist/` to GitHub Pages. Hash routing and `base: './'` in `vite.config.ts` are what make deep links and assets
work under the Pages repo subpath, so keep both if you touch routing or the build config.
