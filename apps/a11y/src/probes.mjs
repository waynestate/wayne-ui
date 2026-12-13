/**
 * In-page measurement probes.
 *
 * Every function here is serialised into the browser by page.evaluate(), so each
 * one has to be entirely self-contained: no imports, no shared helpers, no
 * closure over anything in this module. That is why the small utilities repeat
 * inside each probe rather than being hoisted. Hoisting them produces a
 * ReferenceError at runtime that looks exactly like a passing test with an empty
 * result.
 *
 * The probes report, the specs assert. Keeping the judgement in the spec file is
 * what makes a failure name the element and the criterion instead of saying
 * "expected true".
 */

/**
 * Every in-page reference, and whether the thing it points at exists.
 *
 * A link with href="#reason-error" where nothing in the document has that id is
 * silently dead: it focuses nothing, scrolls nowhere, and reports no error. An
 * error summary built that way looks correct in the markup, passes a test that
 * checks the link and a test that checks the field, and fails only for the
 * person using it, because neither test crossed the seam between the two.
 *
 * So this crosses the seam. Every attribute in this system that names an id is
 * resolved against the document it was written in:
 *
 *   href="#..." on a link, which is the navigation case
 *   href="#..." on an SVG <use>, which is how every icon is drawn
 *   the ARIA relationship attributes, which is how a control says what it
 *     labels, describes, controls or reports an error into
 *   for, form, list and headers, which are the HTML equivalents
 *
 * `#` and `#top` are excluded because they are defined to mean the top of the
 * document rather than an element, and a named anchor counts as a target
 * because HTML still resolves a fragment against `<a name>`.
 *
 * The <use> case needs the icon sprite to have been injected before this runs.
 * theme.js fetches the sprite, appends its symbols to the document and rewrites
 * each <use> to a bare fragment, so `href="#wsu-x"` resolves the moment that
 * finishes and dangles for the tick before it. Waiting for it is the caller's
 * job (see spriteSettled in src/open.mjs); the alternative, skipping <use>
 * entirely, would take every icon on every page out of the check to avoid one
 * timing problem.
 */
export function referenceReport() {
  const describe = (el) => {
    if (!el || el === document.documentElement) return 'html'
    const id = el.id ? `#${el.id}` : ''
    const cls =
      el.className && typeof el.className === 'string'
        ? `.${el.className.trim().split(/\s+/).slice(0, 2).join('.')}`
        : ''
    const parent = el.parentElement
    const index = parent ? [...parent.children].indexOf(el) + 1 : 0
    const text = (el.textContent || el.getAttribute('aria-label') || '')
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, 40)
    return `${el.tagName.toLowerCase()}${id}${cls}:nth-child(${index})${text ? ` "${text}"` : ''}`
  }

  // Attributes whose value is one id, or a space-separated list of them.
  const IDREF = [
    ['aria-labelledby', true],
    ['aria-describedby', true],
    ['aria-controls', true],
    ['aria-owns', true],
    ['aria-details', true],
    ['aria-errormessage', false],
    ['aria-flowto', true],
    ['aria-activedescendant', false],
    ['headers', true],
    ['for', false],
    ['form', false],
    ['list', false],
  ]

  const exists = (id) => {
    if (!id) return false
    let decoded = id
    try {
      decoded = decodeURIComponent(id)
    } catch {
      /* a malformed escape is not a valid id either, so fall through as written */
    }
    if (document.getElementById(decoded)) return true
    // A fragment still resolves against <a name>, which predates ids.
    return !!document.getElementsByName(decoded).length
  }

  const dangling = []
  const record = (el, attribute, value) =>
    dangling.push({ element: describe(el), attribute, target: `#${value}` })

  let anchors = 0
  let uses = 0
  let idrefs = 0

  for (const el of document.querySelectorAll('a[href], area[href]')) {
    const href = el.getAttribute('href')
    if (!href.startsWith('#')) continue
    const target = href.slice(1)
    // Defined to mean the top of the document rather than an element.
    if (target === '' || target.toLowerCase() === 'top') continue
    anchors++
    if (!exists(target)) record(el, 'href', target)
  }

  for (const el of document.querySelectorAll('use')) {
    const href = el.getAttribute('href') ?? el.getAttribute('xlink:href')
    // Anything with a path in front of the fragment is a reference to another
    // document, which is a network question rather than an id question.
    if (!href || !href.startsWith('#')) continue
    uses++
    if (!exists(href.slice(1))) record(el, 'href', href.slice(1))
  }

  for (const [attribute, isList] of IDREF) {
    for (const el of document.querySelectorAll(`[${attribute}]`)) {
      const raw = el.getAttribute(attribute).trim()
      if (!raw) continue
      // `for` on a <label> names a control; on anything else it is not an idref.
      if (attribute === 'for' && el.tagName !== 'LABEL' && el.tagName !== 'OUTPUT') continue
      for (const id of isList ? raw.split(/\s+/) : [raw]) {
        idrefs++
        if (!exists(id)) record(el, attribute, id)
      }
    }
  }

  return {
    checked: { anchors, uses, idrefs },
    spriteInjected: !!document.getElementById('wsu-icon-sprite'),
    dangling: dangling.slice(0, 25),
    danglingCount: dangling.length,
  }
}

/**
 * The landmark skeleton, counted rather than read.
 *
 * axe has rules for this and they sit under `best-practice`, which the axe spec
 * excludes for the vendored `.wsuheader` and `.wsufooter` subtrees. That
 * exclusion is right and it left a hole: a template shipped a banner and no
 * contentinfo and nothing anywhere noticed, because the only rule that would
 * have said so was switched off for a reason that had nothing to do with it.
 *
 * So the requirement is asserted directly instead. Every page in this system is
 * an application page with a bar at the top, content in the middle and a footer
 * at the bottom, so every page has exactly one banner, exactly one contentinfo
 * and exactly one main. Asserting "exactly one" on every page is also what makes
 * them all the same as each other, without any page having to know what the
 * others look like.
 *
 * Roles are computed here rather than read off an attribute, because almost none
 * of them are written down: <header> is a banner by virtue of not being inside a
 * sectioning element, and that is exactly the kind of fact that changes when
 * somebody wraps a template in one more <section>.
 */
