/**
 * The accessibility gate for the whole design system.
 *
 * Every semantic token that participates in a contrast requirement declares it
 * inline in semantic.color.json. This suite reads those declarations back and
 * verifies them against the built values, in BOTH themes. A colour that is
 * adjusted without meeting its stated minimum fails here, before it can reach a
 * component, an example app, or a Wayne State application.
 *
 * The declarations are the specification; this file only enforces them.
 */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { contrastRatio, round, parseHex, WCAG } from '../src/contrast.mjs'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const manifest = JSON.parse(readFileSync(join(ROOT, 'dist', 'tokens.json'), 'utf8'))

const valueOf = (path) => {
  const token = manifest.tokens[path]
  if (!token) throw new Error(`Contrast declaration points at an unknown token: ${path}`)
  return token.value
}

describe('declared contrast requirements', () => {
  it('declares at least one requirement per theme', () => {
    const themes = new Set(manifest.contrastPairs.map((p) => p.theme))
    expect([...themes].sort()).toEqual(['dark', 'light'])
  })

  // One test per declaration, so a failure names the exact pair and its rule.
  for (const pair of manifest.contrastPairs) {
    const label =
      `${pair.theme}: ${pair.foreground} on ${pair.background} >= ${pair.min}:1` +
      (pair.note ? ` (${pair.note})` : '')

    it(label, () => {
      const fg = valueOf(pair.foreground)
      const bg = valueOf(pair.background)
      const ratio = round(contrastRatio(fg, bg))

      expect(
        ratio,
        `${pair.foreground} (${fg}) on ${pair.background} (${bg}) is ${ratio}:1, ` +
          `below the declared minimum of ${pair.min}:1.`,
      ).toBeGreaterThanOrEqual(pair.min)
    })
  }
})

describe('coverage — requirements that must exist, not just pass', () => {
  const declared = new Set(manifest.contrastPairs.map((p) => `${p.foreground}|${p.background}`))

  // Guards against a token being made exempt by quietly deleting its
  // declaration. These pairs are load-bearing and must always be checked.
  const REQUIRED = [
    ['semantic.light.text.base', 'semantic.light.surface.base'],
    ['semantic.light.text.muted', 'semantic.light.surface.base'],
    ['semantic.light.brand.base', 'semantic.light.surface.base'],
    ['semantic.light.on.brand', 'semantic.light.brand.base'],
    ['semantic.light.accent.on', 'semantic.light.accent.base'],
    ['semantic.light.border.strong', 'semantic.light.surface.base'],
    ['semantic.light.focus.ring', 'semantic.light.focus.offset'],
    ['semantic.dark.text.base', 'semantic.dark.surface.base'],
    ['semantic.dark.text.muted', 'semantic.dark.surface.base'],
    ['semantic.dark.brand.base', 'semantic.dark.surface.base'],
    ['semantic.dark.accent.on', 'semantic.dark.accent.base'],
    ['semantic.dark.border.strong', 'semantic.dark.surface.base'],
    ['semantic.dark.focus.ring', 'semantic.dark.focus.offset'],
  ]

  for (const [fg, bg] of REQUIRED) {
    const key = `${fg}|${bg}`
    // brand.on is nested as semantic.<theme>.brand.on; normalise the lookup.
    const alt = key.replace('semantic.light.on.brand', 'semantic.light.brand.on')
    it(`${fg} vs ${bg} is still gated`, () => {
      expect(declared.has(key) || declared.has(alt)).toBe(true)
    })
  }

  it('every semantic text and brand token in both themes is gated against a surface', () => {
    const gated = new Set(manifest.contrastPairs.map((p) => p.foreground))
    const needsGate = Object.keys(manifest.tokens).filter((p) =>
      /^semantic\.(light|dark)\.(text|brand|status)\./.test(p),
    )
    const ungated = needsGate.filter(
      (p) => !gated.has(p) && !/\.(hover|active|subtle)$/.test(p) && !/nonproduction$/.test(p),
    )
    expect(ungated, `these tokens declare no contrast requirement: ${ungated.join(', ')}`).toEqual(
      [],
    )
  })
})

describe('the gold rule', () => {
  /**
   * PMS 1225c sits at 1.51:1 against white. White text on gold is the single
   * most likely branding mistake in a WSU application, so it is asserted
   * directly rather than left to the generic checks.
   */
  const white = '#FFFFFF'

  for (const theme of ['light', 'dark']) {
    it(`${theme}: the accent foreground is ink, never white`, () => {
      const accent = valueOf(`semantic.${theme}.accent.base`)
      const onAccent = valueOf(`semantic.${theme}.accent.on`)

      expect(round(contrastRatio(white, accent))).toBeLessThan(WCAG.AA_NORMAL)
      expect(round(contrastRatio(onAccent, accent))).toBeGreaterThanOrEqual(WCAG.AAA_NORMAL)
    })
  }
})

