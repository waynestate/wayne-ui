# ADR-0004: The official masthead and footer are npm dependencies, never copied

- **Status:** Accepted
- **Date:** 2026-07-31
- **Deciders:** Adam Perkins (Enterprise Applications). Recorded retroactively from `91bb8b8`, `560c67e`, `packages/css/src/adapters/official.css` and `MIGRATING.md`.
- **Resolves:** n/a. Decided in implementation.

## Context

WayneUI 1.x carried the university masthead as `layouts/wsu-header.blade.php`,
a verbatim copy of the wayne.edu header taken in 2017. It still contained an
Illustrator 21.1 generator comment inside a base64 search icon and a
`progid:dximagetransform` filter for Internet Explorer 9. The only edits it ever
received were Blade syntax fixes for Laravel 5.8.

It was never re-synced. Over nine years the official component moved on, most
visibly renaming its wrapper from `.wsuwrap` to `.wsuheaderwrap`, and nobody
noticed, because a pasted copy has no way to tell you it is stale.

1.x also had no university footer at all, so public-facing sites carried
branding at the top and nothing at the bottom.

## Decision

The masthead and footer are `@waynestate/wsuheader` and `@waynestate/wsufooter`,
consumed as npm dependencies. They are the components wayne.edu itself renders,
and they are not ours to fork or restyle.

Adaptations live in `packages/css/src/adapters/official.css` and are additive
wherever they can be. Mostly the file seats the official chrome next to WayneUI
layout and brings the official focus indicator up to the standard the rest of
the system holds, because the official stylesheet leans on the browser default
ring, which against the dark green bar is thin and low contrast.

It is no longer purely additive. The footer's own stylesheet pins a background
and never a foreground, so its bare copyright text falls through to whatever the
page around it is using: `--wsu-text` in dark theme, over a light gradient, at
1.30:1. The adapter pins that text to `#0c5449`, the green the footer already
uses for its own links, measured at 4.89:1 and 6.17:1 against the two stops of
the gradient it sits on. Overriding an official value is the last resort and
carries its measurement in the source next to it.

The official chrome is deliberately not themed. It renders exactly as wayne.edu
renders it in both light and dark, because it is the university's signature
rather than the application's furniture.

For the no-build audience, `dist/wayne-ui-official.css` vendors both official
stylesheets unmodified and records the bundled versions in its banner, so any
page can be traced back to a release. The build throws if those stylesheets ever
start carrying Zurb Foundation, since WayneUI is Tailwind throughout and
picking up Foundation is a decision to take rather than to discover.

## Consequences

- An upstream fix arrives with a package update instead of never.
- WayneUI must not reach into markup it does not own. The base reset is scoped
  away from `.wsuheader` and `.wsufooter`: forcing every button to 44px stretched
  the official search submit, which is a 35x30 absolutely positioned button with
  a background-image glyph, out of shape. 1.x made the same mistake in the other
  direction, applying a global reset from inside its own header partial.
- The Vue package re-exports the masthead from wsuheader's own SFC with its
  scoped style stripped. Scoped CSS compiles to a `data-v` attribute selector,
  and leaving it in place would style the Vue path only, leaving the identical
  Blade and static markup unstyled.
- Upstream changes can now break WayneUI's layout without warning. The markup
  contract and the accessibility suite are what catch that.

## Open follow-ups

The university marks WayneUI draws itself, the shield, wordmark and Warrior
Strong, are still the 2017 files carried over from 1.x. Tracked as D-003 in
`DECISIONS.md`.