export function landmarkReport() {
  const describe = (el) => {
    const id = el.id ? `#${el.id}` : ''
    const cls =
      el.className && typeof el.className === 'string'
        ? `.${el.className.trim().split(/\s+/).slice(0, 2).join('.')}`
        : ''
    return `${el.tagName.toLowerCase()}${id}${cls}`
  }

  /**
   * <header> and <footer> are only banner and contentinfo at the top level.
   * Inside a sectioning element they are that section's own header, with no
   * landmark role at all, which is why counting the tags is not the same
   * question as counting the landmarks.
   */
  const SECTIONING =
    'article, aside, main, nav, section, [role="article"], [role="complementary"], ' +
    '[role="main"], [role="navigation"], [role="region"]'

  const hidden = (el) => {
    if (el.closest('[aria-hidden="true"]')) return true
    /**
     * A landmark inside a collapsed disclosure is not reachable, and walking
     * the ancestors for display and visibility does not notice: measured in
     * this browser, a nav inside a closed details reports display block,
     * visibility visible and a real height, and was counted. checkVisibility
     * is the only thing that answers correctly, which matters here because
     * these counts are what say a page has exactly one banner or two
     * navigations with the same name.
     */
    if (typeof el.checkVisibility === 'function' && !el.checkVisibility()) return true
    for (let node = el; node; node = node.parentElement) {
      const s = getComputedStyle(node)
      if (s.display === 'none' || s.visibility === 'hidden') return true
    }
    return false
  }

  const roleOf = (el) => {
    const explicit = (el.getAttribute('role') || '').trim().split(/\s+/)[0]
    if (explicit) return explicit
    const tag = el.tagName.toLowerCase()
    if (tag === 'main') return 'main'
    if (tag === 'nav') return 'navigation'
    if (tag === 'aside') return 'complementary'
    if (tag === 'header' || tag === 'footer') {
      if (el.parentElement?.closest(SECTIONING)) return null
      return tag === 'header' ? 'banner' : 'contentinfo'
    }
    return null
  }

  const found = { banner: [], contentinfo: [], main: [], navigation: [], complementary: [] }

  for (const el of document.querySelectorAll(
    'header, footer, main, nav, aside, [role="banner"], [role="contentinfo"], [role="main"], ' +
      '[role="navigation"], [role="complementary"]',
  )) {
    const role = roleOf(el)
    if (!role || !(role in found)) continue
    if (hidden(el)) continue
    found[role].push(describe(el))
  }

  return {
    counts: Object.fromEntries(Object.entries(found).map(([role, list]) => [role, list.length])),
    found,
  }
}

/**
 * WCAG 1.4.10 Reflow.
 *
 * Two separate facts, because they fail for different reasons and one boolean
 * would hide which: the document must not scroll horizontally, and no visible
 * element may stick out past the viewport.
 *
 * An element inside a container that scrolls horizontally on purpose is not an
 * offender. 1.4.10 exempts content requiring a two-dimensional layout, which is
 * what .wsu-table-wrap is. An element clipped by an ancestor is not an offender
 * here either. That is content loss, measured by clippingReport, so that the
 * failure names the right criterion.
 */
export function reflowReport(tolerance = 1) {
  const describe = (el) => {
    if (!el || el === document.documentElement) return 'html'
    const id = el.id ? `#${el.id}` : ''
    const cls =
      el.className && typeof el.className === 'string'
        ? `.${el.className.trim().split(/\s+/).slice(0, 2).join('.')}`
        : ''
    const parent = el.parentElement
    const index = parent ? [...parent.children].indexOf(el) + 1 : 0
    const text = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)
    return `${el.tagName.toLowerCase()}${id}${cls}:nth-child(${index})${text ? ` "${text}"` : ''}`
  }

  /**
   * The visually-hidden idiom, recognised by construction rather than by class
   * name. An absolutely positioned box clipped to a pixel or two is not laid out
   * badly, it is hidden on purpose and delivered to assistive technology.
   *
   * Both idioms count: clip-path: inset(50%), which WayneUI's own .wsu-sr-only
   * uses, and the legacy clip: rect(0 0 0 0) in the official Wayne State
   * masthead. Matching on the technique rather than on a selector means a
   * consuming application's own utility class is recognised too.
   */
  const visuallyHidden = (el) => {
    for (let node = el; node && node !== document.body; node = node.parentElement) {
      const s = getComputedStyle(node)
      if (s.position !== 'absolute' && s.position !== 'fixed') continue
      const r = node.getBoundingClientRect()
      if (r.width > 2 || r.height > 2) continue
      if (s.overflow === 'hidden' || s.clipPath !== 'none' || (s.clip && s.clip !== 'auto')) return true
    }
    return false
  }

  const visible = (el) => {
    const s = getComputedStyle(el)
    if (s.display === 'none' || s.visibility === 'hidden' || s.contentVisibility === 'hidden') return false
    const r = el.getBoundingClientRect()
    return r.width > 0 && r.height > 0
  }

  const CLIPPED = new Set(['hidden', 'clip', 'auto', 'scroll', 'overlay'])
  const insideClipOrScroll = (el) => {
    for (let p = el.parentElement; p && p !== document.documentElement; p = p.parentElement) {
      const s = getComputedStyle(p)
      if (CLIPPED.has(s.overflowX) || CLIPPED.has(s.overflowY)) return true
    }
    return false
  }

  // The skip link rests translated off the top of the page and slides in on
  // focus. It is not overflowing anything.
  const parked = (el) => !!el.closest('.wsu-skip-link')

  const doc = document.documentElement
  const viewportWidth = doc.clientWidth
  const offenders = []

  for (const el of document.body.querySelectorAll('*')) {
    if (!visible(el) || visuallyHidden(el) || parked(el)) continue
    if (insideClipOrScroll(el)) continue

    const r = el.getBoundingClientRect()
    const overRight = r.right - viewportWidth
    const overLeft = -r.left
    if (overRight > tolerance || overLeft > tolerance) {
      offenders.push({
        element: describe(el),
        left: Math.round(r.left * 100) / 100,
        right: Math.round(r.right * 100) / 100,
        overflowBy: Math.round(Math.max(overRight, overLeft) * 100) / 100,
      })
    }
  }

  return {
    viewportWidth,
    documentScrollWidth: doc.scrollWidth,
    horizontalScrollBy: doc.scrollWidth - viewportWidth,
    offenders: offenders.slice(0, 25),
    offenderCount: offenders.length,
  }
}

/**
 * Content loss through clipping, which is the failure 1.4.4 (zoom) and 1.4.12
 * (text spacing) actually produce.
 *
 * A container that clips its own overflow and whose content is larger than it is
 * has lost that content: no scrollbar, no reflow, and no way to reach it. A
 * container that scrolls is fine. A control deliberately collapsed to nothing is
 * a resting state, not lost text. Something clipped to a pixel and handed to a
 * screen reader is hidden on purpose.
 */
