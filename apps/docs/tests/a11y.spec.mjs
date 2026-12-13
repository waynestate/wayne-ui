import AxeBuilder from '@axe-core/playwright'
import axe from 'axe-core'
import { expect, test } from '@playwright/test'

import { components } from '../.vitepress/data/components.mjs'

/**
 * axe over every page of this site, in both themes.
 *
 * The site documents a WCAG 2.2 AA floor and is the most-copied code in the
 * project, so it is held to the same gate as the packages. A documentation site
 * that fails its own standard teaches people the wrong markup.
 */

/**
 * Relative to the baseURL, which carries the /docs prefix the site is served
 * under. A leading slash here would resolve against the origin instead and
 * quietly test the showcase site, whose pages exist and would mostly pass.
 */
const PAGES = [
  '',
  'guide/',
  'guide/static-html',
  'guide/raw-php',
  'guide/laravel-blade',
  'guide/laravel-inertia',
  'guide/vue',
  'tokens',
  'theming',
  'components/',
  'accessibility',
  'migrating',
  'contributing',
  ...components.map((component) => `components/${component.slug}`),
]

/**
 * How many live previews each page is expected to render.
 *
 * ComponentDoc.vue puts exactly one `<Preview>` on each component page and
 * nowhere else, so every path in PAGES maps to 1 or 0. A page that renders a
 * different count than this, in either direction, is a change to what the
 * frame runs below cover and the guard in the tests catches it either way.
 */
const EXPECTED_PREVIEWS = new Map(
  PAGES.map((path) => [path, path.startsWith('components/') && path !== 'components/' ? 1 : 0]),
)

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']

/**
 * The four questions that are about a whole page, and cannot be asked of one
 * component in a document built to hold it.
 *
 * Every preview here is a `srcdoc` fragment Preview.vue builds around a single
 * sample (see apps/a11y/tests-showcase/axe.spec.mjs, which disables the same
 * four rules for the same reason inside the showcase's own previews): it has no
 * repeated blocks across a set of pages for `bypass` to be about, it is the
 * whole document rather than a region a `main` could sit inside for
 * `landmark-one-main`, and `page-has-heading-one` would require a preview of a
 * badge to carry a page heading nobody is ever shown.
 *
 * `region` is answered from the host side instead, not switched off outright.
 * The host run below excludes only the contents of each frame, not the frame
 * element, so `region` still runs there and still asks whether the iframe
 * itself sits inside a landmark, which is the ancestry the question actually
 * needs and the one thing a run inside the frame's own document cannot see.
 */
const NOT_A_PAGE = new Set(['bypass', 'landmark-one-main', 'page-has-heading-one', 'region'])

/**
 * axe's `incomplete` results are asserted on rather than dropped.
 *
 * An incomplete result is axe saying it could not decide, and reading only
 * `violations` records that as a pass. There are 53 of them across this site
 * today and every one had gone unread.
 *
 * One rule is allowed to be undecided, because of how it becomes undecided here.
 * All 53 are `color-contrast`, and axe gives three reasons for them: the text is
 * a glyph outside the Basic Multilingual Plane and it will not judge those (the
 * 16 tick marks on the tokens page), the text has scrolled out of a horizontally
 * scrolling code block (37 on the static HTML guide), or the run is too short to
 * sample. The colors themselves come from the token layer, where every declared
 * pairing is measured in both themes by the tokens suite. Every other rule fails
 * here, because for every other rule an undecided result is a question nobody
 * has answered.
 */
const UNDECIDABLE = new Set(['color-contrast'])

/** VitePress stores its appearance choice here, so the theme is set before load. */
async function setTheme(page, theme) {
  await page.addInitScript((value) => {
    localStorage.setItem('vitepress-theme-appearance', value)
  }, theme)
}

/**
 * Every live preview on the page, as the document it really is.
 *
 * Preview.vue builds each one from `srcdoc`, so the frame is same-origin and
 * its own document can be read directly, the same approach the showcase suite
 * takes in apps/a11y/tests-showcase/support.mjs. Scrolled into view first
 * because an empty document would otherwise pass every check there is.
 */
async function previewFrames(page) {
  const elements = await page.locator('iframe.wsu-preview__frame').elementHandles()
  const found = []

  for (const element of elements) {
    const name = (await element.getAttribute('title')) ?? '(untitled preview)'

    await element.scrollIntoViewIfNeeded()
    const frame = await element.contentFrame()
    expect(frame, `${name} has no content document, so nothing can be measured inside it`).toBeTruthy()

    await frame.waitForFunction(
      () => document.readyState !== 'loading' && (document.body?.children.length ?? 0) > 0,
      undefined,
      { timeout: 15_000 },
    )

    found.push({ name, frame })
  }

  return found
}

/**
 * axe-core injected into one preview frame and run against that frame's own
 * document, rather than named as a context from the host page. axe merges
 * same-origin frames into the host document by default, which would report the
 * page's own landmarks and heading outline as colliding with the preview's,
 * neither of which is something anyone reading the page experiences.
 */
