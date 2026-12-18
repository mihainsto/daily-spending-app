#!/bin/sh
# Builds the app locally and publishes dist/ to the gh-pages branch.
# GitHub Pages serves that branch. Run: npm run deploy
set -eu

repo=$(git rev-parse --show-toplevel)
cd "$repo"

npm test
npm run build
touch dist/.nojekyll

src=$(git rev-parse --short HEAD)
tmp=$(mktemp -d)
cleanup() {
  cd "$repo"
  git worktree remove --force "$tmp" 2>/dev/null || true
  git branch -D gh-pages-publish 2>/dev/null || true
}
trap cleanup EXIT

# Publish from a throwaway worktree so the main checkout is never touched.
git worktree add --detach "$tmp"
cd "$tmp"
git checkout --orphan gh-pages-publish
git rm -rf --quiet .
cp -R "$repo/dist/." .
git add -A
git commit -m "Deploy $src"
git push --force origin HEAD:gh-pages

echo "Published $src to gh-pages."