export function clippingReport(tolerance = 1) {
  const describe = (el) => {
    if (!el || el === document.documentElement) return 'html'
    const id = el.id ? `#${el.id}` : ''
    const cls =
      el.className && typeof el.className === 'string'
        ? `.${el.className.trim().split(/\s+/).slice(0, 2).join('.')}`
        : ''
    const parent = el.parentElement
    const index = parent ? [...parent.children].indexOf(el) + 1 : 0
    const text = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)
    return `${el.tagName.toLowerCase()}${id}${cls}:nth-child(${index})${text ? ` "${text}"` : ''}`
  }

  const visuallyHidden = (el) => {
    for (let node = el; node && node !== document.body; node = node.parentElement) {
      const s = getComputedStyle(node)
      if (s.position !== 'absolute' && s.position !== 'fixed') continue
      const r = node.getBoundingClientRect()
      if (r.width > 2 || r.height > 2) continue
      if (s.overflow === 'hidden' || s.clipPath !== 'none' || (s.clip && s.clip !== 'auto')) return true
    }
    return false
  }

  /**
   * A folded preview with a working control to unfold it is a disclosure, not
   * lost text.
   *
   * The front pages show long agent prompts as their first ten lines and a
   * "Show the whole prompt" button, the way a closed <details> shows only its
   * summary. Everything past the fold is one press away, by pointer or by
   * keyboard, which is the opposite of what this probe exists to find. So a
   * clipped container is excused only when the page offers exactly that: a
   * rendered, enabled control with aria-expanded="false" whose aria-controls
   * names the clipped container or an element around it. Without that control,
   * or with one that is hidden or points somewhere else, the clipping is still
   * reported.
   */
  const folded = [...document.querySelectorAll('[aria-expanded="false"][aria-controls]')]
    .filter((control) => {
      if (control.disabled || control.closest('[inert]')) return false
      const style = getComputedStyle(control)
      if (style.display === 'none' || style.visibility === 'hidden') return false
      const r = control.getBoundingClientRect()
      return r.width >= 1 && r.height >= 1
    })
    .flatMap((control) => control.getAttribute('aria-controls').trim().split(/\s+/))
    .map((id) => document.getElementById(id))
    // The fold is showing its preview. A closed drawer is a different thing: it
    // shows nothing, and what is inside it is measured when it is open.
    .filter((target) => target && !target.closest('[inert]') && target.checkVisibility?.() !== false)
  const behindDisclosure = (el) => folded.some((target) => target === el || target.contains(el))

  const HIDES = new Set(['hidden', 'clip'])
  const offenders = []

  for (const el of document.querySelectorAll('body, body *')) {
    const s = getComputedStyle(el)
    if (s.display === 'none' || s.visibility === 'hidden') continue
    if (!HIDES.has(s.overflowX) && !HIDES.has(s.overflowY)) continue
    if (visuallyHidden(el)) continue
    if (behindDisclosure(el)) continue

    const r = el.getBoundingClientRect()
    // A control collapsed to nothing, which is the resting state of the
    // expanding search, is not clipped text.
    if (r.width < 1 || r.height < 1) continue

    const overX = HIDES.has(s.overflowX) ? el.scrollWidth - el.clientWidth : 0
    const overY = HIDES.has(s.overflowY) ? el.scrollHeight - el.clientHeight : 0
    if (overX <= tolerance && overY <= tolerance) continue

    // Only report where something readable is being cut off. A decorative box
    // overflowing by a pixel is not a 1.4.4 failure.
    if (!(el.textContent || '').trim()) continue

    offenders.push({
      element: describe(el),
      clippedX: Math.round(overX * 100) / 100,
      clippedY: Math.round(overY * 100) / 100,
      overflow: `${s.overflowX}/${s.overflowY}`,
    })
  }

  return { offenders: offenders.slice(0, 25), offenderCount: offenders.length }
}

/**
 * WCAG 1.4.12 Text Spacing, the overlap half.
 *
 * Only in-flow siblings are compared. Two boxes overlapping when neither is
 * positioned is unambiguous evidence that a fixed height or a fixed line-height
 * has stopped absorbing its content. Comparing everything against everything
 * else instead produces a long list of overlays sitting on top of the page,
 * which is what an overlay is for.
 *
 * Individual client rects are compared rather than the union bounding box, so an
 * inline element wrapping across two lines is not reported as overlapping the
 * sibling that legitimately sits in the gap.
 */
export function overlapReport(minimumOverlap = 2) {
  const describe = (el) => {
    if (!el || el === document.documentElement) return 'html'
    const id = el.id ? `#${el.id}` : ''
    const cls =
      el.className && typeof el.className === 'string'
        ? `.${el.className.trim().split(/\s+/).slice(0, 2).join('.')}`
        : ''
    const parent = el.parentElement
    const index = parent ? [...parent.children].indexOf(el) + 1 : 0
    const text = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)
    return `${el.tagName.toLowerCase()}${id}${cls}:nth-child(${index})${text ? ` "${text}"` : ''}`
  }

  const hasOwnText = (el) =>
    [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 0)

  const visuallyHidden = (el) => {
    for (let node = el; node && node !== document.body; node = node.parentElement) {
      const s = getComputedStyle(node)
      if (s.position !== 'absolute' && s.position !== 'fixed') continue
      const r = node.getBoundingClientRect()
      if (r.width > 2 || r.height > 2) continue
      if (s.overflow === 'hidden' || s.clipPath !== 'none' || (s.clip && s.clip !== 'auto')) return true
    }
    return false
  }

  const inFlow = (el) => {
    const s = getComputedStyle(el)
    if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0') return false
    if (s.position !== 'static' && s.position !== 'relative') return false
    if (s.float !== 'none') return false
    if (visuallyHidden(el) || el.closest('.wsu-skip-link')) return false
    return true
  }

  /**
   * Overlap is a question about layout, so it is asked in layout space.
   *
   * A client rect is the axis-aligned box around whatever was painted, so the
   * moment an ancestor is rotated every box in it grows by its own width times
   * the sine of the angle, and two lines that sit flush in layout report a
   * sliver of overlap that is nothing but the corners of their rotated boxes.
   * Measured on the showcase home page: the picture frame hangs at -0.7deg, and
   * a 174px alert title flush on the line below it read as overlapping it by
   * 174x2px at every width, in both themes, before any override was applied.
   *
   * A transform on the shared parent or anything above it moves every child
   * together, so it can never make two of them overlap. Those transforms are
   * lifted for the length of the measurement and put back exactly as they were.
   * A transform on one of the children themselves is left alone: that one does
   * move a box relative to its siblings, and if it lands on one, that is real.
   */
  const MOVED = ['transform', 'rotate', 'scale', 'translate']
  const movedCache = new Map()
  const moved = (el) => {
    if (!movedCache.has(el)) {
      const s = getComputedStyle(el)
      movedCache.set(el, MOVED.some((property) => s[property] && s[property] !== 'none'))
    }
    return movedCache.get(el)
  }
  const liftTransforms = (parent) => {
    const lifted = []
    for (let node = parent; node && node.nodeType === 1; node = node.parentElement) {
      if (!moved(node)) continue
      lifted.push([node, node.getAttribute('style')])
      for (const property of MOVED) node.style.setProperty(property, 'none', 'important')
      node.style.setProperty('transition', 'none', 'important')
    }
    return () => {
      for (const [node, style] of lifted) {
        if (style === null) node.removeAttribute('style')
        else node.setAttribute('style', style)
      }
    }
  }

  const offenders = []
  const parents = new Set()
  for (const el of document.body.querySelectorAll('*')) if (el.parentElement) parents.add(el.parentElement)

  for (const parent of parents) {
    const kids = [...parent.children].filter((el) => inFlow(el) && hasOwnText(el))
    if (kids.length < 2) continue

    const restore = liftTransforms(parent)
    const rectsByKid = new Map(
      kids.map((el) => [el, [...el.getClientRects()].filter((r) => r.width > 0 && r.height > 0)]),
    )
    restore()
    const rectsOf = (el) => rectsByKid.get(el)

    for (let i = 0; i < kids.length; i++) {
      for (let j = i + 1; j < kids.length; j++) {
        if (kids[i].contains(kids[j]) || kids[j].contains(kids[i])) continue
        let worst = null

        for (const a of rectsOf(kids[i])) {
          for (const b of rectsOf(kids[j])) {
            const w = Math.min(a.right, b.right) - Math.max(a.left, b.left)
            const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
            if (w > minimumOverlap && h > minimumOverlap && (!worst || w * h > worst.area)) {
              worst = { area: w * h, width: Math.round(w), height: Math.round(h) }
            }
          }
        }

        if (worst) {
          offenders.push({
            a: describe(kids[i]),
            b: describe(kids[j]),
            overlap: `${worst.width}x${worst.height}px`,
          })
        }
      }
    }
  }

  return { offenders: offenders.slice(0, 25), offenderCount: offenders.length }
}

