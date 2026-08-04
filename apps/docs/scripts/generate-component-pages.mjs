#!/usr/bin/env node
/**
 * One markdown page per component, from .vitepress/data/components.mjs.
 *
 * Generated rather than hand-written so a component cannot exist in the sidebar
 * and not on the site, or the reverse. The page is a shell: the title, the
 * description and the component that renders the body. Everything else comes
 * from the data module, which is also what the contract check reads.
 *
 * The files are git-ignored. Editing one is editing something that gets
 * overwritten on the next build, so the header says so.
 */
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { components } from '../.vitepress/data/components.mjs'

const DOCS = dirname(dirname(fileURLToPath(import.meta.url)))
const OUT = join(DOCS, 'components')

mkdirSync(OUT, { recursive: true })

// A component removed from the data module has to lose its page, or the site
// keeps serving documentation for something that no longer exists.
const keep = new Set(['index.md', ...components.map((c) => `${c.slug}.md`)])
for (const file of readdirSync(OUT)) {
  if (file.endsWith('.md') && !keep.has(file)) rmSync(join(OUT, file))
}

/** YAML-safe double-quoted scalar. */
const quote = (value) => `"${String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`

for (const component of components) {
  const page = `---
title: ${quote(component.title)}
description: ${quote(component.summary)}
outline: [2, 3]
---

<!--
  GENERATED. Do not edit.
  Source: .vitepress/data/components.mjs
  Regenerate: pnpm --filter @waynestate/wayne-ui-docs assets
-->

# ${component.title}

<ComponentDoc slug="${component.slug}" />
`

  writeFileSync(join(OUT, `${component.slug}.md`), page)
}

console.log(`docs: ${components.length} component pages generated`)
