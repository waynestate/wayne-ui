#!/usr/bin/env node
/**
 * WayneUI shadcn-vue registry build.
 *
 * Emits one JSON file per registry item:
 *
 *   dist/r/registry.json      the index, with every item resolved
 *   dist/r/wsu-theme.json     the WSU tokens and the shadcn variable mapping
 *   dist/r/wsu-*.json         the WSU chrome, as blocks
 *
 * The docs site serves that directory at /r/, which is what makes
 *
 *   npx shadcn-vue add https://<pages-host>/r/wsu-app-shell.json
 *
 * work. The shadcn CLI fetches exactly one of these files, so each one has to
 * be self-contained: file contents inlined, registry dependencies as absolute
 * URLs, no build step at the far end.
 *
 * The theme item is GENERATED rather than written by hand. Its variables are
 * read out of packages/tokens (the token layer) and packages/css/src/adapters/
 * shadcn.css (the mapping onto shadcn's variable names), so a color changed in
 * the tokens reaches the registry without anyone remembering to copy it. The
 * generated values are written back into registry.json, and `--check` fails if
 * that file is stale, the same arrangement as contract/markup-contract.json.
 *
 *   node build.mjs                       build, refreshing registry.json
 *   node build.mjs --check               fail if registry.json is stale
 *   node build.mjs --base https://host/r  point registryDependencies elsewhere
 */
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = dirname(fileURLToPath(import.meta.url))
const REPO = join(ROOT, '..', '..')
const DIST = join(ROOT, 'dist', 'r')

const TOKENS_CSS = join(REPO, 'packages', 'tokens', 'dist', 'tokens.css')
const SHADCN_CSS = join(REPO, 'packages', 'css', 'src', 'adapters', 'shadcn.css')
const CONTRACT = join(REPO, 'contract', 'markup-contract.json')

const ITEM_SCHEMA = 'https://shadcn-vue.com/schema/registry-item.json'

const argv = process.argv.slice(2)
const check = argv.includes('--check')
const baseArg = argv.includes('--base') ? argv[argv.indexOf('--base') + 1] : null

if (!existsSync(TOKENS_CSS)) {
  throw new Error(
    'packages/tokens must be built first. Run `pnpm --filter @waynestate/wayne-ui-tokens build`.',
  )
}

const registry = JSON.parse(readFileSync(join(ROOT, 'registry.json'), 'utf8'))

/**
 * Where the registry is served from.
 *
 * Items reference each other by URL, because that is the only kind of reference
 * the shadcn CLI can follow from a file it fetched over HTTP. The URL is not
 * knowable from inside the repository, so it is a placeholder in registry.json
 * and resolved here: from --base, from WAYNE_UI_REGISTRY_URL, or from the
 * homepage, in that order.
 */
const base = (
  baseArg ||
  process.env.WAYNE_UI_REGISTRY_URL ||
  `${registry.homepage.replace(/\/$/, '')}/r`
).replace(/\/$/, '')

/* ------------------------------------------------------------ CSS reading */

/** The body of the first top-level rule introduced by `marker`, braces matched. */
function ruleBody(css, marker) {
  const start = css.indexOf(marker)
  if (start === -1) throw new Error(`Expected to find \`${marker}\`. The adapter has moved.`)

  let depth = 0
  for (let i = css.indexOf('{', start); i < css.length; i++) {
    if (css[i] === '{') depth++
    else if (css[i] === '}' && --depth === 0) return css.slice(css.indexOf('{', start) + 1, i)
  }
  throw new Error(`Unbalanced braces after \`${marker}\`.`)
}

/**
 * Custom properties declared in a rule body, keyed the way shadcn wants them,
 * without the leading `--`, because the CLI adds it back when it writes them
 * into the consumer's stylesheet.
 *
 * Nested rules are skipped: only declarations at the top level of the body are
 * taken, so a `@media` or `@supports` inside the block cannot leak a value that
 * only applies under a condition the consumer will not have.
 */
function customProperties(body) {
  const flat = body.replace(/\{[^{}]*\}/g, '')
  const out = {}
  for (const [, name, value] of flat.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    out[name.slice(2)] = value.trim()
  }
  return out
}

