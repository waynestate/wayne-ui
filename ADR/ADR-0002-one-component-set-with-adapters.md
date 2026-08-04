# ADR-0002: One component set on semantic tokens, with daisyUI and shadcn-vue as adapters

- **Status:** Accepted
- **Date:** 2026-07-31
- **Deciders:** Adam Perkins (Enterprise Applications). Recorded retroactively from `git log`, `packages/css/src/adapters/` and `packages/tokens/src/`.
- **Resolves:** n/a. Decided in implementation, in `e66f151` and `0ab06fd`.

## Context

WayneUI serves four consumer paths: static HTML, raw PHP, Laravel with Blade,
and Laravel with Inertia and Vue. Two of those are likely to arrive with a
component framework already in place, daisyUI on the Tailwind side and
shadcn-vue on the Vite side.

Forking the WSU components per framework means a brand change is edited in
several places, and the copies drift. It also multiplies the surface the
accessibility gates have to cover.

## Decision

One set of WSU components, built against one semantic token layer. daisyUI and
shadcn-vue are thin adapters over that layer, not forks of it.

```
primitives  ->  --wsu-green-*, --wsu-gold-*, --wsu-neutral-*
semantics   ->  --wsu-brand, --wsu-surface, --wsu-text, --wsu-focus-ring
adapters    ->  daisyUI @plugin theme  |  shadcn-vue :root / .dark
```

The daisyUI adapter registers `wsu` and `wsu-dark` as themes whose colours are
aliases of `--wsu-*`. The shadcn-vue adapter points `--background`, `--primary`,
`--ring`, `--sidebar-*` and the rest at the same tokens. Nothing is redefined in
either file, so `<button class="btn btn-primary">` and `<Button>` come out in
the same PMS 561c green from one source of truth.

Neither framework is required. The WSU chrome and components work with
`wayne-ui.css` alone, which is what the static and raw-PHP paths use.

Two supporting rules make this hold:

- Components and chrome reference the semantic layer only. The CSS build throws
  on a raw ramp reference such as `var(--wsu-green-700)` in `components.css` or
  `chrome.css`. Reaching past the semantic layer is how a system stops being
  themeable: the value is right in light, wrong in dark, and invisible to the
  contrast gate because no semantic token declares it.
- The adapters are not imported by `index.css`. A project uses daisyUI or
  shadcn-vue or neither, and registering a daisyUI theme in a project without
  daisyUI installed is a build error rather than a no-op. Each adapter is opted
  into by its own import, or picked up from a prebuilt bundle.

The shadcn-vue registry follows the same shape. It carries fifty-one items, one
for every component the gallery documents, so a shadcn-vue project reaches the
whole set rather than a subset of it. Eight are curated by hand, for the blocks
that are a genuine seam; the rest are generated wrappers that import the named
export from the Vue package and forward it unchanged. All fifty-one import from
the Vue package rather than duplicating markup, and the theme item's variables
are generated from the tokens with a staleness check.

## Consequences

- A brand change is one edit in the token source and it propagates to WSU
  components, daisyUI components and shadcn components together.
- WayneUI now tracks two external variable vocabularies. When daisyUI or
  shadcn-vue renames a variable, the adapter has to follow.
- Stylelint cannot require a `wsu-` prefix on custom property declarations,
  because declaring daisyUI's and shadcn's names is the only job the adapter
  files have. The rule was tried and removed for that reason.

## Alternatives considered

Forking components per framework was rejected for the drift and the multiplied
gate surface described above.

Why daisyUI and shadcn-vue specifically, rather than other Tailwind or Vue
component ecosystems, is not recorded anywhere in the history or the sources.
That part of the decision stands without a recorded rationale.
