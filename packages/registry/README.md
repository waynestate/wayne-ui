# WayneUI shadcn-vue registry

Every WayneUI component, installable into any shadcn-vue project with the
shadcn-vue CLI:

```bash
npx shadcn-vue@latest add https://wayneui.apps.wayne.edu/r/wsu-app-shell.json
npx shadcn-vue@latest add https://wayneui.apps.wayne.edu/r/wsu-card.json
npx shadcn-vue@latest add https://wayneui.apps.wayne.edu/r/wsu-input.json
```

51 items: the theme, the seven chrome blocks, and one item for every other
component the gallery documents. ADR-0002 states the requirement this follows:
one component set, with daisyUI and shadcn-vue as adapters over it, not two
different subsets of the system. A shadcn-vue project reaches everything a
daisyUI project reaches, the accordion and the avatar included, not only the
chrome.

## Two kinds of item

**Eight are curated**, by hand, because they are genuine seams: a multi-file
assembly, or wiring specific to Wayne State's structure and colors, that
nothing in a stock shadcn-vue install has an equivalent of.

| Item | Type | What you get |
|---|---|---|
| `wsu-theme` | `registry:theme` | Every `--wsu-*` token in both themes, plus the shadcn-vue variables (`--background`, `--primary`, `--sidebar-*`, `--chart-*`) mapped onto them, plus WayneUI's focus ring |
| `wsu-app-shell` | `registry:block` | The internal application template, assembled: ribbon, bar, sidebar, footer, skip link, focusable `<main>`, plus a starter page |
| `wsu-app-bar` | `registry:block` | The compact bar: shield, application name, primary nav, application search, theme toggle, drawer button |
| `wsu-sidebar` | `registry:block` | Section navigation, docked at wide widths and an overlay drawer below the medium breakpoint |
| `wsu-breadcrumbs` | `registry:block` | The trail, with the current page as a `<span aria-current="page">` rather than a link |
| `wsu-page-header` | `registry:block` | Title, subtitle and page-level actions, with the heading level as a prop |
| `wsu-footer` | `registry:block` | The internal application footer |
| `wsu-env-ribbon` | `registry:block` | The non-production strip, which says what it means rather than only being maroon |

**Forty-three are generated**, one per remaining gallery entry:
`wsu-button`, `wsu-card`, `wsu-input`, `wsu-dialog`, `wsu-data-table`, and so
on through the rest of `apps/site/src/gallery/examples.mjs`, including
`wsu-official-header` and `wsu-official-footer` (see below). Each is a single
file, `type: registry:component`, that imports the named export from
`@waynestate/wayne-ui-vue` and forwards every prop, attribute and slot
unchanged:

```vue
<script setup>
import { Card } from '@waynestate/wayne-ui-vue'
</script>

<template>
  <Card v-bind="$attrs">
    <template v-for="(_, slot) in $slots" #[slot]="scope">
      <slot :name="slot" v-bind="scope ?? {}" />
    </template>
  </Card>
</template>
```

Installing `wsu-card` genuinely buys nothing over writing
`import { Card } from '@waynestate/wayne-ui-vue'` in the file that already
needs it, once `@waynestate/wayne-ui-vue` is installed. It is here anyway,
because "install the package directly" is not a route the shadcn-vue CLI
exposes: a shadcn-vue consumer expects `npx shadcn-vue@latest add` to reach
every component in the system, the same way a daisyUI consumer already can
just by having the theme's CSS loaded, and a registry that answers that
command for the chrome only is a system with a smaller shadcn-vue subset than
its daisyUI one. See "Two subsets is the defect" below.

Do not hand edit a file under `src/wsu/generated/`. `build.mjs` reads
`apps/site/src/gallery/examples.mjs`, the one list of what the component set
contains, and rewrites every file there and the matching entries in
`registry.json` on every run; `--check` fails if either has drifted from the
gallery, the same arrangement described in "Building it" below for the theme.
A new gallery entry gets a registry item the next time the build runs, with
nobody remembering to add one.

## Two subsets is the defect

Nine of these forty-three were added here once before, a step at a time,
building the habit that finishing a component meant giving it a registry
item. They were removed in a single pass on the argument now moved to this
paragraph: a shadcn-vue project already has its own avatar, its own
accordion, its own progress bar, and a second one that only forwards props to
`@waynestate/wayne-ui-vue` wins nothing over importing it directly.

That argument is still true, sentence for sentence, and it was still the
wrong question. It tests whether one item earns its place next to the seven
chrome blocks. ADR-0002 asks a different question: whether the system is one
component set with adapters over it. Judged that way, a shadcn-vue adapter
covering eight of fifty components is not an adapter over the set, whatever
each individual item is worth on its own. The daisyUI adapter is a token
mapping in `packages/css/src/adapters/daisy.css`, so it covers all fifty by
construction, and no daisyUI consumer discovers a missing accordion the way a
shadcn-vue consumer who only found the chrome blocks would. One requirement,
met by one adapter and not the other, is a defect in the adapter that misses
it, not a property of the components it does not reach.

## The official chrome: two items, one real package each

`wsu-official-header` and `wsu-official-footer` are gallery entries like any
other, so they get items like any other. What they wrap is different from the
other forty-nine: `OfficialHeader` and `OfficialFooter`, in
`@waynestate/wayne-ui-vue`, are themselves thin wrappers around
`@waynestate/wsuheader` and `@waynestate/wsufooter`, the real masthead and
footer, built and maintained by the university outside this repository. The
generated item forwards to `@waynestate/wayne-ui-vue` exactly the way every
other generated item does; it does not vendor a second copy of either
dependency, and its `docs` field says as much, so installing it never reads as
this registry taking ownership of code it does not own. See
`apps/docs/contributing.md`, "The official components".

