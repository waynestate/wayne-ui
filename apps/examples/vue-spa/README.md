# WayneUI as a Vite + Vue 3 SPA

A working single-page application on `@waynestate/wayne-ui-vue`, with both
WayneUI templates as routes:

| Route | Template | Chrome |
|---|---|---|
| `/` | internal application | compact bar, shield only, full-bleed |
| `/catalog` | publicly accessible | official wayne.edu masthead and footer, 1200px |

Both are application templates. The difference is who can reach them, and
therefore how much university identity they carry, not what they are for.

`src/pages/CourseRegistration.vue` is the Vue rendering of
`apps/examples/static-html/index.html`, component for component, and
`src/pages/CourseCatalog.vue` is the rendering of `public-app.html`. Read either
pair side by side: they emit the same class names, the same ARIA and the same
data attributes, which is what `contract/markup-contract.json` holds every
consumer path to.

## Running it

```bash
pnpm install
pnpm --filter @waynestate/wayne-ui-css build     # sprite, marks, bundles
pnpm --filter @waynestate/wayne-ui-vue build     # the component library
pnpm --filter @waynestate/wayne-ui-example-vue-spa dev
```

`pnpm build` at the repository root does the first two in dependency order.

`pnpm dev` and `pnpm build` both run `scripts/copy-assets.mjs` first, which
copies `icons.svg` and `marks/` out of `packages/css/dist` into
`public/assets/wayne-ui/`. Those files are generated, so they are gitignored
here rather than committed: a checked-in copy is a copy that goes stale, which
is how WayneUI 1.x ended up serving a 2017 snapshot of the masthead for nine
years.

## What the application wires up

Three lines in `src/main.js`, and nothing else in the app knows it is a Wayne
State application:

```js
import WayneUI from '@waynestate/wayne-ui-vue'
import './styles/app.css'

createApp(App).use(router).use(WayneUI, { sprite: '/assets/wayne-ui/icons.svg' })
```

The sprite path is provided once because it differs per application: `/public`
here, a CDN elsewhere, a fingerprinted asset in a third. Every `<Icon>` reads it
from there instead of guessing.

Two things a single-page application has to do that a server-rendered one gets
for free, both in `src/router.js`:

- **the title**, because a route change does not update it and a screen reader
  announces it on load;
- **focus**, moved to `<main>` after each navigation. After a full page load
  focus starts at the top of the document; after a route change it stays where
  the link was, inside chrome that has just been replaced. `AppShell` puts
  `tabindex="-1"` on `<main>` so the move is possible (2.4.3).

The theme is applied by an inline script in `index.html`, before the bundle
loads. A module script is deferred, so applying the theme from `main.js` means
the page paints light first and then flips for anyone who chose dark.

WayneUI follows the machine's `prefers-color-scheme` until a person chooses
otherwise. Once someone uses the toggle, that choice is stored in
`localStorage` under `wsu-theme` and outranks the OS from then on, even across
a later change to the machine's own setting. An unrecognised value in that key
is discarded and falls back to the OS preference rather than straight to light.

## Flavours: shadcn-vue or daisyUI

WayneUI does not fork its components per framework. The WSU components are
built on one semantic layer of `--wsu-*` tokens, and daisyUI and shadcn-vue are
thin adapters over that layer:

```
primitives  ->  --wsu-green-*, --wsu-gold-*, --wsu-neutral-*
semantics   ->  --wsu-brand, --wsu-surface, --wsu-text, --wsu-focus-ring
adapters    ->  daisyUI @plugin theme  |  shadcn-vue :root / .dark
```

So `<button class="btn btn-primary">` and `<Button>` come out the same PMS 561c
green, from the same source of truth. The switch is one line in
`src/styles/app.css`:

```css
@import "@waynestate/wayne-ui-css/dist/wayne-ui-official.css";

@import "./flavour-shadcn.css";     /* default */
/* @import "./flavour-daisy.css"; */
```

**shadcn-vue** is what this example compiles. `flavour-shadcn.css` imports
`@waynestate/wayne-ui-css/shadcn`, which points every variable shadcn-vue
components read (`--background`, `--primary`, `--ring`, `--sidebar-*`,
`--chart-*`) at a WayneUI token. It needs nothing installed: the adapter's
`@theme inline` block is inert without Tailwind, and the variable mapping works
on its own. Add Tailwind v4 and the utilities start resolving too:

```bash
pnpm add -D tailwindcss @tailwindcss/vite
```

```css
/* src/styles/flavour-shadcn.css */
@import "tailwindcss";
@import "@waynestate/wayne-ui-css/shadcn";
```

Then pull components straight from the WSU registry:

```bash
npx shadcn-vue@latest add https://wayneui.apps.wayne.edu/r/wsu-theme.json
```

**daisyUI** needs two more steps, because `@plugin` is a Tailwind v4 directive
and daisyUI has to be installed for it to resolve:

```bash
pnpm add -D tailwindcss @tailwindcss/vite daisyui
```

```css
/* src/styles/flavour-daisy.css */
@import "tailwindcss";
@plugin "daisyui" { themes: wsu --default, wsu-dark; }
@import "@waynestate/wayne-ui-css/daisy";
```

```js
// vite.config.js
import tailwindcss from '@tailwindcss/vite'
export default defineConfig({ plugins: [vue(), tailwindcss()] })
```

Registering the daisyUI themes before the WayneUI bundle matters: daisyUI's
base layer otherwise wins over the WSU chrome.

Neither flavour is required. Everything in this example renders from
`wayne-ui-official.css` alone.

## Stylesheet choice

`src/styles/app.css` imports the prebuilt bundle rather than the source entry
for two reasons. The bundle sits next to the fonts and marks it references, so
Vite resolves the `@font-face` URLs and fingerprints the woff2 files into the
build; the source entry expects those assets alongside the CSS source. And it
is the *official* bundle, because `/catalog` renders the real `@waynestate`
masthead and footer, which need their vendored stylesheets.

An application that only ever renders the internal template should import
`@waynestate/wayne-ui-css/dist/wayne-ui.css` instead. The official chrome
is not free, and an internal tool is not a marketing surface.
