# ADR-0009: Hard break from 1.x, with no compatibility shim

- **Status:** Accepted
- **Date:** 2026-07-31
- **Deciders:** Adam Perkins (Enterprise Applications). Recorded retroactively from `MIGRATING.md` and the commit history.
- **Resolves:** n/a. Decided before the first commit of 2.0.

## Context

WayneUI 1.x is Bootstrap 3.2, jQuery 1.11 and Font Awesome 4.7, distributed as
a Laravel package. It shipped from 2017 and applications have been carrying it
since. The specific defects that decided this:

- **`navActive()` fatals on a supported Laravel.** The autoloaded global helper
  calls `starts_with()`, which Laravel deprecated in 5.8 and removed in 6.0. 1.x
  never required `laravel/helpers`. On Laravel 6 or later that is
  `Error: Call to undefined function starts_with()`, thrown while rendering the
  navigation, which means on every page. The `composer.json` claim of
  `^5.2 || ^6.0 || ^7.0 || ^8.0` is false above 5.8.
- **`navActive()` said nothing to a screen reader.** It emitted `class="active"`,
  so the current page was conveyed by colour alone. That is a 1.4.1 failure.
- **`setTitle()` never worked.** The getter tests `$title` and returns
  `$subTitle`. Setting a title and nothing else rendered `<title></title>`. The
  bug is present from the initial 2017 commit, and the 1.x documentation says
  the method works.
- **Breadcrumb state leaked between requests.** `Breadcrumbs` was `protected
  static` with no reset. Invisible under PHP-FPM, visible under Octane, Swoole,
  RoadRunner, a queue worker rendering a view, or a test suite. The render
  template also destroyed its input with `array_shift`, which worked only
  because PHP copies an array into a view.
- **The layouts fought each other.** `with-sidebar` included a layout that
  re-entered the master layout from inside its own section, so with
  `use-wsu-header` the header could render twice. The two layouts also disagreed
  about whether the page header or the breadcrumbs came first.
- **The primary green was not a Wayne State colour.** `#006666` is a teal that
  appears nowhere in the Identity Style Guide, and it shipped on every button,
  link and footer rule since 2017. It also appeared in two spellings, `#006666`
  in 28 places and `#066` in five more, so a find-and-replace on the long form
  missed a third of them.
- **The masthead was a 2017 paste.** Covered in ADR-0004.
- **Configuration was unusable until published.** No `mergeConfigFrom`, so
  `config('wayne-ui.app-title')` returned null and the package's own views
  rendered blank titles and broken asset paths. Publish tags were generic nouns,
  so `--tag=config` in an application with five packages published all five.
- **The install instructions created forks and leaked a credential.** Developers
  were told to commit `resources/views/vendor/wayne-ui/`, which silently
  overrides the package, and the README carried a VCS URL with a deploy token
  embedded in it, which is now in the git history of every application that
  followed it.

## Decision

2.0 is a hard break. 1.x is archived, there is no compatibility shim, and the
two cannot run side by side. The Composer name changes from
`cit-web-infra/wayne-ui` to `waynestate/wayne-ui`, so an upgrade is a deliberate
act rather than a version bump.

Migration is served by a documented mapping, `MIGRATING.md`, rather than by a
compatibility layer: layouts to `<x-wsu::app-shell>`, `navActive()` to the
`@navActive` directive that emits `aria-current="page"`, the breadcrumb API to a
request-scoped service, Bootstrap 3 to Tailwind, Font Awesome to a Lucide
sprite, and `#006666` to `#0c5449`. Half a day for a small application, two or
three days for a large one.

## Consequences

- Every consumer migrates deliberately, and each one has to rotate the leaked
  deploy token and delete any published fork under
  `resources/views/vendor/wayne-ui/` on the way through.
- Applications on Laravel 9 or later are already carrying a patched fork or a
  local copy of the navigation helper, so their starting point is not stock 1.x.
- The runtime cost falls. About 102 kB of CSS and a 33 kB module replace
  Bootstrap 3, jQuery and Font Awesome, against roughly 1.5 MB of 1.x assets.
- Behaviour changes on upgrade in at least one place people will notice. A
  `setTitle()` call that has been doing nothing for years starts setting the
  browser tab.

## Alternatives considered

A compatibility shim, keeping the 1.x class and helper names in front of the 2.0
implementation, is not weighed anywhere in the history. The defect list above is
recorded as the motivation for the break, but no comparison of the cost of a
shim against the cost of a migration exists. That part of the decision stands
without a recorded rationale.
