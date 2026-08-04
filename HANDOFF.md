# Handoff

Written mid-task. Everything below is uncommitted work in progress on `main`
at `f3b794a`, 91 changed paths.

## Start here: the agent roles do not load

`.claude/agents/` in this repo is never read, because sessions have been opened
with `/Users/ck7939/Development/wayne-ui` (the archived 1.x repo) as the project
root, and Claude Code loads agent definitions from the session's own root. A
restart does not fix it. This is why every subagent so far has been
general-purpose.

Two ways out:

1. Open the session with `/Users/ck7939/Development/wayne-ui-2.0` as the working
   directory. The five roles register as `frontend`, `php`, `a11y`, `docs`,
   `scout`.
2. Copies are already installed at `~/.claude/agents/wayne-ui-{a11y,docs,frontend,php,scout}.md`,
   renamed so they do not collide and pointed at the absolute path of
   `_shared.md`. These register from any directory, next session.

Until one of those is in effect, launch `general-purpose` and open the prompt
with "read `.claude/agents/_shared.md` and `.claude/agents/<role>.md` first, and
work in that role". That is what the in-flight prompts do.

## The task in flight: the theme must follow the OS

This reverses a decision. WayneUI briefly shipped a version that ignored
`prefers-color-scheme` and always opened light. Resolution is now, in order:

1. An explicit choice in `localStorage` under `wsu-theme`. Always wins,
   including over a later change to the OS setting.
2. `prefers-color-scheme: dark`.
3. Light, the fallback when neither is present.

A corrupted or unrecognised stored value is discarded and falls through to
step 2, the OS, **not** straight to light.

`ADR/ADR-0005-theme-follows-the-operating-system.md` is authoritative and
already rewritten. The old file, `ADR-0005-theme-defaults-to-light.md`, is
renamed, not deleted. Do not reintroduce its reasoning.

### Done and verified

- `packages/css/src/theme.js`: `systemPrefersDark()`, `resolveTheme()` returning
  `storedTheme() ?? (systemPrefersDark() ? DARK : LIGHT)`, and `watchSystemTheme()`
  wired into `init()`.
- `packages/tokens/build.mjs`: emits `color-scheme: light dark` on `:root` plus
  one `@media (prefers-color-scheme: dark)` block guarded by
  `:root:not([data-theme='wsu']):not([data-theme='wsu-dark']):not(.light)`.
- All 20 inline pre-paint snippets replaced mechanically across `apps/` and
  `php/`, including `php/resources/views/components/app-shell.blade.php`, which
  two earlier agents had "fixed" in the wrong direction.
- Stale gitignored copies of `wayne-ui-theme.js` refreshed under
  `apps/docs/public/v2` and both Laravel examples' `public/vendor/wayne-ui`.
- Confirmed in Chrome: with `wsu-theme` cleared and a dark OS, the site loads
  dark with the sun glyph on the toggle. Before the fix it loaded light.

### Not done

Prose and tests across the repo still assert the old behaviour. These files
still match `shared surface|preference about the OS|never consults|defaults to light`:

    php/standalone/wayne-ui.php
    php/tests/StandaloneTest.php
    packages/registry/build.mjs
    packages/registry/test/registry.test.js
    apps/examples/vue-spa/index.html
    apps/examples/vue-spa/README.md
    apps/examples/raw-php/README.md
    apps/examples/laravel-blade/tests/Feature/MarkupContractTest.php
    apps/examples/laravel-inertia/README.md
    apps/examples/laravel-inertia/resources/views/app.blade.php
    apps/examples/laravel-inertia/tests/Feature/InertiaPropsTest.php
    apps/examples/static-html/index.html
    apps/examples/static-html/public-app.html

The ADR itself matches only because it quotes the position it overturns.

Already swept, spot-check but assume handled: `README.md`, `MIGRATING.md`,
`ADR/README.md`, `apps/docs/theming.md`, `apps/docs/guide/{static-html,raw-php,laravel-inertia}.md`.

Tests asserting "no `prefers-color-scheme` appears in the output" are now
backwards and must assert the opposite.

### Coverage that does not exist and should

This regressed silently because nothing tested it. Missing cases, for
`apps/a11y`:

- No stored value, emulated dark, resolves dark.
- No stored value, emulated light, resolves light.
- Stored `wsu`, emulated dark, stays light. The explicit choice wins.
- Stored garbage, emulated dark, resolves dark. It falls through to the OS.
- JavaScript disabled, emulated dark: the CSS media block alone yields dark
  surfaces. This is the no-script path and is untested.
- The OS flipping while nothing is stored re-themes live; flipping while a
  choice is stored does not.

A test that asserts anything about a corrupt stored value must set the emulated
colour scheme explicitly, or it passes or fails depending on the machine.

### Four agents to launch, scoped to disjoint files

Run them concurrently. Each was written out in full in the previous session and
should be reconstructed from the scopes below.

- **docs** (sonnet): example READMEs, `packages/registry` README, `registry.json`
  descriptions, `build.mjs` comments only, any remaining `apps/docs/*.md`.
- **php** (sonnet): `php/standalone/wayne-ui.php`, `php/resources/views/**`,
  `php/src/**`, `php/tests/**`, both Laravel examples' `tests/Feature/*`,
  `laravel-inertia/resources/views/app.blade.php`. Run `composer test`.
- **a11y** (opus): `apps/a11y/**` and `packages/*/test/**` only. Add the missing
  coverage above. Run `pnpm test:a11y`.
- **frontend** (sonnet): both `apps/examples/static-html/*.html` (these ARE the
  markup contract), `apps/examples/vue-spa/**`, `packages/css/src/*.css`
  comments, `packages/vue/src/**` comments, `daisy.css` (`prefersdark: true` is
  now load-bearing and its comment should say why). If template markup changes,
  regenerate with `node scripts/extract-contract.mjs` and say so, because a
  contract change means every other path needs the same change.

Every prompt must carry: no em dashes, no AI-writing tells, match surrounding
voice, do not commit, do not push.

## Other changes in this working tree

Separate from the theme reversal, all uncommitted:

- **Docs is a top-level nav item.** `apps/site/src/lib/site.mjs` `NAV` is five
  items, and every one now carries a Lucide icon: `component`,
  `layout-template`, `palette`, `book-open`, `accessibility`. Those four are new
  in the sprite (`packages/css/build.mjs` `ICONS`, now 37).
- **`AppBar` supports `icon` on a nav item.** Optional, decorative,
  `aria-hidden`. Styled as `.wsu-app-bar__item-icon` in `chrome.css`, sized in
  `em` so it tracks the label under zoom. Items without an icon still render.
- **Docs links resolve locally in dev.** `DOCS` in `site.mjs` is
  `http://localhost:4181` under `import.meta.env.DEV` and
  `https://wayneui.apps.wayne.edu` otherwise; `VITE_DOCS_BASE` overrides both.
  VitePress is pinned to 4181 with `strictPort` in `.vitepress/config.mjs`.
- **The registry URL is `wayneui.apps.wayne.edu`, not Pages.** Every
  `*.pages.wayne.edu/wayne-ui` was rewritten to `https://wayneui.apps.wayne.edu`.
  `TASKS.md` still describes this as open; it is not.
- **Em dashes cleared from `packages/tokens/src/*.json`.** Those strings are
  published verbatim on the generated tokens page. While there, the
  `chrome.mark` description was corrected: Warrior Strong ships as two coloured
  SVGs swapped by theme, not as a CSS mask.
- **`apps/site/public` and `apps/site/src/generated` untracked.** They are build
  output and `apps/site/.gitignore` already excluded them; 30 files had been
  committed before that ignore existed. `git rm -r --cached` only, files intact.

Em dashes remain in code comments across most of the repo. The user's rule
covers the whole repo, not only public docs. That sweep has not been attempted.

## Running processes

Three servers are up and should be killed if not wanted:

    4180  apps/site vite dev
    4181  apps/docs vitepress dev
    4599  python http.server over apps/site/dist

## Reported by completed agents, not yet acted on

The showcase-site agent finished and reported that Lighthouse was never run
against `apps/site` itself, that nothing has been screen-reader tested, and that
the Citadel deployment is unverified on the real `citadel/php-apache:8.3` image.
The CI agent reported 8 Laravel Lighthouse audits still unverified.

## Standing constraints

- Commit as `ck7939@wayne.edu`. Pushing is allowed.
- No em dashes, no traces of AI writing, anywhere in the repo.
- `npm` and Packagist `waynestate` namespace is still pending from Nick. Docs
  already name that namespace.