/**
 * WCAG 2.5.8 Target Size (Minimum), with the spacing exception implemented.
 *
 * A target passes if it is at least 24x24 CSS px. An undersized one still passes
 * if a 24px-diameter circle centred on its bounding box intersects neither
 * another target nor another undersized target's circle.
 *
 * The exception is implemented properly because the official Wayne State
 * masthead genuinely depends on it. Its login link, search icon and Warrior
 * Strong lockup are all smaller than 24px, and that component is not ours to
 * restyle: forcing 44px onto the official search submit distorts the
 * background-image glyph it draws itself with. A harness that only knew the
 * 24x24 rule would leave two options, fail forever or exclude the masthead, and
 * excluding it would take the wayne.edu search field, the login link and the
 * wordmark out of the gate entirely.
 */
export function targetSizeReport() {
  const describe = (el) => {
    if (!el || el === document.documentElement) return 'html'
    const id = el.id ? `#${el.id}` : ''
    const cls =
      el.className && typeof el.className === 'string'
        ? `.${el.className.trim().split(/\s+/).slice(0, 2).join('.')}`
        : ''
    const parent = el.parentElement
    const index = parent ? [...parent.children].indexOf(el) + 1 : 0
    const text = (el.textContent || el.getAttribute('aria-label') || '')
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, 40)
    return `${el.tagName.toLowerCase()}${id}${cls}:nth-child(${index})${text ? ` "${text}"` : ''}`
  }

  const SELECTOR = [
    'a[href]',
    'button',
    'input:not([type="hidden"])',
    'select',
    'textarea',
    'summary',
    '[role="button"]',
    '[role="link"]',
    '[role="checkbox"]',
    '[role="radio"]',
    '[role="switch"]',
    '[role="tab"]',
    '[role="menuitem"]',
    '[tabindex]:not([tabindex="-1"])',
  ].join(',')

  const MIN = 24
  const RADIUS = MIN / 2

  const visuallyHidden = (el) => {
    for (let node = el; node && node !== document.body; node = node.parentElement) {
      const s = getComputedStyle(node)
      if (s.position !== 'absolute' && s.position !== 'fixed') continue
      const r = node.getBoundingClientRect()
      if (r.width > 2 || r.height > 2) continue
      if (s.overflow === 'hidden' || s.clipPath !== 'none' || (s.clip && s.clip !== 'auto')) return true
    }
    return false
  }

  const candidates = [...document.querySelectorAll(SELECTOR)].filter((el) => {
    if (el.disabled) return false // not a pointer target
    if (el.closest('[inert]')) return false
    const s = getComputedStyle(el)
    if (s.display === 'none' || s.visibility === 'hidden' || s.pointerEvents === 'none') return false
    if (visuallyHidden(el)) return false
    const r = el.getBoundingClientRect()
    if (r.width < 1 || r.height < 1) return false
    // The skip link rests translated off the top of the page. It is a target
    // only once focused, and the keyboard spec measures it in that state.
    if (el.closest('.wsu-skip-link') && r.bottom <= 0) return false
    return true
  })

  // A target nested inside another target is the same target as far as a pointer
  // is concerned, so only the outermost is measured.
  const targets = candidates.filter((el) => !candidates.some((other) => other !== el && other.contains(el)))

  const boxes = targets.map((el) => {
    const r = el.getBoundingClientRect()
    return {
      name: describe(el),
      left: r.left,
      top: r.top,
      right: r.right,
      bottom: r.bottom,
      width: r.width,
      height: r.height,
      cx: r.left + r.width / 2,
      cy: r.top + r.height / 2,
      undersized: r.width < MIN || r.height < MIN,
    }
  })

  const circleIntersectsRect = (cx, cy, radius, box) => {
    const nx = Math.max(box.left, Math.min(cx, box.right))
    const ny = Math.max(box.top, Math.min(cy, box.bottom))
    // Strictly less than: the criterion allows the circle to touch, not overlap.
    return Math.hypot(cx - nx, cy - ny) < radius - 0.01
  }

  const results = boxes.map((box) => {
    if (!box.undersized) {
      return {
        name: box.name,
        width: Math.round(box.width * 100) / 100,
        height: Math.round(box.height * 100) / 100,
        pass: true,
        via: 'size',
        conflicts: [],
      }
    }

    const conflicts = []
    for (const other of boxes) {
      if (other === box) continue
      // The circle must not intersect another target.
      if (circleIntersectsRect(box.cx, box.cy, RADIUS, other)) {
        conflicts.push({ with: other.name, reason: 'the 24px circle overlaps that target' })
        continue
      }
      // Nor another undersized target's circle.
      if (other.undersized && Math.hypot(box.cx - other.cx, box.cy - other.cy) < MIN - 0.01) {
        conflicts.push({ with: other.name, reason: 'the two 24px circles overlap' })
      }
    }

    return {
      name: box.name,
      width: Math.round(box.width * 100) / 100,
      height: Math.round(box.height * 100) / 100,
      pass: conflicts.length === 0,
      via: conflicts.length === 0 ? 'spacing' : 'none',
      conflicts: conflicts.slice(0, 4),
    }
  })

  return {
    total: results.length,
    bySize: results.filter((r) => r.via === 'size').length,
    bySpacing: results.filter((r) => r.via === 'spacing').length,
    failures: results.filter((r) => !r.pass),
  }
}

/**
 * The focus indicator, measured as a change rather than as a declaration.
 *
 * Asking "does the focused element have an outline" is wrong in both directions.
 * It misses the seated-control pattern, where the input clears its own ring and
 * the wrapper draws one with :focus-within, which is how both search fields in
 * this system work and is the correct way to build them. And it accepts a
 * permanent outline that never changes, which indicates nothing.
 *
 * So each candidate is focused and blurred, and the computed styles of the
 * element and its first few ancestors are compared across the two states. If
 * nothing an eye could see changed anywhere in that chain, there is no
 * indicator.
 *
 * Note that :focus-visible is heuristic in Chromium: it matches once the user
 * has interacted by keyboard. The spec presses Tab before calling this, so that
 * programmatic focus is treated the same way keyboard focus would be.
 */
