#!/bin/bash
# Copies the materials of weekend 1 into public/viz/we1/ and public/exercises/we1/, and those of weekend 3 into
# public/viz/we3/ and public/exercises/we3/, byte for byte, from the clones of their source repositories, which sit
# beside this site's folder; then prints each repository's commit.
# The copies and their sources: CLAUDE.md, "Materials". The script copies what is committed at each clone's
# HEAD (git archive), so that uncommitted work in a clone stays off the site; it names a clone whose copied
# folders hold uncommitted changes.
#
#   bash scripts/copy-materials.sh
set -eu

SITE="$(cd "$(dirname "$0")/.." && pwd)"
PARENT="$(dirname "$SITE")"
DEST="$SITE/public/viz/we1"
CX="$PARENT/w1-cx-private"
LECTURE="$PARENT/w1-lecture-material"
W3="$PARENT/w3-lecture-material"
SETUP="$PARENT/setup"
NOTEBOOKS="$SITE/public/exercises/we1"

# The commit checked out in a clone.
commit() { git -C "$1" rev-parse --short HEAD; }

# snapshot REPO NAME FOLDER...: the folders as committed at the clone's HEAD, unpacked in $TMP/NAME.
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
snapshot() {
  local repo="$1" name="$2"
  shift 2
  mkdir -p "$TMP/$name"
  git -C "$repo" archive HEAD "$@" | tar -x -C "$TMP/$name"
  if [ -n "$(git -C "$repo" status --porcelain -- "$@")" ]; then
    echo "$(basename "$repo"): uncommitted changes in $* stay off the site" >&2
  fi
}

# copy FROM TO FILE...: each file from FROM to TO under the same relative path, then compared byte for byte.
copy() {
  local from="$1" to="$2" f
  shift 2
  for f in "$@"; do
    mkdir -p "$(dirname "$to/$f")"
    cp "$from/$f" "$to/$f"
    if ! cmp -s "$from/$f" "$to/$f"; then
      echo "the copy differs from its source: $f" >&2
      exit 1
    fi
  done
}

for repo in "$CX" "$LECTURE" "$W3" "$SETUP"; do
  if [ ! -d "$repo/.git" ]; then
    echo "no clone at $repo" >&2
    exit 1
  fi
done

snapshot "$CX" cx 01_products 02_live_coding 03_exercises 05_market 06_recaps
snapshot "$LECTURE" lecture babylonian-square-root
rm -rf "$DEST/linear-algebra" "$DEST/babylonian-square-root"

# 1. The linear algebra module and the market: the recaps (06_recaps/ and 03_exercises/03_exercises.html, one page
# each that holds its pieces one at a time) and the built pages they load, in sibling folders, as the recaps load
# them by ../01_products/, ../02_live_coding/, ../03_exercises/ and ../05_market/.
LA_PAGES="06_recaps/06_recaps_1_linear_algebra.html
06_recaps/06_recaps_2_neural_networks.html
06_recaps/06_recaps_3_market.html
03_exercises/03_exercises.html
01_products/01_products_1_inner.html
01_products/01_products_2_matvec.html
01_products/01_products_3_matmat.html
01_products/01_products_4_step.html
01_products/01_products_5_network.html
01_products/01_products_6_functions.html
02_live_coding/02_live_coding_products.html
02_live_coding/02_live_coding_market.html
03_exercises/03_exercises_1_inner.html
03_exercises/03_exercises_2_matvec.html
03_exercises/03_exercises_3_matmat.html
03_exercises/03_exercises_4_fee.html
03_exercises/03_exercises_5_network.html
05_market/05_market_1_method.html
05_market/05_market_2_purchases.html
05_market/05_market_3_sgd.html
05_market/05_market_4_batches.html"
copy "$TMP/cx" "$DEST/linear-algebra" $LA_PAGES
echo "w1-cx-private $(commit "$CX" | cut -c1-7): $(echo $LA_PAGES | wc -w | tr -d ' ') files to public/viz/we1/linear-algebra/"

