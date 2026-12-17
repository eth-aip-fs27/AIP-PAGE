#!/bin/bash
# Copies the materials of weekend 1 into public/viz/we1/, byte for byte, from the clones of their source
# repositories, which sit beside this site's folder; then prints each repository's commit.
# The copies and their sources: CLAUDE.md, "Materials". The script copies each clone's working tree and
# reads the commit checked out from its .git folder.
#
#   bash scripts/copy-materials.sh
set -eu

SITE="$(cd "$(dirname "$0")/.." && pwd)"
PARENT="$(dirname "$SITE")"
DEST="$SITE/public/viz/we1"
CX="$PARENT/w1-cx-private"
LECTURE="$PARENT/w1-lecture-material"

# The commit checked out in a clone, from .git/HEAD and the branch's ref.
commit() {
  local git="$1/.git" head ref
  head="$(cat "$git/HEAD")"
  case "$head" in
    "ref: "*)
      ref="${head#ref: }"
      if [ -f "$git/$ref" ]; then
        cat "$git/$ref"
      else
        grep " $ref\$" "$git/packed-refs" | cut -d' ' -f1
      fi
      ;;
    *) echo "$head" ;;
  esac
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

rm -rf "$DEST/linear-algebra" "$DEST/babylonian-square-root"

# 1. The linear algebra module: the built pages only, in three sibling folders, as the pages link each other.
LA_PAGES="01_products/01_products_1_inner.html
01_products/01_products_2_matvec.html
01_products/01_products_3_matmat.html
02_live_coding/02_live_coding_products.html
03_exercises/03_exercises_1_inner.html
03_exercises/03_exercises_2_matvec.html
03_exercises/03_exercises_3_matmat.html"
copy "$CX" "$DEST/linear-algebra" $LA_PAGES
echo "w1-cx-private $(commit "$CX" | cut -c1-7): $(echo $LA_PAGES | wc -w | tr -d ' ') files to public/viz/we1/linear-algebra/"

# 2. The Babylonian square root page: index.html, css/, js/ and fonts/ with the licences beside the fonts.
BABYLONIAN="$LECTURE/babylonian-square-root"
BAB_FILES="index.html $(cd "$BABYLONIAN" && find css js fonts -type f ! -name '.*' | sort)"
copy "$BABYLONIAN" "$DEST/babylonian-square-root" $BAB_FILES
echo "w1-lecture-material $(commit "$LECTURE" | cut -c1-7): $(echo $BAB_FILES | wc -w | tr -d ' ') files to public/viz/we1/babylonian-square-root/"