async function runInFrame(preview, tags) {
  await preview.frame.evaluate(axe.source)

  return preview.frame.evaluate(
    ({ values, disabled }) =>
      window.axe.run(
        { include: [document.documentElement] },
        {
          runOnly: { type: 'tag', values },
          rules: Object.fromEntries(disabled.map((id) => [id, { enabled: false }])),
        },
      ),
    { values: tags, disabled: [...NOT_A_PAGE] },
  )
}

/**
 * One test per page, theme and width, asking both questions of one load.
 *
 * The page and its live previews used to be two tests, and each navigated to
 * the same URL and waited for the network to go quiet before asking anything.
 * At 63 pages, two themes and three widths that was 378 page loads spent
 * loading a page a second time, and it is what took a11y:docs past GitLab's 30
 * minute job limit on the shared runner (pipeline 4334, killed at test 694 of
 * 765). The questions are unchanged and both are still asked of every page:
 * the host run is a soft assertion, so a host violation is reported and the
 * frames are still measured in the same run rather than hidden behind it.
 */
for (const theme of ['light', 'dark']) {
  test.describe(`${theme} theme`, () => {
    for (const path of PAGES) {
      test(`/docs/${path} has no axe violations, on the page or in its live previews`, async ({
        page,
      }) => {
        await setTheme(page, theme)
        await page.goto(path)
        await page.waitForLoadState('networkidle')

        const results = await new AxeBuilder({ page })
          .withTags(TAGS)
          // Only the contents of each frame are excluded, not the frame element
          // itself: `frame-title`, `frame-title-unique`, `frame-tested` and
          // `region` all still run against the boundary here, which is where the
          // ancestry `region` needs actually is. The contents get their own run
          // below, against the frame's own document, because axe merges
          // same-origin frames into the host by default and a preview has its
          // own landmarks and heading outline that a merged run reports as
          // duplicates of the page's.
          .exclude(['iframe', 'body'])
          .analyze()

        expect
          .soft(
            results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`),
            `axe violation(s) on /docs/${path} itself (${theme})`,
          )
          .toEqual([])

        const undecided = results.incomplete.filter((r) => !UNDECIDABLE.has(r.id))
        expect
          .soft(
            undecided.map((r) => `${r.id}: ${r.nodes.map((n) => n.target).join(' ')}`),
            `axe could not decide ${undecided.length} result(s) on /docs/${path}. An undecided ` +
              `result is a question, not a pass.`,
          )
          .toEqual([])

        const previews = await previewFrames(page)
        const expected = EXPECTED_PREVIEWS.get(path) ?? 0

        expect(
          previews.length,
          `/docs/${path} rendered ${previews.length} live preview(s), expected ${expected}. A frame ` +
            `pass with no frames in it measures nothing, and a page rendering more than expected has ` +
            `previews this suite has not been told to look for.`,
        ).toBe(expected)

        for (const preview of previews) {
          const results = await runInFrame(preview, TAGS)

          expect(
            results.violations.map(
              (v) => `${preview.name} - ${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`,
            ),
            `${results.violations.length} violation(s) inside "${preview.name}" on /docs/${path} ` +
              `(${theme}). This is a document of its own, and everything in it is markup a consumer ` +
              `is being shown as an example.`,
          ).toEqual([])

          const undecided = results.incomplete.filter((r) => !UNDECIDABLE.has(r.id))
          expect(
            undecided.map((r) => `${preview.name} - ${r.id}: ${r.nodes.map((n) => n.target).join(' ')}`),
            `axe could not decide ${undecided.length} result(s) inside "${preview.name}" on ` +
              `/docs/${path} (${theme}). An undecided result is a question, not a pass.`,
          ).toEqual([])
        }
      })
    }
  })
}

test('@visual the page body does not scroll sideways at 320px', async ({ page }, testInfo) => {
  // It sets its own 320px viewport, so every project would measure the same
  // thing. Once is enough.
  test.skip(testInfo.project.name !== 'mobile', 'sets its own viewport; measured once')
  await page.setViewportSize({ width: 320, height: 720 })

  for (const path of ['', 'tokens', 'components/data-table', 'migrating']) {
    await page.goto(path)
    await page.waitForLoadState('networkidle')

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow, `${path} scrolls horizontally by ${overflow}px`).toBeLessThanOrEqual(0)
  }
})

test('@visual nothing is clipped with the WCAG 1.4.12 text spacing override', async ({ page }) => {
  await page.goto('components/button')
  await page.addStyleTag({
    content: `* {
      line-height: 1.5 !important;
      letter-spacing: 0.12em !important;
      word-spacing: 0.16em !important;
    }
    p { margin-bottom: 2em !important; }`,
  })

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
})

test('@visual the skip link is the first tab stop and moves focus', async ({ page }) => {
  await page.goto('')
  await page.keyboard.press('Tab')

  const first = await page.evaluate(() => document.activeElement?.textContent?.trim())
  expect(first).toContain('Skip to content')

  await page.keyboard.press('Enter')
  const landed = await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName)
  expect(landed).not.toBe('BODY')
})