export function focusIndicatorReport() {
  const describe = (el) => {
    if (!el) return 'none'
    if (el === document.body) return 'body'
    const id = el.id ? `#${el.id}` : ''
    const cls =
      el.className && typeof el.className === 'string'
        ? `.${el.className.trim().split(/\s+/).slice(0, 2).join('.')}`
        : ''
    const parent = el.parentElement
    const index = parent ? [...parent.children].indexOf(el) + 1 : 0
    const text = (el.textContent || el.getAttribute('aria-label') || '')
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, 40)
    return `${el.tagName.toLowerCase()}${id}${cls}:nth-child(${index})${text ? ` "${text}"` : ''}`
  }

  // Properties an eye can see. Colour and text-decoration are included because
  // an indicator does not have to be a ring, and a system is allowed to use
  // something else as long as it uses something.
  const WATCHED = [
    'outlineStyle',
    'outlineWidth',
    'outlineColor',
    'outlineOffset',
    'boxShadow',
    'backgroundColor',
    'backgroundImage',
    'borderTopColor',
    'borderTopWidth',
    'borderBottomColor',
    'borderBottomWidth',
    'color',
    'textDecorationLine',
    'textDecorationThickness',
    'opacity',
    'filter',
  ]

  const snapshot = (el) => {
    const chain = []
    let node = el
    for (let depth = 0; node && node !== document.body && depth < 4; depth++, node = node.parentElement) {
      const s = getComputedStyle(node)
      chain.push(WATCHED.map((p) => s[p]).join('|'))
    }
    return chain
  }

  const TABBABLE = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(',')

  const results = []

  for (const el of document.querySelectorAll(TABBABLE)) {
    if (el.closest('[inert]')) continue
    const s = getComputedStyle(el)
    if (s.display === 'none' || s.visibility === 'hidden') continue
    const r = el.getBoundingClientRect()
    if (r.width < 1 && r.height < 1) continue

    // Blur first. The spec presses Tab to put the browser into keyboard mode,
    // which leaves the first tabbable control already focused, and comparing an
    // already-focused element against itself reports the skip link as having no
    // indicator on every single page.
    el.blur()
    const before = snapshot(el)
    el.focus({ preventScroll: true })
    // Only judge elements that actually took focus. Something that refused it is
    // not a focus-indicator problem.
    if (document.activeElement !== el) {
      el.blur()
      continue
    }
    const after = snapshot(el)
    el.blur()

    const changedAt = after.findIndex((v, i) => v !== before[i])

    results.push({
      element: describe(el),
      changed: changedAt !== -1,
      // Where in the chain the indicator is drawn. 0 is the control itself, and
      // anything above that is the seated-field pattern, where the wrapper draws
      // the ring with :focus-within.
      drawnOn: changedAt,
    })
  }

  return {
    total: results.length,
    onSelf: results.filter((r) => r.drawnOn === 0).length,
    onAncestor: results.filter((r) => r.drawnOn > 0).length,
    failures: results.filter((r) => !r.changed).map((r) => r.element),
  }
}

/** What has focus right now, and whether it is somewhere a user can see. */
export function focusReport() {
  const describe = (el) => {
    if (!el || el === document.documentElement) return 'html'
    if (el === document.body) return 'body'
    const id = el.id ? `#${el.id}` : ''
    const cls =
      el.className && typeof el.className === 'string'
        ? `.${el.className.trim().split(/\s+/).slice(0, 2).join('.')}`
        : ''
    const parent = el.parentElement
    const index = parent ? [...parent.children].indexOf(el) + 1 : 0
    const text = (el.textContent || el.getAttribute('aria-label') || '')
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, 40)
    return `${el.tagName.toLowerCase()}${id}${cls}:nth-child(${index})${text ? ` "${text}"` : ''}`
  }

  const el = document.activeElement
  if (!el || el === document.body) return { element: el ? 'body' : 'none', isBody: true }

  const r = el.getBoundingClientRect()

  return {
    element: describe(el),
    isBody: false,
    tag: el.tagName.toLowerCase(),
    inDrawer: !!el.closest('.wsu-sidebar, [role="dialog"]'),
    rect: { x: r.x, y: r.y, width: r.width, height: r.height },
    // A focused element with no box at all is the 2.4.3 failure that matters:
    // the tab order stops somewhere nothing is drawn. Vertical position is not
    // checked, because the browser scrolls to the stop as it goes.
    hasBox: r.width > 0 && r.height > 0,
    withinViewportX: r.right > 0 && r.left < innerWidth,
  }
}

/**
 * Which regions are inert while an overlay is open.
 *
 * Walks the drawer's ancestor chain and collects every sibling at every level,
 * which is the set that has to be inert for the overlay to be an overlay.
 * Checking only the direct children of body is not enough, and that is exactly
 * the bug this probe was written to catch: when the drawer is nested several
 * levels down, inerting body's children marks everything except the branch the
 * drawer is in, and the entire page inside that branch stays tabbable.
 */
export function inertReport(selectors) {
  const drawer = document.querySelector(selectors.drawer)
  const backdrop = selectors.backdrop ? document.querySelector(selectors.backdrop) : null
  if (!drawer) return { found: false, shouldBeInert: [], leaked: [], drawerInert: false }

  const describe = (el) => {
    const cls =
      el.className && typeof el.className === 'string' ? `.${el.className.trim().split(/\s+/)[0]}` : ''
    return `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${cls}`
  }

  const shouldBeInert = []
  for (let node = drawer; node && node !== document.body; node = node.parentElement) {
    const parent = node.parentElement
    if (!parent) break
    for (const sibling of parent.children) {
      if (sibling === node) continue
      if (backdrop && (sibling === backdrop || sibling.contains(backdrop))) continue
      shouldBeInert.push({ element: describe(sibling), inert: sibling.hasAttribute('inert') })
    }
  }

  return {
    found: true,
    shouldBeInert,
    leaked: shouldBeInert.filter((r) => !r.inert).map((r) => r.element),
    drawerInert: drawer.hasAttribute('inert') || !!drawer.closest('[inert]'),
  }
}

/**
 * Which theme the page actually resolved, measured on the pixels.
 *
 * [data-theme] is what the script decided, and it is worth reporting, but it is
 * not evidence that anything on screen followed. Without JavaScript there is no
 * attribute at all and the only answer is the one the CSS produced, so the
 * surface and text colours are read off <body> and reduced to WCAG relative
 * luminance. "Dark" is then a surface darker than the text sitting on it, which
 * holds whatever the token values happen to be and does not restate them here.
 *
 * `history` comes from the observer recordThemeChanges installs. Its first entry
 * is the pre-paint snippet's answer, which is the one a user sees.
 */