# 2. The Babylonian square root: index.html, which holds parts 1 and 2 and the live coding one at a time, and the three
# pages it loads from its own folder by the folder's name. Each page is one file.
BABYLONIAN="$TMP/lecture/babylonian-square-root"
BAB_FILES="index.html 1_guess.html 2_update.html 3_live_coding.html"
copy "$BABYLONIAN" "$DEST/babylonian-square-root" $BAB_FILES
echo "w1-lecture-material $(commit "$LECTURE" | cut -c1-7): $(echo $BAB_FILES | wc -w | tr -d ' ') files to public/viz/we1/babylonian-square-root/"

# 3. The notebook of PyTorch 1 (DRW Crypto Market Prediction) and the two helper files its first cell downloads
# from this site: public/exercises/we1/drw/. Colab opens the notebook from this repository on GitHub.
snapshot "$SETUP" setup w1-pytorch/drw-template
rm -rf "$NOTEBOOKS/drw"
DRW_FILES="drw_template.ipynb drw_prepare.py drw_finish.py"
copy "$TMP/setup/w1-pytorch/drw-template" "$NOTEBOOKS/drw" $DRW_FILES
echo "setup $(commit "$SETUP" | cut -c1-7): $(echo $DRW_FILES | wc -w | tr -d ' ') files to public/exercises/we1/drw/"

# 4. PyTorch 1: index.html, which holds the problem, the method, the code and Kaggle one at a time, and the four
# pages it loads from its own folder. Each page is one file.
snapshot "$LECTURE" pytorch pytorch-1
rm -rf "$DEST/pytorch-1"
PT_FILES="index.html 1_problem.html 2_method.html 3_code.html 4_kaggle.html"
copy "$TMP/pytorch/pytorch-1" "$DEST/pytorch-1" $PT_FILES
echo "w1-lecture-material $(commit "$LECTURE" | cut -c1-7): $(echo $PT_FILES | wc -w | tr -d ' ') files to public/viz/we1/pytorch-1/"

# 5. Flop poker, the opening of the in-class project: index.html, which holds the game, the AI, the method, the code and
# the arena one at a time, and the five pages it loads from its own folder, found by the folder's name. Each page is
# one file.
snapshot "$LECTURE" flop flop-poker
rm -rf "$DEST/flop-poker"
FP_FILES="index.html 0_game.html 1_problem.html 2_method.html 3_code.html 4_arena.html"
copy "$TMP/flop/flop-poker" "$DEST/flop-poker" $FP_FILES
echo "w1-lecture-material $(commit "$LECTURE" | cut -c1-7): $(echo $FP_FILES | wc -w | tr -d ' ') files to public/viz/we1/flop-poker/"

# 6. The in-class project's notebook (flop poker), the script it is built from and the three helper files its first
# cell downloads from this site: public/exercises/we1/poker/. Colab opens the notebook from this repository on
# GitHub; the script runs with python3 (Claude Code, a terminal). Beside them the rules sheet, w1-project/rules/
# rules.pdf, as flop_poker_rules.pdf: a click on the site saves it under this name.
# data_rehearsal.npz: the notebook of 23 December 2026 downloads it when no data file of the arena is there.
snapshot "$SETUP" poker w1-project/template w1-project/rules
rm -rf "$NOTEBOOKS/poker"
POKER_FILES="poker_template.ipynb poker_template.py flop_poker.py poker_prepare.py poker_finish.py data_rehearsal.npz"
copy "$TMP/poker/w1-project/template" "$NOTEBOOKS/poker" $POKER_FILES
mv "$TMP/poker/w1-project/rules/rules.pdf" "$TMP/poker/w1-project/rules/flop_poker_rules.pdf"
copy "$TMP/poker/w1-project/rules" "$NOTEBOOKS/poker" flop_poker_rules.pdf
echo "setup $(commit "$SETUP" | cut -c1-7): $(echo $POKER_FILES flop_poker_rules.pdf | wc -w | tr -d ' ') files to public/exercises/we1/poker/"

