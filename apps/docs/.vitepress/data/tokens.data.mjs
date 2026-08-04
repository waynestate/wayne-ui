/**
 * The Tokens page, built from packages/tokens/dist/tokens.json.
 *
 * Nothing on that page is typed by hand. Every value, every CSS custom property
 * name and every contrast figure is read out of the generated manifest, and the
 * contrast ratios are measured here at build time with the same module the
 * token test suite uses. A token added to the source appears on the page; a
 * value changed in the source changes on the page; a pairing that stops meeting
 * its declared minimum fails the build.
 *
 * The alternative, a hand-maintained table, was tried in 1.x. It listed a green
 * the stylesheet had not used since 2018.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { contrastRatio, round, WCAG } from '@waynestate/wayne-ui-tokens/contrast'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..', '..', '..', '..')
const MANIFEST = join(ROOT, 'packages', 'tokens', 'dist', 'tokens.json')

/**
 * What each group is for. Prose only. Every value on the page comes from the
 * manifest, and a group described here that no longer exists is dropped rather
 * than rendered empty.
 */
const GROUPS = [
  {
    id: 'color',
    title: 'Colour ramps',
    prefix: 'color.',
    lede:
      'The primitive layer. These match waynestate/base-site stop for stop, so green-400 means ' +
      'the same thing to a C&IT developer as it does to a marketing developer. Components must ' +
      'never reference a ramp value directly. The CSS build fails if one does.',
  },
  {
    id: 'semantic-light',
    title: 'Semantic colour, light',
    prefix: 'semantic.light.',
    lede:
      'The layer components are allowed to use. Every name says what the colour is for rather ' +
      'than what it looks like, which is what makes one component set work in two themes.',
  },
  {
    id: 'semantic-dark',
    title: 'Semantic colour, dark',
    prefix: 'semantic.dark.',
    lede:
      'The same names, resolved against the dark surfaces. A component that uses the semantic ' +
      'layer needs no dark-mode branch of its own.',
  },
  {
    id: 'space',
    title: 'Spacing',
    prefix: 'space.',
    lede: 'A 4px scale. Use these rather than arbitrary lengths so gaps line up across components.',
  },
  {
    id: 'radius',
    title: 'Radius',
    prefix: 'radius.',
    lede:
      'Three named roles rather than a size scale: field, box and selector. daisyUI reads the ' +
      'same three names, so its controls round the way ours do.',
  },
  {
    id: 'size',
    title: 'Sizes',
    prefix: 'size.',
    lede:
      'Layout and control dimensions. size.tap-min is 44px, which is WCAG 2.2 Target Size (AAA, ' +
      '2.5.5); size.tap-compact is the 24px AA floor (2.5.8) for controls in a dense table.',
  },
  {
    id: 'font',
    title: 'Typography',
    prefix: 'font.',
    lede:
      'Stratium is the university display face, with Lato as the first fallback and a self-hosted ' +
      'Lato Fallback metric-matched to it so the swap does not reflow the page.',
  },
  {
    id: 'shadow',
    title: 'Shadow',
    prefix: 'shadow.',
    lede: 'Elevation. Depth is never the only signal for a state, because a shadow is invisible in forced colours.',
  },
  {
    id: 'duration',
    title: 'Motion',
    prefix: 'duration.',
    lede:
      'Two working durations: fast for hovers, presses and small reveals, base for anything ' +
      'entering or leaving. prefers-reduced-motion collapses both globally in base.css, which ' +
      'only works because no component invents its own timing.',
  },
  {
    id: 'breakpoint',
    title: 'Breakpoints',
    prefix: 'breakpoint.',
    lede: 'Matching Tailwind, so a utility class and a WayneUI component break at the same width.',
  },
  {
    id: 'z',
    title: 'Stacking order',
    prefix: 'z.',
    lede: 'Named layers, so an overlay that must sit above the drawer says so instead of guessing a number.',
  },
]

/** Which criterion a declared minimum comes from, so the number is not the only cue. */
function requirementLabel(min) {
  if (min >= WCAG.AAA_NORMAL) return 'AAA 1.4.6'
  if (min >= WCAG.AA_NORMAL) return 'AA 1.4.3'
  return '1.4.11 non-text'
}

