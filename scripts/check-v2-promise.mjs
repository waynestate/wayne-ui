/**
 * Does the published stylesheet still contain everything it used to?
 *
 * public/v2/ is the one part of this site other people's applications link by
 * name. The bargain written on its own cache rules is that those filenames
 * never change, and that a breaking change becomes v3 while the old URL keeps
 * serving the old bytes.
 *
 * Nothing held anyone to that. A class could be renamed or dropped and shipped
 * to the same URL, and every test here would pass, because they all read the
 * source and none of them ask what the published file used to contain.
 *
 * So this asks. The last commit of the published file is the baseline, which
 * makes the check self-maintaining: whatever ships becomes what the next change
 * is measured against. Classes may be added freely, since nobody's page breaks
 * because a stylesheet grew. A class that disappears fails, and the answer is
 * either to put it back or to start v3 and leave v2 serving what it promised.
 *
 *   node scripts/check-v2-promise.mjs
 *
 * Selectors, not rules. Whether a class is styled differently is a judgement
 * nobody can automate; whether it stopped existing is not.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const FILES = ['wayne-ui.css', 'wayne-ui-official.css']
const DIR = 'apps/site/citadel/public/v2'

function classesIn(css) {
  return new Set(css.match(/\.wsu-[a-zA-Z0-9_-]+/g) ?? [])
}

function published(file) {
  try {
    return execFileSync('git', ['show', `HEAD:${DIR}/${file}`], {
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
    })
  } catch {
    return null
  }
}

let failed = false

for (const file of FILES) {
  const before = published(file)
  if (before === null) {
    console.log(`v2: ${file} has never been published, nothing to hold it to yet`)
    continue
  }

  let after
  try {
    after = readFileSync(`${DIR}/${file}`, 'utf8')
  } catch {
    console.error(`v2: ${file} was published and is now missing entirely.`)
    failed = true
    continue
  }

  const withdrawn = [...classesIn(before)].filter((c) => !classesIn(after).has(c)).sort()

  if (withdrawn.length === 0) {
    console.log(`v2: ${file} still has every class it published`)
    continue
  }

  console.error(
    `\nv2: ${file} has withdrawn ${withdrawn.length} class(es) that it already published.\n` +
      'Applications that are not in this repository are using these by name at a\n' +
      'URL that promised not to change. Put them back, or start v3 and leave v2\n' +
      'serving what it promised:\n' +
      withdrawn.map((c) => `  ${c}`).join('\n')
  )
  failed = true
}

process.exit(failed ? 1 : 0)
