/**
 * The showcase site, as a thing under test rather than a thing that is built.
 *
 * apps/site is built with WayneUI, so a defect in the design system is a defect
 * on this page. Until now the only job that touched it was `build:site`, which
 * proves it compiles and nothing else: no axe, no reflow, no keyboard pass. The
 * example applications and the documentation were both gated, and the one
 * surface that demonstrates the system to everyone who evaluates it was not.
 *
 * Served from `apps/site/dist`, which is what deploys. scripts/pack-citadel.mjs
 * copies that directory verbatim into `citadel/public` and adds nothing to the
 * pages, so gating dist and gating the artefact are the same measurement, and
 * dist is reachable without a documentation build.
 *
 * Themes and viewports come from src/apps.mjs rather than being restated here.
 * The showcase is held to the same matrix as the example applications, and two
 * copies of that matrix would drift.
 */
import { existsSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { REPO_ROOT, THEMES, VIEWPORTS } from './apps.mjs'

export { THEMES, VIEWPORTS }

export const SITE_SOURCE = join(REPO_ROOT, 'apps', 'site')
export const SITE_ROOT = join(SITE_SOURCE, 'dist')

/**
 * 4182, which nothing else in this repository asks for.
 *
 * The example applications hold 4173 to 4177 and the documentation gate holds
 * 4190. 4180 is what `vite preview` and apps/site/scripts/serve.mjs use, and
 * these servers are never reused, so sharing that port would turn "somebody is
 * previewing the site" into a suite that refuses to start.
 *
 * 4181 fails that same test and was tried first. The documentation's
 * development server pins itself there with strictPort, so it does not step
 * aside when the port is busy, it refuses to start. Running the documentation
 * locally is the ordinary way to work on it, and one of the two would always
 * have lost.
 */
export const SITE_PORT = Number(process.env.WSU_SHOWCASE_PORT ?? 4182)

/**
 * The five pages of the showcase, by the URL a reader visits.
 *
 * Directory URLs rather than `/components/index.html`, because that is what the
 * navigation links to and what Apache resolves through `DirectoryIndex`. A gate
 * pointed at the file name would pass on a path no visitor ever requests.
 *
 * `previews` says the page embeds live examples in frames. It is declared here
 * rather than discovered, so that a page which quietly stops rendering its
 * previews fails the frame pass instead of passing it with nothing to measure,
 * and a page that starts rendering them has to be registered before it can ship.
 */
export const SITE_PAGES = [
  { name: 'site/home', path: '/', source: 'index.html' },
  { name: 'site/overview', path: '/overview/', source: 'overview/index.html' },
  { name: 'site/components', path: '/components/', source: 'components/index.html', previews: true },
  { name: 'site/templates', path: '/templates/', source: 'templates/index.html', previews: true },
  { name: 'site/tokens', path: '/tokens/', source: 'tokens/index.html' },
  { name: 'site/accessibility', path: '/accessibility/', source: 'accessibility/index.html' },
].map((page) => ({ ...page, previews: page.previews === true, url: `http://127.0.0.1:${SITE_PORT}${page.path}` }))

/**
 * Every page the site actually authors, read off disk.
 *
 * The list above is a list, and a list goes stale silently: a sixth page added
 * to vite.config.js would build, deploy and never be measured, which is exactly
 * how the showcase came to have no gate at all. tests-showcase/harness.spec.mjs
 * compares the two and fails on any difference, so a new page has to be
 * registered before it can ship.
 *
 * dist, citadel and public are excluded because they are output and assets
 * rather than authored pages. The examples under public/ are the static
 * templates, which are gated in their own right on port 4173.
 */
const IGNORED = new Set(['node_modules', 'dist', 'citadel', 'public', 'src', 'scripts'])

export function authoredPages(root = SITE_SOURCE) {
  const found = []

  const walk = (directory) => {
    for (const entry of readdirSync(directory)) {
      if (IGNORED.has(entry) || entry.startsWith('.')) continue
      const full = join(directory, entry)
      if (statSync(full).isDirectory()) walk(full)
      else if (entry === 'index.html') found.push(relative(root, full))
    }
  }

  if (existsSync(root)) walk(root)
  return found.sort()
}
