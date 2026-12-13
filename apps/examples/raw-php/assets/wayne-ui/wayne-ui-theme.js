/**
 * WayneUI runtime.
 *
 * Everything here works with no framework, no build step and no dependencies,
 * because the static-site and raw-PHP paths have none of those. The Vue package
 * reuses this same module rather than reimplementing the behavior, so a drawer
 * behaves identically in a Blade page and an Inertia page.
 *
 * Four responsibilities, plus smaller per-component behavior (tables, tabs,
 * carousels, code blocks, countdowns, rotators, toasts) below:
 *   1. Theme switching, driving both the [data-theme] attribute daisyUI reads
 *      and the .dark class Tailwind and shadcn-vue read.
 *   2. The mobile navigation drawer, with the focus management that makes an
 *      overlay menu usable by keyboard and screen reader.
 *   3. Moving focus to the error summary after a failed submit, on the three
 *      non-Vue paths; ErrorSummary.vue does the equivalent itself.
 *   4. Fetching and injecting the icon sprite, so a <use> that points across an
 *      origin (a CDN deployment, where this script and the stylesheet work
 *      cross-origin but an SVG <use> never does, whatever the response headers
 *      say) can be rewritten to a same-document reference that does.
 *
 * WayneUI 1.x needed jQuery 1.11 and Bootstrap 3's JS for the equivalent.
 * This file is a few kilobytes and has no dependencies at all.
 */

const STORAGE_KEY = 'wsu-theme'
const LIGHT = 'wsu'
const DARK = 'wsu-dark'

/* ------------------------------------------------------------------ theme */

/** @returns {'wsu'|'wsu-dark'|null} the stored preference, if any. */
function storedTheme() {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return value === LIGHT || value === DARK ? value : null
  } catch {
    // Private browsing, or storage disabled. Fall back to the OS preference.
    return null
  }
}

function systemPrefersDark() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches
}

/**
 * The theme that should currently apply.
 *
 * An explicit choice wins. Failing that the operating system's preference is
 * honored, because someone who has set their machine to dark has already said
 * what they want and should not have to say it again in every application.
 *
 * Light is the fallback when neither is present, which covers a machine with no
 * preference set and a browser that does not report one.
 *
 * Anything unrecognised in storage is discarded rather than trusted, so a
 * corrupted value cannot strand someone in a theme they did not pick and may
 * not know how to leave. Discarding it falls through to the OS, not straight
 * to light.
 */
export function resolveTheme() {
  return storedTheme() ?? (systemPrefersDark() ? DARK : LIGHT)
}

/**
 * Follow the operating system as it changes, but only while the user has not
 * made a choice of their own. Once they have, their choice stands.
 */
function watchSystemTheme() {
  if (typeof matchMedia !== 'function') return
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (!storedTheme()) applyTheme(resolveTheme())
  })
}

/**
 * Apply a theme to the document.
 *
 * Sets both switching mechanisms, because a page may have daisyUI, shadcn-vue,
 * or neither, and WayneUI does not require the author to tell us which.
 */
export function applyTheme(theme) {
  const root = document.documentElement
  const dark = theme === DARK

  root.setAttribute('data-theme', theme)
  root.classList.toggle('dark', dark)
  root.classList.toggle('light', !dark)
  root.style.colorScheme = dark ? 'dark' : 'light'

  // Lets any interested component react without polling.
  root.dispatchEvent(new CustomEvent('wsu:themechange', { detail: { theme }, bubbles: true }))
}

export function setTheme(theme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    // Preference cannot be persisted; still apply it for this page view.
  }
  applyTheme(theme)
}

export function toggleTheme() {
  const next = resolveTheme() === DARK ? LIGHT : DARK
  setTheme(next)
  return next
}

/**
 * Wire up any [data-wsu-theme-toggle] control.
 *
 * The button keeps aria-pressed in sync and updates its own accessible name, so
 * a screen reader user is told what the control will do rather than being left
 * with an unlabeled icon.
 */
function initThemeToggles(root = document) {
  const toggles = root.querySelectorAll('[data-wsu-theme-toggle]')
  if (!toggles.length) return

  const sync = () => {
    const dark = resolveTheme() === DARK
    toggles.forEach((button) => {
      button.setAttribute('aria-pressed', String(dark))
      const label = dark ? 'Switch to light theme' : 'Switch to dark theme'
      button.setAttribute('aria-label', label)
      // setAttribute rather than `.hidden`: these are SVGElements, and `hidden`
      // is defined on HTMLElement. Assigning it can quietly create a plain
      // expando that reflects nothing, leaving the wrong glyph on screen while
      // the accessible name says the opposite.
      button.querySelectorAll('[data-wsu-theme-icon]').forEach((icon) => {
        const showThis = icon.getAttribute('data-wsu-theme-icon') === (dark ? 'dark' : 'light')
        if (showThis) icon.removeAttribute('hidden')
        else icon.setAttribute('hidden', '')
      })
    })
  }

  toggles.forEach((button) => button.addEventListener('click', () => {
    toggleTheme()
    sync()
  }))

  document.documentElement.addEventListener('wsu:themechange', sync)
  sync()
}

/* ------------------------------------------------------------ icon sprite */

/**
 * Where the icon sprite lives.
 *
 * `data-wsu-sprite` on <html>, not on the <script> tag that loaded this file:
 * `document.currentScript` is only ever set for a classic script, never for
 * `type="module"`, and every consumer path (static HTML, raw PHP, Blade,
 * Inertia) loads this file as a module. <html> exists and is readable the
 * moment this module starts running, which a script element found by a
 * fragile selector is not guaranteed to be.
 *
 * With nothing set, the sprite is assumed to sit right next to this script,
 * which is true everywhere the build actually puts it: dist/, the copied
 * static-html and raw-PHP asset trees, and a Laravel `vendor:publish`, whose
 * config keeps `theme_js` and `icons` as siblings under the same published
 * directory on purpose. It is also true of the CDN deployment this exists
 * for: linking `https://wayneui.apps.wayne.edu/v2/wayne-ui-theme.js` defaults
 * the sprite to `https://wayneui.apps.wayne.edu/v2/icons.svg` with no
 * configuration at all, which is the whole point. The version sits in the path
 * rather than in the hostname, because that hostname also serves the showcase
 * and the documentation.
 *
 * The one place the assumption does not hold is a bundler that fingerprints
 * this module's own URL, the Vue path, which imports this file as source
 * rather than loading the built copy. @waynestate/wayne-ui-vue's plugin sets
 * `data-wsu-sprite` itself, from the same `sprite` option every `<Icon>`
 * already uses, so the two never disagree about where the sprite is.
 */
function resolveSpriteUrl() {
  const configured = document.documentElement.getAttribute('data-wsu-sprite')
  if (configured) return configured
  return new URL('icons.svg', import.meta.url).href
}

const SPRITE_ID = 'wsu-icon-sprite'

// The in-flight fetch, shared so two calls to initSprite() before it settles
// (the module's own bootstrap, then a Vue mount a moment later) issue one
// request rather than two.
let spriteInjection = null

/**
 * URLs already warned about, so a page with thirty-two icons and one missing
 * sprite gets one line in the console rather than thirty-two: every failed
 * call to injectSprite() re-fetches the same URL (see the comment above it),
 * and without this a single missing file would warn once per icon that
 * happens to trigger a retry.
 */
const warnedSpriteUrls = new Set()

/**
 * Every icon on the page renders at the right size and completely empty when
 * the sprite fails to load, because a <use> pointing at nothing is not a
 * broken image the browser draws an icon for, it is an empty one, and the
 * browser's own 404 in the console names the request, not what depended on
 * it. Read cold, that symptom looks like a stylesheet bug, and it sends
 * whoever is debugging it looking in the wrong file. Warning once, by name,
 * the moment the fetch is known to have failed, is the whole fix: not a
 * visible fallback, which would be its own thing to design and maintain, and
 * not silence, which is the actual defect.
 */
function warnSpriteFailed(url) {
  if (warnedSpriteUrls.has(url)) return
  warnedSpriteUrls.add(url)
  console.warn(
    `[WayneUI] The icon sprite at ${url} could not be loaded. Every <Icon> on this page will render empty until it does.`,
  )
}

/**
 * Fetch the sprite once and inject its <symbol> elements into the document.
 *
 * Idempotent on success, not merely on having been attempted: a failed try
 * (offline, a page opened with no server at all under file://, or, for the
 * Vue path specifically, a URL read before app.use(WayneUI, { sprite }) has
 * had the chance to set data-wsu-sprite, because this module's own bootstrap
 * runs before any application code does) leaves nothing in the document, so
 * the next call retries instead of remembering a failure forever. Resolves to
 * whether the document now has the sprite in it, never rejects, because a
 * caller here only wants to know whether it is safe to rewrite a <use>.
 */
