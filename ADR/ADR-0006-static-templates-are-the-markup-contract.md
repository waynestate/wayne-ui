# ADR-0006: The static templates are the markup contract

- **Status:** Accepted
- **Date:** 2026-07-31
- **Deciders:** Adam Perkins (Enterprise Applications). Recorded retroactively from `7a3cec5` and `scripts/extract-contract.mjs`.
- **Resolves:** n/a. Decided in implementation.

## Context

Four consumer paths render the same design system: static HTML, raw PHP, Blade
components and Vue components. They render identically rather than merely
similarly only if they emit the same class names, the same ARIA and the same
`data-wsu-*` hooks.

"Match the templates" is worth nothing when the only thing enforcing it is
someone remembering what the templates say. The attributes a reimplementation
quietly drops are exactly the ones that do not show up in a screenshot: the
markup still looks right and the component is broken for anyone not using a
mouse.

## Decision

`apps/examples/static-html/index.html` (internal) and `public-app.html` (public)
are the source of truth for WayneUI markup. A component never wins an argument
with a template. If a component disagrees, the component changes.

`scripts/extract-contract.mjs` extracts both templates into
`contract/markup-contract.json`. The Vue package, the Blade components and the
framework-free PHP helpers test against that JSON rather than against anyone's
memory.

```
node scripts/extract-contract.mjs            regenerate
node scripts/extract-contract.mjs --check    fail if stale
```

The `--check` run is wired into `pnpm verify` as `check:contract`.

The extraction is scoped on purpose. A named list of component class roots is
extracted, and a named list of accessibility attributes, `aria-current`,
`aria-label` and the rest, is required to survive into every other path.

## Consequences

- Editing a template is a two-step change: edit, then regenerate the contract.
  Forgetting the second step fails `pnpm verify` rather than shipping a silent
  divergence.
- The contract is generated, never hand-written. Nobody edits
  `contract/markup-contract.json`.
- A component that is not in the extraction list is not covered. Adding a
  component to the system means adding its class root to `COMPONENTS`, or it is
  enforced by nothing.
- The templates now carry a second job. They are examples and they are the
  specification, so an expedient edit to an example is an edit to the contract.

## Alternatives considered

Snapshot testing each path's rendered output against its own fixtures would
catch regressions within a path but not divergence between paths, which is the
failure this is aimed at. No comparison of the two approaches is recorded in the
history, so the preference for a single extracted contract stands without a
recorded rationale beyond the one above.
