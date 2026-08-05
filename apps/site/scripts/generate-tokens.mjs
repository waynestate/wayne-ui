#!/usr/bin/env node
/**
 * The tokens page, generated from packages/tokens/dist/tokens.json.
 *
 * Every number on that page is measured here, at build time, with the same
 * contrast module the token test suite uses (packages/tokens/src/contrast.mjs).
 * Nothing is transcribed. A hand-written swatch table records what the palette
 * was on the day someone typed it out, and cannot notice a color changing
 * underneath it.
 *
 * Two things fail the build rather than render:
 *
 *   - a declared contrast pairing that does not meet its own minimum. The
 *     token tests already gate this, so a failure here means the site is
 *     looking at a manifest the tests did not.
 *   - a color token no group claims. Without that check a new color is
 *     simply absent from the page, which looks the same as there not being one.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { contrastRatio, round, WCAG } from '@waynestate/wayne-ui-tokens/contrast'

const HERE = dirname(fileURLToPath(import.meta.url))
const APP = join(HERE, '..')
const ROOT = join(APP, '..', '..')
const MANIFEST = join(ROOT, 'packages', 'tokens', 'dist', 'tokens.json')

const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'))
const { tokens, contrastPairs } = manifest

/**
 * How the palette is presented.
 *
 * Prose only. Which tokens land in which group is decided by the prefix, so
 * adding a color puts it on the page without anyone editing this list, and
 * adding one that fits no prefix stops the build.
 */
const GROUPS = [
  {
    id: 'green',
    title: 'Green',
    prefix: 'color.green.',
    lede: 'PMS 561c sits at green-400, not at green-700 where a stock Tailwind palette would put a primary. The stops match waynestate/base-site exactly, so green-400 means the same color to a C&IT developer and to a marketing developer.',
  },
  {
    id: 'gold',
    title: 'Gold',
    prefix: 'color.gold.',
    lede: 'PMS 1225c at gold-400. It measures 1.51:1 against white, so it is never a text color and never a background for white text. The token tests assert that rather than trusting anyone to remember it.',
  },
  {
    id: 'neutral',
    title: 'Neutral',
    prefix: 'color.neutral.',
    lede: 'Tailwind zinc, matching base-site’s gray values stop for stop. The name differs only because gray collides with the CSS named color.',
  },
  {
    id: 'ink',
    title: 'Ink',
    prefix: 'color.ink.',
    lede: 'Text and deep surfaces, warmer than neutral at the dark end.',
  },
  {
    id: 'functional',
    title: 'Functional',
    prefix: 'color.functional.',
    lede: 'Success, warning, danger, information and the non-production ribbon. Each has a light-theme and a dark-theme value, because a single hue cannot clear 7:1 on both a white and a near-black surface.',
  },
  {
    id: 'base',
    title: 'Black and white',
    prefix: 'color.',
    lede: 'The two endpoints.',
  },
  {
    id: 'semantic-light',
    title: 'Semantic, light theme',
    prefix: 'semantic.light.',
    lede: 'The layer components are allowed to reference. A component naming a ramp value directly fails the CSS build, which is what keeps a brand change to one file.',
  },
  {
    id: 'semantic-dark',
    title: 'Semantic, dark theme',
    prefix: 'semantic.dark.',
    lede: 'The same names, different values. A component written against these works in both themes without knowing there are two.',
  },
]

const colourKeys = Object.keys(tokens).filter((key) => tokens[key].type === 'color')

const claimed = new Set()
const groups = GROUPS.map((group) => {
  const items = colourKeys
    .filter((key) => key.startsWith(group.prefix) && !claimed.has(key))
    .map((key) => {
      claimed.add(key)
      const token = tokens[key]
      return {
        key,
        css: token.css,
        value: token.value,
        // `{color.green.400}` is how the source points at another token; the
        // braces are noise on a page.
        reference: String(token.reference ?? '').replace(/^\{(.+)\}$/, '$1'),
      }
    })
  return { ...group, items }
})

const orphans = colourKeys.filter((key) => !claimed.has(key))
if (orphans.length) {
  throw new Error(
    `These color tokens belong to no group on the tokens page, so nothing would show them:\n  ${orphans.join('\n  ')}`,
  )
}