# 7. Quantum computing, the AI seminar: index.html, which holds the cover and the five pages one at a time, and those
# six files, which it loads from its own folder, found by the folder's name. Each page is one file.
snapshot "$LECTURE" quantum quantum-computing
rm -rf "$DEST/quantum-computing"
QC_FILES="index.html 0_cover.html 1_qubits.html 2_operators.html 3_entanglement.html 4_deutsch_jozsa.html 5_grover.html"
copy "$TMP/quantum/quantum-computing" "$DEST/quantum-computing" $QC_FILES
echo "w1-lecture-material $(commit "$LECTURE" | cut -c1-7): $(echo $QC_FILES | wc -w | tr -d ' ') files to public/viz/we1/quantum-computing/"

# 8. The Babylonian square root, alternative version (Carlos, 23 December 2026, beside the current one to compare):
# index.html, which holds parts 1 and 2 and the live coding one at a time, and the three pages it loads from its own
# folder, found by the folder's name. Each page is one file.
snapshot "$LECTURE" alt babylonian-square-root-alt
rm -rf "$DEST/babylonian-square-root-alt"
ALT_FILES="index.html 1_guess.html 2_method.html 3_live_coding.html"
copy "$TMP/alt/babylonian-square-root-alt" "$DEST/babylonian-square-root-alt" $ALT_FILES
echo "w1-lecture-material $(commit "$LECTURE" | cut -c1-7): $(echo $ALT_FILES | wc -w | tr -d ' ') files to public/viz/we1/babylonian-square-root-alt/"

# 9. Weekend 3: the Matchmaker sketch, one file, for Carlos's review (24 December 2026). No page of the site links it.
SKETCH="$SITE/public/viz/we3/matchmaker-sketch"
snapshot "$W3" sketch similarity/sketch
rm -rf "$SKETCH"
copy "$TMP/sketch/similarity/sketch" "$SKETCH" index.html
echo "w3-lecture-material $(commit "$W3" | cut -c1-7): 1 file to public/viz/we3/matchmaker-sketch/"

# 10. Weekend 3: the notebook of the competition (WattBot) with its three helper files and two data files, which the
# notebook downloads from this site, and the texts of its pages on Kaggle: public/exercises/we3/wattbot/. No page of the
# site links them.
snapshot "$W3" wattbot competition/template competition/data competition/kaggle
WATTBOT="$SITE/public/exercises/we3/wattbot"
rm -rf "$WATTBOT"
WB_FILES="wattbot_template.ipynb wattbot_prepare.py wattbot_finish.py wattbot_metric.py"
WB_DATA="papers.csv practice.csv"
copy "$TMP/wattbot/competition/template" "$WATTBOT" $WB_FILES
copy "$TMP/wattbot/competition/data" "$WATTBOT" $WB_DATA
copy "$TMP/wattbot/competition/kaggle" "$WATTBOT" kaggle.html
echo "w3-lecture-material $(commit "$W3" | cut -c1-7): $(echo $WB_FILES $WB_DATA kaggle.html | wc -w | tr -d ' ') files to public/exercises/we3/wattbot/"

# 11. Weekend 3: the sketch on contrastive learning (speed dating, then the useless shop), a start page and one file per
# finished scene, for Carlos's review (24 December 2026). No page of the site links it.
CLS="$SITE/public/viz/we3/contrastive-learning-sketch"
snapshot "$W3" cls contrastive-learning/sketch
rm -rf "$CLS"
CLS_FILES="index.html 1_speed_dating.html 2_speed_dating_training.html 3_useless_shop.html softmax.html 4_useless_shop_training.html softmax_rows.html"
copy "$TMP/cls/contrastive-learning/sketch" "$CLS" $CLS_FILES
echo "w3-lecture-material $(commit "$W3" | cut -c1-7): $(echo $CLS_FILES | wc -w | tr -d ' ') files to public/viz/we3/contrastive-learning-sketch/"