function injectSprite() {
  if (document.getElementById(SPRITE_ID)) return Promise.resolve(true)
  if (spriteInjection) return spriteInjection

  const url = resolveSpriteUrl()

  spriteInjection = (typeof fetch === 'function' ? fetch(url) : Promise.reject())
    .then((response) => (response.ok ? response.text() : Promise.reject()))
    .then((markup) => {
      // A concurrent call may already have landed one while this was in flight.
      if (document.getElementById(SPRITE_ID)) return true

      const parsed = new DOMParser().parseFromString(markup, 'image/svg+xml')
      const root = parsed.documentElement
      if (!root || root.querySelector('parsererror')) return false

      // The build's own sprite already carries width="0" height="0"
      // aria-hidden="true" on this element, which is the pattern that keeps a
      // <use> resolving against a symbol whose ancestor occupies no space.
      // Presentation attributes rather than a style attribute, so injecting
      // this markup does not require a page's Content-Security-Policy to
      // allow inline style attributes. Reused as-is rather than wrapped in a
      // container of our own: a wrapper hidden a different way, a `hidden`
      // attribute or a `display: none` somewhere else in the chain, is exactly
      // the kind of change that has silently broken this technique elsewhere.
      root.id = SPRITE_ID
      document.body.append(document.importNode(root, true))
      return true
    })
    .catch(() => {
      // Every rejection above (a network error, a CORS block, or a non-ok
      // response) lands here, because none of them says which URL was
      // expected to a reader who only sees the browser's own 404. This is
      // that URL, and the only place it is still known once fetch() has
      // failed.
      warnSpriteFailed(url)
      return false
    })
    .finally(() => {
      spriteInjection = null
    })

  return spriteInjection
}

/**
 * Rewrite every <use> in `root` that points at `url` to a bare fragment.
 *
 * `<use href="https://wayneui.apps.wayne.edu/v2/icons.svg#wsu-menu">` still means
 * "fetch that document" to a browser even after this document already has a
 * `<symbol id="wsu-menu">` in it from injectSprite(): a `<use>` is resolved by
 * matching the URL, never by searching the current document for a matching id.
 * `<use href="#wsu-menu">`, no path at all, is the one form that resolves
 * against the current document, which is why this rewrites to exactly that
 * rather than to the sprite's own now-known URL.
 *
 * Existing markup is never touched until this runs and only once the fetch
 * above has actually succeeded, so a `<use>` that already worked without any
 * of this (the ordinary same-origin case) renders exactly as it did before
 * this ever ran, for as long as the fetch takes and for good if it fails.
 */
function rewriteUses(root, url) {
  const target = new URL(url, document.baseURI).href.split('#')[0]

  root.querySelectorAll('use').forEach((use) => {
    const href = use.getAttribute('href')
    if (!href || !href.includes('#')) return

    const [path, id] = href.split('#')
    if (!path) return // already a bare fragment; nothing to rewrite

    if (new URL(path, document.baseURI).href !== target) return
    use.setAttribute('href', `#${id}`)
  })
}

/**
 * Wire the sprite into `root`: fetch and inject it if that has not already
 * happened, then rewrite whatever <use> elements in `root` point at it.
 *
 * Re-reads the configured URL on every call rather than caching it once,
 * because the Vue path can call this again, through init(), after
 * app.use(WayneUI, { sprite }) has corrected an attribute this module's own
 * first pass could only guess at.
 */
export function initSprite(root = document) {
  const url = resolveSpriteUrl()
  injectSprite().then((ready) => {
    if (ready) rewriteUses(root, url)
  })
}

/* ----------------------------------------------------------------- drawer */

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

/**
 * Open a drawer.
 *
 * The rest of the page is marked `inert` while it is open, which removes it from
 * the tab order and from the accessibility tree in one step. That is the
 * reliable way to keep focus inside an overlay. The Esc key closes, and focus
 * returns to the control that opened it, so a keyboard user is never dropped at
 * the top of the document.
 *
 * `inert` alone does not make Tab wrap: it only narrows which elements are
 * reachable, and once the last one is reached, what happens next is left to
 * the browser's own sequential focus navigation, which is not reliable here.
 * Measured directly, pressing Tab per keystroke rather than checking only
 * where focus lands after many presses: headless Chromium sends focus to
 * `document.body` on every single cycle; a real, windowed Chromium does the
 * same thing intermittently rather than every cycle, roughly one press in
 * ten across repeated runs, in both directions. Nothing is ever stuck, since
 * the very next Tab always re-enters at the drawer's first focusable
 * element, so this is not a keyboard trap under WCAG 2.1.2; it is a focus
 * order gap under 2.4.3, self-correcting one press later but real, and real
 * in a windowed browser, not only in the harness. The `keydown` handler below
 * computes the drawer's first and last focusable elements on every Tab press
 * and moves focus explicitly at the boundary, so wraparound no longer
 * depends on a browser behavior that has now been measured not to hold.
 */
function openDrawer(drawer, trigger, backdrop) {
  const opener = trigger ?? document.activeElement

  drawer.hidden = false
  if (backdrop) backdrop.hidden = false
  trigger?.setAttribute('aria-expanded', 'true')

  /**
   * Everything that is not the drawer becomes inert.
   *
   * This has to walk the whole ancestor chain, not just the children of <body>.
   * The drawer is nested inside the shell, next to <main>, so marking body's
   * children marks the skip link and stops: the branch containing the drawer is
   * skipped because it contains the drawer, and everything else inside that
   * branch (the app bar, the page, the footer) stays in the tab order. The
   * attribute was being set, the overlay looked contained, and Tab walked
   * straight out of it into the page behind.
   *
   * So at every level from the drawer up to <body>, every sibling that holds
   * neither the drawer nor the backdrop is inerted.
   */
  const inerted = []
  for (let node = drawer; node && node !== document.body; node = node.parentElement) {
    const parent = node.parentElement
    if (!parent) break
    for (const sibling of parent.children) {
      if (sibling === node) continue
      if (backdrop && (sibling === backdrop || sibling.contains(backdrop))) continue
      // Something already inert for another reason stays that way on close.
      if (sibling.hasAttribute('inert')) continue
      sibling.setAttribute('inert', '')
      inerted.push(sibling)
    }
  }

  /**
   * Hold the page still while the drawer is over it.
   *
   * Inert stops the page behind being reached, but it does not stop it moving:
   * a wheel over the backdrop scrolled the content underneath while the drawer
   * stayed pinned, so the page the user came back to was not the one they left.
   *
   * Removing the scrollbar widens the viewport, which shifts the layout under
   * the drawer at the moment it opens. Replacing its width with padding keeps
   * everything where it was. Overlay scrollbars report a gap of zero, so this
   * costs nothing on the platforms that have them.
   */
  const page = document.documentElement
  const overflowWas = page.style.overflow
  const paddingWas = page.style.paddingInlineEnd
  const scrollbar = window.innerWidth - page.clientWidth
  page.style.overflow = 'hidden'
  if (scrollbar > 0) page.style.paddingInlineEnd = `${scrollbar}px`

  // Marked so a later page can tell this lock apart from one an application
  // set for its own reasons, and release only its own. See releaseStaleLock.
  page.dataset.wsuScrollLocked = 'true'

  const first = drawer.querySelector(FOCUSABLE)
  ;(first ?? drawer).focus({ preventScroll: true })

  const onKeydown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      close()
      return
    }

    /**
     * Force wraparound explicitly at the boundary rather than trust the
     * browser to produce it from `inert` alone. See openDrawer's own doc
     * comment for what was actually measured.
     *
     * Recomputed on every press rather than once at open: a drawer with an
     * accordion or a form inside it can gain or lose focusable elements
     * while it stays open, and a first/last captured at open time would
     * wrap to a target that may no longer be there, or miss one that is.
     */
    if (event.key === 'Tab') {
      const focusable = [...drawer.querySelectorAll(FOCUSABLE)]
      if (focusable.length === 0) return

      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
  }

  // `restoreFocus` is off when the drawer is closed by something other than the
  // user, such as the layout crossing the breakpoint under them. The opener is
  // display:none by then, so focusing it puts focus on nothing.
  let closed = false
  function close({ restoreFocus = true } = {}) {
    // A drawer can be closed from more than one place in the same instant (an
    // unmount and a breakpoint crossing, say): the second call must not
    // restore a scroll lock or an inert state the first one already released.
    if (closed) return
    closed = true
    openDrawers.delete(drawer)
    drawer.hidden = true
    if (backdrop) backdrop.hidden = true
    trigger?.setAttribute('aria-expanded', 'false')
    page.style.overflow = overflowWas
    page.style.paddingInlineEnd = paddingWas
    delete page.dataset.wsuScrollLocked
    inerted.forEach((el) => el.removeAttribute('inert'))
    document.removeEventListener('keydown', onKeydown)
    backdrop?.removeEventListener('click', close)
    drawer.querySelectorAll('[data-wsu-drawer-close]').forEach((b) =>
      b.removeEventListener('click', close),
    )
    if (restoreFocus) opener?.focus?.({ preventScroll: true })
    drawer.dispatchEvent(new CustomEvent('wsu:drawerclose', { bubbles: true }))
  }

  document.addEventListener('keydown', onKeydown)
  backdrop?.addEventListener('click', close)
  drawer.querySelectorAll('[data-wsu-drawer-close]').forEach((b) =>
    b.addEventListener('click', close),
  )

  openDrawers.set(drawer, close)
  return close
}

