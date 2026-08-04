/**
 * axe-core over the showcase, in both themes, at every viewport.
 *
 * Zero violations, the same bar the example applications and the documentation
 * are held to. This site is built with WayneUI and its own package description
 * says a defect in the design system is a defect on this page, which makes it
 * the one surface where a regression is visible to everyone evaluating the
 * system and, until now, the only one with nothing running against it.
 *
 * The live previews are inside the pass rather than excluded from it, and they
 * are measured one document at a time. axe walks into same-origin frames and
 * merges everything it finds into the host document, which is right for how a
 * page is built and wrong for how it is read: the frame around a preview is a
 * boundary a reader is told about, and a preview is a document of its own with
 * its own landmark names and its own heading outline. Merged, the page's
 * navigation, main, breadcrumb trail and sidebar each meet an identically named
 * landmark inside a preview, and the page's own h3 follows a preview's h1.
 * Neither is something anyone experiences, and a merged run reports both at
 * every width and in both themes.
 *
 * So the page is measured without the contents of its frames, and every frame is
 * then measured on its own. That asserts more than a merged run, not less. On
 * /components/ the merge reaches 40 rule results inside the frames and measuring
 * each frame as a document reaches 48, adding five rules the merge cannot see at
 * all: the preview's own title, its language, both viewport-meta rules and
 * aria-hidden-body. It also stops a defect that lives wholly inside one preview
 * from disappearing into the noise the boundary itself generates.
 */
import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import axe from 'axe-core'
import { SITE_PAGES, THEMES, VIEWPORTS } from '../src/showcase.mjs'
import { open } from '../src/open.mjs'
import { openDrawer, previewFrames } from './support.mjs'

/** WCAG 2.2 AA is the floor, so every A and AA tag through 2.2 is in scope. */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

/**
 * The advisory rules are gated too, and nothing is excluded from them.
 *
 * The example suite excludes the vendored `.wsuheader` and `.wsufooter` from
 * this pass, because they are npm dependencies that place controls outside any
 * landmark and are not ours to fork. The showcase's own chrome is WayneUI's, so
 * every advisory result on the page itself is about markup this repository
 * writes. The one place that exclusion applies here is inside the templates
 * frames, which load the two example applications whole, official chrome and
 * all.
 */
const ADVISORY = ['best-practice']
const VENDORED = ['.wsuheader', '.wsufooter']

/**
 * axe's `incomplete` results are asserted on rather than dropped.
 *
 * "Could not decide" and "passed" are different sentences, and a suite that
 * reads only `violations` records the second when axe said the first. The
 * duplicate `id="gold"` on the tokens page arrived as an incomplete result, at
 * every width and in both themes, and nothing was looking at it.
 *
 * One rule is allowed to be undecided, because of how it becomes undecided.
 * axe cannot sample the background behind text that has scrolled out of a
 * horizontally scrolling region, and this site puts long code samples and wide
 * token tables in exactly that kind of region: 1466 spans on /components/ at
 * 320px, 20 on the home page. The colours in question come from the token
 * layer, whose every declared pairing is measured in both themes by the tokens
 * suite. Every other rule fails here, because for every other rule an undecided
 * result is a question nobody has answered.
 */
const UNDECIDABLE = new Set(['color-contrast'])

/**
 * The four questions that are about a whole page, and cannot be asked of one
 * component in a document built to hold it.
 *
 * A `srcdoc` preview exists so that a sticky bar can measure itself against a
 * viewport. Requiring it to carry a main landmark, a level-one heading, a skip
 * link and no content outside a landmark would be requiring the preview to show
 * markup nobody would ever be given, which is the same reason the landmarks
 * inside a preview are not renamed to be unique.
 *
 * None of the four is switched off anywhere it has an answer. All four run
 * against the page itself, in the runs below, and all four run inside the
 * templates frames, because those hold whole applications rather than one
 * component. `region` in particular is answered for preview content on the host
 * side of the boundary, where the ancestry it needs actually is: the host run
 * checks that every preview frame sits inside a landmark, and asserts it did.
 */
const NOT_A_PAGE = new Map([
  ['bypass', 'a bypass mechanism is about repeated blocks across a set of pages'],
  ['landmark-one-main', 'the component is the whole document; there is no page to have a main'],
  ['page-has-heading-one', 'a preview of a footer has no page heading to be first'],
  ['region', 'the landmark this content sits in is the host page main, outside the frame'],
])