export function themeReport() {
  const root = document.documentElement
  const rootStyle = getComputedStyle(root)
  const bodyStyle = getComputedStyle(document.body)

  const luminance = (colour) => {
    const parts = (colour.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number)
    if (parts.length < 3) return null
    const [r, g, b] = parts.map((channel) => {
      const c = channel / 255
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }

  const surface = bodyStyle.backgroundColor
  const text = bodyStyle.color

  return {
    attribute: root.getAttribute('data-theme'),
    classes: [...root.classList],
    // Drives the form controls and scrollbars the page does not paint itself.
    colorScheme: rootStyle.colorScheme,
    surfaceToken: rootStyle.getPropertyValue('--wsu-surface').trim(),
    surface,
    text,
    surfaceLuminance: luminance(surface),
    textLuminance: luminance(text),
    history: window.__wsuThemeHistory ?? null,
    // A page that rendered nothing has no theme problem either, so the specs can
    // check they are looking at something before they judge its colours.
    mainTextLength: (document.querySelector('main')?.textContent ?? '').trim().length,
  }
}

/**
 * WCAG 1.4.3 Contrast, measured against the pixels that were actually painted.
 *
 * axe reads `background-color` up the ancestor chain and gives up when it finds
 * something it cannot resolve. An element painted with a gradient has no
 * `background-color` at all, so the region reads as having no background, and
 * every piece of text on it is skipped rather than failed. That is not a corner
 * case here: the official university footer is a gradient, and text on it sat at
 * 1.30:1 through every green run this suite ever produced.
 *
 * So the background is read off a screenshot instead. The caller paints the page
 * with the glyphs made transparent and hands the image in, which leaves the
 * exact region each line of text occupies showing whatever is behind it: a
 * gradient, a photograph, a stack of half-transparent boxes, or nothing at all.
 * Whatever it is, it is what the user is looking through.
 *
 * Three details make it trustworthy rather than merely clever:
 *
 * Text is located by Range rather than by element box. A link containing an icon
 * and a word has a box that is mostly icon, and an icon drawn in `currentColor`
 * would report 1:1 against the text sitting beside it. The client rects of the
 * text node itself contain only the line boxes the glyphs were laid into.
 *
 * Each line is sampled across its width and height rather than at one point,
 * because a gradient is worst at one end and a single sample lands wherever it
 * happens to land. The worst sample is the one reported.
 *
 * And the mapping from layout coordinates to image pixels is verified, not
 * assumed. Every sample whose background the CSS can resolve on its own, a stack
 * of opaque solid colours with no image anywhere in it, is compared against the
 * pixel that was read for it. If those two disagree the screenshot is not
 * showing what the layout says, and the whole measurement is worthless rather
 * than merely wrong, so the caller fails on it instead of on the ratios.
 */
export async function paintedContrastReport(options) {
  const { image, minimumFontPx = 0 } = options

  const bitmap = await createImageBitmap(await (await fetch(image)).blob())
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
  const context = canvas.getContext('2d', { willReadFrequently: true })
  context.drawImage(bitmap, 0, 0)
  const pixels = context.getImageData(0, 0, bitmap.width, bitmap.height).data

  const describe = (el) => {
    if (!el || el === document.documentElement) return 'html'
    const id = el.id ? `#${el.id}` : ''
    const cls =
      el.className && typeof el.className === 'string'
        ? `.${el.className.trim().split(/\s+/).slice(0, 2).join('.')}`
        : ''
    const parent = el.parentElement
    const index = parent ? [...parent.children].indexOf(el) + 1 : 0
    return `${el.tagName.toLowerCase()}${id}${cls}:nth-child(${index})`
  }

  const parse = (colour) => {
    const parts = (colour.match(/[\d.]+/g) ?? []).map(Number)
    if (parts.length < 3) return null
    return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 }
  }

  const luminance = ({ r, g, b }) => {
    const channel = (value) => {
      const c = value / 255
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    }
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
  }

  const ratio = (a, b) => {
    const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
    return (light + 0.05) / (dark + 0.05)
  }

  const over = (top, bottom) => ({
    r: top.r * top.a + bottom.r * (1 - top.a),
    g: top.g * top.a + bottom.g * (1 - top.a),
    b: top.b * top.a + bottom.b * (1 - top.a),
    a: 1,
  })

  const pixelAt = (x, y) => {
    const px = Math.min(bitmap.width - 1, Math.max(0, Math.round(x)))
    const py = Math.min(bitmap.height - 1, Math.max(0, Math.round(y)))
    const i = (py * bitmap.width + px) * 4
    return { r: pixels[i], g: pixels[i + 1], b: pixels[i + 2], a: 1 }
  }

  /**
   * The background the stylesheet alone can account for: a chain of opaque
   * solid colours with no image, gradient or transparency anywhere in it. This
   * is only used to check the screenshot against the layout, never to judge
   * contrast, which is the whole point of the exercise.
   */
  const declaredBackground = (el) => {
    for (let node = el; node; node = node.parentElement) {
      const s = getComputedStyle(node)
      if (s.backgroundImage !== 'none') return null
      if (s.opacity !== '1' || s.filter !== 'none' || s.mixBlendMode !== 'normal') return null
      const colour = parse(s.backgroundColor)
      if (!colour) return null
      if (colour.a === 0) continue
      if (colour.a < 1) return null
      return colour
    }
    return null
  }

  /**
   * The visually hidden idiom, recognised by technique rather than by name.
   *
   * Text delivered to a screen reader and not to the eye is not painted, so
   * there is nothing behind it to measure and a sampler reads it as white on
   * white or whatever else happens to be there. Every one of those would be a
   * false positive, and a contrast check with false positives in it gets turned
   * off, which costs more than it saves.
   *
   * Matched on the construction, never on a class name. The three names in play
   * on these pages alone are `.wsu-sr-only`, `.wsuloginlabel` and the official
   * masthead's `.wsusearchicon span`, and the next component will invent a
   * fourth. What they share is the technique: taken out of flow, collapsed to a
   * pixel, and clipped. Both spellings of the clip count, `clip-path: inset(50%)`
   * and the legacy `clip: rect(0 0 0 0)`.
   *
   * Being small is not enough on its own and deliberately so. A control squashed
   * to nothing by a layout mistake is a real defect, and it stays measurable
   * here and stays reported by clippingReport, which is where content loss
   * belongs. What is excused is the clip, not the size.
   */
  const visuallyHidden = (el) => {
    for (let node = el; node && node !== document.body; node = node.parentElement) {
      const s = getComputedStyle(node)
      if (s.position !== 'absolute' && s.position !== 'fixed') continue
      const r = node.getBoundingClientRect()
      if (r.width > 2 || r.height > 2) continue
      if (s.overflow === 'hidden' || s.clipPath !== 'none' || (s.clip && s.clip !== 'auto')) return true
    }
    return false
  }

  const scrollLeft = scrollX
  const scrollTop = scrollY

  /**
   * The part of the document that is actually painted for this element, in
   * document coordinates.
   *
   * Two things clip: an ancestor that scrolls or hides its overflow, and the
   * edge of the photograph. The first matters because a wide table at 320px
   * puts most of its own cells outside its scroller, where nothing is painted
   * and nobody can see them without scrolling. The second matters because those
   * same cells sit past the right edge of the image, and reading a pixel there
   * means reading whatever the nearest edge happened to be.
   *
   * Sampling a point that is painted nowhere is worse than not sampling it. It
   * returns a colour, so it looks like an answer.
   */
  const clipOf = (el) => {
    let left = 0
    let top = 0
    let right = bitmap.width
    let bottom = bitmap.height

    for (let node = el.parentElement; node; node = node.parentElement) {
      const s = getComputedStyle(node)
      if (s.overflowX === 'visible' && s.overflowY === 'visible') continue
      const r = node.getBoundingClientRect()
      left = Math.max(left, r.left + scrollLeft)
      top = Math.max(top, r.top + scrollTop)
      right = Math.min(right, r.right + scrollLeft)
      bottom = Math.min(bottom, r.bottom + scrollTop)
    }

    return { left, top, right, bottom }
  }

  const findings = []
  let aligned = 0
  let misaligned = 0
  let samples = 0
  let measured = 0
  const skipped = { notPainted: 0, screenReaderOnly: 0, inactive: 0 }
  const drift = []

  for (const el of document.body.querySelectorAll('*')) {
    const owns = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())
    if (!owns) continue

    const style = getComputedStyle(el)
    if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) {
      skipped.notPainted++
      continue
    }
    /**
     * Content inside a closed disclosure is not painted, and none of the tests
     * above notice. Measured in the browser this suite runs: a paragraph inside
     * a collapsed <details> reports display block, visibility visible, content
     * visibility visible, a non zero height and a real offsetParent. Every
     * usual way of asking says it is on screen.
     *
     * checkVisibility is the only one that answers correctly, so it is asked
     * last and only about elements that already look painted. Without it the
     * accordion's own answers were measured against whatever the screenshot
     * happened to hold behind the collapsed panel, and thirty runs failed on
     * text nobody can see.
     *
     * The cost was noise rather than blindness: it invented failures instead
     * of hiding them. Noise is still worth removing, because a gate that fails
     * for reasons the reader cannot see is one people learn to wave through.
     */
    if (typeof el.checkVisibility === 'function' && !el.checkVisibility()) {
      skipped.notPainted++
      continue
    }
    if (visuallyHidden(el)) {
      skipped.screenReaderOnly++
      continue
    }
    // 1.4.3 exempts an inactive control, and the skip link is not on screen
    // until it is focused, so there are no pixels under it to read.
    if (el.closest('[disabled], [aria-disabled="true"], .wsu-skip-link') || el.disabled) {
      skipped.inactive++
      continue
    }
    measured++

    const size = parseFloat(style.fontSize)
    if (!(size >= minimumFontPx)) continue
    const weight = Number(style.fontWeight) || 400
    const large = size >= 24 || (size >= 18.66 && weight >= 700)
    const required = large ? 3 : 4.5

    const declared = declaredBackground(el)
    const colour = parse(style.color)
    if (!colour) continue

    let worst = null
    const clip = clipOf(el)

    for (const node of el.childNodes) {
      if (node.nodeType !== 3 || !node.textContent.trim()) continue
      const range = document.createRange()
      range.selectNodeContents(node)

      for (const box of range.getClientRects()) {
        // What is left of this line of text once everything clipping it has had
        // its say, in the coordinates of the photograph.
        const rect = {
          left: Math.max(box.left + scrollLeft, clip.left),
          top: Math.max(box.top + scrollTop, clip.top),
          right: Math.min(box.right + scrollLeft, clip.right),
          bottom: Math.min(box.bottom + scrollTop, clip.bottom),
        }
        rect.width = rect.right - rect.left
        rect.height = rect.bottom - rect.top
        if (rect.width < 2 || rect.height < 4) continue

        for (const fx of [0.03, 0.28, 0.5, 0.72, 0.97]) {
          for (const fy of [0.3, 0.5, 0.7]) {
            const x = rect.left + rect.width * fx
            const y = rect.top + rect.height * fy
            const painted = pixelAt(x, y)
            samples++

            if (declared) {
              const off =
                Math.abs(painted.r - declared.r) +
                Math.abs(painted.g - declared.g) +
                Math.abs(painted.b - declared.b)
              if (off <= 12) aligned++
              else {
                misaligned++
                if (drift.length < 5) {
                  drift.push({
                    element: describe(el),
                    at: `${Math.round(x)},${Math.round(y)}`,
                    declared: `rgb(${Math.round(declared.r)} ${Math.round(declared.g)} ${Math.round(declared.b)})`,
                    painted: `rgb(${painted.r} ${painted.g} ${painted.b})`,
                  })
                }
              }
            }

            const front = colour.a < 1 ? over(colour, painted) : colour
            const value = ratio(front, painted)
            if (!worst || value < worst.value) {
              worst = { value, painted, x, y }
            }
          }
        }
      }
    }

    if (!worst) continue
    if (worst.value + 0.005 >= required) continue

    findings.push({
      element: describe(el),
      text: (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 48),
      ratio: Math.round(worst.value * 100) / 100,
      required,
      fontPx: Math.round(size * 10) / 10,
      colour: style.color,
      background: `rgb(${worst.painted.r} ${worst.painted.g} ${worst.painted.b})`,
      at: `${Math.round(worst.x)},${Math.round(worst.y)} in the document`,
    })
  }

  return {
    image: { width: bitmap.width, height: bitmap.height },
    document: {
      width: document.documentElement.scrollWidth,
      height: document.documentElement.scrollHeight,
    },
    samples,
    measured,
    // What was left out and why, so the exclusions stay visible instead of
    // quietly growing until the check measures nothing.
    skipped,
    alignment: { aligned, misaligned, drift },
    failures: findings.sort((a, b) => a.ratio - b.ratio).slice(0, 25),
    failureCount: findings.length,
  }
}

