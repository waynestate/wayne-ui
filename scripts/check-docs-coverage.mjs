#!/usr/bin/env node
/**
 * Fail the build when something shipped without being documented.
 *
 * WHY THIS EXISTS. Every release so far has added public API that the
 * documentation did not mention, and no gate noticed, because every gate we had
 * asks whether the documentation is internally consistent rather than whether it
 * is complete. `components.data.mjs` already refuses a preview that names a
 * class nothing defines, and the gallery coverage test already refuses a
 * component with no page. Neither can see a prop that exists and is undescribed.
 *
 * Measured on 2.0.5, the release this was written for: `wsu_masthead()` and
 * `wsu_university_footer()` gained a `variant` option, and the raw-PHP guide's
 * own reference table went on saying they were "the official chrome, public
 * template only" and printed a signature taking no arguments. Both statements
 * were false the moment the option landed, and the table had been wrong for
 * hours before anybody read it.
 *
 * WHAT IT CHECKS.
 *
 *   1. Every prop a Vue component declares appears in that component's
 *      documented prop table.
 *   2. Every prop a Blade component declares in `@props` appears in its
 *      documented Blade table.
 *   3. Every function the raw-PHP guide's reference table names exists, and its
 *      documented signature matches the real one parameter for parameter.
 *
 * Check 2 was added after a verification pass found `autofocus` documented for
 * Vue and missing from Blade, on a component whose Blade side accepts it and
 * whose behavior changed in the release being verified. The first version of
 * this file said Blade could not be checked, "because a Blade component's
 * surface is `$attributes` plus whatever the template reads, and there is no
 * honest way to enumerate that statically". That is true of the general case
 * and was the wrong conclusion: 48 of the 52 Blade components declare `@props`
 * explicitly, which is exactly the enumerable part, and skipping all of them
 * because four are not enumerable left the checkable ones unchecked.
 *
 * WHAT IT DELIBERATELY DOES NOT CHECK, so nobody mistakes a pass for more than
 * it is. It cannot tell whether a description is accurate, only whether one is
 * present: a prop documented as doing the opposite of what it does passes here
 * and is caught by somebody operating it. It does not see attributes a Blade
 * template reads off `$attributes` without declaring, which is the residue of
 * the general case above. It does not check the standalone file's other 50-odd
 * functions, because there is no marker separating public helpers from internal
 * ones, and inventing a convention here would be guessing at intent.
 *
 *   node scripts/check-docs-coverage.mjs
 */
import { readFileSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const VUE_DIR = join(ROOT, 'packages', 'vue', 'src', 'components')
const GUIDE = join(ROOT, 'apps', 'docs', 'guide', 'raw-php.md')
const STANDALONE = join(ROOT, 'php', 'standalone', 'wayne-ui.php')

const { components } = await import(
  join(ROOT, 'apps', 'docs', '.vitepress', 'data', 'components.mjs')
)

const problems = []

/* ------------------------------------------------------------- Vue props */

/**
 * Prop names from a `defineProps({ ... })` object literal.
 *
 * Read with a brace-depth scan rather than a regex over the whole call, because
 * a prop's own value contains braces (`{ type: String, default: '' }`) and a
 * default or validator can be a function body with more.
 *
 * The name is taken at the colon, while the depth is still one, rather than at
 * the end of the line. The first version did the latter and silently missed
 * every prop whose value opened a brace it did not close on the same line:
 *
 *   label: {
 *     type: String,
 *     validator(value, props) { ... },
 *   },
 *
 * By the newline that scan was three braces deep, so the line never matched and
 * `Button.label` was invisible to a gate whose entire purpose is finding
 * invisible props. It reported a clean 24 while the real number was higher, and
 * it was found by a person reading the source, not by the gate. A checker that
 * under-reports is worse than none, because the zero is believed.
 *
 * Comments are stripped first, so a `Usage:` inside a doc block cannot be read
 * as a key.
 */
const declaredProps = (source) => {
  const start = source.indexOf('defineProps({')
  if (start === -1) return null

  /**
   * A line comment is only stripped when `//` opens the line. Stripping it
   * anywhere ate the rest of any line containing a URL, and a default like
   * `href: 'https://wayne.edu/'` takes its own closing brace with it, so the
   * depth count never recovers and every prop after it disappears.
   *
   * Measured when that happened: the scan went from 179 props to 163 while
   * gaining the three it was fixed to find, so it lost nineteen and reported a
   * clean pass. Comparing the counts before and after is the only reason it was
   * caught, which is the argument for doing that on any change to a checker.
   */
  const body = source
    .slice(source.indexOf('{', start))
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^[ \t]*\/\/[^\n]*/gm, '')

  const names = []
  let depth = 0
  let token = ''

  for (const char of body) {
    if (char === '{') {
      depth += 1
      token = ''
      continue
    }

    if (char === '}') {
      depth -= 1
      token = ''
      if (depth === 0) break
      continue
    }

    if (char === ':' && depth === 1) {
      const key = token.match(/^\s*([A-Za-z_$][\w$]*)\s*$/)
      if (key) names.push(key[1])
      token = ''
      continue
    }

    if (char === ',' || char === '\n') {
      token = ''
      continue
    }

    token += char
  }

  return names
}

