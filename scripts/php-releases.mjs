/**
 * The standalone PHP file, published per release under /v2/releases/.
 *
 * Raw-PHP applications install WayneUI by copying php/standalone/wayne-ui.php
 * onto their own server. For a while the only URL for it was the main branch
 * on the git host, which pinned nothing: a change on main changed every new
 * application at once, and an existing application could not say which
 * release it had.
 *
 * The file is now published beside the CDN assets, two ways:
 *
 *   /v2/wayne-ui.php                     floats with the latest 2.x, like wayne-ui.css
 *   /v2/releases/<version>/wayne-ui.php  fixed bytes, one folder per tag
 *
 * The version is read from the WSU_WAYNE_UI constant in the file itself,
 * never from a package.json, so the published path and the file agree by
 * construction. A published release never changes: these helpers refuse to
 * write different bytes over an existing release folder, and they measure an
 * existing folder against its tag rather than trusting it.
 *
 * Used by apps/site/scripts/copy-assets.mjs (the build), by
 * scripts/backfill-php-releases.mjs (the backfill of earlier tags, kept so it
 * can be rerun) and by scripts/check-php-releases.mjs (the gate).
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
export const ROOT = join(HERE, '..')
export const STANDALONE = join(ROOT, 'php', 'standalone', 'wayne-ui.php')
export const TAG_PATH = 'php/standalone/wayne-ui.php'

/**
 * Line endings, normalized to what git stores.
 *
 * A developer machine with autocrlf checks the file out with CRLF, and the
 * worktree bytes are then not the bytes a consumer would receive. Everything
 * here compares and publishes the LF form, which is the form in the tags, in
 * the committed artefact and on the wire.
 */
export function normalizeEol(buffer) {
  return Buffer.from(buffer.toString('latin1').replace(/\r\n/g, '\n'), 'latin1')
}

/** The release number the file stamps itself with, or null when absent. */
export function parseVersion(source) {
  const match = source.match(/define\(\s*'WSU_WAYNE_UI'\s*,\s*'([^']+)'\s*\)/)
  return match ? match[1] : null
}

/** The release number the working tree's file stamps itself with. */
export function currentVersion() {
  const version = parseVersion(readFileSync(STANDALONE, 'utf8'))
  if (!version) {
    throw new Error(`WSU_WAYNE_UI constant not found in ${STANDALONE}`)
  }
  return version
}

/** The working tree's file, in the line endings git stores. */
export function currentBytes() {
  return normalizeEol(readFileSync(STANDALONE))
}

/** The bytes a tag publishes for the file, or null when the tag or file is missing. */
export function tagBytes(version) {
  try {
    return execFileSync('git', ['show', `v${version}:${TAG_PATH}`], {
      stdio: ['ignore', 'pipe', 'ignore'],
      maxBuffer: 16 * 1024 * 1024,
    })
  } catch {
    return null
  }
}

/**
 * Write releases/<version>/wayne-ui.php under dir, refusing to change
 * anything already published. Fails naming the folder when the bytes differ
 * from what is already there, or from what the tag says.
 */
export function publishRelease(dir, version, bytes) {
  const target = join(dir, version, 'wayne-ui.php')
  const want = normalizeEol(bytes)
  if (existsSync(target) && !normalizeEol(readFileSync(target)).equals(want)) {
    throw new Error(
      `releases/${version} already publishes different bytes. A published release never ` +
        'changes; restore the folder or cut a new version.',
    )
  }
  const tagged = tagBytes(version)
  if (tagged !== null && !normalizeEol(tagged).equals(want)) {
    throw new Error(
      `releases/${version} would change what tag v${version} published. The file on this ` +
        'branch no longer matches the release it claims to be; fix the file or the ' +
        'WSU_WAYNE_UI constant.',
    )
  }
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, want)
}

/**
 * Is this the release being prepared right now?
 *
 * A release commit carries releases/<version>/ before its tag exists, because
 * the tag names that commit: the built site has to hold the fixed URL the
 * guides print at the moment it is tagged. So one untagged folder is allowed,
 * the one named by the WSU_WAYNE_UI constant in the tree, and only while its
 * bytes are the tree's own. Every other folder needs its tag, and this one does
 * too as soon as the constant moves on. Once the tag exists it is measured
 * against the tag like the rest.
 */
export function isPending(version, bytes) {
  return (
    tagBytes(version) === null &&
    version === currentVersion() &&
    normalizeEol(bytes).equals(currentBytes())
  )
}

/**
 * Every folder under dir must be a version whose file matches its tag, or the
 * release being prepared. Returns the versions present, sorted.
 */
export function verifyReleases(dir) {
  if (!existsSync(dir)) return []
  const versions = readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort()
  for (const version of versions) {
    const file = join(dir, version, 'wayne-ui.php')
    if (!existsSync(file)) {
      throw new Error(`releases/${version} has no wayne-ui.php in it.`)
    }
    const tagged = tagBytes(version)
    if (tagged === null && isPending(version, readFileSync(file))) {
      console.warn(`releases/${version} has no tag yet: this is the release being prepared.`)
      continue
    }
    if (tagged === null) {
      throw new Error(
        `releases/${version} is published but tag v${version} does not exist (or has no ` +
          `${TAG_PATH}). A published release must have the tag it is named after.`,
      )
    }
    if (!normalizeEol(tagged).equals(normalizeEol(readFileSync(file)))) {
      throw new Error(
        `releases/${version} no longer matches tag v${version}. A published release never ` +
          'changes.',
      )
    }
  }
  return versions
}
