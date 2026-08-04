/**
 * The two things every spec in this directory needs, and neither of which the
 * example suite needs.
 *
 * Both exist because the showcase is a page that renders WayneUI twice over: its
 * own chrome, and live previews of the same components inside same-origin
 * iframes. A selector that is unambiguous on an application page matches several
 * elements here, and focus can be in a document that is not the one being asked.
 */
import { expect } from '@playwright/test'

import { focusReport } from '../src/probes.mjs'

/**
 * Open the navigation drawer and hand back the element it opened.
 *
 * The drawer is found through the trigger's `aria-controls` rather than by class
 * name. The component gallery renders live examples of the sidebar on the same
 * page as the page's own sidebar, so `.wsu-sidebar` matches several elements
 * there and the first one is not necessarily the one the button opens. Going
 * through the accessible relationship also checks that the relationship is
 * there: a toggle whose aria-controls points at nothing fails here rather than
 * in whatever the next assertion happened to be.
 */
export async function openDrawer(page) {
  const trigger = page.locator('[data-wsu-drawer-toggle]').first()
  expect(await trigger.isVisible(), 'the drawer trigger is not visible at 320px').toBe(true)

  const controls = await trigger.getAttribute('aria-controls')
  expect(controls, 'the drawer trigger names no element in aria-controls').toBeTruthy()

  const drawer = page.locator(`#${controls}`)
  await expect(drawer, 'the drawer trigger points at an element that is not on the page').toHaveCount(1)

  await trigger.click()
  await expect(drawer).toBeVisible()

  return { trigger, drawer }
}

/**
 * Every live example on the page, as the document each one really is.
 *
 * The gallery renders page chrome in frames because a sticky bar and a docked
 * sidebar measure themselves against a viewport, and the templates page frames
 * the two example applications whole. Both kinds are same-origin, so a caller
 * can measure inside them.
 *
 * Each one is scrolled into view first. The template frames are `loading="lazy"`,
 * so one below the fold has no document at all until something brings it on
 * screen, and an empty document passes every check there is.
 *
 * `preview` separates the two kinds. A `srcdoc` frame is a document the site
 * builds to hold one component; a frame with a `src` is a whole page being
 * shown at full size. The questions worth asking of those two are not the same,
 * and the caller decides which to ask.
 */
export async function previewFrames(page) {
  const elements = await page.locator('iframe').elementHandles()
  const found = []

  for (const element of elements) {
    const name = (await element.getAttribute('title')) ?? '(untitled frame)'

    await element.scrollIntoViewIfNeeded()
    const frame = await element.contentFrame()
    expect(frame, `${name} has no content document, so nothing can be measured inside it`).toBeTruthy()

    await frame.waitForFunction(
      () => document.readyState !== 'loading' && (document.body?.children.length ?? 0) > 0,
      undefined,
      { timeout: 15_000 },
    )

    found.push({
      name,
      frame,
      preview: (await element.getAttribute('srcdoc')) !== null,
    })
  }

  return found
}

/** The focused element's position in its own document, which is unique by construction. */
function focusPath() {
  const el = document.activeElement
  if (!el || el === document.body) return 'body'

  const parts = []
  for (let node = el; node && node.nodeType === 1 && node !== document.documentElement; node = node.parentElement) {
    const index = node.parentElement ? [...node.parentElement.children].indexOf(node) + 1 : 1
    parts.unshift(`${node.tagName.toLowerCase()}:nth-child(${index})`)
  }
  return parts.join('>')
}


/**
 * The current tab stop, wherever it is.
 *
 * Once focus crosses into a preview frame, the top document's `activeElement` is
 * the `iframe` element and stays that way for every stop inside it. A sweep that
 * reads only the top document sees the same element several times in a row and
 * calls it a keyboard trap. There is no trap; it is looking at the wrong
 * document, so the frames are asked which one holds focus.
 *
 * Stops are identified by their position in the tree rather than by a
 * description. The home page has two adjacent links both reading "Open the
 * template", and a description made of tag, class and text cannot tell two of
 * those apart from focus standing still. That distinction is the whole of the
 * 2.1.2 assertion, so it cannot rest on text that happens to differ.
 *
 * `id` combines the document and the path, so a stop in a preview frame can
 * never collide with one in the page around it.
 */
export async function focusStop(page) {
  const top = await page.evaluate(focusReport)
  if (top.isBody) return { ...top, id: 'body', document: 'page' }

  const here = async () => ({
    ...top,
    id: `page ${await page.evaluate(focusPath)}`,
    document: 'page',
  })

  if (top.tag !== 'iframe') return here()

  /**
   * The focused frame is asked directly rather than polled for.
   *
   * Walking every frame and asking each whether it has focus costs eight round
   * trips per stop, and the component gallery has 270 stops. Going through the
   * element handle is three, and it cannot pick the wrong frame.
   */
  const handle = await page.evaluateHandle(() => document.activeElement)
  const frame = await handle.asElement()?.contentFrame()
  await handle.dispose()

  if (!frame) return here()

  const inner = await frame.evaluate(focusReport).catch(() => null)

  // Focus is on the frame element itself, before it has moved inside. That is a
  // real stop, and treating it as one keeps the count honest.
  if (!inner || inner.isBody) return here()

  const path = await frame.evaluate(focusPath)
  const where = new URL(frame.url()).pathname
  return { ...inner, id: `${where} ${path}`, document: where, element: `${where} ${inner.element}` }
}
