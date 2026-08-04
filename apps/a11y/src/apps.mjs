/**
 * The matrix under test.
 *
 * WayneUI has four consumer paths and three of them ship an example app. All
 * three are gated here, because "the paths render identically" is a claim about
 * the rendered page, and only a browser can check it. The markup contract proves
 * they emit the same class names and ARIA; it cannot prove the result reflows at
 * 320px or that focus is visible on it.
 *
 * Each app declares how it is served, because they genuinely differ: the static
 * templates are files, the raw-PHP path has to be executed, and the Vue SPA has
 * to be built and then served with a history fallback. A single naive file glob
 * would find apps/examples/vue-spa/index.html and test an empty <div id="app">.
 *
 * REGISTERED is checked against what is actually on disk (tests/harness.spec.mjs),
 * so an example app added without a serving strategy fails loudly instead of
 * silently dropping out of the gate.
 */
import { readdirSync, statSync, existsSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
export const REPO_ROOT = resolve(HERE, '..', '..', '..')
export const EXAMPLES_ROOT = join(REPO_ROOT, 'apps', 'examples')

const port = (offset) => Number(process.env.WSU_A11Y_PORT ?? 4173) + offset

/**
 * The apps, and what it takes to serve each one.
 *
 * Separate origins rather than one server with path prefixes. The SPA uses
 * history routing and absolute asset URLs, so it only works at the root of an
 * origin, and the PHP example needs a PHP interpreter rather than a file read.
 */
export const APPS = [
  {
    id: 'static-html',
    label: 'static HTML, no build step',
    kind: 'static',
    root: join(EXAMPLES_ROOT, 'static-html'),
    port: port(0),
    canonical: true,
    rendersWithoutScript: true,
    pages: [
      { name: 'internal', path: '/index.html' },
      { name: 'public', path: '/public-app.html' },
    ],
  },
  {
    id: 'raw-php',
    label: 'framework-free PHP helpers',
    kind: 'php',
    root: join(EXAMPLES_ROOT, 'raw-php'),
    port: port(1),
    rendersWithoutScript: true,
    pages: [
      { name: 'internal', path: '/index.php' },
      { name: 'public', path: '/public.php' },
    ],
  },
  {
    id: 'vue-spa',
    label: 'Vite and Vue 3 single-page application',
    kind: 'static',
    // Built output, not source. `pnpm --filter ...vue-spa build` produces it and
    // the a11y script runs that first.
    root: join(EXAMPLES_ROOT, 'vue-spa', 'dist'),
    spa: true,
    port: port(2),
    pages: [
      { name: 'registration', path: '/' },
      { name: 'catalog', path: '/catalog' },
    ],
  },
  {
    id: 'laravel-blade',
    label: 'Laravel with Blade components',
    /**
     * `php artisan serve`, not `php -S`.
     *
     * Handing `public/index.php` to the built-in server as a router sends it
     * every request, including the stylesheet and the runtime, and Laravel
     * answers those with its 404 page: HTTP 200 wrapped around text/html. The
     * browser then rejects the module for its MIME type and silently ignores
     * the stylesheet, and the whole application renders unstyled while every
     * request looks successful. Laravel's own serve command uses a router that
     * returns false for files that exist, which is the behaviour needed.
     */
    kind: 'laravel',
    root: join(EXAMPLES_ROOT, 'laravel-blade'),
    port: port(3),
    rendersWithoutScript: true,
    pages: [
      { name: 'registration', path: '/' },
      { name: 'catalog', path: '/catalog' },
    ],
  },
  {
    id: 'laravel-inertia',
    label: 'Laravel with Inertia and Vue',
    kind: 'laravel',
    root: join(EXAMPLES_ROOT, 'laravel-inertia'),
    port: port(4),
    pages: [
      { name: 'registration', path: '/' },
      { name: 'catalog', path: '/catalog' },
    ],
  },
]

/**
 * Example directories that exist but cannot be served yet, with a tripwire.
 *
 * This is not an exemption list, and it is currently empty. `absentWhileIncomplete`
 * names the files whose arrival means a scaffold has become an application, and
 * tests/harness.spec.mjs fails the moment any of them appears. An unfinished
 * example cannot quietly become an untested one, which is the only arrangement
 * under which a list like this stays honest.
 */
export const PENDING = []

/** Directories under apps/examples that the registry accounts for. */
export const REGISTERED = new Set([...APPS.map((a) => a.id), ...PENDING.map((p) => p.id)])

/** What is actually on disk, so the registry can be checked against reality. */
export function exampleDirectories(root = EXAMPLES_ROOT) {
  if (!existsSync(root)) return []
  return readdirSync(root).filter((entry) => statSync(join(root, entry)).isDirectory())
}

/**
 * The two templates that are the markup contract. Neither may drop out.
 *
 * scripts/extract-contract.mjs reads these same two files, so if the harness
 * ever stops covering them the contract and the accessibility gate are pointed
 * at different things.
 */
export const CANONICAL = ['static-html/internal', 'static-html/public']

/**
 * Viewports.
 *
 * 320 is the reflow width in 1.4.10, which is also 1280 at 400% zoom, the same
 * width arrived at from the other direction. 768 is exactly the drawer
 * breakpoint, because that is where a layout is most likely to be wrong. 1440 is
 * a docked sidebar on an ordinary desktop.
 */
export const VIEWPORTS = [
  { name: '320', width: 320, height: 640 },
  { name: '768', width: 768, height: 1024 },
  { name: '1440', width: 1440, height: 900 },
]

/**
 * Themes.
 *
 * Dark is chosen the way a user chooses it, by the stored preference the inline
 * head snippet reads before first paint. Setting data-theme after load would
 * skip that path entirely, and that path is the one most likely to be wrong.
 */
export const THEMES = [
  { name: 'light', storage: 'wsu', attribute: 'wsu' },
  { name: 'dark', storage: 'wsu-dark', attribute: 'wsu-dark' },
]

/** Every page in the matrix, flattened, with an absolute URL. */
export const PAGES = APPS.flatMap((app) =>
  app.pages.map((page) => ({
    app: app.id,
    name: `${app.id}/${page.name}`,
    url: `http://127.0.0.1:${app.port}${page.path}`,
    path: page.path,
    canonical: !!app.canonical,
    noScript: !!app.rendersWithoutScript,
  })),
)

/** The two canonical templates only, for gates that are about the contract. */
export const CANONICAL_PAGES = PAGES.filter((p) => CANONICAL.includes(p.name))

/**
 * The pages that still have content with JavaScript switched off.
 *
 * The static templates, the raw-PHP helpers and the Blade components all render
 * on the server or ship as files, so turning the script off leaves a whole page
 * whose colours came from the stylesheet alone. That is the only path on which
 * the prefers-color-scheme block in the token layer can be measured, because it
 * is the only thing reading the preference once the snippet cannot run.
 *
 * The Vue SPA and the Inertia app are excluded because without script they are
 * an empty root element. Asserting that an empty page has dark surfaces is the
 * kind of check that passes forever and means nothing.
 */
export const NO_SCRIPT_PAGES = PAGES.filter((p) => p.noScript)