# 12. Weekend 3: the sketch on HNSW (Lonely Socks AG), one page, for Carlos's review (24 December 2026).
HNSW="$SITE/public/viz/we3/hnsw-sketch"
snapshot "$W3" hnsw hnsw/sketch
rm -rf "$HNSW"
HNSW_FILES="index.html 1_lonely_socks.html 2_the_search.html 3_building_the_map.html 2_the_search_in_python.html 3_building_the_map_in_python.html"
copy "$TMP/hnsw/hnsw/sketch" "$HNSW" $HNSW_FILES
echo "w3-lecture-material $(commit "$W3" | cut -c1-7): $(echo $HNSW_FILES | wc -w | tr -d ' ') files to public/viz/we3/hnsw-sketch/"

# 13. Weekend 3: WattBot, the opening of the in-class competition: index.html, which holds the problem, the method, the code
# and Kaggle one at a time, and the four pages it opens. A new version: competition/page/publish.sh in w3-lecture-material.
WBV="$SITE/public/viz/we3/wattbot"
snapshot "$W3" wbv competition/page
rm -rf "$WBV"
WBV_FILES="index.html 1_problem.html 2_method.html 3_code.html 4_kaggle.html"
copy "$TMP/wbv/competition/page" "$WBV" $WBV_FILES
echo "w3-lecture-material $(commit "$W3" | cut -c1-7): $(echo $WBV_FILES | wc -w | tr -d ' ') files to public/viz/we3/wattbot/"

# 14. Weekend 3: the sketch on agentic RAG (The lost parcels), one page, and its video game, for Carlos's review (25 and 29
# December 2026). dogs-agentic-rag-sketch/ is the address that the version with the dogs of the search page had while there
# were two versions (29 December): a small page that leads to the same slide.
LOST="$SITE/public/viz/we3/agentic-rag-sketch"
snapshot "$W3" lost agentic-rag/sketch
copy "$TMP/lost/agentic-rag/sketch" "$LOST" index.html game.html
echo "w3-lecture-material $(commit "$W3" | cut -c1-7): 2 files to public/viz/we3/agentic-rag-sketch/"
LOST_DOGS="$SITE/public/viz/we3/dogs-agentic-rag-sketch"
mkdir -p "$LOST_DOGS"
cp "$TMP/lost/agentic-rag/sketch/dogs.html" "$LOST_DOGS/index.html"
echo "w3-lecture-material $(commit "$W3" | cut -c1-7): 1 file to public/viz/we3/dogs-agentic-rag-sketch/"

# 15. Weekend 3: the exercise on agentic RAG, a notebook with its two helper files and the notes, which its first cell
# downloads from this site. A new version: agentic-rag/notebook/dev/publish.sh in w3-lecture-material.
LPN="$SITE/public/exercises/we3/lost-parcels"
snapshot "$W3" lpn agentic-rag/notebook
LPN_FILES="lost_parcels.ipynb parcels_prepare.py parcels_finish.py parcels.json"
copy "$TMP/lpn/agentic-rag/notebook" "$LPN" $LPN_FILES
echo "w3-lecture-material $(commit "$W3" | cut -c1-7): $(echo $LPN_FILES | wc -w | tr -d ' ') files to public/exercises/we3/lost-parcels/"

# 16. The sketch of the page on search on a map (Where is the sausage?), one page, for Carlos's review (28 December 2026), and
# its version without fog, whole-map.html, as the index.html of a folder of its own. Their chips are the first two at Friday 10:00.
SAUSAGE="$SITE/public/viz/we3/sausage-sketch"
snapshot "$W3" sausage graph-search/sketch/index.html graph-search/sketch/whole-map.html
copy "$TMP/sausage/graph-search/sketch" "$SAUSAGE" index.html
echo "w3-lecture-material $(commit "$W3" | cut -c1-7): 1 file to public/viz/we3/sausage-sketch/"
SAUSAGE_ALT="$SITE/public/viz/we3/sausage-sketch-alt"
mkdir -p "$SAUSAGE_ALT"
cp "$TMP/sausage/graph-search/sketch/whole-map.html" "$SAUSAGE_ALT/index.html"
echo "w3-lecture-material $(commit "$W3" | cut -c1-7): 1 file to public/viz/we3/sausage-sketch-alt/"