/** `selector { a: b; c: d }` pairs, as shadcn's nested `css` object. */
function rules(body) {
  const out = {}
  for (const [, selector, decls] of body.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const block = {}
    for (const [, property, value] of decls.matchAll(/([\w-]+)\s*:\s*([^;]+);?/g)) {
      block[property.trim()] = value.trim()
    }
    out[selector.trim()] = block
  }
  return out
}

/**
 * Comments come out first.
 *
 * Both files explain themselves at length. tokens.css narrates its
 * prefers-color-scheme block and the selectors that guard it, and shadcn.css
 * lists the variables it maps. Parsing them alongside the declarations would
 * find variables and selectors that only ever appear in a sentence.
 */
const withoutComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '')

const tokensCss = withoutComments(readFileSync(TOKENS_CSS, 'utf8'))
const shadcnCss = withoutComments(readFileSync(SHADCN_CSS, 'utf8'))

/**
 * The registry's theme item switches on `data-theme` and the `.light`/`.dark`
 * classes, the same attributes `theme.js` and the inline pre-paint snippet
 * apply (ADR-0005). A `prefers-color-scheme` block is allowed, and tokens.css
 * carries one: without JavaScript it is the only thing that reads the machine's
 * preference. What is not allowed is an UNGUARDED one, because that encodes the
 * switch itself as a media query. The registry would then ship that encoding
 * into every project that installs the item, and a reader who has chosen light
 * on a dark machine would get dark anyway, with nothing able to override it.
 *
 * So the guard is on the selector rather than on the at-rule: the block has to
 * stand down once `data-theme` is set. Checked here rather than trusted,
 * because the failure is invisible until it is in someone else's project.
 */