## Before you add

Every item is a **seam, not a copy**. The eight curated blocks configure a
component from `@waynestate/wayne-ui-vue`; the forty-three generated ones
import it outright. None of the fifty-one duplicates markup, because the
markup is the contract that keeps the Vue, Blade, raw-PHP and static-HTML
paths rendering identically. A copy in your repository is a copy that stops
getting fixed.

So install the packages first, and point the components at the icon sprite:

```bash
pnpm add @waynestate/wayne-ui-vue @waynestate/wayne-ui-css
```

```js
// src/main.js
import { createApp } from 'vue'
import WayneUI from '@waynestate/wayne-ui-vue'
import '@waynestate/wayne-ui-css'
// If the public can reach this page, also uncomment the line below. It
// overlays the official masthead and footer on top of the import above and
// renders almost nothing on its own.
// import '@waynestate/wayne-ui-css/official'

createApp(App).use(WayneUI, { sprite: '/assets/wayne-ui/icons.svg' }).mount('#app')
```

The sprite, the fonts and the university marks ship in
`@waynestate/wayne-ui-css/dist`. Copy that directory into `public/assets/wayne-ui/`.

## Themes

WayneUI resolves the theme in three steps: a choice stored under `wsu-theme`,
then `prefers-color-scheme: dark`, then light. Someone who has set their machine
to dark has already said what they want, and the toggle is there for anyone who
wants the opposite of it.

`wsu-theme` writes its light variables into `:root` and its dark ones into
`.dark`, and the WSU token layer also answers to `[data-theme='wsu-dark']` so a
daisyUI page and a shadcn page can share one toggle. Resolve the theme before
first paint or the page renders one theme and then flips to the other:

```html
<script>
  (function () {
    try {
      var stored = localStorage.getItem('wsu-theme')
      var dark = stored === 'wsu-dark' || (stored !== 'wsu' &&
          matchMedia('(prefers-color-scheme: dark)').matches)
      var root = document.documentElement
      root.setAttribute('data-theme', dark ? 'wsu-dark' : 'wsu')
      root.classList.add(dark ? 'dark' : 'light')
      root.style.colorScheme = dark ? 'dark' : 'light'
    } catch (e) {}
  })()
</script>
```

## Building it

```bash
pnpm --filter @waynestate/wayne-ui-registry build     # → dist/r/*.json
pnpm --filter @waynestate/wayne-ui-registry check     # fail if stale
pnpm --filter @waynestate/wayne-ui-registry test
```

`build.mjs` emits one JSON file per item into `dist/r/`, with every file's
contents inlined and every cross-reference rewritten to an absolute URL. The
shadcn CLI fetches exactly one of these files and cannot make a second request
for a dependency it only knows by name. `apps/site/scripts/copy-assets.mjs`
copies `dist/r/` into the showcase site's document root at `/r/`, which is the
`https://wayneui.apps.wayne.edu/r` the built files point at.

Three things are generated rather than written by hand:

- **The theme's variables** are read out of `packages/tokens/dist/tokens.css`
  and `packages/css/src/adapters/shadcn.css`, so a color changed in the tokens
  reaches the registry without anyone remembering to copy it. They are written
  back into `registry.json`; `--check` fails if that file is stale, the same way
  `scripts/extract-contract.mjs --check` does for the markup contract.
- **The forty-three pass-through items and their files** are read out of
  `apps/site/src/gallery/examples.mjs`, the same way. Every gallery entry not
  already one of the eight curated items gets a `src/wsu/generated/*.vue`
  wrapper and a matching entry appended to `registry.json`; `--check` fails if
  either has drifted from the gallery, whether that means a missing item, a
  stale wrapper, or a generated file for an entry the gallery no longer has.
- **The registry URL.** `registry.json` holds a `{{REGISTRY}}` placeholder,
  because where the registry is served from is not knowable from inside the
  repository. Override it when serving from somewhere else:

  ```bash
  node build.mjs --base https://staging.example.edu/wayne-ui/r
  WAYNE_UI_REGISTRY_URL=https://staging.example.edu/wayne-ui/r node build.mjs
  ```

## What the tests hold it to

`test/registry.test.js` stands in for the consumer this package does not have in
this repository:

- every item validates against the shape the shadcn-vue CLI requires: known
  `type`, unique `name`, a `target` on anything the CLI cannot place by itself,
  and a file that actually exists at every `path`;
- every emitted item is self-contained: content inlined, cross-references
  absolute, no placeholder left unresolved;
- **no item writes a class that `contract/markup-contract.json` does not
  define.** The contract is extracted from the two static templates, which are
  the source of truth for WayneUI markup. An item that invents a class ships
  markup nothing in the system styles, into somebody else's repository, where it
  is no longer ours to fix;
- the theme defines every `--wsu-*` token it refers to, and its
  `prefers-color-scheme` block resolves to the same values as its explicit dark
  selectors, so a page with no stored choice cannot land between the two;
- **every gallery entry has a matching item, and no item is left over for a
  gallery entry that does not exist.** This is the completeness requirement
  checked independently of `build.mjs`: it reads `registry.json` off disk and
  `apps/site/src/gallery/examples.mjs` separately, so a regeneration step that
  silently stopped running would still fail the suite rather than only fail
  quietly the next time somebody happened to run `--check`.