/**
 * Every drawer open right now, keyed by its element, with the close() that
 * undoes it.
 *
 * Only openDrawer's own close() knows which elements it inerted, so a drawer
 * whose markup is torn down while it is open has to be closed through that
 * function or its inert attributes outlive it. Inside the drawer's own branch
 * that does not matter, the elements go with it; outside it, it does. A Vue or
 * Inertia application mounts into one element of <body>, and everything else at
 * body level (a toast region, a skip link, a dialog portal, Inertia's progress
 * bar) is a sibling of that branch and so was inerted on open. A link in the
 * drawer is the ordinary way to leave the page below the breakpoint, and an
 * Inertia visit unmounts the shell without any of the four paths that call
 * close() ever running, so those siblings stayed inert on the page that
 * arrived: there, but answering neither pointer nor keyboard.
 */
const openDrawers = new Map()

/**
 * Close every open drawer inside `root`, or every open drawer at all, without
 * moving focus.
 *
 * For a component about to remove the drawer's markup: AppShell and Sidebar
 * call this as they unmount. Focus is left alone because the control that
 * opened the drawer is going away with it, and whatever replaces the page
 * decides where focus goes next.
 */
export function releaseDrawers(root = document) {
  for (const [drawer, close] of [...openDrawers]) {
    if (root === document || root?.contains?.(drawer)) close({ restoreFocus: false })
  }
}

/**
 * Close any open drawer whose markup is no longer in the document.
 *
 * The same failure as above for the paths with no component to tell us: a
 * Turbo, Livewire or htmx swap that replaces the shell while the drawer is
 * open. Each of those calls init() again for the page that arrives, which is
 * where this runs, the same as releaseStaleLock and for the same reason.
 */
function releaseDetachedDrawers() {
  for (const [drawer, close] of [...openDrawers]) {
    if (!drawer.isConnected) close({ restoreFocus: false })
  }
}

/**
 * Let go of a scroll lock whose drawer no longer exists.
 *
 * The lock is released by the drawer's own close, which is reached from the
 * trigger, Escape, the backdrop, or the breakpoint. A client-side navigation
 * reaches none of them: it destroys the drawer's markup while the lock is still
 * on, and the page that arrives cannot be scrolled at all. Below the drawer
 * breakpoint the links inside it are the only route to the rest of the site, so
 * the ordinary way to use the navigation was the way to break the page. On a
 * touch device there is no Escape to fall back on and a reload was the only way
 * out.
 *
 * This runs on every pass, which is exactly when a page has just replaced the
 * one that held the lock. It releases only a lock this file set, so an
 * application holding the page still for its own reasons is left alone.
 */
function releaseStaleLock() {
  const page = document.documentElement
  if (!page.dataset.wsuScrollLocked) return
  if (document.querySelector('[data-wsu-drawer-toggle][aria-expanded="true"]')) return

  page.style.overflow = ''
  page.style.paddingInlineEnd = ''
  delete page.dataset.wsuScrollLocked
}

/**
 * Wire up [data-wsu-drawer-toggle="id"] triggers, and keep the sidebar's
 * `hidden` attribute in step with which side of the drawer breakpoint the
 * layout is actually on, including on arrival.
 *
 * The server has no way to know the viewport, so every path always renders
 * the sidebar `hidden`, the closed-drawer state, and leaves `chrome.css`'s
 * `@media (min-width: 48rem) { .wsu-sidebar[hidden] { display: block } }` to
 * re-show it with no JavaScript at all where nothing else is fighting that
 * rule. That CSS-only path is a fallback now, not the only path: a
 * consumer's own reset can carry `[hidden] { display: none !important }`
 * (Tailwind's preflight does, and every Vite-based Laravel application ships
 * it by default), and inside cascade layers an import that lands before
 * WayneUI's keeps that important declaration ahead of anything WayneUI can
 * write in reply, at any specificity and whether or not it is important too;
 * see base.css for why `!important` cannot win that from here either. The
 * one override nothing can out-rank is not being there to match, so this
 * removes the attribute outright wherever the layout is docked, which is
 * also the fix for the SSR case: the attribute is simply wrong for a page
 * that loaded straight into the docked width, and this corrects it as soon
 * as the runtime runs rather than only reacting to a later resize.
 */
function initDrawers(root = document) {
  releaseDetachedDrawers()
  releaseStaleLock()

  root.querySelectorAll('[data-wsu-drawer-toggle]').forEach((trigger) => {
    const id = trigger.getAttribute('data-wsu-drawer-toggle')
    const drawer = document.getElementById(id)
    if (!drawer) return

    /**
     * Wire each trigger once.
     *
     * A Vue subtree mounting inside an already wired page runs this again over
     * the same markup, and without this it bound a second click listener to
     * every trigger, so one press opened and immediately closed the drawer. It
     * also reset `aria-expanded` on a trigger whose drawer was open at that
     * moment, leaving the page inert and the drawer on screen while the control
     * that opened it claimed to be closed.
     *
     * Table sorting guards itself the same way and for the same reason.
     */
    if (trigger.dataset.wsuDrawerBound) return
    trigger.dataset.wsuDrawerBound = 'true'

    const backdrop = document.querySelector(`[data-wsu-drawer-backdrop="${id}"]`)
    let close = null

    trigger.setAttribute('aria-controls', id)
    trigger.setAttribute('aria-expanded', 'false')

    trigger.addEventListener('click', () => {
      if (trigger.getAttribute('aria-expanded') === 'true') {
        close?.()
        close = null
      } else {
        close = openDrawer(drawer, trigger, backdrop)
      }
    })

    /**
     * Dock or undock as the layout crosses the breakpoint, and once up front
     * for the width the page actually loaded at.
     *
     * Docking while the drawer is open needs the overlay torn down first,
     * focus restored, the rest of the page un-inerted, the scroll lock
     * released, exactly what a manual close does, which is why this calls
     * that same close() rather than only touching `hidden`. An open drawer
     * inerts everything that is not the drawer, so leaving that in place
     * once the layout has docked would answer neither pointer nor keyboard
     * while looking completely normal, the worst shape a failure can take.
     * Undocking needs none of that cleanup: nothing can be open above the
     * breakpoint, since the trigger that would have opened it is
     * display:none there.
     *
     * A viewport crosses this line by being resized, by a device rotating,
     * and by zooming back out from 400%, so it is not an unusual thing to
     * do. The search row already does this for the same reason.
     */
    const dockQuery = matchMedia('(min-width: 48rem)')
    const sync = (docked) => {
      if (docked) {
        if (!drawer.hidden) {
          close?.({ restoreFocus: false })
          close = null
        }
        drawer.hidden = false
      } else {
        drawer.hidden = true
      }
    }
    sync(dockQuery.matches)
    dockQuery.addEventListener('change', (event) => sync(event.matches))
  })
}

/* ------------------------------------------------------ error summary */

