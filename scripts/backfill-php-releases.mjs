#!/usr/bin/env node
/**
 * Backfill the published PHP releases from the tags that carry the file.
 *
 * Writes apps/site/public/v2/releases/<version>/wayne-ui.php for every tag
 * v2.* whose php/standalone/wayne-ui.php stamps WSU_WAYNE_UI equal to the
 * tag's number. The build then carries those folders through public/ into
 * dist/ and into the committed artefact, where the site serves them at
 * /v2/releases/<version>/wayne-ui.php.
 *
 * Run once when the versioned paths first ship, and rerun any time a tag
 * appears that this repository did not backfill when it was cut (a hotfix
 * tag pushed straight to the deployment branch, for instance). It is
 * idempotent: a folder whose bytes already match its tag is left alone, and
 * a folder with different bytes fails the run, because a published release
 * never changes.
 *
 * A tag whose file stamps a different number is skipped and listed, not
 * forced through: a release is the bytes a tag promised, and a file that
 * claims to be something else is not that release.
 *
 *   node scripts/backfill-php-releases.mjs
 */
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { parseVersion, publishRelease, ROOT, TAG_PATH } from './php-releases.mjs'

const OUT = join(ROOT, 'apps', 'site', 'public', 'v2', 'releases')

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }).trimEnd()
}

function hasTagFile(tag) {
  try {
    execFileSync('git', ['cat-file', '-e', `${tag}:${TAG_PATH}`])
    return true
  } catch {
    return false
  }
}

const tags = git(['tag', '--list', 'v2.*'])
  .split('\n')
  .filter(Boolean)
  .sort()

if (tags.length === 0) {
  console.error('backfill: no v2.* tags in this clone, nothing to backfill.')
  process.exit(1)
}

const wrote = []
const kept = []
const skipped = []

for (const tag of tags) {
  const version = tag.slice(1)

  if (!hasTagFile(tag)) {
    skipped.push(`${tag}: no ${TAG_PATH} in the tag`)
    continue
  }

  const bytes = execFileSync('git', ['show', `${tag}:${TAG_PATH}`], {
    maxBuffer: 16 * 1024 * 1024,
  })
  const stamped = parseVersion(bytes.toString('utf8'))

  if (stamped !== version) {
    skipped.push(`${tag}: file stamps WSU_WAYNE_UI '${stamped ?? 'nothing'}', tag says ${version}`)
    continue
  }

  const already = existsSync(join(OUT, version, 'wayne-ui.php'))
  publishRelease(OUT, version, bytes)
  ;(already ? kept : wrote).push(version)
}

console.log(`backfill: wrote ${wrote.length} release(s): ${wrote.join(', ') || 'none'}`)
console.log(`backfill: kept ${kept.length} already present: ${kept.join(', ') || 'none'}`)
for (const reason of skipped) {
  console.log(`backfill: skipped ${reason}`)
}
