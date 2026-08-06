# Working on Wayne UI

Orientation for a session starting cold. This is a map, not a manual: it points
at the documents that hold the detail rather than repeating them.

## What this is

A design system for Wayne State C&IT and DSOE applications. One set of
components, rendered by four consumer paths that must agree: static HTML,
framework free PHP, Laravel with Blade, and Vue, whether in a SPA or through
Inertia.

`waynestate/base-site` serves marketing's public sites. This does not.

## The two facts everything else follows from

**The static templates are the contract.**
`apps/examples/static-html/index.html` and `public-app.html` are the source of
truth for what the markup is. Everything else is checked against them by
`contract/markup-contract.json`. A component is not finished until all four paths
emit the same thing. ADR-0006, and `.claude/agents/_shared.md` for what the
contract can and cannot catch.

**The built site is committed, because Citadel cannot build it.** The server only
copies. That makes `apps/site/citadel/` source in every sense that matters, and
it can fall behind the code with every test still green. ADR-0013.

**Releases do not go out from here.** GitLab is primary and Citadel deploys from
it, but publishing happens from a public mirror at
`github.com/waynestate/wayne-ui`, because Packagist cannot reach GitLab and npm
now needs an OIDC provider. Sync it with `node scripts/release-mirror.mjs`, never
by hand and never with `git archive`, which honors `export-ignore` and will
silently ship the previous release. ADR-0014.

## Where the detail lives

| For | Read |
|---|---|
| Adding a component | The eight steps in `apps/docs/contributing.md` |
| Why something is the way it is | `ADR/`, indexed in `ADR/README.md` |
| Rules that already cost a defect | `.claude/agents/_shared.md` |
| Open questions, not yet decided | `DECISIONS.md` |
| The one thing Citadel owes us | `CITADEL-HANDOFF.md` |

## Dispatching

Roles live in `.claude/agents/`. The `-sonnet` ones exist so that a session can
stay on a larger model while the work happens on a smaller one:
`component-sonnet` builds a component through all eight steps, `verify-sonnet`
checks a claim by operating the artefact, `gates-sonnet` runs everything and
triages what a failure means, `a11y-sonnet` measures and repairs accessibility,
`artefact-sonnet` looks after the deployed copy.

`a11y` remains on the larger model for judgement rather than measurement:
deciding what a decorative component owes assistive technology, or whether a rule
is wrong rather than a page.

Several agents share one working tree. Staging is shared, so a commit takes
whatever else is staged; commit named paths. No agent may run `git reset --hard`,
`git checkout -- <path>`, `git stash` or `git clean`, because two of them
destroyed other people's verified work that way in a single day.

## Gates

```
composer test                   from the root, not from php/
pnpm test:a11y                  the five example applications
pnpm test:showcase              the site itself
pnpm --filter ...-docs test:a11y   the documentation
node scripts/extract-contract.mjs --check
node scripts/check-copy.mjs
node scripts/check-v2-promise.mjs
node scripts/check-artefact-fresh.mjs
node scripts/sync-example-assets.mjs --check
```

The asset check was missing from this list until 2.0.3, though it has always been
in `pnpm verify`. In the gap, `php/resources/dist` went two releases stamped
`2.0.1`, which is the copy of the stylesheet a Composer consumer actually
receives. Only the banner was stale that time. Nothing structural stops it being
the whole stylesheet next time.

The two browser suites cover different pages and either can be green while the
other is not. A component has already been committed on a green showcase run
while thirty checks were failing in the other.

`scripts/check-copy.mjs` enforces the writing rules, including no em dashes
anywhere, in prose or comments or copy.

## Measure, do not read

Nearly every defect this project has shipped was invisible in the source and
obvious on screen, and several appeared in one theme only. A component whose job
is how it looks needs looking at: four mockup frames passed every gate and none
of them resembled the thing they were imitating, because no gate was ever going
to ask.

The same applies to reports. Verify a claim by operating the built artefact
rather than by reading the diff that produced it.