/**
 * Move focus to the error summary when the server rendered one, and make sure
 * every other one on the page is still announced.
 *
 * The three non-Vue paths (`form/error-summary.blade.php`, the raw-PHP
 * equivalent, and the static-html example) render `.wsu-error-summary` only
 * when a submission actually failed, carrying `tabindex="-1"`; see that
 * component's own doc comment, which has said "the controller focuses it"
 * since it was written. Nothing ever did: this is that focus call.
 *
 * They no longer carry `role="alert"` by default, and that is the point. An
 * element that is both announced as an alert and focused is announced twice,
 * which is the double announcement `ErrorSummary.vue` was written to avoid and
 * these three paths did anyway. `autofocus: false` on the Blade and raw-PHP
 * components restores `role="alert"` for a page that would rather not move
 * focus, and sets `data-wsu-error-summary="component"` with it, so exactly one
 * of the two mechanisms is ever in play.
 *
 * A page can render more than one summary at once, a form embedded inside
 * another or two independent forms on the same page, and only one element can
 * ever take focus. The first summary present at init is focused; every other
 * one present at init gets `role="alert"` added instead, so it is still
 * announced without stealing the focus the first summary just took. Under
 * 2.0.4 every summary carried `role="alert"` unconditionally; the first
 * summary here keeps that behavior for a page with only one.
 *
 * A summary can also arrive after init has already run, a Livewire, Turbo or
 * htmx swap replacing part of the page rather than loading a new one. The
 * `MutationObserver` below is what catches that. It never focuses what it
 * finds: focus has very likely moved to wherever the person using the page is
 * now working, and yanking it back to a summary they did not just submit
 * towards is worse than the alternative, an announcement that leaves them
 * where they are. `role="alert"` is exactly that alternative, so a
 * late-arriving summary always gets it, never focus, regardless of whether
 * one was already focused at init.
 *
 * Unlike ErrorSummary.vue, there is no "was this a resubmission with the
 * exact same errors as last time" to track here, because every appearance on
 * these three paths is a full page load or a swap the observer below sees as
 * a fresh insertion. A resubmission that fails with the same fields wrong is
 * not a re-render of an element already sitting in the DOM, it is a brand new
 * `.wsu-error-summary` handled exactly once, with nothing extra to build for
 * the repeat case Vue has to handle explicitly.
 *
 * Each summary is guarded individually, with `wsuErrorSummaryHandled`, so
 * calling init() again on the same document, the way a Vue island mounting
 * into an already-wired page does, does not pull focus back to a summary from
 * wherever the person using the page has since moved it, and does not add a
 * second `role="alert"` to one already carrying it. That per-element guard is
 * deliberately not a single once-per-document flag: a flag like that would
 * stop the very first call from doing its job on a second summary already on
 * the page, and would have to be torn down again for the observer to still
 * act on anything that arrives afterwards. One flag per element does both at
 * once, correctly, for as many summaries as ever exist.
 *
 * `data-wsu-error-summary="component"` opts an element out entirely, at init
 * and from the observer, the same mechanism `Carousel.vue`'s
 * `data-wsu-carousel="component"` and `Toasts.vue`'s `data-wsu-toasts="component"`
 * already use. `ErrorSummary.vue` sets it, because it manages its own focus,
 * including the resubmission case where the same errors come back and a plain
 * focus() a second time is not guaranteed to be re-announced, which needs
 * Vue's reactivity to detect and has no equivalent here. Binding both would
 * focus the element twice on every arrival and, on that resubmission case,
 * race Vue's own remount.
 */
function isErrorSummaryEligible(summary) {
  return summary.dataset.wsuErrorSummary !== 'component' && !summary.dataset.wsuErrorSummaryHandled
}

function focusErrorSummary(summary) {
  if (!isErrorSummaryEligible(summary)) return
  summary.dataset.wsuErrorSummaryHandled = 'true'
  summary.focus({ preventScroll: false })
}

function announceErrorSummary(summary) {
  if (!isErrorSummaryEligible(summary)) return
  summary.dataset.wsuErrorSummaryHandled = 'true'
  summary.setAttribute('role', 'alert')
}

// One observer per root, kept here rather than on the root itself: `root` is
// ordinarily `document`, which has nowhere of its own to carry a dataset
// flag. This guards only the observer's own installation, so it is not
// attached twice by a second init() call; once attached, it keeps reacting to
// every future insertion for as long as the page lives, which a guard on top
// of `initErrorSummary()` itself would have no way to do.
const errorSummaryObserverRoots = new WeakSet()

function watchForLateErrorSummaries(root) {
  if (typeof MutationObserver !== 'function') return
  if (errorSummaryObserverRoots.has(root)) return
  errorSummaryObserverRoots.add(root)

  new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType !== Node.ELEMENT_NODE) return
        if (node.matches('.wsu-error-summary')) announceErrorSummary(node)
        node.querySelectorAll?.('.wsu-error-summary').forEach(announceErrorSummary)
      })
    }
  }).observe(root, { childList: true, subtree: true })
}

function initErrorSummary(root = document) {
  let focused = false
  root.querySelectorAll('.wsu-error-summary').forEach((summary) => {
    if (!isErrorSummaryEligible(summary)) return
    if (!focused) {
      focused = true
      focusErrorSummary(summary)
    } else {
      announceErrorSummary(summary)
    }
  })

  watchForLateErrorSummaries(root)
}

/* ------------------------------------------------------ app search */

/**
 * Application search.
 *
 * Two behaviors, both optional and both driven by data attributes so a page
 * that does not want them pays nothing:
 *
 *   [data-wsu-search-toggle="id"]  reveals the collapsed search row on narrow
 *                                  viewports, moving focus into the field and
 *                                  restoring it on Escape
 *   [data-wsu-search-hotkey]       focuses the field on Cmd/Ctrl+K
 *
 * The shortcut deliberately carries a modifier. WCAG 2.1.4 restricts shortcuts
 * bound to a bare character key, because they fire while a speech-input user is
 * dictating; a modifier combination is exempt.
 */
function initSearch(root = document) {
  /**
   * Expanding search.
   *
   * The icon and the field are one control: activating the icon grows it into a
   * field and moves focus there. Collapsing again only happens when the field is
   * empty, so a user who tabs away mid-query does not lose what they typed.
   */
  root.querySelectorAll('[data-wsu-search-expand]').forEach((wrapper) => {
    const trigger = wrapper.querySelector('.wsu-app-bar__search-trigger')
    const field = wrapper.querySelector('input')
    if (!trigger || !field) return

    trigger.setAttribute('aria-expanded', 'false')
    trigger.setAttribute('aria-controls', field.id)

    const expand = () => {
      wrapper.setAttribute('data-expanded', '')
      trigger.setAttribute('aria-expanded', 'true')

      // Focusing a `visibility: hidden` element is a no-op, and the attribute
      // above has not been applied yet. Reading a computed style forces the
      // style recalculation synchronously, so the field is genuinely visible by
      // the time focus is moved. requestAnimationFrame is not sufficient here:
      // it can still run before the flip is committed.
      void getComputedStyle(field).visibility
      field.focus({ preventScroll: true })
    }

    const collapse = ({ restoreFocus = false } = {}) => {
      if (field.value.trim()) return // never discard a query in progress
      wrapper.removeAttribute('data-expanded')
      trigger.setAttribute('aria-expanded', 'false')
      if (restoreFocus) trigger.focus({ preventScroll: true })
    }

    /**
     * A button takes focus on mousedown, which happens after our own focus()
     * call inside the click handler, so with a pointer the field expanded but
     * focus sat on the icon instead. Declining the default here leaves focus
     * where we put it. Keyboard activation does not fire mousedown, so Enter and
     * Space are unaffected and the trigger stays focusable for them.
     */
    trigger.addEventListener('mousedown', (event) => {
      if (!wrapper.hasAttribute('data-expanded')) event.preventDefault()
    })

    trigger.addEventListener('click', () => {
      if (wrapper.hasAttribute('data-expanded')) {
        // Submitting is the useful action once there is a query.
        if (field.value.trim()) {
          wrapper.closest('form')?.requestSubmit?.()
          return
        }
        collapse({ restoreFocus: true })
        return
      }
      expand()
    })

    field.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      field.value = ''
      collapse({ restoreFocus: true })
    })

    // Collapse when focus genuinely leaves the control, not merely moves within it.
    wrapper.addEventListener('focusout', (event) => {
      if (wrapper.contains(event.relatedTarget)) return
      collapse()
    })

    wrapper.__wsuExpand = expand
  })

  /**
   * Fall back to a plain reveal for bars that use a hidden row rather than an
   * expanding field, the narrow-viewport pattern on the internal template.
   */
  root.querySelectorAll('[data-wsu-search-toggle]').forEach((trigger) => {
    const panel = document.getElementById(trigger.getAttribute('data-wsu-search-toggle'))
    if (!panel) return

    trigger.setAttribute('aria-controls', panel.id)
    trigger.setAttribute('aria-expanded', 'false')

    const close = ({ restoreFocus = true } = {}) => {
      panel.hidden = true
      trigger.setAttribute('aria-expanded', 'false')
      if (restoreFocus) trigger.focus({ preventScroll: true })
    }

    trigger.addEventListener('click', () => {
      if (trigger.getAttribute('aria-expanded') === 'true') return close()
      panel.hidden = false
      trigger.setAttribute('aria-expanded', 'true')
      panel.querySelector('input')?.focus({ preventScroll: true })
    })

    panel.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        close()
      }
    })

    matchMedia('(min-width: 48rem)').addEventListener('change', (event) => {
      if (event.matches && !panel.hidden) close({ restoreFocus: false })
    })
  })

  const hotkeyField = root.querySelector('[data-wsu-search-hotkey]')
  if (!hotkeyField) return

  document.addEventListener('keydown', (event) => {
    // WCAG 2.1.4 restricts shortcuts bound to a bare character key, because they
    // fire while a speech-input user is dictating. A modifier is exempt.
    if (event.key !== 'k' || !(event.metaKey || event.ctrlKey)) return

    const expandable = hotkeyField.closest('[data-wsu-search-expand]')
    if (expandable) {
      event.preventDefault()
      expandable.__wsuExpand?.()
      return
    }

    /**
     * Is the field actually rendered right now, not merely present in the
     * document. Below the medium breakpoint chrome.css hides the desktop field
     * with a plain `display: none` on its own wrapper, never a `hidden`
     * attribute, and the row that IS revealed at that width is a sibling of
     * the field, holding its own separate input, not an ancestor of it.
     * `closest('[hidden]')` was looking for the collapse in the field's own
     * ancestor chain, where it never was, so that branch could never fire and
     * every call below 768px fell through to focusing a `display: none`
     * element, a no-op, after the key had already been swallowed.
     *
     * `checkVisibility()` asks the question directly; `offsetParent` is the
     * fallback for a browser that predates it.
     */
    const visible = hotkeyField.checkVisibility
      ? hotkeyField.checkVisibility()
      : hotkeyField.offsetParent !== null

    if (visible) {
      event.preventDefault()
      hotkeyField.focus({ preventScroll: true })
      hotkeyField.select?.()
      return
    }

    // Not visible: find whatever control on this bar reveals the narrow-
    // viewport search row, rather than assuming it sits in the field's own
    // ancestry. Clicking it both un-hides the row and focuses the input inside
    // it, which is the equivalent app search control at this width even
    // though it carries no hotkey attribute of its own.
    const toggle = hotkeyField.closest('.wsu-app-bar')?.querySelector('[data-wsu-search-toggle]')
    if (toggle) {
      event.preventDefault()
      toggle.click()
      return
    }

    // Nothing on this page can reveal the field from here. Leave the browser's
    // own Cmd/Ctrl+K behavior alone rather than swallowing the key for
    // nothing: a dead shortcut is worse than no shortcut at all.
  })
}