/** Documented names, splitting the `title / titleLevel` shorthand the tables use. */
const documentedProps = (rows) =>
  new Set(
    (rows ?? []).flatMap(([name]) =>
      String(name)
        .split('/')
        .map((part) => part.trim().replace(/^:/, ''))
        .filter(Boolean),
    ),
  )

const sfcs = new Map(
  readdirSync(VUE_DIR)
    .filter((file) => file.endsWith('.vue'))
    .map((file) => [file.replace(/\.vue$/, ''), readFileSync(join(VUE_DIR, file), 'utf8')]),
)

for (const component of components) {
  const source = sfcs.get(component.name)
  if (!source) continue

  const declared = declaredProps(source)
  if (!declared || declared.length === 0) continue

  const documented = documentedProps(component.props?.vue)
  const missing = declared.filter((name) => !documented.has(name))

  if (missing.length) {
    problems.push(
      `${component.name} declares ${missing.length} prop(s) the docs do not list: ` +
        `${missing.join(', ')}\n    add them to props.vue for slug "${component.slug}" ` +
        `in apps/docs/.vitepress/data/components.mjs`,
    )
  }
}

/* ----------------------------------------------------------- Blade props */

/**
 * Blade component files, keyed by the tag a docs entry would name. A component
 * at `form/error-summary.blade.php` is `<x-wsu::form.error-summary>`, so the
 * lookup has to try the nested path as well as the bare filename.
 */
const bladeFiles = new Map()
const walkBlade = (dir, prefix = '') => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      walkBlade(join(dir, entry.name), `${prefix}${entry.name}/`)
      continue
    }
    if (!entry.name.endsWith('.blade.php')) continue

    const slug = entry.name.replace(/\.blade\.php$/, '')
    bladeFiles.set(`${prefix}${slug}`, readFileSync(join(dir, entry.name), 'utf8'))
  }
}
walkBlade(join(ROOT, 'php', 'resources', 'views', 'components'))

/** Prop names from `@props([ 'name' => default, ... ])`. */
const bladeProps = (source) => {
  const block = source.match(/@props\(\[([\s\S]*?)\]\)/)
  if (!block) return null

  return [...block[1].matchAll(/^\s*'([^']+)'\s*=>/gm)].map(([, name]) => name)
}

/**
 * Docs entries whose Blade component this could not find, reported rather than
 * skipped.
 *
 * A checker that quietly passes over what it cannot match reports "everything
 * passed" when it means "everything I looked at passed", and those are
 * different sentences. `radio-group` is the case that proved it: the docs slug
 * is `radio-group`, the Blade file is `form/radio.blade.php`, so the name guess
 * below missed it and the component was never checked at all. A verification
 * pass found the undocumented prop by hand while this printed a clean line.
 */
const unmatchedBlade = []