const format = (results) =>
  results
    .map(
      (result) =>
        `\n  [${result.impact ?? 'n/a'}] ${result.id}: ${result.help}\n    ${result.helpUrl}\n` +
        result.nodes
          .slice(0, 5)
          .map(
            (node) =>
              `    at ${node.target.join(' >>> ')}\n      ` +
              `${node.failureSummary?.replace(/\n/g, '\n      ') ?? ''}`,
          )
          .join('\n'),
    )
    .join('\n')

/**
 * The page's own document, with the contents of every preview left out.
 *
 * `exclude(['iframe', 'body'])` is a frame selector chain rather than a plain
 * selector: it drops the body inside each frame and keeps the frame element
 * itself in scope, so `frame-title`, `frame-title-unique` and `frame-tested`
 * still run here. Excluding `iframe` on its own would take those three with it,
 * and the accessible name on the boundary is the thing that makes the boundary
 * navigable in the first place.
 */
const hostRun = (page) => new AxeBuilder({ page }).exclude(['iframe', 'body'])

/**
 * axe inside one frame, against that frame's own document.
 *
 * The library is injected into the frame and run there, rather than the frame
 * being named as a context from the outside. Both isolate the document, but only
 * this one reaches the document itself: run from the host, axe never evaluates
 * the frame's `html` element, so the preview's language, title and viewport meta
 * go unchecked.
 */
async function runInFrame(preview, tags, { exclude = [] } = {}) {
  await preview.frame.evaluate(axe.source)

  return preview.frame.evaluate(
    ({ values, disabled, excluded }) =>
      window.axe.run(
        { include: [document.documentElement], exclude: excluded },
        {
          runOnly: { type: 'tag', values },
          rules: Object.fromEntries(disabled.map((id) => [id, { enabled: false }])),
        },
      ),
    {
      values: tags,
      disabled: preview.preview ? [...NOT_A_PAGE.keys()] : [],
      excluded: exclude,
    },
  )
}

/**
 * The frames on the page, checked against what the page says it renders.
 *
 * A page that stops rendering its previews would otherwise pass the frame runs
 * by having nothing in them, which is the failure mode this whole file exists to
 * avoid.
 */
async function framesOf(page, showcasePage) {
  const previews = await previewFrames(page)

  expect(
    previews.length > 0,
    showcasePage.previews
      ? `${showcasePage.path} is registered as rendering live previews and rendered none. ` +
          `A frame pass with no frames in it measures nothing.`
      : `${showcasePage.path} rendered ${previews.length} frame(s) and is not registered as ` +
          `having any. Register it in src/showcase.mjs so its previews are measured.`,
  ).toBe(showcasePage.previews)

  return previews
}

