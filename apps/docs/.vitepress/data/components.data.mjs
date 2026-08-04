/**
 * Component pages: highlighting, plus the check that keeps the samples honest.
 *
 * Every `wsu-` class name in every sample, in all three languages, has to be
 * either recorded in contract/markup-contract.json or defined as a selector in
 * the built stylesheet. A sample that invents a class fails the docs build.
 *
 * That check is the whole reason the samples can be trusted. Documentation that
 * shows markup nothing renders is worse than no documentation, and there is no
 * amount of care that stops it happening eventually.
 *
 * Highlighting happens here rather than in the browser so the pages ship as
 * plain HTML and the code is readable with JavaScript switched off.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { createHighlighter } from 'shiki'

import { components, GROUPS } from './components.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..', '..', '..', '..')
const CONTRACT = join(ROOT, 'contract', 'markup-contract.json')
const STYLESHEET = join(ROOT, 'packages', 'css', 'dist', 'wayne-ui.css')

/** The three implementations, read for the class names they emit. */
const EMITTERS = [
  join(ROOT, 'packages', 'vue', 'src', 'components'),
  join(ROOT, 'php', 'resources', 'views', 'components'),
  join(ROOT, 'php', 'standalone'),
]

const LANGS = { html: 'html', blade: 'blade', vue: 'vue-html' }

/**
 * Class names out of a `class` attribute, in any of the three languages.
 *
 * Reading the attribute rather than scanning for a `wsu-` prefix anywhere in the
 * text matters: the samples are full of `<use href="…icons.svg#wsu-search">`,
 * and a loose match reports every sprite id as an undefined class.
 */
const CLASS_ATTR = /(?::|v-bind:)?class\s*=\s*"([^"]*)"/g
const SPLIT = /[\s`'"{}$()?:+,[\]]+/

function classesIn(source) {
  const found = new Set()
  for (const match of source.matchAll(CLASS_ATTR)) {
    for (const name of match[1].split(SPLIT)) {
      if (name.startsWith('wsu-')) found.add(name)
    }
  }
  return found
}

function walk(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) walk(full, files)
    else if (/\.(vue|php)$/.test(entry)) files.push(full)
  }
  return files
}

export default {
  watch: [
    CONTRACT,
    STYLESHEET,
    join(HERE, 'components.mjs'),
    ...EMITTERS.map((dir) => join(dir, '**/*.{vue,php}')),
  ],

  async load() {
    const contract = JSON.parse(readFileSync(CONTRACT, 'utf8'))
    const stylesheet = readFileSync(STYLESHEET, 'utf8')

    /* ------------------------------------------------- what actually exists */

    const fromContract = new Set(
      Object.values(contract.templates).flatMap((template) => template.classes),
    )
    const fromStylesheet = new Set(
      [...stylesheet.matchAll(/\.(wsu-[a-z0-9_-]+)/g)].map((match) => match[1]),
    )

    // Some class names are structural and carry no rule of their own, such as
    // the `.wsu-tabs` wrapper. They are still real markup, so the third source
    // of truth is what the components actually emit.
    const fromEmitters = new Set()
    for (const dir of EMITTERS) {
      for (const file of walk(dir)) {
        for (const name of classesIn(readFileSync(file, 'utf8'))) fromEmitters.add(name)
      }
    }

    // Attribute hooks the runtime reads. Same argument as the classes: a sample
    // that names a data attribute nothing listens for is a sample that does not
    // work, and it is a five minute debugging session for whoever copies it.
    const knownAttributes = new Set(
      Object.values(contract.templates).flatMap((template) => template.dataAttributes),
    )

    /* -------------------------------------------------------------- checking */

    const problems = []

    for (const component of components) {
      const sources = [
        ['preview', component.preview],
        ...Object.entries(component.code).map(([lang, code]) => [`code.${lang}`, code]),
      ]

      for (const [where, source] of sources) {
        for (const name of classesIn(source)) {
          if (fromContract.has(name) || fromStylesheet.has(name) || fromEmitters.has(name)) continue
          problems.push(
            `${component.slug} (${where}): nothing defines the class "${name}". It is not in ` +
              `the markup contract, not a selector in packages/css/dist/wayne-ui.css, and not ` +
              `emitted by any Vue, Blade or standalone PHP component.`,
          )
        }

        for (const name of new Set(source.match(/\bdata-wsu-[a-z-]+/g) ?? [])) {
          // Attributes the docs use for illustration but the shipped runtime
          // does not read yet are listed here deliberately, so adding one is a
          // decision rather than a typo that slipped through.
          if (knownAttributes.has(name) || name === 'data-wsu-dialog-close') continue
          problems.push(
            `${component.slug} (${where}): attribute "${name}" is not recorded in the markup contract.`,
          )
        }
      }

      if (component.contract) {
        const known = Object.values(contract.templates).some(
          (template) => component.contract in template.components,
        )
        if (!known) {
          problems.push(
            `${component.slug}: contract key "${component.contract}" is not in ` +
              `contract/markup-contract.json.`,
          )
        }
      }
    }

    if (problems.length) {
      throw new Error(
        `The component samples reference markup that does not exist:\n  ` +
          problems.join('\n  ') +
          `\n\nEither fix the sample in apps/docs/.vitepress/data/components.mjs, or, if ` +
          `the templates changed on purpose, regenerate the contract with ` +
          `\`node scripts/extract-contract.mjs\` and give every consumer path the same change.`,
      )
    }

    /* --------------------------------------------------------- highlighting */

    const highlighter = await createHighlighter({
      themes: ['github-light-high-contrast', 'github-dark-high-contrast'],
      langs: ['html', 'blade', 'vue-html', 'javascript'],
    })

    const highlight = (code, lang) =>
      highlighter.codeToHtml(code, {
        lang: LANGS[lang] ?? 'html',
        themes: { light: 'github-light-high-contrast', dark: 'github-dark-high-contrast' },
        defaultColor: false,
        // Read back by custom.css, which flips the two on the dark class.
        cssVariablePrefix: '--wsu-shiki-',
      })

    const pages = components.map((component) => {
      // The contract records which tags and ARIA attributes the two static
      // templates actually use for this component. Showing it means the page
      // cannot claim an attribute the templates do not carry.
      const recorded = component.contract
        ? Object.entries(contract.templates)
            .filter(([, template]) => component.contract in template.components)
            .map(([name, template]) => ({
              template: name,
              source: template.source,
              ...template.components[component.contract],
            }))
        : []

      return {
        ...component,
        recorded,
        highlighted: Object.fromEntries(
          Object.entries(component.code).map(([lang, code]) => [lang, highlight(code, lang)]),
        ),
      }
    })

    highlighter.dispose()

    return {
      groups: GROUPS.map((group) => ({
        ...group,
        items: pages
          .filter((page) => page.group === group.id)
          .map(({ slug, title, summary }) => ({ slug, title, summary })),
      })).filter((group) => group.items.length > 0),
      pages,
      bySlug: Object.fromEntries(pages.map((page) => [page.slug, page])),
      decisions: contract.decisions,
      sources: Object.fromEntries(
        Object.entries(contract.templates).map(([name, t]) => [name, t.source]),
      ),
    }
  },
}
