#!/bin/sh
# Squash-push one release to the public GitHub repository, from CI.
#
# This is release-mirror.mjs run by a pipeline instead of by hand, plus the
# push that script deliberately leaves to a person. It adds no new idea about
# what the release contains: scripts/release-mirror.mjs decides that and proves
# it blob by blob before committing. This wrapper only supplies a fresh clone of
# the GitHub repository, an identity, and a non-forced push.
#
# Shape of what lands on GitHub, the same as the hand-made releases:
#   - one new commit whose only parent is the current tip of main
#   - message "WayneUI X.Y.Z"
#   - a lightweight tag vX.Y.Z on that commit
#   - never a force push, never a rewrite of an existing commit or tag
#
# Pushing the tag is what starts .github/workflows/release.yml (npm publish by
# OIDC) and lets Packagist see the release. That is the point of this job.
#
# Environment (all set by the pipeline unless noted):
#   CI_COMMIT_TAG, CI_COMMIT_SHA, CI_DEFAULT_BRANCH   provided by GitLab
#   GITHUB_RELEASE_TOKEN       masked and protected CI/CD variable; fine-grained
#                              token with Contents and Workflows: write on
#                              waynestate/wayne-ui only (Workflows, because the
#                              release commit touches .github/workflows/)
#   GITHUB_RELEASE_AUTHOR_NAME, GITHUB_RELEASE_AUTHOR_EMAIL   optional identity
#   GITHUB_RELEASE_DRY_RUN     optional; any non-empty value builds and checks the
#                              release commit and then stops before pushing
#
# The token is passed to git through GIT_CONFIG_* variables as an HTTP header
# scoped to github.com. It never appears in a command line, a remote URL or the
# job log, and this script never turns on `set -x`.

set -eu

GITHUB_REPO_URL='https://github.com/waynestate/wayne-ui.git'
MIRROR_DIR="${TMPDIR:-/tmp}/wayne-ui-mirror"

die() {
  echo "github-release: $*" >&2
  exit 1
}

github_auth() {
  # Authenticate the pushes only. Scoped to github.com so it cannot leak to any
  # other host a later change might fetch from. The token goes into an HTTP
  # header and never into a command line, a remote URL or the job log.
  BASIC="$(printf 'x-access-token:%s' "$GITHUB_RELEASE_TOKEN" | base64 | tr -d '\n')"
  export GIT_CONFIG_COUNT=1
  export GIT_CONFIG_KEY_0='http.https://github.com/.extraheader'
  export GIT_CONFIG_VALUE_0="Authorization: Basic $BASIC"
}

: "${CI_COMMIT_TAG:?run this on a tag pipeline}"
: "${CI_COMMIT_SHA:?run this in a GitLab job}"
: "${CI_DEFAULT_BRANCH:?run this in a GitLab job}"

# Exactly vX.Y.Z, digits only, three parts. A pre-release suffix is not a
# release this job knows how to ship.
printf '%s\n' "$CI_COMMIT_TAG" | grep -Eq '^v[0-9]+\.[0-9]+\.[0-9]+$' ||
  die "tag '$CI_COMMIT_TAG' is not a release tag (vX.Y.Z)"

VERSION="${CI_COMMIT_TAG#v}"

# The tag must name the version the tree says it is, or the release would be
# published under a name that disagrees with its package.json.
TREE_VERSION="$(node -p "require('./package.json').version")"
[ "$TREE_VERSION" = "$VERSION" ] ||
  die "package.json says $TREE_VERSION but the tag is $CI_COMMIT_TAG"

# Only a commit that is on the default branch may be released. Protected tags
# already limit who can tag; this limits what can be tagged.
git fetch --quiet origin "$CI_DEFAULT_BRANCH"
git merge-base --is-ancestor "$CI_COMMIT_SHA" FETCH_HEAD ||
  die "$CI_COMMIT_TAG is not on $CI_DEFAULT_BRANCH; refusing to release it"

if [ -z "${GITHUB_RELEASE_DRY_RUN:-}" ] && [ -z "${GITHUB_RELEASE_TOKEN:-}" ]; then
  die "GITHUB_RELEASE_TOKEN is not set. It is a protected variable, so the tag has to be protected too."
fi

# Identity for the one commit. Defaults match the existing release history.
AUTHOR_NAME="${GITHUB_RELEASE_AUTHOR_NAME:-Adam Perkins}"
AUTHOR_EMAIL="${GITHUB_RELEASE_AUTHOR_EMAIL:-ck7939@wayne.edu}"
export GIT_AUTHOR_NAME="$AUTHOR_NAME" GIT_AUTHOR_EMAIL="$AUTHOR_EMAIL"
export GIT_COMMITTER_NAME="$AUTHOR_NAME" GIT_COMMITTER_EMAIL="$AUTHOR_EMAIL"

# Fresh clone every time, so the parent is whatever GitHub's main is right now.
rm -rf "$MIRROR_DIR"
git clone --quiet "$GITHUB_REPO_URL" "$MIRROR_DIR"

BRANCH="$(git -C "$MIRROR_DIR" symbolic-ref --short HEAD)"
[ "$BRANCH" = "main" ] || die "the GitHub clone is on '$BRANCH', expected main"
PARENT="$(git -C "$MIRROR_DIR" rev-parse HEAD)"
PARENT_SUBJECT="$(git -C "$MIRROR_DIR" log -1 --format=%s "$PARENT")"