/**
 * Every control on the page, what it is called, and whether anything is bound to
 * it.
 *
 * `wired` is answered from the record that recordListeners() keeps, which wraps
 * addEventListener before any of the page's own script runs and notes what was
 * bound where. Reading it back rather than asking the browser means a listener
 * Vue binds when it hydrates counts exactly like one a plain module binds on
 * load, which matters because two of these five paths do it the second way and
 * a check that only saw one of them would call the other dead.
 *
 * Nothing in this probe judges. A button with nothing bound to it may be a
 * defect or may be a demonstration, and only comparing one consumer path against
 * another can tell the difference, which is the spec's job.
 */
export function controlReport() {
  const describe = (el) => {
    const id = el.id ? `#${el.id}` : ''
    const cls =
      el.className && typeof el.className === 'string'
        ? `.${el.className.trim().split(/\s+/).slice(0, 2).join('.')}`
        : ''
    return `${el.tagName.toLowerCase()}${id}${cls}`
  }

  const named = (el) => {
    const labelled = el.getAttribute('aria-labelledby')
    if (labelled) {
      const text = labelled
        .split(/\s+/)
        .map((id) => document.getElementById(id)?.textContent ?? '')
        .join(' ')
        .trim()
      if (text) return text
    }
    const label = (el.getAttribute('aria-label') || '').trim()
    if (label) return label
    if (el.labels?.length) {
      const text = [...el.labels].map((l) => l.textContent).join(' ').trim()
      if (text) return text
    }
    const text = (el.textContent || '').trim()
    if (text) return text
    const placeholder = (el.getAttribute('placeholder') || '').trim()
    if (placeholder) return placeholder
    const alt = el.querySelector('img[alt]')?.getAttribute('alt')
    if (alt?.trim()) return alt.trim()
    const title = el.querySelector('svg > title')?.textContent
    if (title?.trim()) return title.trim()
    return (el.getAttribute('title') || el.getAttribute('value') || '').trim()
  }

  /**
   * The component a control belongs to, taken from its WayneUI class. This is
   * what makes one path comparable with another: the markup contract says every
   * path emits the same class names, so `.wsu-table__sort` names the same
   * control in Blade, in Vue and in a hand-written file.
   */
  const component = (el) => {
    const classes = typeof el.className === 'string' ? el.className.trim().split(/\s+/) : []
    return classes.filter((c) => c.startsWith('wsu-') && !c.startsWith('wsu-btn--')).sort().join(' ')
  }

  const ACTIVATION = new Set(['click', 'mousedown', 'pointerdown', 'keydown', 'keyup', 'keypress'])

  const boundOn = (el) => {
    const record = el.__wsuListeners
    if (!record) return []
    return [...record].filter((type) => ACTIVATION.has(type))
  }

  const SELECTOR = 'button, input[type="button"], input[type="submit"], input[type="reset"], [role="button"]'

  const controls = []
  for (const el of document.querySelectorAll(SELECTOR)) {
    const s = getComputedStyle(el)
    const type = (el.getAttribute('type') || '').toLowerCase()
    const submits = el.form && (type === 'submit' || type === 'reset' || (el.tagName === 'BUTTON' && type !== 'button'))

    controls.push({
      element: describe(el),
      component: component(el),
      name: named(el).replace(/\s+/g, ' ').slice(0, 60),
      // Whether it is on screen right now, which decides whether a user could
      // be pressing it right now. It has nothing to do with whether anything is
      // bound to it, so both are reported and the spec picks.
      visible: s.display !== 'none' && s.visibility !== 'hidden' && !el.closest('[hidden]'),
      wired: boundOn(el).length > 0,
      listeners: boundOn(el),
      submits: !!submits,
      hooks: [...el.attributes].map((a) => a.name).filter((n) => n.startsWith('data-wsu-')),
      states: ['aria-expanded', 'aria-pressed', 'aria-checked', 'aria-sort'].filter((a) =>
        el.hasAttribute(a),
      ),
    })
  }

  return {
    total: controls.length,
    controls,
    // Delegation would make a directly bound listener the wrong question, so the
    // spec is told whether anything up there is listening for a click at all.
    delegated: [document, document.documentElement, document.body].some((node) =>
      [...(node.__wsuListeners ?? [])].some((type) => type === 'click' || type === 'pointerdown'),
    ),
  }
}

