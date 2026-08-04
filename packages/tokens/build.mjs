#!/usr/bin/env node
/**
 * WayneUI token build.
 *
 * Reads the DTCG sources in src/, resolves {references}, and emits CSS custom
 * properties, SCSS, JS and a resolved JSON manifest.
 *
 * This is deliberately dependency-free. The token layer is the thing every
 * other package and every accessibility gate is built on, so it must be
 * buildable from a clean checkout with nothing but Node. The sources stay in
 * DTCG format so Style Dictionary can be swapped in later without touching
 * them.
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = dirname(fileURLToPath(import.meta.url))
const SRC = join(ROOT, 'src')
const DIST = join(ROOT, 'dist')

/* ------------------------------------------------------------------ load */

const sources = readdirSync(SRC)
  .filter((f) => f.endsWith('.json'))
  .sort()

const tree = {}
for (const file of sources) {
  Object.assign(tree, JSON.parse(readFileSync(join(SRC, file), 'utf8')))
}

/* ------------------------------------------------------------- flattening */

/** A token is any object carrying a $value. */
const isToken = (node) => node && typeof node === 'object' && '$value' in node

/**
 * Walk the tree collecting tokens by dotted path, inheriting $type from the
 * nearest ancestor that declares one (per the DTCG spec).
 */
function flatten(node, path = [], inheritedType = null, out = {}) {
  const type = node?.$type ?? inheritedType
  if (isToken(node)) {
    out[path.join('.')] = { value: node.$value, type, raw: node }
    return out
  }
  for (const [key, child] of Object.entries(node ?? {})) {
    if (key.startsWith('$')) continue
    flatten(child, [...path, key], type, out)
  }
  return out
}

const flat = flatten(tree)

/* ------------------------------------------------------------- resolution */

const REF = /^\{([^}]+)\}$/

function resolve(path, seen = new Set()) {
  const token = flat[path]
  if (!token) throw new Error(`Unknown token reference: {${path}}`)
  if (typeof token.value !== 'string') return token.value

  const match = REF.exec(token.value.trim())
  if (!match) return token.value

  const target = match[1]
  if (seen.has(path)) {
    throw new Error(`Circular token reference: ${[...seen, path].join(' -> ')}`)
  }
  return resolve(target, new Set([...seen, path]))
}

for (const path of Object.keys(flat)) {
  flat[path].resolved = resolve(path)
}

/* ------------------------------------------------------------ CSS naming */

/**
 * Map a dotted token path to a CSS custom property name.
 *
 * Semantic colours get short, ergonomic names because they are what component
 * authors type all day: --wsu-brand, --wsu-text-muted, --wsu-on-accent.
 * Everything else stays mechanically prefixed by its group so that names
 * cannot collide across groups (notably --wsu-focus-ring, a colour, against
 * --wsu-size-focus-ring-width, a length).
 */
function cssName(path) {
  const parts = path.split('.')

  if (parts[0] === 'color') {
    return `--wsu-${parts.slice(1).join('-')}`
  }

  if (parts[0] === 'semantic') {
    const [, , group, ...rest] = parts
    let name = rest.join('-')

    // status.danger-on -> --wsu-on-danger; brand.on -> --wsu-on-brand
    if (name === 'on') return `--wsu-on-${group}`
    if (name.endsWith('-on')) return `--wsu-on-${name.slice(0, -3)}`

    // surface.base -> --wsu-surface; text.base -> --wsu-text
    if (name === 'base') name = ''

    // status.* drops the group: status.danger -> --wsu-danger
    const prefix = group === 'status' ? '' : group
    const segments = [prefix, name].filter(Boolean)
    return `--wsu-${segments.join('-')}`
  }

  const GROUP_ALIAS = { breakpoint: 'bp' }
  const group = GROUP_ALIAS[parts[0]] ?? parts[0]
  return `--wsu-${[group, ...parts.slice(1)].join('-')}`
}

/* -------------------------------------------------------- value printing */

function cssValue(token) {
  const { resolved, type } = token
  if (type === 'fontFamily' && Array.isArray(resolved)) {
    return resolved.map((f) => (/\s/.test(f) ? `"${f}"` : f)).join(', ')
  }
  return String(resolved)
}

/* ------------------------------------------------- contrast pair manifest */

const contrastPairs = []
for (const [path, token] of Object.entries(flat)) {
  const declarations = token.raw?.$extensions?.['wsu.contrast']
  if (!declarations) continue
  for (const d of declarations) {
    contrastPairs.push({
      foreground: path,
      background: d.against,
      min: d.min,
      note: d.note ?? null,
      theme: path.split('.')[1],
    })
  }
}

/* ------------------------------------------------------------------ emit */

const paths = Object.keys(flat)
const primitives = paths.filter((p) => p.startsWith('color.'))
const lightSemantic = paths.filter((p) => p.startsWith('semantic.light.'))
const darkSemantic = paths.filter((p) => p.startsWith('semantic.dark.'))
const nonColor = paths.filter((p) => !p.startsWith('color.') && !p.startsWith('semantic.'))