for (const component of components) {
  const candidates = [
    component.slug,
    `form/${component.slug}`,
    `${component.slug}s`,
    `form/${component.slug.replace(/-group$/, '')}`,
    component.slug.replace(/-/g, ''),
  ]
  const key = candidates.find((name) => bladeFiles.has(name))
  if (!key) {
    unmatchedBlade.push(component.slug)
    continue
  }

  const declared = bladeProps(bladeFiles.get(key))
  if (!declared || declared.length === 0) continue

  const documented = documentedProps(component.props?.blade)
  const missing = declared.filter((name) => !documented.has(name))

  if (missing.length) {
    problems.push(
      `the Blade ${key} component declares ${missing.length} prop(s) the docs do ` +
        `not list: ${missing.join(', ')}\n    add them to props.blade for slug ` +
        `"${component.slug}" in apps/docs/.vitepress/data/components.mjs`,
    )
  }
}

/* --------------------------------------------- raw PHP reference signatures */

/** `wsu_name(params)` occurrences inside the guide's reference tables. */
const documentedFunctions = new Map()
for (const line of readFileSync(GUIDE, 'utf8').split('\n')) {
  if (!line.startsWith('| `wsu_')) continue

  for (const [, name, params] of line.matchAll(/`(wsu_[a-z_]+)\(([^)]*)\)`/g)) {
    documentedFunctions.set(name, params.trim())
  }
}

/** The real declarations, which are indented inside a function_exists guard. */
const real = new Map()
for (const [, name, params] of readFileSync(STANDALONE, 'utf8').matchAll(
  /^\s*function (wsu_[a-z_]+)\(([^)]*)\)/gm,
)) {
  real.set(name, params.trim())
}

/**
 * Parameter names alone, ignoring types and defaults.
 *
 * A reference table that writes `wsu_app_bar(array $opts)` where the source says
 * `array $opts = []` is not wrong, it is a table. Flagging that would have
 * raised twelve entries on the first run for a convention nobody should change,
 * and a gate that cries wolf gets muted, which costs more than it catches.
 *
 * What it still catches is a parameter the reader cannot discover:
 * `wsu_skip_link()` documented as taking nothing while really taking `$target`
 * and `$label` is a reader who has no way to learn they exist.
 */
const shape = (params) =>
  params
    .split(',')
    .map((param) => (param.match(/\$[\w]+/) ?? [param.trim()])[0])
    .filter(Boolean)
    .join(', ')

for (const [name, documented] of documentedFunctions) {
  if (!real.has(name)) {
    problems.push(
      `the raw-PHP guide documents ${name}(), which does not exist in ` +
        `php/standalone/wayne-ui.php`,
    )
    continue
  }

  if (shape(documented) !== shape(real.get(name))) {
    problems.push(
      `${name}() is documented as taking (${documented}) and really takes ` +
        `(${real.get(name)})\n    fix the reference table in apps/docs/guide/raw-php.md`,
    )
  }
}

/* ----------------------------------------------------------------- report */

if (problems.length) {
  console.error(`docs: ${problems.length} undocumented or misdocumented thing(s).\n`)
  for (const problem of problems) console.error(`  ${problem}\n`)
  console.error('Nothing here is a judgement about wording. Each one is a name that')
  console.error('exists in the code and not in the documentation, or a signature that')
  console.error('disagrees. Write the entry, then run this again.')
  process.exit(1)
}

console.log(
  `docs: every declared prop is documented across ${sfcs.size} Vue and ` +
    `${bladeFiles.size} Blade components, and ${documentedFunctions.size} documented ` +
    `PHP signatures match the source`,
)

/**
 * Printed on a pass, not only on a failure, because the number that matters is
 * what was NOT looked at. A green line above a silent skip list is how a
 * checker gets believed for more than it did.
 */
if (unmatchedBlade.length) {
  console.log(
    `docs: ${unmatchedBlade.length} documented component(s) have no Blade component ` +
      `this could match, so their Blade props are unchecked:`,
  )
  console.log(`  ${unmatchedBlade.join(', ')}`)
  console.log('  Some genuinely have no Blade side. Any that do are a gap in the')
  console.log('  name guessing above, not a pass.')
}
