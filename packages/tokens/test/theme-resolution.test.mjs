/**
 * How the token layer answers "which theme is this", ADR-0005.
 *
 * The theme resolves from a stored choice, then from prefers-color-scheme, then
 * light. Three of the five places that have to agree on that live in this file's
 * subject, dist/tokens.css:
 *
 *   color-scheme: light dark on :root, so the controls the browser paints
 *   itself follow the machine
 *
 *   one @media (prefers-color-scheme: dark) block, which is the only thing that
 *   reads the preference on a page where the script does not run
 *
 *   the :not() guards on that block, which are what let a stored choice still
 *   win once the pre-paint snippet has set data-theme
 *
 * This suite reads the built stylesheet rather than the source, because the
 * build is where a guard can be dropped. The rendered result of all of it is
 * measured in a browser by apps/a11y/tests/theme.spec.mjs; this is the same
 * requirement checked where it is cheap, so a mistake is named in the package
 * that made it.
 */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))

// The comments narrate the media block and its selectors at length, so they come
// out first. Parsing them alongside the declarations finds guards that only ever
// appeared in a sentence.
const css = readFileSync(join(ROOT, 'dist', 'tokens.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

/** The body of the rule that starts at `index`, braces matched. */
function bodyAt(index) {
  const open = css.indexOf('{', index)
  if (open === -1) throw new Error('tokens.css: no rule body follows that selector.')

  let depth = 0
  for (let i = open; i < css.length; i++) {
    if (css[i] === '{') depth++
    else if (css[i] === '}' && --depth === 0) return css.slice(open + 1, i)
  }
  throw new Error('tokens.css: unbalanced braces.')
}

/** The custom properties a rule body declares, ignoring anything nested in it. */
const customProperties = (body) =>
  Object.fromEntries(
    [...body.replace(/\{[^{}]*\}/g, '').matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(
      ([, name, value]) => [name, value.trim()],
    ),
  )

const mediaBlocks = [...css.matchAll(/@media[^{]*prefers-color-scheme[^{]*\{/g)]

/**
 * The rule inside the media block: its selector, and its body.
 *
 * The block wraps one rule, so the declarations are a level down from the
 * at-rule. Reading the at-rule's own body instead finds no custom properties at
 * all, which is a comparison that passes by measuring nothing.
 */
function osRule() {
  const afterAtRule = mediaBlocks[0].index + mediaBlocks[0][0].length
  return {
    selector: css.slice(afterAtRule, css.indexOf('{', afterAtRule)).trim(),
    body: bodyAt(afterAtRule),
  }
}

describe('the token layer resolves the theme the way ADR-0005 says', () => {
  it('offers both colour schemes on :root, so native controls follow the machine', () => {
    const root = bodyAt(css.indexOf(':root {'))

    // `light dark`, not one keyword. This is what tells the browser how to paint
    // the scrollbars, the date picker and the form controls the stylesheet never
    // touches, and pinning it to `light` leaves those bright on a dark page.
    expect(root).toMatch(/color-scheme:\s*light dark;/)
  })

  it('reads prefers-color-scheme, in exactly one place', () => {
    // The reversal this ADR undid removed this block entirely, and nothing in
    // the build noticed. More than one block is the other failure: two rules
    // that answer the same question separately drift apart.
    expect(
      mediaBlocks.length,
      'dist/tokens.css has ' +
        `${mediaBlocks.length} prefers-color-scheme blocks. ADR-0005 wants one: it is the only ` +
        'thing that reads the OS preference when the script does not run.',
    ).toBe(1)
  })

  it('stands the OS block down once a theme has been chosen', () => {
    const rule = osRule().selector

    // Without these three, a stored choice would lose to the machine on any page
    // whose CSS arrives before its script, which is every page. Someone who has
    // asked for light on a dark machine would get dark anyway.
    for (const guard of [":not([data-theme='wsu'])", ":not([data-theme='wsu-dark'])", ':not(.light)']) {
      expect(
        rule,
        `the prefers-color-scheme block applies to \`${rule}\`, which does not stand down for ` +
          `${guard}. A stored choice has to beat the OS, including on the first paint.`,
      ).toContain(guard)
    }
  })

  it('gives the no-script page the same dark theme as the scripted one', () => {
    const explicit = customProperties(bodyAt(css.indexOf("[data-theme='wsu-dark'],")))
    const fromTheOs = customProperties(osRule().body)

    expect(Object.keys(explicit).length, 'the dark theme declares no tokens at all').toBeGreaterThan(
      10,
    )

    // Two ways of arriving at dark, and a reader cannot tell which one they
    // took. If they disagree, the page a machine set to dark opens with is not
    // the page the toggle produces, and only one of the two is ever reviewed.
    const differences = Object.keys({ ...explicit, ...fromTheOs })
      .filter((name) => explicit[name] !== fromTheOs[name])
      .map((name) => `${name}: ${explicit[name] ?? '(absent)'} vs ${fromTheOs[name] ?? '(absent)'}`)

    expect(
      differences,
      'the dark theme and the prefers-color-scheme block declare different values:\n  ' +
        differences.join('\n  '),
    ).toEqual([])
  })
})
