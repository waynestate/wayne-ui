# ADR-0012: A page may style its own blocks against the tokens, never a `wsu-` class

- **Status:** Accepted
- **Date:** 2026-08-01
- **Deciders:** Adam Perkins (Enterprise Applications). Recorded retroactively from `apps/examples/vue-spa/src/pages/CourseRegistration.vue`, `CourseCatalog.vue` and the equivalent pages on the other three consumer paths.
- **Resolves:** n/a. Decided in implementation.

## Context

Every consumer path eventually needs a page-specific layout decision that
WayneUI has no component for: how much gap sits under a status line, how a
count and a pager space themselves around a table. That needs page-level CSS,
in a Blade `<style>` tag, a Vue `<style scoped>` block, or an inline `style`
attribute, and all four consumer paths carry an example of exactly this.

Nothing stops that CSS from also reaching a `wsu-` class and changing how a
WayneUI component looks. Cascade layers put the system's own rules in
`wsu.base`, `wsu.components` and `wsu.chrome`, and a page's unlayered CSS
already outranks all three, so restyling a component from the page is not a
fight the page would lose. It would simply work, once, on that page, and fork
the design system by exactly as much as the selector reaches. A brand change
after that point is an edit to the token source plus every page that quietly
overrode it.

## Decision

A page may arrange its own blocks (grid, gaps, margins) against the semantic
tokens, in a `<style>` tag, a `<style scoped>` block, or an inline `style`
attribute. What it may never do, on any consumer path, is write a selector
that reaches a `wsu-` class or otherwise restyles a WayneUI component.

Two of the example applications say so directly in a comment next to the
style block, in the same words each time: a selector that touched a WayneUI
class would be a page quietly forking the design system. The other two
consumer paths follow the same rule in their own examples without stating it,
which is the shape this record exists to fix: the boundary was being enforced
by every example agreeing, not by anything written down.

## Consequences

- Page CSS stays additive. Everything a page needs that is not layout is
  requested as a component or a token, not carved out of an existing
  component's selector.
- A brand or component change made in the token source or in
  `packages/css/src/components.css` propagates to every page, because no page has
  a competing declaration sitting in an unlayered stylesheet ready to win.
- Nothing enforces this today except review and the examples agreeing with
  each other. A page CSS block that reaches a `wsu-` class fails no test and
  no lint rule; it simply works, silently, until the token or component it
  overrode changes underneath it.

## Alternatives considered

Enforcing the boundary with a Stylelint rule that forbids a `wsu-` prefixed
selector outside `packages/css`, rather than relying on example and review, is
not recorded anywhere as having been considered or rejected. That part of the
decision stands without a recorded rationale.