/**
 * Every interactive affordance the page offers right now, by name.
 *
 * The suite already opens every page at 320, 768 and 1440, and until now nothing
 * compared one width against another. That is how a search field that existed
 * only in the desktop bar, and a primary navigation that no width below the
 * drawer breakpoint could reach, both went unnoticed through three viewports of
 * green runs.
 *
 * Affordances are named, not identified. What has to survive a change of width
 * is the ability to do the thing, not the element that offered it: a bar link
 * that becomes a drawer link, and a field that becomes a field behind a
 * disclosure, are both the same offer kept. Something that disappears is not.
 *
 * The name is paired with a coarse kind, somewhere to go against something to
 * fill in against something to press, and only because a page can have two
 * unrelated things with one name. A "Term" link in the bar and a "Term" select
 * in a form are not each other, and without the pairing the select stands in
 * for the link and the lost link is never reported.
 */
export function affordanceReport(options) {
  const { excludeWithin = [] } = options ?? {}

  const SELECTOR = [
    'a[href]',
    'button',
    'input:not([type="hidden"])',
    'select',
    'textarea',
    'summary',
    '[role="button"]',
    '[role="link"]',
    '[role="checkbox"]',
    '[role="radio"]',
    '[role="switch"]',
    '[role="tab"]',
    '[role="menuitem"]',
    '[tabindex]:not([tabindex="-1"])',
  ].join(',')

  const named = (el) => {
    const labelled = el.getAttribute('aria-labelledby')
    if (labelled) {
      const text = labelled
        .split(/\s+/)
        .map((id) => document.getElementById(id)?.textContent ?? '')
        .join(' ')
        .trim()
      if (text) return text
    }
    const label = (el.getAttribute('aria-label') || '').trim()
    if (label) return label
    if (el.labels?.length) {
      const text = [...el.labels].map((l) => l.textContent).join(' ').trim()
      if (text) return text
    }
    const text = (el.textContent || '').trim()
    if (text) return text
    const placeholder = (el.getAttribute('placeholder') || '').trim()
    if (placeholder) return placeholder
    const alt = el.querySelector('img[alt]')?.getAttribute('alt')
    if (alt?.trim()) return alt.trim()
    const title = el.querySelector('svg > title')?.textContent
    if (title?.trim()) return title.trim()
    return (el.getAttribute('title') || '').trim()
  }

  // Coarse on purpose. Anything finer stops a bar link matching the drawer link
  // that replaced it, which is the pattern this is meant to accept.
  const kind = (el) => {
    const role = (el.getAttribute('role') || '').toLowerCase()
    const tag = el.tagName.toLowerCase()
    if (role === 'link' || tag === 'a' || tag === 'area') return 'somewhere to go'
    if (tag === 'input' || tag === 'select' || tag === 'textarea') return 'something to fill in'
    return 'something to press'
  }

  // Case, punctuation and surrounding space are not the affordance. "Search:"
  // and "Search" are the same offer to the person using them.
  const key = (el, text) =>
    `${kind(el)}: ${text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .slice(0, 60)}`

  const rendered = (el) => {
    if (el.closest('[inert]')) return false
    for (let node = el; node; node = node.parentElement) {
      if (node.nodeType !== 1) break
      const s = getComputedStyle(node)
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false
      if (node.hasAttribute?.('hidden')) return false
    }
    const r = el.getBoundingClientRect()
    return r.width > 0 && r.height > 0
  }

  const found = new Map()
  for (const el of document.querySelectorAll(SELECTOR)) {
    if (excludeWithin.some((selector) => el.closest(selector))) continue
    if (!rendered(el)) continue
    const text = named(el).trim()
    if (!text) continue
    const name = key(el, text)
    if (!found.has(name)) found.set(name, `${text.slice(0, 40)} (${name.split(':')[0]})`)
  }

  return { names: [...found.keys()], examples: Object.fromEntries(found) }
}