/* --------------------------------------------------------------- tables */

/**
 * Column sorting for the paths that have no component layer under them.
 *
 * The Vue DataTable sorts client side and keeps `aria-sort` on the column it
 * sorted by. The static and PHP paths render the same button with the same
 * class, so without this they show a control that looks identical to the one in
 * the Vue app and does nothing at all when you press it.
 *
 * Behavior lives here for the same reason the drawer does. A table has to sort
 * the same way whichever path rendered it, and that only holds if there is one
 * implementation rather than one per path.
 *
 * A column is sortable because it carries the button, so this needs nothing
 * declared in the markup. The spoken hint is written here too, which means a
 * hand-authored page gets it without having to remember it.
 */
function sortableLabel(button) {
  // The label without the icon or the hint, which is what the column is called.
  const copy = button.cloneNode(true)
  copy.querySelectorAll('.wsu-sr-only, svg').forEach((node) => node.remove())
  return copy.textContent.trim()
}

/**
 * What the button will do next, spoken. The arrow conveys "sortable" but not
 * "sorted ascending, activate to reverse", and that is the part a screen reader
 * user has no other way to learn.
 */
function sortHint(label, direction) {
  if (direction === 'ascending') {
    return `Sorted by ${label} ascending. Activate to sort descending.`
  }
  if (direction === 'descending') {
    return `Sorted by ${label} descending. Activate to sort ascending.`
  }
  return `Sort by ${label}`
}

function writeSortHint(button, direction) {
  let hint = button.querySelector('.wsu-sr-only')
  if (!hint) {
    hint = document.createElement('span')
    hint.className = 'wsu-sr-only'
    button.append(hint)
  }
  hint.textContent = sortHint(sortableLabel(button), direction)
}

/** Numbers compare as numbers. Everything else compares as text, and `numeric`
 *  keeps "CSC 2110" ahead of "CSC 10100" rather than sorting them as strings. */
function compareCells(a, b) {
  const left = Number(a)
  const right = Number(b)
  if (a !== '' && b !== '' && !Number.isNaN(left) && !Number.isNaN(right)) {
    return left - right
  }
  return a.localeCompare(b, undefined, { numeric: true })
}

function sortByColumn(table, cell, button) {
  const body = table.tBodies[0]
  if (!body) return

  const index = [...cell.parentElement.cells].indexOf(cell)
  const direction = cell.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending'

  // Exactly one column may claim to be sorted. Leaving the previous one set is
  // how a table ends up telling a screen reader it is sorted two ways at once.
  table.querySelectorAll('th[aria-sort]').forEach((other) => {
    if (other === cell) return
    other.setAttribute('aria-sort', 'none')
    const stale = other.querySelector('.wsu-table__sort')
    if (stale) writeSortHint(stale, 'none')
  })

  cell.setAttribute('aria-sort', direction)
  writeSortHint(button, direction)

  const factor = direction === 'descending' ? -1 : 1
  const text = (row) => row.cells[index]?.textContent.trim() ?? ''
  const rows = [...body.rows].sort((a, b) => factor * compareCells(text(a), text(b)))

  // Appending an existing row moves it, so the rows keep whatever is bound to
  // them. Rebuilding them from markup would drop it.
  rows.forEach((row) => body.append(row))
}

function initTables(root = document) {
  root.querySelectorAll('.wsu-table__sort').forEach((button) => {
    const cell = button.closest('th')
    const table = button.closest('.wsu-table')
    if (!cell || !table || button.dataset.wsuSortBound) return

    /**
     * A table whose component layer already sorts it is left alone.
     *
     * The Vue DataTable binds its own click and holds the sort in reactive
     * state. Binding here as well put two handlers on one button: Vue sorted,
     * its update landed between the two listeners and wrote the new aria-sort,
     * and this read that fresh value and inverted it again. The first press did
     * nothing at all, every press after ran the sort backwards, and the
     * component's own state and the DOM disagreed from then on.
     *
     * The declaration says who owns sorting rather than which framework is
     * present, so any component layer that takes it over can say so the same
     * way.
     */
    if (table.dataset.wsuSort === 'component') return
    button.dataset.wsuSortBound = 'true'

    // A sortable column that is not the sorted one still says so, because the
    // absence of aria-sort reads as "not sortable" rather than "not sorted".
    if (!cell.hasAttribute('aria-sort')) cell.setAttribute('aria-sort', 'none')
    writeSortHint(button, cell.getAttribute('aria-sort'))

    button.addEventListener('click', () => sortByColumn(table, cell, button))
  })
}

/* --------------------------------------------------------------- tabs */

/**
 * The ARIA tab pattern: a roving tabindex, automatic activation, and a panel
 * per tab found by `aria-controls`.
 *
 *   Left/Right   previous/next tab, wrapping
 *   Home/End     first/last tab
 *
 * Moving focus selects, which is the APG default and saves a keystroke over
 * requiring Enter or Space, and is the right choice here because every panel
 * is already in the document and switching one is cheap.
 *
 * Selection is driven off `aria-selected` and shown or hidden with `hidden`
 * rather than a class, so an application inspecting the DOM sees the same
 * state a screen reader is told about.
 */
function selectTab(tabs, tab) {
  tabs.forEach((candidate) => {
    const selected = candidate === tab
    candidate.setAttribute('aria-selected', String(selected))
    candidate.tabIndex = selected ? 0 : -1

    const panel = document.getElementById(candidate.getAttribute('aria-controls'))
    if (panel) panel.hidden = !selected
  })
}

function initTabs(root = document) {
  root.querySelectorAll('[data-wsu-tabs]').forEach((wrapper) => {
    if (wrapper.dataset.wsuTabsBound) return

    /**
     * A tab set whose component layer already owns selection is left alone.
     *
     * Vue's Tabs holds the selected id in reactive state (a controlled
     * v-model) and writes aria-selected and hidden from it. Binding here too
     * puts two handlers on one button: the same failure table sorting already
     * documents for the same reason, one press selecting and immediately
     * reverting because Vue's re-render and this listener each think they own
     * the attribute last.
     */
    if (wrapper.dataset.wsuTabs === 'component') return

    const tabs = [...wrapper.querySelectorAll('[role="tab"]')]
    if (!tabs.length) return
    wrapper.dataset.wsuTabsBound = 'true'

    function focusTab(index) {
      const tab = tabs[(index + tabs.length) % tabs.length]
      tab.focus()
      selectTab(tabs, tab)
    }

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => selectTab(tabs, tab))

      tab.addEventListener('keydown', (event) => {
        const keys = {
          ArrowLeft: () => focusTab(index - 1),
          ArrowRight: () => focusTab(index + 1),
          Home: () => focusTab(0),
          End: () => focusTab(tabs.length - 1),
        }

        if (keys[event.key]) {
          event.preventDefault()
          keys[event.key]()
        }
      })
    })
  })
}