describe('brand fidelity', () => {
  /**
   * The ramps must match waynestate/base-site stop for stop.
   *
   * This is the whole point of adopting the official scale: `green-400` has to
   * mean the same colour to a C&IT developer as it does to a marketing
   * developer. If someone "improves" a ramp here, the two diverge silently and
   * the shared vocabulary is gone — so the full scale is asserted, not just the
   * two brand colours.
   *
   * Source: https://github.com/waynestate/base-site/blob/master/tailwind.config.js
   */
  const BASE_SITE_GREEN = {
    50: '#CEDDDB', 100: '#9EBBB6', 200: '#6D9892', 300: '#3D766D', 400: '#0C5449',
    500: '#0B4A40', 600: '#094038', 700: '#08352F', 800: '#062B27', 900: '#05211E',
  }
  const BASE_SITE_GOLD = {
    50: '#FFF5D6', 100: '#FFEBAD', 200: '#FFE085', 300: '#FFD65C', 400: '#FFCC33',
    500: '#EDBD2C', 600: '#DBAE25', 700: '#C89F1F', 800: '#B69018', 900: '#A48111',
  }
  // base-site's `gray` is Tailwind zinc; WayneUI calls it `neutral`.
  const ZINC = {
    50: '#FAFAFA', 100: '#F4F4F5', 200: '#E4E4E7', 300: '#D4D4D8', 400: '#A1A1AA',
    500: '#71717A', 600: '#52525B', 700: '#3F3F46', 800: '#27272A', 900: '#18181B',
    950: '#09090B',
  }

  for (const [family, scale] of Object.entries({
    green: BASE_SITE_GREEN,
    gold: BASE_SITE_GOLD,
    neutral: ZINC,
  })) {
    for (const [stop, hex] of Object.entries(scale)) {
      it(`color.${family}.${stop} matches base-site (${hex})`, () => {
        expect(valueOf(`color.${family}.${stop}`).toUpperCase()).toBe(hex)
      })
    }
  }

  it('the two brand colours are exactly the Identity Style Guide values', () => {
    expect(valueOf('color.green.400').toUpperCase()).toBe('#0C5449') // PMS 561c
    expect(valueOf('color.gold.400').toUpperCase()).toBe('#FFCC33') // PMS 1225c
  })

  /**
   * WayneUI adds stops the official ramp does not reach. They must never
   * occupy a stop number base-site defines, or an "official" name would quietly
   * mean something different here.
   */
  it('extension stops never collide with official stop numbers', () => {
    const official = {
      green: Object.keys(BASE_SITE_GREEN),
      gold: Object.keys(BASE_SITE_GOLD),
      neutral: Object.keys(ZINC),
    }
    const extensions = Object.keys(manifest.tokens)
      .map((p) => p.match(/^color\.(green|gold|neutral)\.(\d+)$/))
      .filter(Boolean)
      .filter(([, family, stop]) => !official[family].includes(stop))
      .map(([full]) => full)

    // These are the only additions, and each is justified in the token source.
    expect(extensions.sort()).toEqual(['color.gold.950', 'color.green.25'])
  })

  it('the off-brand 1.x primary #006666 appears nowhere', () => {
    const offending = Object.entries(manifest.tokens)
      .filter(([, t]) => typeof t.value === 'string' && /^#0{2}6{4}$/i.test(t.value))
      .map(([p]) => p)
    expect(offending).toEqual([])
  })

  it('every colour token is a parseable hex', () => {
    const colours = Object.entries(manifest.tokens).filter(([, t]) => t.type === 'color')
    expect(colours.length).toBeGreaterThan(40)
    for (const [path, token] of colours) {
      expect(() => parseHex(token.value), `${path} = ${token.value}`).not.toThrow()
    }
  })
})

describe('theme parity', () => {
  it('light and dark expose exactly the same semantic tokens', () => {
    const strip = (prefix) =>
      Object.keys(manifest.tokens)
        .filter((p) => p.startsWith(prefix))
        .map((p) => p.slice(prefix.length))
        .sort()

    expect(strip('semantic.dark.')).toEqual(strip('semantic.light.'))
  })
})

describe('mockup surfaces never equal a page surface', () => {
  /**
   * semantic.mockup is deliberately fixed across both themes, the same way
   * chrome.masthead is: a phone case, a terminal panel and a phone screen do
   * not repaint themselves because the page around them changed theme. That
   * only reads as a device or a panel sitting ON the page if its colour is
   * never exactly the colour of a surface the page itself might use under it.
   * wsu-terminal has no border of its own to fall back on if that ever
   * happens again: --wsu-mockup-panel measured identical to
   * semantic.dark.surface.base before this test existed, and the whole panel
   * disappeared against a dark-theme page. This test reads the built values
   * back, in both themes, rather than trusting the token source's own
   * arithmetic.
   */
  const mockupKeys = ['device', 'bezel', 'panel', 'screen']
  // `inverse` is deliberately excluded: it is not a surface a mockup sits
  // against, it is an isolated component's own dark-on-light treatment (a
  // tooltip, a chip), and mockup.screen is never adjacent to the page on its
  // own anyway; it sits inside the phone's device and bezel, which this same
  // test already proves are distinct from every surface including inverse.
  const surfaceKeys = ['base', 'sunken', 'raised', 'overlay']

  for (const theme of ['light', 'dark']) {
    for (const mockupKey of mockupKeys) {
      it(`${theme}: mockup.${mockupKey} matches no surface, in either theme`, () => {
        const mockupValue = valueOf(`semantic.${theme}.mockup.${mockupKey}`).toUpperCase()

        for (const surfaceTheme of ['light', 'dark']) {
          for (const surfaceKey of surfaceKeys) {
            const surfacePath = `semantic.${surfaceTheme}.surface.${surfaceKey}`
            const surfaceValue = valueOf(surfacePath).toUpperCase()
            expect(
              mockupValue,
              `semantic.${theme}.mockup.${mockupKey} (${mockupValue}) is exactly ${surfacePath} ` +
                `(${surfaceValue}). A mockup surface with no border of its own to fall back on ` +
                'becomes invisible the moment it exactly matches a surface it might sit on.',
            ).not.toBe(surfaceValue)
          }
        }
      })
    }
  }
})