for (const showcasePage of SITE_PAGES) {
  test.describe(showcasePage.name, () => {
    for (const theme of THEMES) {
      for (const viewport of VIEWPORTS) {
        test(`axe WCAG 2.2 AA: ${theme.name} at ${viewport.name}px`, async ({ page }) => {
          await open(page, { url: showcasePage.url, theme, viewport })

          const results = await hostRun(page).withTags(WCAG).analyze()

          expect(
            results.violations,
            `${results.violations.length} WCAG violation(s) on ${showcasePage.path} ` +
              `(${theme.name}, ${viewport.width}px):${format(results.violations)}`,
          ).toEqual([])

          const undecided = results.incomplete.filter((result) => !UNDECIDABLE.has(result.id))
          expect(
            undecided,
            `axe could not decide ${undecided.length} result(s) on ${showcasePage.path} ` +
              `(${theme.name}, ${viewport.width}px). An undecided result is a question, not a ` +
              `pass:${format(undecided)}`,
          ).toEqual([])

          // A run that inspected nothing is not a passing run.
          expect(results.passes.length, 'axe checked no rules at all').toBeGreaterThan(10)
        })

        test(`axe WCAG 2.2 AA inside every live preview: ${theme.name} at ${viewport.name}px`, async ({
          page,
        }) => {
          await open(page, { url: showcasePage.url, theme, viewport })

          for (const preview of await framesOf(page, showcasePage)) {
            /**
             * The preview is in the theme under test.
             *
             * A frame that resolved light while the page around it went dark
             * would otherwise make the dark run a second light run, and the
             * preview would be the only part of the page nobody had measured in
             * dark. LivePreview rebuilds the srcdoc on a theme change, which is
             * the path this checks.
             */
            const resolved = await preview.frame.evaluate(() =>
              document.documentElement.getAttribute('data-theme'),
            )
            expect(
              resolved,
              `${preview.name} is in the ${resolved} theme while the page is in ` +
                `${theme.attribute}, so this preview was never measured in ${theme.name}`,
            ).toBe(theme.attribute)

            const results = await runInFrame(preview, WCAG)

            expect(
              results.violations,
              `${results.violations.length} WCAG violation(s) inside "${preview.name}" on ` +
                `${showcasePage.path} (${theme.name}, ${viewport.width}px). This is a document of ` +
                `its own, and everything in it is markup a consumer is being shown as an ` +
                `example:${format(results.violations)}`,
            ).toEqual([])

            const undecided = results.incomplete.filter((result) => !UNDECIDABLE.has(result.id))
            expect(
              undecided,
              `axe could not decide ${undecided.length} result(s) inside "${preview.name}" on ` +
                `${showcasePage.path} (${theme.name}, ${viewport.width}px):${format(undecided)}`,
            ).toEqual([])

            /**
             * The run reached something. Any rule at all, rather than the ten a
             * whole page is held to: a preview is one component, and at 320px
             * the Sidebar preview is a closed drawer that legitimately gives
             * axe eight rules to report on.
             */
            const inspected =
              results.passes.length + results.violations.length + results.incomplete.length
            expect(
              inspected,
              `axe evaluated no rule at all inside "${preview.name}", so this frame was measured ` +
                `in name only`,
            ).toBeGreaterThan(0)
          }
        })
      }
    }

    test('axe best practice', async ({ page }) => {
      await open(page, { url: showcasePage.url, theme: THEMES[0], viewport: VIEWPORTS[2] })

      const results = await hostRun(page).withTags(ADVISORY).analyze()

      expect(
        results.violations,
        `${results.violations.length} best-practice violation(s) on ${showcasePage.path}. On a page ` +
          `that demonstrates the design system these are not advisory: every application that ` +
          `copies this markup inherits them:${format(results.violations)}`,
      ).toEqual([])

      /**
       * The half of `region` the frame runs cannot answer.
       *
       * Content inside a preview is inside whatever landmark the frame element
       * sits in, and that ancestry stops at the boundary: run inside the frame,
       * axe sees a document with no landmark above the component and says so.
       * The answer exists on this side, so it is asserted on this side.
       *
       * Read off the DOM rather than out of axe's own `region` result. axe
       * reports a frame whose contents are out of scope as passing that rule
       * wherever it sits, including directly under body, so a count taken from
       * there would agree with itself and prove nothing.
       */
      const stranded = await page.evaluate(() =>
        [...document.querySelectorAll('iframe')]
          .filter(
            (frame) =>
              !frame.closest(
                'main, [role="main"], nav, [role="navigation"], aside, [role="complementary"], ' +
                  'header, [role="banner"], footer, [role="contentinfo"], [role="region"], ' +
                  '[role="search"], [role="form"]',
              ),
          )
          .map((frame) => frame.title || '(untitled frame)'),
      )

      expect(
        stranded,
        `${stranded.length} live preview(s) on ${showcasePage.path} sit outside every landmark. ` +
          `Everything inside a preview inherits the landmark its frame sits in, and someone moving ` +
          `by landmark reaches the preview through that one:\n    ${stranded.join('\n    ')}`,
      ).toEqual([])
    })

    test('axe best practice inside every live preview', async ({ page }) => {
      await open(page, { url: showcasePage.url, theme: THEMES[0], viewport: VIEWPORTS[2] })

      for (const preview of await framesOf(page, showcasePage)) {
        // A framed template is a whole application, official chrome included,
        // and that chrome is a dependency rather than WayneUI markup. Same
        // exclusion, same reason, as the example suite.
        const results = await runInFrame(preview, ADVISORY, {
          exclude: preview.preview ? [] : VENDORED,
        })

        expect(
          results.violations,
          `${results.violations.length} best-practice violation(s) inside "${preview.name}" on ` +
            `${showcasePage.path}. A gallery entry is markup a consumer copies:` +
            `${format(results.violations)}`,
        ).toEqual([])
      }
    })

    /**
     * The drawer is a different page state and the one most likely to be wrong.
     * An overlay that leaves the page behind it in the accessibility tree reads
     * as a page with two navigations and no dialog.
     */
    for (const theme of THEMES) {
      test(`axe with the drawer open: ${theme.name} at 320px`, async ({ page }) => {
        await open(page, { url: showcasePage.url, theme, viewport: VIEWPORTS[0] })
        await openDrawer(page)

        const results = await hostRun(page).withTags(WCAG).analyze()

        expect(
          results.violations,
          `${results.violations.length} WCAG violation(s) with the drawer open on ` +
            `${showcasePage.path} (${theme.name}):${format(results.violations)}`,
        ).toEqual([])
      })
    }
  })
}