/* ----------------------------------------------------------------- carousel */

/**
 * A carousel, built as `Tabs` with two extra buttons.
 *
 * The dots are exactly the tab pattern above, roving tabindex included, and
 * reuse `selectTab()` unchanged: a dot's `aria-controls` finds its slide the
 * same way a tab's finds its panel, so the same function keeps `aria-selected`,
 * `tabindex` and `hidden` in agreement whichever control moved. Previous and
 * Next call it too, with whichever slide is next or previous to the one
 * currently selected, so an arrow key on a dot and a press of Next can never
 * disagree about which slide is showing.
 *
 * There is no autoplay and therefore nothing to pause. See the comment beside
 * `.wsu-carousel__slide` in components.css for why that is a decision rather
 * than an omission.
 *
 * `selectTab()` itself stays untouched, because `Tabs` shares it and does not
 * need this: moving focus onto a newly selected tab already gets it announced.
 * Previous and Next keep focus on themselves rather than moving it to a dot,
 * so nothing else on the page tells a screen reader user the slide changed.
 * Reported externally against the deployed 2.0.7 showcase: pressing either
 * button announced nothing. `choose()` below wraps `selectTab()` for every
 * carousel entry point, click, arrow key or Previous/Next, and writes the
 * newly selected dot's own name into `[data-wsu-carousel-status]`, a hidden
 * `role="status"` paragraph that starts empty in the markup and is never the
 * carousel region itself: a live region on the whole track would announce on
 * every autoplay tick if this carousel ever grew one.
 */
function activeCarouselIndex(tabs) {
  return Math.max(tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true'), 0)
}

function initCarousels(root = document) {
  root.querySelectorAll('[data-wsu-carousel]').forEach((wrapper) => {
    if (wrapper.dataset.wsuCarousel === 'component') return
    if (wrapper.dataset.wsuCarouselBound) return

    const tabs = [...wrapper.querySelectorAll('.wsu-carousel__tab')]
    if (!tabs.length) return
    wrapper.dataset.wsuCarouselBound = 'true'

    const status = wrapper.querySelector('[data-wsu-carousel-status]')

    function choose(tab) {
      selectTab(tabs, tab)
      if (status) status.textContent = tab.textContent.trim()
    }

    function focusTab(index) {
      const tab = tabs[(index + tabs.length) % tabs.length]
      tab.focus()
      choose(tab)
    }

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => choose(tab))

      tab.addEventListener('keydown', (event) => {
        const keys = {
          ArrowLeft: () => focusTab(index - 1),
          ArrowRight: () => focusTab(index + 1),
          Home: () => focusTab(0),
          End: () => focusTab(tabs.length - 1),
        }

        if (keys[event.key]) {
          event.preventDefault()
          keys[event.key]()
        }
      })
    })

    const step = (delta) => choose(tabs[(activeCarouselIndex(tabs) + delta + tabs.length) % tabs.length])

    wrapper.querySelector('.wsu-carousel__prev')?.addEventListener('click', () => step(-1))
    wrapper.querySelector('.wsu-carousel__next')?.addEventListener('click', () => step(1))
  })
}

/* --------------------------------------------------------------- code block */

/**
 * The copy button on a code block.
 *
 * Three pre-rendered states, one wrapper each, shown and hidden with `hidden`
 * rather than written in by script: an application inspecting the DOM sees
 * the same state a screen reader is told about, the same reasoning `[open]`
 * on the accordion and `hidden` on a tab panel already rest on. This function
 * only ever flips which one is visible.
 *
 * The result is announced through a `role="status"` region beside the
 * button rather than relying on the button's own text changing, because a
 * live region is the reliable way to have something spoken to a screen
 * reader user who is not currently focused elsewhere, and a button whose
 * visible content changes while it already has focus is not guaranteed to be
 * re-announced.
 */
const codeCopyTimers = new WeakMap()

function setCodeBlockState(block, state) {
  block.querySelectorAll('[data-wsu-codeblock-state]').forEach((el) => {
    el.hidden = el.getAttribute('data-wsu-codeblock-state') !== state
  })

  const status = block.querySelector('[data-wsu-codeblock-status]')
  if (!status) return

  const label = block.getAttribute('data-wsu-codeblock-label') || 'code'
  status.textContent =
    state === 'copied'
      ? `The ${label} was copied to the clipboard.`
      : state === 'failed'
        ? `The clipboard is not available. Select the ${label} and copy it with Control or Command C.`
        : ''
}

async function copyCodeBlock(block) {
  const source = block.querySelector('.wsu-codeblock__code')
  if (!source) return

  clearTimeout(codeCopyTimers.get(block))

  try {
    await navigator.clipboard.writeText(source.textContent ?? '')
    setCodeBlockState(block, 'copied')
  } catch {
    // A denied or unavailable clipboard is not an error the reader can act
    // on, but leaving the button silent would look like the press did
    // nothing at all.
    setCodeBlockState(block, 'failed')
  }

  codeCopyTimers.set(
    block,
    setTimeout(() => setCodeBlockState(block, 'idle'), 2500),
  )
}

function initCodeBlocks(root = document) {
  root.querySelectorAll('[data-wsu-codeblock]').forEach((block) => {
    const button = block.querySelector('[data-wsu-codeblock-copy]')
    if (!button || button.dataset.wsuCodeblockBound) return

    button.dataset.wsuCodeblockBound = 'true'
    button.addEventListener('click', () => copyCodeBlock(block))
  })
}

/* -------------------------------------------------------------- countdown */

/**
 * A count to a fixed moment.
 *
 * The digits are cosmetic. `[data-wsu-countdown-time]` is the one thing a
 * screen reader user needs: a single `<time>`, labeled by the sentence
 * beside it, carrying the whole remaining duration as ordinary text. It is
 * never written to a live region, because a region repeating itself every
 * second would drown out the rest of the page; a screen reader user reaches
 * it and reads the current value the same way they would any other text.
 *
 * The pause button is the WCAG 2.2.2 answer for a display that moves on its
 * own for more than five seconds with nothing essential about that movement.
 * It freezes the digits and the `<time>` text, never the target moment
 * itself, which keeps arriving on schedule whether the display is paused or
 * not. Once it arrives, the digits settle at zero, the ticking stops without
 * anyone pressing anything, and the button is removed because there is
 * nothing left to pause.
 */
const countdownTimers = new WeakMap()

function pad2(n) {
  return String(n).padStart(2, '0')
}

function countdownParts(remainingMs) {
  const totalSeconds = Math.floor(Math.max(0, remainingMs) / 1000)
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  }
}

/**
 * Write the remaining time into an already-bound countdown, and report
 * whether the target is still ahead of us. False is the caller's signal to
 * stop ticking: the interval that drives this only exists while there is
 * still time left to count down.
 */
function tickCountdown(el) {
  const target = Date.parse(el.getAttribute('data-wsu-countdown-target') ?? '')
  const remaining = Number.isNaN(target) ? 0 : target - Date.now()
  const parts = countdownParts(remaining)

  const write = (unit, value) => {
    const node = el.querySelector(`[data-wsu-countdown-${unit}]`)
    if (node) node.textContent = pad2(value)
  }
  write('days', parts.days)
  write('hours', parts.hours)
  write('minutes', parts.minutes)
  write('seconds', parts.seconds)

  // Kept accurate on every tick, same as the visible digits, because a <time>
  // whose datetime stops matching what it says is worse than one with no
  // datetime at all.
  const time = el.querySelector('[data-wsu-countdown-time]')
  if (time) time.setAttribute('datetime', `P${parts.days}DT${parts.hours}H${parts.minutes}M${parts.seconds}S`)

  if (remaining > 0) return true

  clearInterval(countdownTimers.get(el))
  countdownTimers.delete(el)

  const label = el.getAttribute('data-wsu-countdown-label') || 'The countdown'
  const status = el.querySelector('[data-wsu-countdown-status]')
  if (status) status.textContent = `${label} has ended.`

  const button = el.querySelector('[data-wsu-countdown-pause]')
  if (button) button.hidden = true

  return false
}

function startCountdown(el) {
  clearInterval(countdownTimers.get(el))
  if (!tickCountdown(el)) return
  countdownTimers.set(el, setInterval(() => tickCountdown(el), 1000))
}

function setCountdownPauseState(button, paused) {
  button.setAttribute('aria-pressed', String(paused))
  button.querySelectorAll('[data-wsu-countdown-pause-state]').forEach((span) => {
    span.hidden = span.getAttribute('data-wsu-countdown-pause-state') !== (paused ? 'paused' : 'running')
  })
}

