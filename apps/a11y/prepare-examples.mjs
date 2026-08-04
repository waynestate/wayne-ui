#!/usr/bin/env node
/**
 * Get every example app into a state the suite can serve.
 *
 * The five example apps are five different technologies on purpose, so they need
 * five different things done to them before a browser can see a page. Doing that
 * here rather than in a README means the gate cannot be skipped by someone who
 * did not know a step existed.
 *
 * Every step is idempotent and cheap when it has already been done, so this runs
 * before each of the three suites without adding meaningful time.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, copyFileSync, readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { APPS } from './src/apps.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = join(HERE, '..', '..')
const EXAMPLES = join(REPO_ROOT, 'apps', 'examples')

const run = (cmd, args, cwd) =>
  execFileSync(cmd, args, { cwd, stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8' })

const step = (message) => process.stdout.write(`examples: ${message}\n`)

/* ------------------------------------------------------------- vue-spa */

/**
 * Built, not sourced. The dist/ directory is what a browser can load, and the
 * shell in the repository is an empty <div id="app"> until Vite has run.
 */
step('building the Vue SPA')
run('pnpm', ['--filter', '@waynestate/wayne-ui-example-vue-spa', 'build'], REPO_ROOT)

/* --------------------------------------------------- the Laravel apps */

/**
 * A Laravel application needs its dependencies, an environment file and an
 * application key before it will answer a request, and it needs WayneUI's
 * assets published into public/ before that answer is styled. None of the four
 * is committed, and all four are one-time.
 */
for (const id of ['laravel-blade', 'laravel-inertia']) {
  const app = join(EXAMPLES, id)
  if (!existsSync(app)) continue

  if (!existsSync(join(app, 'vendor', 'autoload.php'))) {
    step(`installing ${id} dependencies`)
    run('composer', ['install', '--no-interaction', '--prefer-dist', '--quiet'], app)
  }

  if (!existsSync(join(app, '.env')) && existsSync(join(app, '.env.example'))) {
    step(`creating ${id} .env`)
    copyFileSync(join(app, '.env.example'), join(app, '.env'))
  }

  // An empty APP_KEY makes Laravel throw on the first encrypted cookie, which
  // arrives as a 500 on the first page rather than as a missing-key message.
  const envPath = join(app, '.env')
  if (existsSync(envPath) && !/^APP_KEY=.+$/m.test(readFileSync(envPath, 'utf8'))) {
    step(`generating the ${id} application key`)
    run('php', ['artisan', 'key:generate', '--no-interaction'], app)
  }

  /**
   * The stylesheet, the runtime, the sprite and the marks, published out of the
   * package into public/vendor/wayne-ui, which is where the layout links them
   * from. `--force` on every run, because these are a copy of the built package
   * and vendor:publish leaves an existing copy alone: without it the suite would
   * measure whatever stylesheet happened to be published first, and an unstyled
   * page has no contrast problems and nothing overflowing.
   *
   * The force is scoped to the assets tag rather than passed to the install
   * command, and that distinction is load bearing. `wayne-ui:install --force`
   * republishes every tag it knows about, including `wayne-ui-config`, which
   * overwrites the example application's own `config/wayne-ui.php` with the
   * package's default. That default has an empty `nav` and an empty
   * `sidebar.items`, so the run silently stripped the navigation out of the
   * application it was about to test: no sidebar, therefore no drawer, therefore
   * eleven failures in the axe, overlay, reflow and target size gates, on a page
   * that was fine before the harness touched it. The suite broke the thing it
   * was measuring, and it did it on every run, so the damage looked permanent.
   *
   * Only the assets are a copy of the package. The configuration belongs to the
   * application and is never ours to replace.
   */
  step(`publishing WayneUI into ${id}`)
  run('php', ['artisan', 'wayne-ui:install', '--no-interaction'], app)

  step(`refreshing the published assets in ${id}`)
  run('php', ['artisan', 'vendor:publish', '--tag=wayne-ui-assets', '--force', '--no-interaction'], app)

  /**
   * Inertia renders through Vue, so its front end is a Vite build rather than a
   * Blade template. Without it the server returns a page whose only content is
   * the Inertia root div, and every accessibility assertion would pass against
   * an empty document.
   */
  const pkg = join(app, 'package.json')
  if (existsSync(pkg)) {
    // pnpm rather than npm: the example is a workspace member and depends on
    // @waynestate/wayne-ui-css with the `workspace:` protocol, which npm cannot
    // resolve at all.
    const name = JSON.parse(readFileSync(pkg, 'utf8')).name
    step(`building the ${id} front end`)
    run('pnpm', ['--filter', name, 'build'], REPO_ROOT)
  }
}

/* --------------------------------------------------------------- check */

// A missing root here means the suite would fail on a connection error rather
// than on anything it is meant to measure, so say so plainly instead.
const missing = APPS.filter((app) => !existsSync(app.root))
if (missing.length) {
  process.stderr.write(
    `\nThese example apps cannot be served:\n` +
      missing.map((a) => `  ${a.id}: ${a.root} does not exist`).join('\n') +
      `\n`,
  )
  process.exit(1)
}

step(`${APPS.length} apps ready`)