const banner = `/**
 * WayneUI design tokens: GENERATED, DO NOT EDIT.
 *
 * Source: packages/tokens/src/*.json
 * Rebuild: pnpm --filter @waynestate/wayne-ui-tokens build
 *
 * Colours come from the Wayne State Identity Style Guide. Contrast minima are
 * declared alongside the tokens themselves and enforced by
 * packages/tokens/test/contrast.test.js: a value changed here without
 * satisfying its declared minimum will fail the build.
 */`

const decl = (p) => `  ${cssName(p)}: ${cssValue(flat[p])};`

const css = `${banner}

:root {
  color-scheme: light dark;

  /* Layer 0: primitives. Components must not reference these directly. */
${primitives.map(decl).join('\n')}

  /* Dimensions, type and motion. Theme-independent. */
${nonColor.map(decl).join('\n')}

  /* Layer 1: semantics, light theme. */
${lightSemantic.map(decl).join('\n')}
}

/**
 * Dark theme.
 *
 * Both selectors are emitted because the two ecosystems WayneUI supports
 * disagree: daisyUI switches on [data-theme], Tailwind and shadcn-vue switch on
 * a .dark class. Honouring both means one toggle drives the whole page no
 * matter which flavour is installed.
 */
[data-theme='wsu-dark'],
.dark {
  color-scheme: dark;
${darkSemantic.map(decl).join('\n')}
}

/**
 * Honour the operating system when the page has not been told otherwise.
 *
 * The :not() guards keep this out of the way once a theme has been set
 * explicitly, whether by the pre-paint script or by the user's own choice.
 * Without JavaScript this rule is the only thing that reads the preference, so
 * a no-script page still follows the machine.
 */
@media (prefers-color-scheme: dark) {
  :root:not([data-theme='wsu']):not([data-theme='wsu-dark']):not(.light) {
${darkSemantic.map((p) => '  ' + decl(p)).join('\n')}
  }
}
`

// Light and dark deliberately share CSS variable names: that is how the theme
// swap works. In flat SCSS/JS maps they would silently overwrite each other, so
// the two themes are kept in separate namespaces there.
const key = (p) => cssName(p).replace('--wsu-', '')
const scssVar = (p) =>
  `$wsu-${p.startsWith('semantic.dark.') ? 'dark-' + key(p) : key(p)}: ${cssValue(flat[p])};`

const scss = `${banner}

${[...primitives, ...nonColor, ...lightSemantic, ...darkSemantic].map(scssVar).join('\n')}
`

const mapOf = (list) => Object.fromEntries(list.map((p) => [key(p), flat[p].resolved]))

const js = `${banner}

/** Primitives, dimensions, type and the light theme: the default surface. */
export const tokens = ${JSON.stringify({ ...mapOf(primitives), ...mapOf(nonColor), ...mapOf(lightSemantic) }, null, 2)}

/** Semantic colours per theme. Same keys, different values. */
export const themes = ${JSON.stringify({ light: mapOf(lightSemantic), dark: mapOf(darkSemantic) }, null, 2)}

/**
 * Contrast requirements declared by the tokens themselves. Consumed by the
 * token test suite and re-exported so downstream packages can assert against
 * the same source of truth rather than restating the numbers.
 */
export const contrastPairs = ${JSON.stringify(contrastPairs, null, 2)}

export default tokens
`

const dts = `${banner}

export type TokenValue = string | number | string[]
export declare const tokens: Record<string, TokenValue>
export declare const themes: { light: Record<string, TokenValue>; dark: Record<string, TokenValue> }
export declare const contrastPairs: Array<{
  foreground: string
  background: string
  min: number
  note: string | null
  theme: 'light' | 'dark'
}>
export default tokens
`

const manifest = {
  $generated: 'packages/tokens/build.mjs',
  tokens: Object.fromEntries(
    paths.map((p) => [
      p,
      { value: flat[p].resolved, type: flat[p].type, css: cssName(p), reference: flat[p].value },
    ]),
  ),
  contrastPairs,
}

// Guard against silent collisions in cssName() BEFORE anything is written:
// a collision means one token is quietly overwriting another.
const names = new Map()
for (const p of paths) {
  const themeless = p.replace(/^semantic\.(light|dark)\./, 'semantic.')
  const n = cssName(p)
  const previous = names.get(n)
  if (previous && previous !== themeless) {
    throw new Error(`CSS variable collision: ${n} is emitted by both ${previous} and ${themeless}`)
  }
  names.set(n, themeless)
}

mkdirSync(DIST, { recursive: true })
writeFileSync(join(DIST, 'tokens.css'), css)
writeFileSync(join(DIST, 'tokens.scss'), scss)
writeFileSync(join(DIST, 'tokens.mjs'), js)
writeFileSync(join(DIST, 'tokens.d.ts'), dts)
writeFileSync(join(DIST, 'tokens.json'), JSON.stringify(manifest, null, 2))

console.log(
  `tokens: ${paths.length} tokens -> dist/ (${primitives.length} primitive, ` +
    `${lightSemantic.length} light, ${darkSemantic.length} dark, ${nonColor.length} non-colour); ` +
    `${contrastPairs.length} contrast pairs declared`,
)
