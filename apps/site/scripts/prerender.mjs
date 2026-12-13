#!/usr/bin/env node
/**
 * Prerender the front page and the overview into the built HTML.
 *
 * Runs after `vite build` and before the docs are packed. It builds
 * src/entries/prerender.js in Vite's SSR mode into a temporary folder, renders each page to a
 * string, and replaces the empty `<div id="app"></div>` in dist/ with it. The client bundle is
 * untouched: it mounts a fresh app over the markup, so a script that never loads leaves the real
 * page behind and a script that does load replaces it with the same thing.
 *
 * Why: the agent-ready kit (ADR-0019), readers without JavaScript and crawlers read static HTML,
 * and these two pages were an empty mount point. The other pages stay client-rendered.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'vite'
import vue from '@vitejs/plugin-vue'

const APP = join(dirname(fileURLToPath(import.meta.url)), '..')
const DIST = join(APP, 'dist')
const PAGES = [
  { name: 'home', file: 'index.html' },
  { name: 'overview', file: 'overview/index.html' },
]

if (!existsSync(join(DIST, 'index.html'))) {
  throw new Error('Run `vite build` first: apps/site/dist/index.html is missing.')
}

// Inside the app, not the system temp folder: the bundle imports `vue`, and Node resolves it from here.
const out = join(APP, 'node_modules', '.cache', 'prerender')
mkdirSync(out, { recursive: true })
try {
  await build({
    root: APP,
    configFile: false,
    logLevel: 'warn',
    plugins: [vue()],
    resolve: { alias: { '@': join(APP, 'src') } },
    build: {
      ssr: join(APP, 'src/entries/prerender.js'),
      outDir: out,
      emptyOutDir: true,
      rollupOptions: { output: { entryFileNames: 'prerender.mjs' } },
    },
    ssr: { noExternal: [/^@waynestate\//] },
  })

  const { render } = await import(pathToFileURL(join(out, 'prerender.mjs')).href)
  const MOUNT = '<div id="app"></div>'

  for (const page of PAGES) {
    const path = join(DIST, page.file)
    const html = readFileSync(path, 'utf8')
    if (!html.includes(MOUNT)) throw new Error(`${page.file}: no empty ${MOUNT} to prerender into.`)
    const markup = await render(page.name)
    writeFileSync(path, html.replace(MOUNT, () => `<div id="app">${markup}</div>`))
    console.log(`site: prerendered ${page.file} (${(markup.length / 1024).toFixed(1)} kB of markup)`)
  }
} finally {
  rmSync(out, { recursive: true, force: true })
}
