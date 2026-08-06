# ADR-0014: Releases go out from a public GitHub mirror, by OIDC

- **Status:** Accepted
- **Date:** 2026-08-05
- **Deciders:** the project, recorded here after D-012 and D-013 were settled in
  practice by cutting 2.0.0 through 2.0.3
- **Resolves:** D-012 and D-013 from DECISIONS.md

## Context

GitLab at `git.wayne.edu:enterprise-apps/wayne-ui` is where the work happens and
what Citadel deploys from. It cannot publish this package, for two independent
reasons that arrived from opposite directions.

Packagist does not host code. It crawls a public repository and reads tags from
it, and it cannot reach a private university GitLab instance. That was D-012.

npm is retiring the credential a token-based publish would need. Granular access
tokens with the 2FA bypass lost account and package management in August 2026 and
lose direct publishing around January 2027. The replacement npm names is trusted
publishing, which requires an OIDC provider. GitLab CI can be one, but this
instance has no runners, which is the same reason its publish jobs had never run
once in the project's life.

So the publishing host had to be public and had to be able to mint an OIDC
token. GitHub is both, and every other `waynestate/*` package on Packagist
already names `github.com/waynestate/<name>` as its source.

## Decision

A release goes out from a public mirror at `github.com/waynestate/wayne-ui`,
which carries one squashed commit per release and nothing else. GitLab stays
primary. Citadel keeps deploying from GitLab.

Pushing a tag to the mirror starts `.github/workflows/release.yml`, which packs
with pnpm so that `workspace:*` becomes a real version, then publishes with npm,
authenticated by OIDC. Packagist learns about the same tag through its GitHub
hook. **There is no npm credential anywhere in this project**: not in the
repository, not in CI, not in an environment variable.

The mirror is a working clone at `../wayne-ui-mirror`, and
`scripts/release-mirror.mjs` syncs it. Both of those are load-bearing, for
reasons the next two sections give.

### The mirror carries the source tree minus four built directories

`apps/docs/.vitepress/dist`, `apps/site/public/v2`, `apps/site/public/assets`
and `apps/site/src/generated`, which is 209 files the release workflow rebuilds
anyway. The committed Citadel artefact under `apps/site/citadel` is **not** in
that list and is carried, because ADR-0013 makes it source.

### The sync is a script because the obvious way to do it is wrong

The natural way to copy a tree between two git repositories is `git archive`,
and here it corrupts the release without saying so. `git archive` honors
`export-ignore`, and `.gitattributes` export-ignores `/package.json`,
`/packages`, `/apps`, `/scripts` and `/TASKS.md` so that Composer consumers
receive the PHP directory and nothing else. Piping an archive into the mirror
therefore delivers the Composer subset and leaves every other file at the
previous release. The result still has 997 files, still builds, and publishes
the previous version's code under the new tag.

That happened while cutting 2.0.3. It was caught because the staged diff showed
one changed file where eight were expected, which is luck rather than a control.

So the script reads the tree with `git read-tree`, which does not consult
`.gitattributes`, reconciles the working tree against the new index so that a
file deleted upstream does not reappear, and then compares every path and every
blob hash against `HEAD` before committing. A mismatch stops the release.

## Consequences

**The source is public.** That is a decision about this repository, not about
packaging, and it is the real cost of this ADR. Anything that should not be read
by the world must not be committed here. `.gitattributes` controls what Composer
consumers download; it controls nothing about what is visible on GitHub.

**Two remotes to keep straight.** A release is not finished when `main` is
pushed to GitLab. The mirror is a second push, and the tag on it is what
publishes. `scripts/release-mirror.mjs` deliberately does not push, so that
starting a publish stays a decision rather than a side effect of a sync.

**The mirror clone is infrastructure.** It spent its first four releases in a
session scratchpad under `/private/tmp`, one cleanup away from being the only
copy of the release history that no longer existed. It now lives beside the
repository, and the script refuses to run against a clone whose `origin` is not
the mirror.

**Provenance is now load-bearing.** Publishing by OIDC attaches a signed
attestation naming the repository, workflow and commit. npm validates it against
the manifest and rejects a package whose `repository.url` does not match, which
is what broke 2.0.2. Every published manifest must name the mirror.

**GitLab CI no longer pretends to publish.** Its two publish jobs were removed
rather than left as a manual option, because a job writing `${NPM_TOKEN}` into
`.npmrc` is a standing invitation to recreate the exact credential this design
exists to avoid.

## Alternatives considered

**Move to GitHub outright and leave GitLab behind.** Simplest to reason about
afterwards and the largest change now, because Citadel deploys from GitLab and
that is not this project's to move.

**Keep the source private and serve Composer from Satis or Private Packagist.**
Then every guide has to tell a reader to add a `repositories` block before
requiring anything, and the install stops being one line. ADR-0010 already
commits the documentation to describing the launch route, and this would have
made that route permanently longer than the one other `waynestate` packages
offer.

**Publish from a laptop.** How 2.0.0 went out, by passkey, and recorded as
finding 111. It works exactly once per person who has the rights, leaves no
provenance, and cannot be checked afterwards.