# GitHub's main must be a release commit: subject "WayneUI X.Y.Z" and a v* tag
# pointing at it. Anything else means somebody pushed to main outside the
# release process, and this job refuses to build on top of unreviewed history.
# The one exception is the half-finished release of this same version, which
# the block below finishes.
if [ "$PARENT_SUBJECT" != "WayneUI $VERSION" ]; then
  if ! printf '%s\n' "$PARENT_SUBJECT" | grep -Eq '^WayneUI [0-9]+\.[0-9]+\.[0-9]+$' ||
     [ -z "$(git -C "$MIRROR_DIR" tag --points-at "$PARENT" 'v*')" ]; then
    die "GitHub main is not a release commit (subject was '$PARENT_SUBJECT').
Someone pushed to main outside the release process. Fix GitHub main by hand
(a release commit WayneUI X.Y.Z with its vX.Y.Z tag) before re-running; this
job refuses to build on top of unreviewed history."
  fi
fi

# A re-run of a fully published tag fails red on purpose, so nobody mistakes
# it for a bug: the tag is the publish, and moving it would rewrite history.
if git -C "$MIRROR_DIR" rev-parse --quiet --verify "refs/tags/$CI_COMMIT_TAG" >/dev/null; then
  die "$CI_COMMIT_TAG already exists on GitHub; this release is fully published. Re-running a published tag fails by design. Bump the version, never move a tag."
fi

# Half-finished release: a previous run pushed main and stopped before the tag,
# so GitHub's main already carries this exact release commit. Prove that its
# tree is what this run would build, then push the missing tag only. The proof
# cannot use release-mirror.mjs --check, which always exits 0, so it builds the
# release against a second clone checked out at the parent of PARENT and
# compares the resulting trees.
if [ "$PARENT_SUBJECT" = "WayneUI $VERSION" ]; then
  EXPECTED_DIR="$MIRROR_DIR-expected"
  rm -rf "$EXPECTED_DIR"
  git clone --quiet "$GITHUB_REPO_URL" "$EXPECTED_DIR"
  git -C "$EXPECTED_DIR" checkout --quiet "$PARENT^"
  WAYNE_UI_MIRROR="$EXPECTED_DIR" \
  WAYNE_UI_MIRROR_REMOTE="$GITHUB_REPO_URL" \
    node scripts/release-mirror.mjs
  EXPECTED_TREE="$(git -C "$EXPECTED_DIR" rev-parse 'HEAD^{tree}')"
  PARENT_TREE="$(git -C "$MIRROR_DIR" rev-parse "$PARENT^{tree}")"
  if [ "$EXPECTED_TREE" != "$PARENT_TREE" ]; then
    die "GitHub main has a WayneUI $VERSION commit with an unexpected tree; do not push. Fix GitHub main by hand before re-running."
  fi
  if [ -n "${GITHUB_RELEASE_DRY_RUN:-}" ]; then
    echo "github-release: dry run, would tag $PARENT as $CI_COMMIT_TAG and push the tag only"
    exit 0
  fi
  github_auth
  git -C "$MIRROR_DIR" tag "$CI_COMMIT_TAG" "$PARENT"
  git -C "$MIRROR_DIR" push --quiet origin "refs/tags/$CI_COMMIT_TAG"
  echo "github-release: finished the half-finished release, pushed $CI_COMMIT_TAG only"
  exit 0
fi

# Build and prove the release commit. release-mirror.mjs reads the tree from
# HEAD (this checkout), withholds the internal documents, drops the built
# directories, compares every blob, and only then commits and tags locally.
WAYNE_UI_MIRROR="$MIRROR_DIR" \
WAYNE_UI_MIRROR_REMOTE="$GITHUB_REPO_URL" \
  node scripts/release-mirror.mjs

# The script exits 0 without a commit when nothing changed. A release with no
# change is a mistake here, not a success.
git -C "$MIRROR_DIR" rev-parse --quiet --verify "refs/tags/$CI_COMMIT_TAG" >/dev/null ||
  die "no release commit was made (the tree is identical to GitHub's main)"

COMMIT="$(git -C "$MIRROR_DIR" rev-parse HEAD)"
[ "$(git -C "$MIRROR_DIR" rev-parse "refs/tags/$CI_COMMIT_TAG^{commit}")" = "$COMMIT" ] ||
  die "tag does not point at the release commit"
[ "$(git -C "$MIRROR_DIR" rev-list --parents -n 1 HEAD)" = "$COMMIT $PARENT" ] ||
  die "release commit is not a single commit on top of GitHub's main"
[ "$(git -C "$MIRROR_DIR" log -1 --format=%s)" = "WayneUI $VERSION" ] ||
  die "unexpected commit message"

echo "github-release: ready, $COMMIT on top of $PARENT, tag $CI_COMMIT_TAG"

if [ -n "${GITHUB_RELEASE_DRY_RUN:-}" ]; then
  echo "github-release: dry run, nothing pushed"
  exit 0
fi

# One atomic push: main and the tag move together or neither moves, and it is
# not forced, so if GitHub moved in the meantime it is refused and nothing
# changes. The tag push is what starts the publish.
github_auth
git -C "$MIRROR_DIR" push --quiet --atomic origin main "refs/tags/$CI_COMMIT_TAG"

echo "github-release: pushed main and $CI_COMMIT_TAG to GitHub"
