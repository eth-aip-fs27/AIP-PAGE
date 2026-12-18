#!/bin/bash
# Copies the materials of weekend 1 into public/viz/we1/, byte for byte, from the clones of their source
# repositories, which sit beside this site's folder; then prints each repository's commit.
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

for repo in "$CX" "$LECTURE"; do
  if [ ! -d "$repo/.git" ]; then
    echo "no clone at $repo" >&2
    exit 1
  fi
done

snapshot "$CX" cx 01_products 02_live_coding 03_exercises
snapshot "$LECTURE" lecture babylonian-square-root gradient-descent
rm -rf "$DEST/linear-algebra" "$DEST/babylonian-square-root" "$DEST/gradient-descent"

# 1. The linear algebra module: the built pages only, in three sibling folders, as the pages link each other.
LA_PAGES="01_products/01_products_1_inner.html
01_products/01_products_2_matvec.html
01_products/01_products_3_matmat.html
01_products/01_products_4_step.html
01_products/01_products_5_layer.html
01_products/01_products_6_network.html
01_products/01_products_7_curve.html
02_live_coding/02_live_coding_products.html
03_exercises/03_exercises_1_inner.html
03_exercises/03_exercises_2_matvec.html
03_exercises/03_exercises_3_matmat.html
03_exercises/03_exercises_4_fee.html
03_exercises/03_exercises_5_layer.html
03_exercises/03_exercises_6_network.html
03_exercises/03_exercises_7_curve.html"
copy "$TMP/cx" "$DEST/linear-algebra" $LA_PAGES
echo "w1-cx-private $(commit "$CX" | cut -c1-7): $(echo $LA_PAGES | wc -w | tr -d ' ') files to public/viz/we1/linear-algebra/"

# 2. The Babylonian square root page: index.html, css/, js/, fonts/ with the licences beside the fonts, and img/.
BABYLONIAN="$TMP/lecture/babylonian-square-root"
BAB_FILES="index.html $(cd "$BABYLONIAN" && find css js fonts img -type f ! -name '.*' | sort)"
copy "$BABYLONIAN" "$DEST/babylonian-square-root" $BAB_FILES
echo "w1-lecture-material $(commit "$LECTURE" | cut -c1-7): $(echo $BAB_FILES | wc -w | tr -d ' ') files to public/viz/we1/babylonian-square-root/"

# 3. The gradient descent page, as the Babylonian page: index.html, css/, js/, fonts/ with the licences, and img/.
# Left out: plan/, README.md, REQUEST.md, check.js.
GRADIENT="$TMP/lecture/gradient-descent"
GRAD_FILES="index.html $(cd "$GRADIENT" && find css js fonts img -type f ! -name '.*' | sort)"
copy "$GRADIENT" "$DEST/gradient-descent" $GRAD_FILES
echo "w1-lecture-material $(commit "$LECTURE" | cut -c1-7): $(echo $GRAD_FILES | wc -w | tr -d ' ') files to public/viz/we1/gradient-descent/"
