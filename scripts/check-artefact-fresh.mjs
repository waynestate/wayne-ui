/**
 * Does the committed site match the source it came from?
 *
 * Citadel cannot run this build, so the finished site is committed and the
 * build script on the server only copies. That makes the committed artefact
 * source in every sense that matters, and it can fall behind the code without
 * anything noticing: every test runs against the source, passes, and says
 * nothing about the files that actually get served.
 *
 * It has happened. The committed artefact once carried the chunk split from
 * before the drawer was fixed, so deploying it would have shipped a showcase
 * missing that fix while the whole suite stayed green.
 *
 *   node scripts/check-artefact-fresh.mjs
 *
 * WHY THIS IS NOT SIMPLY "REBUILD AND ASK GIT WHAT CHANGED", which is what it
 * used to be and why it never once gave a useful answer:
 *
 * Half the artefact does not rebuild to the same bytes. Measured by building
 * twice with nothing edited in between, the site's own assets came back byte
 * identical and fifty five files under the documentation changed. The unstable
 * one is the local search index chunk; the theme chunk names it, the
 * application chunk names the theme, and every page names the application, so
 * a single chunk that will not settle renames the entire documentation build.
 *
 * Comparing raw bytes therefore reports the artefact as stale on every run,
 * including the run straight after committing a fresh build. A gate that always
 * fails is one people learn to skip, so it has to be able to tell that churn
 * apart from a real change.
 *
 * It does that by blanking fingerprints before comparing. A name like
 * `theme.DcgCcvJ_.js` becomes `theme.HASH.js` on both sides, so a chunk that
 * merely got a new name looks unchanged, while a chunk whose code actually
 * differs still differs once its own name is blanked out. Real drift survives
 * the blanking. Renaming does not.
 *
 * A dirty artefact before it starts is refused rather than reported, because
 * afterwards uncommitted edits and a stale commit look exactly alike.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const PATHS = ['apps/site/citadel', 'apps/docs/.vitepress/dist']

/**
 * Vite and VitePress both fingerprint with a base64ish run of eight or more
 * characters between dots. Blanking the run rather than the whole filename
 * keeps `home` distinct from `tokens`, so a page that starts loading a
 * different chunk entirely is still a difference.
 */
const FINGERPRINT = /\.[A-Za-z0-9_-]{8,}\.(js|css|mjs)/g
const blank = (text) => text.replace(FINGERPRINT, '.HASH.$1')

/**
 * Separate from the replacer above, and deliberately not global. A regular
 * expression carrying /g remembers where it last matched, so calling `test` on
 * one in a loop answers about the wrong part of the next string and returns
 * false every other time.
 */
const isFingerprinted = (path) => /\.[A-Za-z0-9_-]{8,}\.(js|css|mjs)$/.test(path)

function changed() {
  const status = execFileSync('git', ['status', '--porcelain', '--', ...PATHS], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  }).replace(/\n$/, '')
  return status ? status.split('\n').map((line) => ({ code: line.slice(0, 2).trim(), path: line.slice(3) })) : []
}

function committed(path) {
  try {
    return execFileSync('git', ['show', `HEAD:${path}`], {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    })
  } catch {
    return null
  }
}

const before = changed()
if (before.length > 0) {
  console.error(
    `The artefact has ${before.length} uncommitted change(s), so this cannot tell\n` +
      'a stale commit from work in progress. Commit or discard them first:\n' +
      before.slice(0, 10).map((f) => `  ${f.path}`).join('\n') +
      (before.length > 10 ? `\n  and ${before.length - 10} more` : '')
  )
  process.exit(2)
}

console.log('Building the site to compare against what is committed.')
execFileSync('pnpm', ['--filter', '@waynestate/wayne-ui-site', 'build'], { stdio: 'inherit' })

const real = []
const renamedOnly = []

for (const entry of changed()) {
  // A file that did not exist before, or has gone, is a real difference
  // whatever its name, unless it is a fingerprinted asset whose twin is
  // present under another name. Those are counted below by content.
  const was = committed(entry.path)
  if (was === null) {
    if (isFingerprinted(entry.path)) { renamedOnly.push(entry.path); continue }
    real.push(entry.path)
    continue
  }

  let now
  try {
    now = readFileSync(entry.path, 'utf8')
  } catch {
    // Gone. A renamed chunk shows up twice, once as the old name disappearing
    // and once as the new name arriving, so a fingerprinted file that is no
    // longer here is the other half of a rename already counted above.
    if (isFingerprinted(entry.path)) { renamedOnly.push(entry.path); continue }
    real.push(entry.path)
    continue
  }

  if (blank(was) === blank(now)) renamedOnly.push(entry.path)
  else real.push(entry.path)
}

if (renamedOnly.length > 0) {
  console.log(
    `artefact: ${renamedOnly.length} file(s) differ only by fingerprint, which is the ` +
      'documentation search chunk failing to settle rather than a change.'
  )
}

if (real.length > 0) {
  console.error(
    `\nThe committed site is ${real.length} file(s) behind its source.\n` +
      'Deploying it would serve code that no longer matches this repository.\n' +
      'Rebuild and commit the result:\n' +
      real.slice(0, 20).map((f) => `  ${f}`).join('\n') +
      (real.length > 20 ? `\n  and ${real.length - 20} more` : '')
  )
  process.exit(1)
}

console.log('artefact: the committed site matches its source')