function initCountdowns(root = document) {
  root.querySelectorAll('[data-wsu-countdown]').forEach((el) => {
    if (el.dataset.wsuCountdown === 'component') return
    if (el.dataset.wsuCountdownBound) return
    el.dataset.wsuCountdownBound = 'true'

    startCountdown(el)

    const button = el.querySelector('[data-wsu-countdown-pause]')
    if (!button) return

    button.addEventListener('click', () => {
      const paused = button.getAttribute('aria-pressed') === 'true'
      if (paused) {
        startCountdown(el)
      } else {
        clearInterval(countdownTimers.get(el))
        countdownTimers.delete(el)
      }
      setCountdownPauseState(button, !paused)
    })
  })
}

/* ---------------------------------------------------------------- rotator */

/**
 * A short list of facts, shown one at a time.
 *
 * Every item stays in the document and in the accessibility tree for the
 * whole time this runs; only which one currently carries
 * `data-wsu-rotate-active`, and therefore which one components.css renders at
 * full opacity, ever changes. A screen reader user who reaches this control
 * gets every item, in document order, regardless of which one happens to be
 * on screen at that moment, which is the same "give assistive technology the
 * complete, stable answer" reasoning the countdown above applies with one
 * `<time>` instead of a moving readout.
 *
 * The pause button exists for the same WCAG 2.2.2 reason as the countdown's:
 * this moves on its own, indefinitely, with nothing essential riding on the
 * rotation itself.
 *
 * Unlike the CSS motion the global `prefers-reduced-motion` rule in base.css
 * collapses, this is content replacing content on a timer, not a transition,
 * so it needs its own check: a reduced-motion reader who has settled on a
 * sentence should not have it swapped out from under them every five seconds
 * with no way to stop it beyond a control they may not have noticed yet.
 *
 * The preference is a default, not a prohibition, so it only decides whether
 * the rotation *starts itself*. Pressing the pause button (which, at rest, is
 * offering to resume) always starts it, because that press is the reader
 * asking for the motion regardless of what their OS prefers, the same way
 * `watchSystemTheme` above stops following the OS the moment someone picks a
 * theme for themselves. `data-wsu-rotate-manual` is that same "the user has
 * chosen" flag, scoped to one rotator instead of one whole page.
 *
 * `applyRotatorMotion` is also what the `change` listener on the media query
 * calls, so a preference flipped mid-session (System Settings, not a reload)
 * starts or stops every rotator that has not been touched by hand, on the
 * same "check live, do not read once" idiom `watchSystemTheme` already uses
 * for the color scheme.
 */
const rotatorTimers = new WeakMap()

function prefersReducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
}

function setRotatorPauseState(button, paused) {
  button.setAttribute('aria-pressed', String(paused))
  button.querySelectorAll('[data-wsu-rotate-pause-state]').forEach((span) => {
    span.hidden = span.getAttribute('data-wsu-rotate-pause-state') !== (paused ? 'paused' : 'running')
  })
}

function startRotator(el, items) {
  const interval = Number(el.getAttribute('data-wsu-rotate-interval')) || 5000
  clearInterval(rotatorTimers.get(el))
  rotatorTimers.set(
    el,
    setInterval(() => {
      const current = Math.max(items.findIndex((item) => item.hasAttribute('data-wsu-rotate-active')), 0)
      const next = (current + 1) % items.length
      items[current].removeAttribute('data-wsu-rotate-active')
      items[next].setAttribute('data-wsu-rotate-active', '')
    }, interval),
  )
}

function stopRotator(el, button) {
  clearInterval(rotatorTimers.get(el))
  rotatorTimers.delete(el)
  if (button) setRotatorPauseState(button, true)
}

/**
 * Start or stop `el` to match the live motion preference: whatever item is
 * currently marked active (the first one, on the paths that default it, or
 * whichever an author already marked, since a page is free to open on any
 * item) simply stays put instead of rotating away on its own.
 *
 * A no-op once the reader has pressed the pause button themselves; from then
 * on the button is the only thing that starts or stops this rotator.
 */
function applyRotatorMotion(el, items, button) {
  if (el.dataset.wsuRotateManual) return
  if (prefersReducedMotion()) {
    stopRotator(el, button)
  } else {
    startRotator(el, items)
    if (button) setRotatorPauseState(button, false)
  }
}

/**
 * Every bound rotator the reader has not already taken control of, restarted
 * or stopped together when the OS preference changes while the page is open.
 */
function watchRotatorMotion() {
  if (typeof matchMedia !== 'function') return
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => {
    document.querySelectorAll('[data-wsu-rotate-bound]').forEach((el) => {
      const items = [...el.querySelectorAll('.wsu-rotator__item')]
      if (items.length < 2) return
      applyRotatorMotion(el, items, el.querySelector('[data-wsu-rotate-pause]'))
    })
  })
}

function initRotators(root = document) {
  root.querySelectorAll('[data-wsu-rotate]').forEach((el) => {
    if (el.dataset.wsuRotate === 'component') return
    if (el.dataset.wsuRotateBound) return

    const items = [...el.querySelectorAll('.wsu-rotator__item')]
    if (items.length < 2) return
    el.dataset.wsuRotateBound = 'true'

    if (!items.some((item) => item.hasAttribute('data-wsu-rotate-active'))) {
      items[0].setAttribute('data-wsu-rotate-active', '')
    }

    const button = el.querySelector('[data-wsu-rotate-pause]')

    applyRotatorMotion(el, items, button)

    if (!button) return

    button.addEventListener('click', () => {
      el.dataset.wsuRotateManual = 'true'
      const paused = button.getAttribute('aria-pressed') === 'true'
      if (paused) {
        startRotator(el, items)
        setRotatorPauseState(button, false)
      } else {
        stopRotator(el, button)
      }
    })
  })
}

/* ----------------------------------------------------------------- toast */

/**
 * The notification queue, for the paths with no framework underneath them.
 *
 * `Toasts.vue` already does this itself, in `packages/vue/src/composables/
 * toasts.js`, because a Vue application raises a toast imperatively from
 * anywhere in its own code and needs a `push()` it can call from there. The
 * static, raw-PHP and Blade paths have no equivalent call site: a toast on
 * those paths is markup, whether it was already in the document when the page
 * arrived (a flash message, most often) or inserted by a page's own script,
 * the same way `wsu_dialog_start()` already expects a caller to write
 * `showModal()` themselves. What both need, once a `.wsu-toast` exists, is
 * identical: a per-toast timer, a dismiss button that works, and both paused
 * together while a pointer or focus is anywhere in the queue, resuming from
 * the full duration rather than from wherever the clock had reached, because
 * that is the only way "still there when you look back at it" is true rather
 * than luck. That is exactly what `toasts.js` already does, ported rather
 * than reinvented, so the two can never quietly disagree about how long
 * "long enough to read a sentence twice" is.
 *
 * `.wsu-toasts`/`.wsu-toast` are the classes every path already renders
 * identically, the same way `initTables` above finds its rows by
 * `.wsu-table__sort` rather than by a bespoke attribute nothing yet emits.
 * `data-wsu-toasts="component"`, set on `Toasts.vue`'s own region, is the
 * opt-out: the same mechanism `data-wsu-carousel="component"` and
 * `data-wsu-tabs="component"` already use, because binding here as well would
 * put two handlers on one dismiss button, the exact failure table sorting and
 * tabs both document already.
 *
 * A page that wants a shorter or a pinned-open toast sets
 * `data-wsu-toast-duration` (milliseconds; `0` pins it open, matching
 * `toasts.js`'s own `duration: 0`) on the toast itself; Blade's
 * `$attributes->merge()` already forwards whatever a caller passes to
 * `<x-wsu::toast>`, so this needs nothing changed there to work today.
 */
const DEFAULT_TOAST_DURATION = 8000
const toastTimers = new WeakMap()

function clearToastTimer(toast) {
  const timer = toastTimers.get(toast)
  if (timer) {
    clearTimeout(timer)
    toastTimers.delete(toast)
  }
}

/**
 * Leave the way Vue's own `<TransitionGroup>` does: `.wsu-toast-leave-active`
 * and `.wsu-toast-leave-to` are already defined once in components.css for
 * exactly that, so a toast departs identically whichever path rendered it
 * rather than this file inventing a second animation.
 *
 * `transitionend` does the removal; the timeout beside it is only a safety net
 * for a toast whose transition never resolves (already hidden by something
 * else, a background tab throttled past the point a frame lands), comfortably
 * longer than --wsu-duration-fast even before prefers-reduced-motion collapses
 * it further.
 */