/* ------------------------------------------------------- measured contrast */

/** Name the rule a minimum comes from, so a number reads as a requirement. */
function requirement(min) {
  if (min >= WCAG.AAA_NORMAL) return { label: 'AAA', criterion: '1.4.6' }
  if (min >= WCAG.AA_NORMAL) return { label: 'AA', criterion: '1.4.3' }
  return { label: 'Non-text', criterion: '1.4.11' }
}

const failures = []
const pairs = contrastPairs.map((pair) => {
  const foreground = tokens[pair.foreground].value
  const background = tokens[pair.background].value
  const measured = round(contrastRatio(foreground, background))

  if (measured < pair.min) {
    failures.push(`${pair.theme}: ${pair.foreground} on ${pair.background} is ${measured}:1, declared ${pair.min}:1`)
  }

  return {
    theme: pair.theme,
    foreground: pair.foreground,
    background: pair.background,
    foregroundValue: foreground,
    backgroundValue: background,
    foregroundCss: tokens[pair.foreground].css,
    backgroundCss: tokens[pair.background].css,
    min: pair.min,
    measured,
    headroom: Number((measured - pair.min).toFixed(2)),
    // The token notes carry an em dash in a couple of places. The site does
    // not print one, so the separator is normalized rather than the note
    // being dropped or reworded here, which would put two versions of the
    // same sentence in the repository.
    note: pair.note ? pair.note.replace(/\s*[—–]\s*/g, ', ') : null,
    ...requirement(pair.min),
  }
})

if (failures.length) {
  throw new Error(
    `A declared contrast pairing does not meet its own minimum. The token suite should have caught this first:\n  ${failures.join('\n  ')}`,
  )
}

/** Semantic colors nothing declares a requirement for. Worth naming out loud. */
const gated = new Set(contrastPairs.flatMap((pair) => [pair.foreground, pair.background]))
const undeclared = colourKeys.filter((key) => key.startsWith('semantic.') && !gated.has(key))

const data = {
  $generated: 'apps/site/scripts/generate-tokens.mjs from packages/tokens/dist/tokens.json',
  counts: {
    tokens: Object.keys(tokens).length,
    // check-copy: allow -- `colours` is the property name Tokens.vue reads; not prose.
    colours: colourKeys.length,
    // check-copy: end
    pairs: pairs.length,
    light: pairs.filter((pair) => pair.theme === 'light').length,
    dark: pairs.filter((pair) => pair.theme === 'dark').length,
    aaa: pairs.filter((pair) => pair.min >= WCAG.AAA_NORMAL).length,
    aa: pairs.filter((pair) => pair.min === WCAG.AA_NORMAL).length,
    nonText: pairs.filter((pair) => pair.min === WCAG.NON_TEXT).length,
    undeclared: undeclared.length,
  },
  thresholds: WCAG,
  groups,
  pairs,
  undeclared,
  /* A few figures the prose quotes. Measured here so the prose cannot be wrong. */
  facts: {
    brandGreen: tokens['color.green.400'].value,
    brandGold: tokens['color.gold.400'].value,
    greenOnWhite: round(contrastRatio(tokens['color.green.400'].value, '#ffffff')),
    whiteOnGreen: round(contrastRatio('#ffffff', tokens['color.green.400'].value)),
    whiteOnGold: round(contrastRatio('#ffffff', tokens['color.gold.400'].value)),
    onAccentOnGold: round(
      contrastRatio(tokens['semantic.light.accent.on'].value, tokens['color.gold.400'].value),
    ),
    lowest: pairs.reduce((worst, pair) => (pair.measured < worst.measured ? pair : worst)),
  },
}

const out = join(APP, 'src', 'generated')
mkdirSync(out, { recursive: true })
writeFileSync(join(out, 'tokens.json'), `${JSON.stringify(data, null, 2)}\n`)

// check-copy: allow -- reads the `colours` property above; not prose.
console.log(
  `site: tokens page from ${data.counts.tokens} tokens, ${data.counts.colours} colors, ` +
    `${data.counts.pairs} pairings measured (${data.counts.light} light, ${data.counts.dark} dark), ` +
    `${data.counts.undeclared} undeclared`,
)
// check-copy: end
