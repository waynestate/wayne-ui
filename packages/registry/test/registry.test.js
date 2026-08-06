/**
 * The registry is a published artefact with no consumer inside this repository.
 *
 * Everything else WayneUI ships is exercised by something: the Vue components
 * by their own suite, the CSS by the docs site, the Blade components by Pest.
 * The registry is fetched over HTTP by a CLI running in somebody else's project,
 * and if a file path is wrong or a class name is invented, nothing here notices
 * and the first person to find out is a developer in another team.
 *
 * So this suite stands in for that consumer. It checks the shape the shadcn-vue
 * CLI requires, and it holds the blocks to the same markup contract the Vue,
 * Blade and static-HTML paths are held to.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { EXAMPLES } from '../../../apps/site/src/gallery/examples.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const PACKAGE = join(HERE, '..')
const REPO = join(PACKAGE, '..', '..')
const DIST = join(PACKAGE, 'dist', 'r')

const registry = JSON.parse(readFileSync(join(PACKAGE, 'registry.json'), 'utf8'))
const contract = JSON.parse(
  readFileSync(join(REPO, 'contract', 'markup-contract.json'), 'utf8'),
)

/** Everything the two templates use, both flavours together. */
const contractClasses = new Set(
  Object.values(contract.templates).flatMap((template) => template.classes),
)

/** https://www.shadcn-vue.com/docs/registry/registry-item-json */
const ITEM_TYPES = new Set([
  'registry:block',
  'registry:component',
  'registry:file',
  'registry:hook',
  'registry:lib',
  'registry:page',
  'registry:style',
  'registry:theme',
  'registry:ui',
])

/** The chrome the WSU templates are made of. Named here so dropping one fails. */
const REQUIRED_BLOCKS = [
  'wsu-app-shell',
  'wsu-app-bar',
  'wsu-sidebar',
  'wsu-breadcrumbs',
  'wsu-page-header',
  'wsu-footer',
  'wsu-env-ribbon',
]

const built = existsSync(DIST)
  ? Object.fromEntries(
      readdirSync(DIST)
        .filter((file) => file.endsWith('.json'))
        .map((file) => [file, JSON.parse(readFileSync(join(DIST, file), 'utf8'))]),
    )
  : {}

const items = registry.items
const blocks = items.filter((item) => item.type === 'registry:block')
const theme = items.find((item) => item.type === 'registry:theme')

/**
 * Class names a file writes into its markup.
 *
 * Only the forms that actually reach the DOM: a static `class`, and the string
 * literals inside a bound one. A component name (`WsuAppBar`) or a prop is not
 * a class and is deliberately not matched.
 */
