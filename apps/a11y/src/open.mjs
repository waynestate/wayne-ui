/**
 * Opening a page the way a user would arrive at it.
 *
 * Three details matter enough to be centralised.
 *
 * The theme is set through localStorage before the first navigation, so the
 * inline head snippet applies it before first paint. Forcing [data-theme] after
 * load would test a state no user ever reaches, and would skip the path most
 * likely to be wrong.
 *
 * Fonts are awaited. Lato is self-hosted and metrically unlike the fallback, so
 * measuring targets, overflow or text spacing before it swaps in measures a
 * layout that exists for a few hundred milliseconds and then never again.
 *
 * Animation is switched off for the duration of a measurement. Motion is part of
 * the design here rather than a finishing touch, which means almost everything
 * that opens or changes state is mid-transition at some point, and measuring
 * then is how a suite becomes flaky. This is the only thing the harness changes
 * about the page.
 *
 * The override is installed through an init script, not through addStyleTag once
 * the page has loaded. A browser does not retroactively snap a transition that is
 * already in flight when its duration changes, so a stylesheet added after
 * `page.goto` resolves lands after entrance animations, including
 * `@starting-style` ones, have already started, and sometimes after they have
 * already finished, so whether a measurement lands mid-fade depends on how fast
 * the machine running it is rather than on the page. An init script runs before
 * any of the page's own scripts, on every navigation, which is early enough that
 * no transition this page starts has begun yet. Durations are set to zero exactly,
 * not a token near-zero value: this is a test harness measuring settled state, not
 * the product's reduced-motion story, and it has to be genuinely instant.
 */
import { expect } from '@playwright/test'

/**
 * Put a stored preference in place before the first navigation, or take it away.
 *
 * One way to do this, used by open() and by the theme resolution spec, because
 * two ways drift: the pre-paint snippet reads exactly one key and a test that
 * seeds a different one measures nothing. `null` removes the key instead, which
 * is how "this person has never chosen a theme" is expressed.
 *
 * This has to run before the navigation, not after it. The snippet reads storage
 * in <head>, so a value written afterwards arrives too late to be the thing
 * under test.
 */
export async function seedTheme(page, stored) {
  await page.addInitScript((value) => {
    try {
      if (value === null) window.localStorage.removeItem('wsu-theme')
      else window.localStorage.setItem('wsu-theme', value)
    } catch {
      /* storage disabled, and the callers assert on what the page resolved */
    }
  }, stored)
}

/**
 * Record every value [data-theme] takes, in order, from before the first script.
 *
 * The final theme is not the whole requirement. A page that paints light and
 * then corrects itself to dark once the module loads has still shown the flash
 * the pre-paint snippet exists to prevent, and asserting only on the settled
 * state cannot tell the two apart. The first entry is the snippet's answer, and
 * anything after it that differs is a flash.
 *
 * The observer is attached to `document` rather than to `document.documentElement`
 * because an init script runs before the <html> element exists. `subtree` picks
 * it up when the parser creates it.
 */