function removeToast(toast) {
  clearToastTimer(toast)

  const finish = () => toast.remove()
  toast.addEventListener('transitionend', finish, { once: true })
  setTimeout(finish, 400)
  toast.classList.add('wsu-toast-leave-active')
  requestAnimationFrame(() => toast.classList.add('wsu-toast-leave-to'))
}

function toastDuration(toast) {
  const raw = toast.getAttribute('data-wsu-toast-duration')
  if (raw === null) return DEFAULT_TOAST_DURATION
  const parsed = Number(raw)
  return Number.isNaN(parsed) ? DEFAULT_TOAST_DURATION : parsed
}

function startToastTimer(toast) {
  const duration = toastDuration(toast)
  if (!duration) return // 0 pins a toast open, same as toasts.js
  clearToastTimer(toast)
  toastTimers.set(toast, setTimeout(() => removeToast(toast), duration))
}

/**
 * Every timer in `region`, cleared together: hovering or focusing anywhere in
 * the queue holds every message still, not only the one nearest the pointer,
 * matching `pauseToasts()` in toasts.js.
 */
function pauseToastRegion(region) {
  region.querySelectorAll('.wsu-toast').forEach(clearToastTimer)
}

/**
 * Every toast still in `region` restarts from its own full duration rather
 * than from wherever its clock had reached, matching `resumeToasts()`.
 */
function resumeToastRegion(region) {
  region.querySelectorAll('.wsu-toast').forEach(startToastTimer)
}

function bindToast(toast) {
  if (toast.dataset.wsuToastBound) return
  toast.dataset.wsuToastBound = 'true'

  // The dismiss button is always a direct child: message content, including
  // anything a caller put in the slot, lives inside .wsu-alert__body instead,
  // so this can never pick up a button that belongs to the message.
  toast.querySelector(':scope > button')?.addEventListener('click', () => removeToast(toast))
  startToastTimer(toast)
}

function initToasts(root = document) {
  root.querySelectorAll('.wsu-toasts').forEach((region) => {
    if (region.dataset.wsuToasts === 'component') return

    if (!region.dataset.wsuToastsBound) {
      region.dataset.wsuToastsBound = 'true'

      region.addEventListener('mouseenter', () => pauseToastRegion(region))
      region.addEventListener('mouseleave', () => resumeToastRegion(region))
      region.addEventListener('focusin', () => pauseToastRegion(region))
      // Only once focus has genuinely left the region, not merely moved
      // within it from one toast's dismiss button to the next.
      region.addEventListener('focusout', (event) => {
        if (region.contains(event.relatedTarget)) return
        resumeToastRegion(region)
      })
    }

    // Runs over every toast already bound as well as any just inserted: the
    // per-toast guard above makes repeating this free, the same way a Vue
    // subtree mounting into an already-wired page repeats initDrawers safely.
    // A page that appends a new .wsu-toast of its own only has to call
    // init() again, the same contract wsu_dialog_start() documents for
    // showModal().
    region.querySelectorAll('.wsu-toast').forEach(bindToast)
  })
}

/* ------------------------------------------------------------- app bar */

/**
 * Publish the app bar's real height as --wsu-app-bar-height.
 *
 * The sidebar sticks below the bar, and WayneUI 1.x did that with a hardcoded
 * `top: 51px` that broke as soon as the bar wrapped or the user enlarged text.
 * Measuring it means the layout survives both.
 */
function trackAppBarHeight() {
  const bar = document.querySelector('.wsu-app-bar')
  if (!bar || typeof ResizeObserver !== 'function') return

  const publish = () => {
    document.documentElement.style.setProperty(
      '--wsu-app-bar-height',
      `${bar.getBoundingClientRect().height}px`,
    )
  }
  new ResizeObserver(publish).observe(bar)
  publish()
}

/* -------------------------------------------------------------- bootstrap */

/**
 * Everything except the sprite, which is the one piece that is sometimes
 * deferred. One list, because there used to be two.
 *
 * The bootstrap below has two paths into this, and when they each named the
 * functions themselves they drifted: table sorting was added to one and not the
 * other, so it ran on the Vue paths, which call `init()` again on mount, and
 * nowhere else. The button was there and pressing it did nothing on three of
 * the four consumer paths. Anything added here now reaches every path by
 * construction rather than by being remembered twice.
 */
function initBehaviour(root) {
  initThemeToggles(root)
  initDrawers(root)
  initErrorSummary(root)
  initSearch(root)
  initTables(root)
  initTabs(root)
  initCarousels(root)
  initCodeBlocks(root)
  initCountdowns(root)
  initRotators(root)
  initToasts(root)
  trackAppBarHeight()
  watchSystemTheme()
  watchRotatorMotion()
}

export function init(root = document) {
  initBehaviour(root)
  initSprite(root)
}

/**
 * Whether this file is the copy `@waynestate/wayne-ui-vue`'s own production
 * build bundles in, rather than the standalone file the other three consumer
 * paths load directly.
 *
 * Replaced with the literal `true` by `packages/vue/vite.config.js`'s
 * `define`, and only for `vite build`, never for `vitest`: the generic sprite
 * tests in `packages/vue/test` import this exact module to exercise behavior
 * every consumer path shares, and must keep seeing the untouched fallback
 * below. Left as a free identifier everywhere else, which `typeof` reads as
 * `'undefined'` rather than throwing, so the plain `cpSync` copy this build
 * produces for `dist/wayne-ui-theme.js` (see packages/css/build.mjs, no
 * bundler pass at all) runs this file completely unmodified.
 */
// eslint-disable-next-line no-undef -- deliberately a free identifier; see the comment above.
const BUNDLED_FOR_VUE = typeof __WSU_VUE_BUNDLE__ !== 'undefined' && __WSU_VUE_BUNDLE__

// Apply the theme as early as possible. The inline snippet in <head> normally
// beats us to it; this is the fallback when a page only includes the module.
if (typeof document !== 'undefined') {
  applyTheme(resolveTheme())

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => init())
  } else {
    // Drawers, search, sorting and the theme toggles wire up immediately,
    // synchronously, the way they always have: a page interacted with the
    // instant it paints should not find its menu button inert because something
    // else this module does is still waiting on a promise.
    //
    // This is the path a module script always takes. A module is deferred, so
    // it runs once the document is already interactive and the branch above
    // never fires for it.
    initBehaviour(document)

    /**
     * The sprite is the one piece deferred, and only on this first, automatic
     * pass, and only for the three consumer paths that load this file
     * directly (static HTML, raw PHP, Blade).
     *
     * A bundler that imports this module as a dependency, which is what
     * @waynestate/wayne-ui-vue does, finishes evaluating it before the
     * importing script's own top-level code runs, because that is how ES
     * modules evaluate a dependency graph: every import is fully evaluated
     * before the code that imports it. The Vue plugin's
     * `app.use(WayneUI, { sprite })`, which sets `data-wsu-sprite` on <html>
     * for exactly this module to read, lives in that later code. Resolving
     * the sprite URL here synchronously reads the attribute before the
     * plugin has had the chance to set it, so it falls back to a guess based
     * on this module's own bundled location, a Vite chunk with no icons.svg
     * anywhere near it, and fetches a URL that 404s.
     *
     * A single macrotask used to be treated as a long enough wait, on the
     * reasoning that Inertia's own createInertiaApp() is async and resolves
     * the page component, then the plugin, then the mount, across several of
     * its own microtask hops, all queued ahead of this one. That is correct
     * exactly when resolving the page component costs only microtasks: an
     * eager `import.meta.glob(..., { eager: true })`, or a page already
     * sitting in the module cache. It stops being correct the moment the
     * page component is code-split, which is what every guide's own
     * `import.meta.glob('./Pages/**\/*.vue')` (lazy by default) produces:
     * resolving it is then a real dynamic `import()`, a network fetch for the
     * chunk, not a microtask, and that fetch reliably outlasts a same-tick
     * `setTimeout(0)`. Measured against a real production build, the guess
     * fired and 404d on every single load, not intermittently.
     *
     * So this path only ever fetches on its own guess for the three consumer
     * paths where that guess is also the final answer, because nothing else
     * is ever going to correct it: `@waynestate/wayne-ui-vue`'s own
     * production build skips this block entirely (BUNDLED_FOR_VUE is true)
     * and instead has its plugin's install() call initSprite() itself,
     * synchronously, immediately after data-wsu-sprite is set, which is the
     * only place that attribute's final value is actually known. See
     * packages/vue/src/plugin.js. useChromeRuntime() also calls init() again
     * once a Vue subtree has mounted, which re-fetches nothing either way:
     * injectSprite() only ever fetches once, successfully.
     */
    if (!BUNDLED_FOR_VUE) {
      setTimeout(() => initSprite(document), 0)
    }
  }
}

export default { init, setTheme, toggleTheme, applyTheme, resolveTheme, releaseDrawers }