const MEDIA_BLOCK = /@media[^{]*prefers-color-scheme[^{]*\{\s*([^{}]+)\{/g

for (const [label, css] of [
  ['tokens.css', tokensCss],
  ['shadcn.css', shadcnCss],
]) {
  for (const [, selector] of css.matchAll(MEDIA_BLOCK)) {
    if (selector.includes(':not([data-theme=')) continue

    throw new Error(
      `${label} has an unguarded prefers-color-scheme block, on \`${selector.trim()}\`. ` +
        `The registry's theme item switches on data-theme, so a media block has to stand ` +
        `down once one is set: guard the selector with :not([data-theme='wsu']) and ` +
        `:not([data-theme='wsu-dark']), the way tokens.css does.`,
    )
  }
}

const cssVars = {
  /* `@theme inline`, so Tailwind utilities resolve the variables live rather
     than baking in whatever value they held at build time. Without `inline` the
     dark theme would not switch. */
  theme: customProperties(ruleBody(shadcnCss, '@theme inline')),
  light: {
    ...customProperties(ruleBody(tokensCss, ':root {')),
    ...customProperties(ruleBody(shadcnCss, ':root {')),
  },
  dark: {
    ...customProperties(ruleBody(tokensCss, "[data-theme='wsu-dark'],")),
    ...customProperties(ruleBody(shadcnCss, "[data-theme='wsu-dark'],")),
  },
}

/**
 * The focus treatment, taken from the adapter rather than restated.
 *
 * shadcn-vue's default ring is a 1px outline plus a translucent halo, which is
 * thinner than 2.4.13 requires and whose contrast depends on whatever happens
 * to sit behind it. WayneUI replaces it with one ring, everywhere.
 */
const css = { '@layer components': rules(ruleBody(shadcnCss, '@layer components')) }

const themeItem = registry.items.find((item) => item.type === 'registry:theme')
if (!themeItem) throw new Error('registry.json has no registry:theme item.')

const generated = { ...themeItem, cssVars, css }
const before = JSON.stringify(themeItem)
const after = JSON.stringify(generated)

if (before !== after) {
  if (check) {
    throw new Error(
      'registry.json is stale. The tokens or the shadcn adapter have changed. ' +
        'Run `pnpm --filter @waynestate/wayne-ui-registry build` and commit the result.',
    )
  }
  registry.items[registry.items.indexOf(themeItem)] = generated
  writeFileSync(join(ROOT, 'registry.json'), `${JSON.stringify(registry, null, 2)}\n`)
}

/* ------------------------------------------------------- component coverage */

/**
 * Every gallery entry gets a registry item.
 *
 * ADR-0002 treats the registry as an adapter over the whole component set, not
 * a subset of it: a shadcn-vue consumer reaches every WayneUI component the
 * same way it reaches the chrome. Nine items were once added here by hand,
 * one at a time, then removed in a single pass on the argument that a wrapper
 * forwarding props to @waynestate/wayne-ui-vue wins nothing over importing it
 * directly. That argument is still true and was still the wrong question: it
 * tests whether one item adds value, and the requirement is coverage, not
 * value per item. So this reads apps/site/src/gallery/examples.mjs, the one
 * list of what the component set contains, and writes a pass-through item for
 * every entry that is not one of the CURATED assemblies below: a single file
 * that imports the named export from @waynestate/wayne-ui-vue and forwards
 * every prop, attribute and slot, unchanged.
 *
 * A new gallery entry gets a registry item the next time this runs, with
 * nobody remembering to add one. That is what makes the coverage structural
 * rather than a step in a routine: `--check` fails the same way a stale theme
 * does, so a component cannot ship on some paths and not others without the
 * build noticing.
 */
const CURATED_NAMES = new Set([
  'wsu-theme',
  'wsu-app-shell',
  'wsu-app-bar',
  'wsu-sidebar',
  'wsu-breadcrumbs',
  'wsu-page-header',
  'wsu-footer',
  'wsu-env-ribbon',
])

/**
 * Per-slug documentation the generic sentence below cannot say on its own.
 *
 * official-header and official-footer are the one case where "forwards to
 * @waynestate/wayne-ui-vue" is not the whole story: what that component
 * itself renders is @waynestate/wsuheader and @waynestate/wsufooter, built and
 * maintained outside this repository. The item still installs the same
 * one-file forward as every other component, because
 * @waynestate/wayne-ui-vue's OfficialHeader.vue and OfficialFooter.vue already
 * are that forward, landmark wrapping included; nothing here vendors a second
 * copy of either package, and the docs say so rather than imply this registry
 * owns them.
 *
 * toast needs a note for a different reason: the gallery sample pairs it with
 * the Toasts queue and pushToast(), and a forward of Toast alone, with nothing
 * said, would read as a working toast on its own. There is no `wsu-toasts`
 * registry item, because there is no `toasts` gallery entry to generate one
 * from, so the note points at importing `Toasts` directly rather than at an
 * item that would 404.
 */
const DOCS_OVERRIDES = {
  'official-header':
    'A one-file forward to OfficialHeader in @waynestate/wayne-ui-vue, which is itself ' +
    'a thin wrapper around @waynestate/wsuheader, the real masthead, built and ' +
    'maintained outside WayneUI and outside this registry. Nothing here vendors a copy ' +
    'of it; a defect in the masthead itself belongs to @waynestate/wsuheader, not to ' +
    'this item. See https://wayneui.apps.wayne.edu/docs/contributing/#the-official-components.',
  'official-footer':
    'A one-file forward to OfficialFooter in @waynestate/wayne-ui-vue, which is itself ' +
    'a thin wrapper around @waynestate/wsufooter, the real footer, built and maintained ' +
    'outside WayneUI and outside this registry. Nothing here vendors a copy of it; a ' +
    'defect in the footer itself belongs to @waynestate/wsufooter, not to this item. ' +
    'See https://wayneui.apps.wayne.edu/docs/contributing/#the-official-components.',
  toast:
    'A one-file forward to Toast in @waynestate/wayne-ui-vue. A toast is raised with ' +
    "pushToast() from that package and displayed by mounting <Toasts /> once; this " +
    'item forwards the single Toast component the queue renders, not the queue itself. ' +
    'There is no wsu-toasts registry item to install for that queue: import Toasts from ' +
    '@waynestate/wayne-ui-vue yourself and mount it once, anywhere on the page, for a ' +
    'working queue.',
}

/**
 * Some components carry no interactive script of their own by design: they
 * render `data-wsu-*` attributes and rely on the shared runtime in
 * `@waynestate/wayne-ui-css/theme`, wired up by calling `useChromeRuntime()`
 * once on the page. `AppShell` does that call automatically; a generated
 * item installed on a page with no `AppShell` does not get it for free, and
 * until it does, the component renders once and then never changes again
 * (a countdown frozen at zero, a rotation that never advances, a copy button
 * that never flips to "copied").
 *
 * Rather than list the affected slugs by hand, and rather than let that list
 * fall behind the components it describes, this reads each generated
 * component's own source in @waynestate/wayne-ui-vue and asks it directly:
 * a component that calls `useChromeRuntime()` in its own doc comment already
 * says so once, for the person reading the source. A component added later
 * with the same dependency picks up the same note here with no one having to
 * remember to add it.
 */
const VUE_COMPONENTS_DIR = join(REPO, 'packages', 'vue', 'src', 'components')

function needsChromeRuntime(name) {
  const path = join(VUE_COMPONENTS_DIR, `${name}.vue`)
  if (!existsSync(path)) return false
  return readFileSync(path, 'utf8').includes('useChromeRuntime')
}

const CHROME_RUNTIME_NOTE =
  ' This component has no script of its own: its behavior comes from ' +
  'useChromeRuntime() in @waynestate/wayne-ui-vue, the same runtime AppShell wires up ' +
  'automatically. On a page with no AppShell, import useChromeRuntime and call it once ' +
  'yourself, or this renders once and never changes again.'

const galleryUrl = pathToFileURL(join(REPO, 'apps', 'site', 'src', 'gallery', 'examples.mjs'))
const { EXAMPLES } = await import(galleryUrl.href)

/**
 * Component names the documentation site actually has a page for.
 *
 * The gallery and the docs site's own component list are two different lists.
 * They cover the same 50 components as of 2.0.5, having been 50 and 42, and a
 * registry item's `docs` field cannot promise a page that is not there.
 *
 * Matched by `name` (the PascalCase component name) rather than `slug`, and
 * kept that way now that the slugs agree. They have drifted apart once
 * already: DataTable was `data-table` in the gallery and `table` in the docs
 * data, so anything joining the two by slug silently failed to match for that
 * one component and no gate noticed. `name` is the one field a docs entry and
 * a gallery entry for the same component cannot disagree about without one of
 * them being about a different component entirely, which makes it the join
 * that cannot quietly stop matching.
 */
const docsDataUrl = pathToFileURL(
  join(REPO, 'apps', 'docs', '.vitepress', 'data', 'components.mjs'),
)
const { components: DOCUMENTED_COMPONENTS } = await import(docsDataUrl.href)
const DOCUMENTED_NAMES = new Set(DOCUMENTED_COMPONENTS.map((component) => component.name))

const NO_DOCS_PAGE_NOTE = (name) =>
  ` There is no dedicated page for this one on the documentation site yet; its props ` +
  `and slots are documented in @waynestate/wayne-ui-vue's own source, published at ` +
  `src/components/${name}.vue.`

const GENERATED_DIR = join(ROOT, 'src', 'wsu', 'generated')

/** The pass-through wrapper every non-curated gallery entry gets. */
const wrapperSource = (name) => `<script setup>
/**
 * Generated from apps/site/src/gallery/examples.mjs by packages/registry/build.mjs.
 *
 * ${name} lives in @waynestate/wayne-ui-vue and is not copied here: this file
 * forwards every prop, attribute and slot to it, unchanged. Installing it from
 * the registry buys nothing that \`import { ${name} } from '@waynestate/wayne-ui-vue'\`
 * does not already give a project that has installed wsu-theme; it exists so
 * the registry covers every WayneUI component the way it covers the chrome
 * (ADR-0002), rather than the chrome plus whatever somebody remembered to add.
 *
 * Do not hand edit. \`pnpm --filter @waynestate/wayne-ui-registry build\`
 * overwrites this file from the gallery entry every time it runs.
 */
import { ${name} } from '@waynestate/wayne-ui-vue'
</script>

<template>
  <${name} v-bind="$attrs">
    <template v-for="(_, slot) in $slots" #[slot]="scope">
      <slot :name="slot" v-bind="scope ?? {}" />
    </template>
  </${name}>
</template>
`

const generatedItems = []
const wantedFiles = new Set()

for (const example of EXAMPLES) {
  const itemName = `wsu-${example.slug}`
  if (CURATED_NAMES.has(itemName)) continue

  const fileName = `Wsu${example.name}.vue`
  wantedFiles.add(fileName)
  const filePath = join(GENERATED_DIR, fileName)
  const source = wrapperSource(example.name)
  const onDisk = existsSync(filePath) ? readFileSync(filePath, 'utf8') : null

  if (onDisk !== source) {
    if (check) {
      throw new Error(
        `${itemName}: src/wsu/generated/${fileName} is missing or stale. Run ` +
          '`pnpm --filter @waynestate/wayne-ui-registry build` and commit the result.',
      )
    }
    mkdirSync(GENERATED_DIR, { recursive: true })
    writeFileSync(filePath, source)
  }

  const baseDocs =
    DOCS_OVERRIDES[example.slug] ??
    `A one-file forward to ${example.name} in @waynestate/wayne-ui-vue: every prop, ` +
      'attribute and slot passed through, nothing duplicated. See ' +
      'https://wayneui.apps.wayne.edu/docs/guide/vue/.'

  const docs =
    baseDocs +
    (needsChromeRuntime(example.name) ? CHROME_RUNTIME_NOTE : '') +
    (DOCUMENTED_NAMES.has(example.name) ? '' : NO_DOCS_PAGE_NOTE(example.name))

  generatedItems.push({
    name: itemName,
    type: 'registry:component',
    title: example.name,
    description: example.summary,
    categories: [example.group, 'wayne-state'],
    dependencies: ['@waynestate/wayne-ui-vue'],
    registryDependencies: ['{{REGISTRY}}/wsu-theme.json'],
    docs,
    files: [
      {
        path: `src/wsu/generated/${fileName}`,
        type: 'registry:component',
        // No `target`, on purpose, and measured against the real CLI rather
        // than reasoned about.
        //
        // A registry:component is placed through the `components` alias in the
        // consumer's components.json, which is the whole point of that file. It
        // lands at src/components/wsu/X.vue and keeps the subdirectory.
        //
        // Every other spelling was tried against a project scaffolded the way
        // shadcn-vue's own Vite guide says to scaffold one:
        //
        //   target: 'components/wsu/X.vue'    ships ./components/wsu/X.vue at
        //                                     the project root, outside src/,
        //                                     so `@/components/wsu/X.vue` fails
        //                                     to resolve. This is what 2.0.3
        //                                     and everything before it shipped.
        //   target: '@/components/wsu/X.vue'  creates a directory literally
        //                                     named `@`. The CLI does not
        //                                     expand the alias in a target; it
        //                                     writes the string.
        //
        // Both report success. Neither is loadable.
      },
    ],
  })
}

// A gallery entry that lost its slug, or was removed, leaves an orphaned file
// behind, which --check has to catch the same way it catches a stale one.
if (existsSync(GENERATED_DIR)) {
  for (const file of readdirSync(GENERATED_DIR)) {
    if (wantedFiles.has(file)) continue
    if (check) {
      throw new Error(
        `src/wsu/generated/${file} has no matching gallery entry any more. Run ` +
          '`pnpm --filter @waynestate/wayne-ui-registry build` and commit the result.',
      )
    }
    rmSync(join(GENERATED_DIR, file))
  }
}

const curatedItems = registry.items.filter((item) => CURATED_NAMES.has(item.name))
if (curatedItems.length !== CURATED_NAMES.size) {
  throw new Error(
    'registry.json is missing one of the curated items build.mjs expects: ' +
      [...CURATED_NAMES]
        .filter((name) => !curatedItems.some((item) => item.name === name))
        .join(', '),
  )
}

const beforeItems = JSON.stringify(registry.items)
registry.items = [...curatedItems, ...generatedItems]
const afterItems = JSON.stringify(registry.items)

if (beforeItems !== afterItems) {
  if (check) {
    throw new Error(
      'registry.json does not have an item for every gallery entry. Run ' +
        '`pnpm --filter @waynestate/wayne-ui-registry build` and commit the result.',
    )
  }
  writeFileSync(join(ROOT, 'registry.json'), `${JSON.stringify(registry, null, 2)}\n`)
}

if (check) {
  console.log(
    'registry: registry.json is up to date with the tokens, the shadcn adapter and the ' +
      `${EXAMPLES.length}-entry gallery.`,
  )
  process.exit(0)
}

/* --------------------------------------------------------------- resolving */

/** Absolute URLs for the cross-references, so a fetched item can follow them. */
const resolve = (value) =>
  typeof value === 'string' ? value.replaceAll('{{REGISTRY}}', base) : value

const contract = JSON.parse(readFileSync(CONTRACT, 'utf8'))
const contractClasses = new Set(
  Object.values(contract.templates).flatMap((template) => template.classes),
)

const items = registry.items.map((item) => {
  const files = (item.files ?? []).map((file) => {
    const path = join(ROOT, file.path)
    if (!existsSync(path)) {
      throw new Error(`${item.name}: ${file.path} does not exist.`)
    }

    // registry:page and registry:file have no default location, so the CLI
    // needs to be told where they go. Everything else may still say.
    if (['registry:page', 'registry:file'].includes(file.type) && !file.target) {
      throw new Error(`${item.name}: ${file.path} is a ${file.type} and needs a target.`)
    }

    const content = readFileSync(path, 'utf8')

    /**
     * A block may write WayneUI class names, and when it does they must be
     * ones the templates already use.
     *
     * contract/markup-contract.json is extracted from the two static templates,
     * which are the source of truth for what WayneUI markup looks like. A
     * registry block that invents a class ships markup no stylesheet in the
     * system styles, and it ships it into somebody else's repository, where it
     * is no longer ours to fix.
     */
    const invented = [...content.matchAll(/\bclass="([^"]*)"/g)]
      .flatMap((match) => match[1].split(/\s+/))
      .filter((name) => name.startsWith('wsu-') && !contractClasses.has(name))

    if (invented.length) {
      throw new Error(
        `${file.path} uses class(es) the markup contract does not define: ` +
          `${[...new Set(invented)].join(', ')}.`,
      )
    }

    return { ...file, content }
  })

  const resolved = {
    $schema: ITEM_SCHEMA,
    ...item,
    ...(item.registryDependencies
      ? { registryDependencies: item.registryDependencies.map(resolve) }
      : {}),
    ...(item.docs ? { docs: resolve(item.docs) } : {}),
    ...(files.length ? { files } : {}),
  }

  const remaining = JSON.stringify(resolved).match(/\{\{[A-Z_]+\}\}/g)
  if (remaining) {
    throw new Error(`${item.name}: unresolved placeholder ${[...new Set(remaining)].join(', ')}.`)
  }

  return resolved
})

/* ------------------------------------------------------------------ output */

rmSync(join(ROOT, 'dist'), { recursive: true, force: true })
mkdirSync(DIST, { recursive: true })

for (const item of items) {
  writeFileSync(join(DIST, `${item.name}.json`), `${JSON.stringify(item, null, 2)}\n`)
}

writeFileSync(
  join(DIST, 'registry.json'),
  `${JSON.stringify({ ...registry, items }, null, 2)}\n`,
)

/* -------------------------------------------------------------- self-check */

const names = items.map((item) => item.name)
const duplicate = names.find((name, index) => names.indexOf(name) !== index)
if (duplicate) throw new Error(`Two items are called "${duplicate}".`)

// WayneUI is pure Tailwind. waynestate/styleguide is Foundation-based and is
// deliberately unused; shipping it into a consumer's project by way of the
// registry would be the quietest possible way to reintroduce it.
const everything = JSON.stringify(items)
for (const marker of [/\bfoundation[-.]/i, /zurb/i]) {
  if (marker.test(everything)) {
    throw new Error(`The registry references Zurb Foundation (${marker}). WayneUI is pure Tailwind.`)
  }
}

console.log(
  `registry: dist/r/, ${items.length} items ` +
    `(${Object.keys(cssVars.light).length} light vars, ${Object.keys(cssVars.dark).length} dark, ` +
    `${Object.keys(cssVars.theme).length} theme), base ${base}`,
)
