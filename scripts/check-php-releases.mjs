/**
 * Does the published PHP still match the releases it claims?
 *
 * /v2/wayne-ui.php floats with the latest 2.x, the way the stylesheet does,
 * and /v2/releases/<version>/wayne-ui.php is a promise: those bytes are the
 * ones tag v<version> published, and an application that pinned them expects
 * them to stay.
 *
 * This checks the committed artefact, which is what the CDN serves. The
 * floating copy must equal the file in the tree, the current release folder
 * must equal it too, and every published folder must still equal its tag. The
 * one folder allowed to have no tag is the release being prepared, whose commit
 * is what the tag will name (isPending in php-releases.mjs).
 * A folder that was published in the last commit and is gone now fails as
 * well: the baseline is HEAD, the same self-maintaining bargain
 * check-v2-promise.mjs makes for the stylesheet.
 *
 *   node scripts/check-php-releases.mjs
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { currentBytes, currentVersion, isPending, normalizeEol, tagBytes } from './php-releases.mjs'

const DIR = 'apps/site/citadel/public/v2'
const RELEASES = `${DIR}/releases`

let failed = false
const fail = (message) => {
  console.error(message)
  failed = true
}

const version = currentVersion()
const bytes = currentBytes()

/** The floating copy: same bytes as the file in the tree, or the CDN lies. */
try {
  if (!normalizeEol(readFileSync(`${DIR}/wayne-ui.php`)).equals(bytes)) {
    fail(`php: ${DIR}/wayne-ui.php no longer equals php/standalone/wayne-ui.php.\n` +
      'The floating copy must track the file; rebuild the artefact.')
  }
} catch {
  fail(`php: ${DIR}/wayne-ui.php is missing from the committed artefact.\n` +
    'Rebuild the artefact so the raw-PHP path has its file.')
}

/** The current release must be published under its own number. */
try {
  if (!normalizeEol(readFileSync(`${RELEASES}/${version}/wayne-ui.php`)).equals(bytes)) {
    fail(`php: ${RELEASES}/${version}/wayne-ui.php no longer equals php/standalone/wayne-ui.php.`)
  }
} catch {
  fail(`php: ${RELEASES}/${version}/wayne-ui.php is missing from the committed artefact.\n` +
    `Run node scripts/backfill-php-releases.mjs and rebuild, or fix the WSU_WAYNE_UI constant.`)
}

/** Every published folder must still be the bytes its tag promised. */
let published = 0
let pending = null
if (existsSync(RELEASES)) {
  for (const name of readdirSync(RELEASES, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort()) {
    const file = `${RELEASES}/${name}/wayne-ui.php`
    if (!existsSync(file)) {
      fail(`php: ${RELEASES}/${name} has no wayne-ui.php in it.`)
      continue
    }
    if (isPending(name, readFileSync(file))) {
      pending = name
      continue
    }
    const tagged = tagBytes(name)
    if (tagged === null) {
      fail(`php: ${RELEASES}/${name} is published but tag v${name} does not exist (or has no php/standalone/wayne-ui.php).`)
      continue
    }
    if (!normalizeEol(tagged).equals(normalizeEol(readFileSync(file)))) {
      fail(`php: ${RELEASES}/${name} no longer matches tag v${name}. A published release never changes.`)
      continue
    }
    published += 1
  }
}

/** A release published in the last commit must not have gone missing. */
try {
  const head = execFileSync('git', ['ls-tree', '--name-only', `HEAD:${RELEASES}`], {
    encoding: 'utf8',
  })
    .trimEnd()
    .split('\n')
    .filter(Boolean)
  const onDisk = existsSync(RELEASES)
    ? readdirSync(RELEASES, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)
    : []
  for (const name of head) {
    if (!onDisk.includes(name)) {
      fail(`php: ${RELEASES}/${name} was published and is now gone. Earlier releases stay published.`)
    }
  }
} catch {
  // No releases in HEAD yet: nothing to hold to.
}

if (failed) {
  process.exit(1)
}

console.log(
  pending
    ? `php: the committed artefact carries release ${pending}, not tagged yet, plus ` +
        `${published} earlier release(s), all matching their tags`
    : `php: the committed artefact publishes release ${version} plus ` +
        `${published - 1} earlier release(s), all matching their tags`,
)