export default {
  watch: [MANIFEST],

  load() {
    const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'))
    const tokens = manifest.tokens
    const entries = Object.entries(tokens)

    /* ------------------------------------------------------------ groups */

    const used = new Set()

    const groups = GROUPS.map((group) => {
      const rows = entries
        .filter(([key]) => key.startsWith(group.prefix))
        .map(([key, token]) => {
          used.add(key)
          return {
            key,
            css: token.css,
            type: token.type,
            value: Array.isArray(token.value) ? token.value.join(', ') : String(token.value),
            // A semantic token points at a ramp stop. Showing which one is the
            // only way to read the page and understand what "brand" actually is.
            reference:
              typeof token.reference === 'string' && token.reference.startsWith('{')
                ? token.reference.slice(1, -1)
                : null,
            swatch: token.type === 'color' ? String(token.value) : null,
          }
        })

      return { ...group, count: rows.length, tokens: rows }
    }).filter((group) => group.count > 0)

    // A token in the manifest that no group claims would silently vanish from
    // the page, which is the exact failure this page exists to prevent.
    const orphans = entries.map(([key]) => key).filter((key) => !used.has(key))
    if (orphans.length) {
      throw new Error(
        `packages/tokens/dist/tokens.json has ${orphans.length} token(s) no docs group covers: ` +
          `${orphans.slice(0, 8).join(', ')}${orphans.length > 8 ? ', …' : ''}. ` +
          `Add a group to apps/docs/.vitepress/data/tokens.data.mjs so they are documented.`,
      )
    }

    /* ---------------------------------------------------------- contrast */

    const failures = []

    const pairs = manifest.contrastPairs.map((pair) => {
      const foreground = tokens[pair.foreground]
      const background = tokens[pair.background]

      if (!foreground || !background) {
        throw new Error(
          `Contrast pair references a token that does not exist: ` +
            `${pair.foreground} on ${pair.background}.`,
        )
      }

      const measured = round(contrastRatio(foreground.value, background.value))
      const passes = measured >= pair.min

      if (!passes) failures.push(`${pair.foreground} on ${pair.background}: ${measured} < ${pair.min}`)

      return {
        theme: pair.theme,
        min: pair.min,
        requirement: requirementLabel(pair.min),
        measured,
        // How much room is left before the pairing stops meeting its own
        // declaration. A pairing sitting on its minimum is one rounding away
        // from failing, and that is worth being able to see.
        headroom: Math.round((measured - pair.min) * 100) / 100,
        passes,
        note: pair.note,
        foreground: {
          key: pair.foreground,
          css: foreground.css,
          value: String(foreground.value),
        },
        background: {
          key: pair.background,
          css: background.css,
          value: String(background.value),
        },
      }
    })

    // The token suite gates this too. Repeating it here means a docs build can
    // never publish a page claiming a pairing passes when it does not.
    if (failures.length) {
      throw new Error(
        `${failures.length} declared contrast pairing(s) do not meet their own minimum:\n  ` +
          failures.join('\n  '),
      )
    }

    /* ------------------------------- semantic colours with no declaration */

    const declared = new Set(
      manifest.contrastPairs.flatMap((pair) => [pair.foreground, pair.background]),
    )

    const undeclared = entries
      .filter(([key, token]) => key.startsWith('semantic.') && token.type === 'color')
      .filter(([key]) => !declared.has(key))
      .map(([key, token]) => ({ key, css: token.css, value: String(token.value) }))

    return {
      generatedBy: manifest.$generated,
      counts: {
        tokens: entries.length,
        colors: entries.filter(([, t]) => t.type === 'color').length,
        pairs: pairs.length,
        light: pairs.filter((p) => p.theme === 'light').length,
        dark: pairs.filter((p) => p.theme === 'dark').length,
        aaa: pairs.filter((p) => p.min >= WCAG.AAA_NORMAL).length,
        undeclared: undeclared.length,
      },
      groups,
      pairs,
      undeclared,
      thresholds: WCAG,
    }
  },
}