function classesIn(source) {
  const found = new Set()

  for (const [, value] of source.matchAll(/\bclass="([^"]*)"/g)) {
    for (const name of value.split(/\s+/)) if (name.startsWith('wsu-')) found.add(name)
  }
  for (const [, value] of source.matchAll(/\bclass:\s*(['"])([^'"]*)\1/g)) {
    for (const name of value.split(/\s+/)) if (name.startsWith('wsu-')) found.add(name)
  }

  return found
}

/* ------------------------------------------------------------ registry.json */

describe('registry.json', () => {
  it('has the four fields the registry schema requires', () => {
    expect(registry.$schema).toBe('https://shadcn-vue.com/schema/registry.json')
    expect(typeof registry.name).toBe('string')
    expect(registry.homepage).toMatch(/^https:\/\//)
    expect(Array.isArray(registry.items)).toBe(true)
    expect(registry.items.length).toBeGreaterThan(0)
  })

  it('carries a theme and every piece of the WSU chrome', () => {
    expect(theme).toBeDefined()
    expect(blocks.map((block) => block.name).sort()).toEqual([...REQUIRED_BLOCKS].sort())
  })

  it('gives every item a unique name, a known type and something to read', () => {
    const names = items.map((item) => item.name)
    expect(new Set(names).size).toBe(names.length)

    for (const item of items) {
      expect({ [item.name]: ITEM_TYPES.has(item.type) }).toEqual({ [item.name]: true })
      // The CLI prints these while installing, and the docs site lists them.
      expect(item.title?.length, `${item.name} title`).toBeGreaterThan(0)
      expect(item.description?.length, `${item.name} description`).toBeGreaterThan(0)
    }
  })

  it('points every file at something that exists, and says where it goes', () => {
    for (const item of items) {
      for (const file of item.files ?? []) {
        expect({ [file.path]: existsSync(join(PACKAGE, file.path)) }).toEqual({
          [file.path]: true,
        })
        expect(ITEM_TYPES.has(file.type)).toBe(true)

        // registry:page and registry:file have no default location; the CLI
        // refuses to guess, and an item that makes it guess fails at install.
        if (['registry:page', 'registry:file'].includes(file.type)) {
          expect(file.target?.length, `${file.path} target`).toBeGreaterThan(0)
        }
      }
    }
  })

  it('lets the components alias place a component, and never writes a target for one', () => {
    // THE DEFECT: every one of the 50 component items shipped
    // `target: "components/wsu/WsuAppBar.vue"`. The CLI writes a target
    // verbatim, relative to the project root, so a project scaffolded the way
    // shadcn-vue's own Vite guide says to scaffold one received
    // ./components/wsu/WsuAppBar.vue, outside src/, while its `@` alias pointed
    // at ./src. The install reported success and the build then failed on
    // `Could not load src/components/wsu/WsuAppBar.vue`.
    //
    // The obvious repair, prefixing `@/`, is also wrong and was measured to be:
    // the CLI does not expand an alias inside a target, so it creates a
    // directory named `@`. Both spellings report success. Neither is loadable.
    //
    // Omitting the target is what works, because a registry:component is placed
    // through the `components` alias in the consumer's own components.json.
    // Verified by running the real `shadcn-vue add` against a real scaffold:
    // the file lands at src/components/wsu/WsuAppBar.vue.
    //
    // The test above existed throughout and passed, because it asked whether a
    // target was present and never where it led.
    for (const item of items) {
      for (const file of item.files ?? []) {
        if (file.type !== 'registry:component') continue

        expect({ [`${item.name} ${file.path}`]: file.target ?? null })
          .toEqual({ [`${item.name} ${file.path}`]: null })
      }
    }
  })

  it('ships non-component files as registry:file with a tilde anchored target', () => {
    // The previous version of this test asserted the opposite, that a page
    // target must carry no `~/` prefix, and it was a guess that predated the
    // measurement. Running the real CLI against real Vite, Nuxt and Laravel
    // scaffolds showed: registry:page is string mangled by the CLI's own
    // resolvePageTarget, a literal "src/" replace plus a Next.js shaped Laravel
    // rule that never fires for src/pages targets, so the shipped form landed a
    // root level file NONE of the three frameworks load, while reporting
    // success on every one. `~/` is the one prefix the CLI joins to the
    // project root verbatim, bypassing that machinery, which makes
    // registry:file plus `~/src/pages/...` the only shipped configuration that
    // places the file where a Vite project loads it. Nuxt and Laravel need the
    // file moved, and the item's docs string now says so instead of claiming
    // the CLI does it.
    for (const item of items) {
      for (const file of item.files ?? []) {
        if (file.type === 'registry:component') continue
        if (!file.target) continue

        expect({ [`${item.name} type`]: file.type })
          .toEqual({ [`${item.name} type`]: 'registry:file' })
        expect({ [`${item.name} ${file.target}`]: file.target.startsWith('~/') })
          .toEqual({ [`${item.name} ${file.target}`]: true })
      }
    }
  })
})

/* -------------------------------------------------------------- coverage */

/**
 * The requirement this suite exists to hold the line on: every gallery entry
 * is reachable through the registry, not only the chrome.
 *
 * `build.mjs` derives this by construction, reading the same gallery module
 * and writing a pass-through item for anything not already curated (see its
 * "component coverage" section). This test does not trust that it ran; it
 * reads `registry.json` on disk independently and checks the requirement
 * directly, the same relationship `--check` has to a stale theme. A
 * regeneration step that silently stopped running would still fail here.
 */
describe('gallery coverage', () => {
  it('has a registry item for every gallery entry, chrome included', () => {
    const names = new Set(items.map((item) => item.name))
    const missing = EXAMPLES.map((example) => `wsu-${example.slug}`).filter(
      (name) => !names.has(name),
    )

    expect(missing).toEqual([])
  })

  it('is not carrying an item for a gallery entry that no longer exists', () => {
    // The inverse of the check above: an item nothing in the gallery names any
    // more is either a stale generated file or a curated item somebody
    // renamed on one side only.
    const slugs = new Set(EXAMPLES.map((example) => `wsu-${example.slug}`))
    const orphaned = items
      .map((item) => item.name)
      .filter((name) => name !== 'wsu-theme' && !slugs.has(name))

    expect(orphaned).toEqual([])
  })
})

/* ------------------------------------------------------------------ blocks */

describe('the chrome blocks', () => {
  it('pull the components from the package rather than duplicating them', () => {
    for (const block of blocks) {
      expect({ [block.name]: block.dependencies }).toEqual({
        [block.name]: expect.arrayContaining(['@waynestate/wayne-ui-vue']),
      })

      for (const file of block.files ?? []) {
        const source = readFileSync(join(PACKAGE, file.path), 'utf8')
        expect(source, `${file.path}`).toContain('@waynestate/wayne-ui-vue')
      }
    }
  })

  it('depends on the theme, so the colors arrive with the markup', () => {
    for (const block of blocks) {
      expect(block.registryDependencies.join(' ')).toContain('wsu-theme.json')
    }
  })

  /**
   * The one that matters.
   *
   * The two static templates are the source of truth for what WayneUI markup
   * looks like, and contract/markup-contract.json is the machine-readable copy.
   * A block that writes a class the templates do not use ships markup no
   * stylesheet in the system styles, into somebody else's repository, where it
   * is no longer ours to fix.
   */
  it('write no class the markup contract does not define', () => {
    for (const item of items) {
      for (const file of item.files ?? []) {
        const used = classesIn(readFileSync(join(PACKAGE, file.path), 'utf8'))
        const invented = [...used].filter((name) => !contractClasses.has(name)).sort()

        expect({ [file.path]: invented }).toEqual({ [file.path]: [] })
      }
    }
  })

  it('never reaches for Zurb Foundation', () => {
    // waynestate/styleguide is Foundation 6 based and deliberately unused. The
    // registry is the quietest possible route back in, so it is checked here.
    for (const item of items) {
      for (const file of item.files ?? []) {
        const source = readFileSync(join(PACKAGE, file.path), 'utf8')
        expect(source).not.toMatch(/zurb|\bfoundation[-.]/i)
      }
    }
  })
})

/* ------------------------------------------------------------------- theme */

describe('the theme item', () => {
  it('carries the WSU tokens in both themes and the shadcn mapping', () => {
    expect(Object.keys(theme.cssVars.light).length).toBeGreaterThan(50)
    expect(Object.keys(theme.cssVars.dark).length).toBeGreaterThan(10)

    // The variables shadcn-vue components actually read. Missing one is a
    // component that renders in shadcn's default slate rather than WSU green.
    for (const name of [
      'background',
      'foreground',
      'primary',
      'primary-foreground',
      'destructive',
      'border',
      'input',
      'ring',
      'radius',
      'sidebar',
      'sidebar-primary',
      'chart-1',
    ]) {
      expect({ [name]: name in theme.cssVars.light }).toEqual({ [name]: true })
    }

    // The Tailwind v4 bridge, without which `bg-primary` resolves to nothing.
    expect(theme.cssVars.theme['color-primary']).toBe('var(--primary)')
  })

  it('defines every WSU token it refers to', () => {
    // A dangling var() is the failure mode of a hand-copied theme: the color
    // silently falls back to the browser's initial value, which is usually
    // black text on a transparent background and looks almost right.
    const declared = new Set(
      Object.keys({ ...theme.cssVars.light, ...theme.cssVars.dark }).map((k) => `--${k}`),
    )

    const referenced = new Set(
      Object.values({ ...theme.cssVars.theme, ...theme.cssVars.light, ...theme.cssVars.dark })
        .flatMap((value) => [...String(value).matchAll(/var\(\s*(--wsu-[\w-]+)/g)])
        .map((match) => match[1]),
    )

    expect([...referenced].filter((name) => !declared.has(name)).sort()).toEqual([])
  })

  it('replaces shadcn-vue’s focus ring with WayneUI’s', () => {
    // shadcn's default is a 1px outline plus a translucent halo, thinner than
    // 2.4.13 requires, and its contrast depends on whatever sits behind it.
    const ring = theme.css['@layer components']['[data-slot]:focus-visible']

    expect(ring.outline).toContain('var(--wsu-focus-ring)')
    expect(ring['box-shadow']).toBe('none')
  })

  it('tells the consumer the OS is consulted, and that a stored choice wins', () => {
    /*
     * This assertion used to be its own opposite: the item was checked for the
     * absence of prefers-color-scheme, because WayneUI opened light and ignored
     * the machine. ADR-0005 reversed that, and the check is reversed rather than
     * deleted, because the promise still has to be kept either way.
     *
     * `docs` is what the shadcn-vue CLI prints while installing and what the
     * documentation site lists. It is the only description of theme resolution
     * that reaches somebody else's project, so a reversal that left it behind
     * would ship instructions for a system that no longer exists.
     */
    const docs = theme.docs ?? ''

    for (const step of ['wsu-theme', 'prefers-color-scheme', 'light']) {
      expect({ [step]: docs.includes(step) }).toEqual({ [step]: true })
    }

    // And in that order, because the order is the whole decision: a stored
    // choice first, then the machine, then light when neither has an opinion.
    expect(docs.indexOf('wsu-theme')).toBeLessThan(docs.indexOf('prefers-color-scheme'))
    expect(docs.indexOf('prefers-color-scheme')).toBeLessThan(docs.indexOf('then light'))

    /*
     * The item itself switches on data-theme and .dark, the attributes theme.js
     * and the pre-paint snippet set. A media block is allowed alongside that,
     * and the token layer ships one, but any block that arrives here has to
     * stand down once a theme has been chosen. An unguarded one would hand the
     * machine the final say in every project that installs this, where nobody
     * can override it. The block in the token layer is checked directly by
     * packages/tokens/test/theme-resolution.test.mjs.
     */
    for (const [atRule, block] of Object.entries(theme.css ?? {})) {
      if (!atRule.includes('prefers-color-scheme')) continue
      for (const selector of Object.keys(block)) {
        expect({ [`${atRule} ${selector}`]: selector.includes(":not([data-theme=") }).toEqual({
          [`${atRule} ${selector}`]: true,
        })
      }
    }

    expect(theme.cssVars.light['wsu-surface']).toBe('#FFFFFF')
    expect(theme.cssVars.dark['wsu-surface']).not.toBe(theme.cssVars.light['wsu-surface'])
  })
})

/* -------------------------------------------------------------- dist/r/*.json */

describe('the built registry', () => {
  it('emits one file per item, plus the index', () => {
    // `pnpm --filter @waynestate/wayne-ui-registry test` builds first; this
    // says so plainly rather than failing with an empty object further down.
    expect(Object.keys(built).length, 'run `node build.mjs` first').toBeGreaterThan(0)

    for (const item of items) expect(Object.keys(built)).toContain(`${item.name}.json`)
    expect(Object.keys(built)).toContain('registry.json')
  })

  it('is self-contained, because the CLI fetches exactly one of these', () => {
    for (const [file, item] of Object.entries(built)) {
      if (file === 'registry.json') continue

      expect(item.$schema).toBe('https://shadcn-vue.com/schema/registry-item.json')
      expect(`${item.name}.json`).toBe(file)

      // Inlined content, because there is no second request.
      for (const entry of item.files ?? []) {
        expect(entry.content?.length, `${file} → ${entry.path}`).toBeGreaterThan(0)
      }

      // Cross-references have to be followable from wherever this was fetched.
      for (const dependency of item.registryDependencies ?? []) {
        expect(dependency).toMatch(/^https:\/\/\S+\.json$/)
      }

      expect(JSON.stringify(item)).not.toMatch(/\{\{[A-Z_]+\}\}/)
    }
  })

  it('keeps the index in step with the items it lists', () => {
    const index = built['registry.json']

    expect(index.name).toBe(registry.name)
    expect(index.items.map((item) => item.name)).toEqual(items.map((item) => item.name))
  })
})
