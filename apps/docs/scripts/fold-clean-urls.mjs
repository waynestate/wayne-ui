#!/usr/bin/env node
/**
 * Turn every rendered page into a directory index.
 *
 *   guide/static-html.html  ->  guide/static-html/index.html
 *
 * Why this exists rather than a RewriteRule.
 *
 * VitePress with `cleanUrls: true` links to /docs/guide/static-html and writes
 * guide/static-html.html. Something has to bridge the two, and the usual answer
 * is a rewrite that tries $1.html. That answer costs an Apache module.
 *
 * This project has already paid for a silent module dependency once. Citadel's
 * image never enabled mod_headers, every header directive in the deployed
 * .htaccess sits inside <IfModule mod_headers.c>, and <IfModule> skips its
 * contents rather than erroring, so the site served for years with no CSP and
 * no cache headers while reporting itself completely healthy. See
 * CITADEL-HANDOFF.md. A rewrite would be the same shape of bet: guarded, it
 * 404s the whole documentation silently; unguarded, it 500s the whole site.
 *
 * Folding needs no module. `DirectoryIndex index.html` comes from mod_dir,
 * which is part of Debian's default apache2 install and which the showcase
 * site's own pages have depended on since the day it deployed, so it is not a
 * new bet. The URLs are exactly the ones cleanUrls intends, and the
 * documentation and the showcase end up using one convention rather than two.
 *
 * What is deliberately not folded:
 *
 *   index.html      already a directory index. Folding it would bury the page
 *                   one level deeper on every run.
 *   404.html        served by path, not navigated to. Apache's ErrorDocument
 *                   and every static host want a file there.
 *   public/         v2/, r/ and brand/ are payload, not pages. v2/ in
 *                   particular holds official-header.html and
 *                   official-footer.html, which other applications fetch by
 *                   exact URL, and moving either would break them.
 *
 * Rather than guess which HTML files are pages, this reads the source markdown
 * and folds exactly what VitePress rendered from it. A file nothing authored
 * cannot be touched by accident.
 */
import { mkdirSync, readdirSync, renameSync, rmdirSync, statSync } from 'node:fs'
import { existsSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const DOCS = dirname(dirname(fileURLToPath(import.meta.url)))
const DIST = join(DOCS, '.vitepress', 'dist')

if (!existsSync(DIST)) {
  throw new Error('No build to fold. Run `vitepress build` first.')
}

/** Everything VitePress treats as a page: markdown outside its own directories. */
const SKIP = new Set(['node_modules', '.vitepress', 'public', 'dist', 'test-results'])

function pages(dir = DOCS, found = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || SKIP.has(entry.name)) continue
    const path = join(dir, entry.name)
    if (entry.isDirectory()) pages(path, found)
    else if (entry.name.endsWith('.md')) found.push(relative(DOCS, path))
  }
  return found
}

let folded = 0
const missing = []

for (const page of pages()) {
  // index.md is already a directory index, and so is anything VitePress
  // rendered to index.html.
  const html = page.replace(/\.md$/, '.html')
  if (html.split(sep).pop() === 'index.html') continue

  const from = join(DIST, html)
  if (!existsSync(from)) {
    missing.push(html)
    continue
  }

  const to = join(DIST, html.replace(/\.html$/, ''), 'index.html')
  mkdirSync(dirname(to), { recursive: true })
  renameSync(from, to)
  folded += 1
}

if (missing.length) {
  throw new Error(
    `Rendered output is missing for ${missing.length} page(s): ${missing.join(', ')}.\n` +
      'The build did not produce what the source says it should, so folding would ' +
      'hide the gap rather than report it.',
  )
}

/**
 * A page whose directory now holds nothing but the index it was folded into is
 * fine. A directory left completely empty by the move is not, and would show up
 * as a 403 rather than a 404 under `Options -Indexes`, so it is removed.
 */
function prune(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) prune(join(dir, entry.name))
  }
  if (dir !== DIST && readdirSync(dir).length === 0) rmdirSync(dir)
}
prune(DIST)

/**
 * The assertion that makes this worth running.
 *
 * Nothing in CI will catch a build that stopped folding, because this instance
 * has no runners. So the script proves its own result: a known deep page has to
 * be reachable as a directory index, and the flat file it was folded out of has
 * to be gone. Both, because either one alone passes while the other is wrong.
 */
const witness = join(DIST, 'guide', 'static-html')
if (!existsSync(join(witness, 'index.html')) || existsSync(`${witness}.html`)) {
  throw new Error(
    'guide/static-html did not fold into a directory index. /docs/guide/static-html ' +
      'would need mod_rewrite to resolve, which is exactly what this script exists to avoid.',
  )
}

// A page rendered but never linked is still a page, so the count is the check
// somebody reads. It should move when a guide is added and not otherwise.
console.log(`docs: folded ${folded} pages into directory indexes (${statSync(witness).isDirectory() ? 'guide/static-html/index.html' : '?'})`)