export async function recordThemeChanges(page) {
  await page.addInitScript(() => {
    window.__wsuThemeHistory = []
    new MutationObserver((records) => {
      for (const record of records) {
        if (record.target !== document.documentElement) continue
        window.__wsuThemeHistory.push(document.documentElement.getAttribute('data-theme'))
      }
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-theme'] })
  })
}

/**
 * Note every event type bound to every element, from before the page's own
 * script runs.
 *
 * "Is anything actually behind this button" has no answer in the DOM. A control
 * with a listener and one without look identical to every attribute, every
 * selector and every accessibility API, which is why a button that did nothing
 * when pressed shipped in three consumer paths at once while the documentation
 * described the feature as working.
 *
 * Wrapping addEventListener before anything calls it is the one place the answer
 * exists, and it is also the only place that treats every path the same. A
 * listener bound by a plain module, one bound by Vue when it hydrates and one
 * bound by Inertia several ticks later all arrive through this function, so a
 * control wired by a framework after mount counts as wired rather than as dead.
 *
 * The wrapper delegates and records nothing but the type, so the page behaves
 * exactly as it would without it.
 */
export async function recordListeners(page) {
  await page.addInitScript(() => {
    const original = EventTarget.prototype.addEventListener
    EventTarget.prototype.addEventListener = function (type, listener, options) {
      try {
        if (!Object.prototype.hasOwnProperty.call(this, '__wsuListeners')) {
          Object.defineProperty(this, '__wsuListeners', {
            value: new Set(),
            enumerable: false,
            configurable: true,
          })
        }
        this.__wsuListeners.add(type)
      } catch {
        /* a frozen or exotic target still gets its listener; it just goes unrecorded */
      }
      return original.call(this, type, listener, options)
    }
  })
}

/**
 * Wait for the icon sprite to be in the document.
 *
 * theme.js fetches the sprite, appends its symbols and rewrites every
 * `<use href="…/icons.svg#wsu-x">` to the bare `#wsu-x` that resolves against
 * the current document. Between those two states every icon on the page holds a
 * fragment that points at nothing, so anything asking whether references resolve
 * has to wait for it rather than read the page mid-flight.
 *
 * Returns whether the sprite arrived, and does not throw if it did not: a page
 * whose sprite never lands genuinely does have a page full of dangling icon
 * references, and the caller should say so rather than time out with no
 * explanation.
 */
export async function spriteSettled(page) {
  const usesIcons = await page.evaluate(() => !!document.querySelector('use'))
  if (!usesIcons) return true

  return page
    .waitForFunction(() => !!document.getElementById('wsu-icon-sprite'), undefined, { timeout: 10_000 })
    .then(() => true)
    .catch(() => false)
}

/**
 * Zero every duration and delay before the document renders anything.
 *
 * A constructable stylesheet adopted onto `document` rather than a `<style>` tag
 * appended to `<head>`, because `document.adoptedStyleSheets` exists on the
 * `Document` object itself and does not need `<head>` to have been parsed yet.
 * An init script runs this early, before `<html>` exists (see
 * recordThemeChanges above), so waiting on an element to hang a `<style>` tag
 * from would throw away exactly the head start this function exists to keep.
 *
 * `!important` on every property means this wins regardless of where the page's
 * own stylesheets land in the cascade, so nothing about load order matters, only
 * that this init script itself runs before the page's scripts, which Playwright
 * guarantees.
 *
 * `scroll-behavior: auto` is here for the same reason as the durations.
 * `scroll-behavior: smooth` turns a programmatic scroll into motion spread over
 * wall-clock time, so a position read immediately after depends on timing in the
 * same way an unsettled transition does.
 */
export async function disableAnimation(page) {
  await page.addInitScript(() => {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync(`
      *, *::before, *::after {
        animation-duration: 0s !important;
        animation-delay: 0s !important;
        transition-duration: 0s !important;
        transition-delay: 0s !important;
        scroll-behavior: auto !important;
      }
    `)
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
  })
}

export async function open(page, { url, theme, viewport }) {
  if (viewport) await page.setViewportSize({ width: viewport.width, height: viewport.height })

  await disableAnimation(page)
  await seedTheme(page, theme.storage)

  await page.goto(url, { waitUntil: 'load' })

  // The theme actually took effect. Everything downstream is measured in a
  // theme, so a silent fallback to light would quietly make the dark run a
  // duplicate of the light one instead of a failure.
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme.attribute)

  await page.evaluate(() => document.fonts.ready)

  /**
   * The stylesheet resolved, and theme.js ran.
   *
   * Both are checked here, on a short timeout, because a page that fails either
   * one fails every measurement downstream for the same reason and the failure
   * is unrecognisable by the time it arrives. A stylesheet served with the wrong
   * MIME type is ignored by the browser while still returning 200, and the
   * result is an unstyled page with no contrast problems, nothing overflowing
   * and no target smaller than the viewport: a clean sweep for the wrong reason,
   * or, if something waits on the runtime, a suite that simply stops.
   *
   * --wsu-brand comes from the token layer. --wsu-app-bar-height is published by
   * theme.js from a ResizeObserver, and the sticky sidebar offset depends on it.
   */
  const ready = await page
    .waitForFunction(
      () => {
        const s = getComputedStyle(document.documentElement)
        return (
          s.getPropertyValue('--wsu-brand').trim() !== '' &&
          s.getPropertyValue('--wsu-app-bar-height') !== ''
        )
      },
      undefined,
      { timeout: 10_000 },
    )
    .then(() => true)
    .catch(() => false)

  if (!ready) {
    const diagnosis = await page.evaluate(() => {
      const s = getComputedStyle(document.documentElement)
      return {
        tokens: s.getPropertyValue('--wsu-brand').trim() || '(the token layer did not load)',
        barHeight: s.getPropertyValue('--wsu-app-bar-height') || '(theme.js did not run)',
        stylesheets: document.styleSheets.length,
      }
    })
    throw new Error(
      `${url} did not finish setting itself up.\n` +
        `  --wsu-brand: ${diagnosis.tokens}\n` +
        `  --wsu-app-bar-height: ${diagnosis.barHeight}\n` +
        `  stylesheets: ${diagnosis.stylesheets}\n` +
        `Check the content types the server returns. A stylesheet or module answered ` +
        `as text/html is a 200 that the browser discards, and every gate after this ` +
        `point would then be measuring an unstyled page.`,
    )
  }

  return page
}
