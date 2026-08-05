# ADR-0011: The icon sprite is fetched and injected at runtime, not referenced directly

- **Status:** Accepted
- **Date:** 2026-08-01
- **Deciders:** Adam Perkins (Enterprise Applications). Recorded retroactively from `packages/css/src/theme.js` and the static HTML guide.
- **Resolves:** n/a. Decided in implementation.

## Context

Every consumer path can load `wayne-ui.css` and `wayne-ui-theme.js` from the
CDN, same origin or not, and both simply work: a stylesheet link and a script
tag load cross-origin with nothing extra. The icon sprite does not follow that
rule. An SVG `<use href="...">` pointing at another origin renders nothing, in
every browser, regardless of the response headers: measured directly, a
cross-origin `<use>` came back 0 by 0 pixels next to a same-origin control at a
real 24 by 24. A `<use>` is resolved by the browser matching the URL against a
document it has to load as a whole SVG resource, not by fetching a fragment,
and that resolution step never crosses an origin.

So a design system that wants one CDN-hosted sprite serving four consumer
paths, one of which may sit on a different origin from the sprite, cannot get
there by writing the `<use>` the ordinary way and hoping CORS covers it. CORS
governs `fetch`, not `<use>`.

## Decision

`wayne-ui-theme.js` fetches the sprite itself with `fetch()`, parses it, and
injects its `<symbol>` elements into the current document. It then rewrites
every `<use>` on the page that points at the sprite's URL to a bare `#id`
fragment, which resolves against the current document instead of asking the
network again.

The sprite's URL defaults to a sibling of the script's own URL, worked out from
`import.meta.url` at run time, so pointing the script tag at the CDN moves the
sprite with it for free. `data-wsu-sprite` on `<html>` overrides it, needed on
the one path where that default cannot hold: the Vue path imports this module
as source through a bundler rather than loading a built file by URL, so
`import.meta.url` is a fingerprinted module path, not a usable sprite location,
and the Vue plugin's own `sprite` option sets the attribute instead.

Authors still write every `<use>` the ordinary way, with the full sprite URL
and the fragment, exactly as if the rewrite did not exist. The rewrite only
touches a `<use>` that already carries the real sprite URL; a `<use>` authored
with a bare `#id` from the start has nothing for the rewrite to find and
correct, and renders nothing until it does.

## Consequences

- Icons depend on JavaScript having run and the fetch having succeeded. A page
  with the script blocked, failed or not yet executed shows blank icons rather
  than broken-image glyphs, because nothing points at a missing resource; it
  points at a resource that has not been merged in yet.
- A consumer's Content-Security-Policy needs `connect-src` for the CDN host, in
  addition to whatever already allows the stylesheet and the script. This is
  easy to miss, because `style-src` and `script-src` are enough for the tags to
  load and the page looks correct until an icon is needed.
- One fetch serves the whole page: `injectSprite()` shares its in-flight
  promise, so two calls before it settles, the module's own bootstrap and a
  later Vue mount, issue one request rather than two.
- The technique depends on the sprite's own `<svg>` carrying `width="0"
  height="0" aria-hidden="true"` on the root, reused as-is rather than
  re-wrapped, so a build change to how the sprite hides itself is a change to
  whether this works at all. Presentation attributes rather than a style
  attribute, so injecting the sprite does not require a consumer's
  Content-Security-Policy to permit inline style attributes
  (`style-src-attr`), which the static-HTML guide's recommended policy does
  not.

## Alternatives considered

**Reference the sprite by full URL and do nothing else**, the behavior every
same-origin deployment already gets for free. Rejected for any cross-origin
deployment, which is the CDN case this exists to serve, on the measured
0 by 0 pixel result above.

Whether inlining the sprite into every server-rendered response, or requiring
a same-origin proxy in front of the CDN, was weighed against fetch-and-inject
is not recorded anywhere in the history or the source. That part of the
decision stands without a recorded rationale.
