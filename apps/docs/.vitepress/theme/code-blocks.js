/**
 * A code block is a tab stop when it scrolls, and then it has a name.
 *
 * VitePress puts tabindex="0" on every <pre> it highlights, with no role and no
 * accessible name. That is right for the wide ones: a block that scrolls
 * sideways holds content a keyboard user cannot otherwise reach (2.1.1). It is
 * wrong for the rest. Measured at 1440px, eighteen of the twenty six blocks on
 * three sample pages did not scroll at all, so eighteen tab stops did nothing
 * and announced nothing on the way past.
 *
 * Removing them wholesale would take the wide ones with it, so the rule is the
 * reason rather than the element: measure, and keep the stop where the reason
 * holds. A stop that is kept gets a role and a name, because "group, HTML code,
 * scrollable" tells somebody why they have landed there and a bare <pre> does
 * not.
 *
 * role="group" rather than role="region": several blocks on a page would carry
 * the same name, and duplicate landmark names are their own problem. A group is
 * not a landmark and does not join the landmark list.
 *
 * Whether a block scrolls depends on the width it is rendered at and on which
 * code tab is showing, so this cannot be decided once. A ResizeObserver settles
 * all three cases with one mechanism: the first layout, a window that changes
 * width, and a panel going from hidden to visible, which is a resize from zero.
 */
const observer =
  typeof ResizeObserver === 'undefined'
    ? null
    : new ResizeObserver((entries) => {
        for (const entry of entries) apply(entry.target)
      })

/**
 * The language, taken from the label the page already shows.
 *
 * VitePress prints it in a <span class="lang"> above the block, so the name a
 * screen reader hears is the word a sighted reader sees. Inside the three-way
 * code tabs there is no such span and the tab itself is the label, which is
 * where the HTML, Blade and Vue names come from.
 */
function name(pre) {
  const block = pre.closest('[class*="language-"]')
  const shown = block?.querySelector(':scope > .lang')?.textContent?.trim()
  if (shown) return `${shown} code, scrollable`

  const panel = pre.closest('.wsu-tabs-block__panel')
  const tab = panel && document.getElementById(panel.getAttribute('aria-labelledby'))
  if (tab?.textContent.trim()) return `${tab.textContent.trim()} code, scrollable`

  return 'Code, scrollable'
}

function apply(pre) {
  if (pre.scrollWidth > pre.clientWidth) {
    pre.setAttribute('tabindex', '0')
    pre.setAttribute('role', 'group')
    pre.setAttribute('aria-label', name(pre))
    return
  }

  pre.removeAttribute('tabindex')
  pre.removeAttribute('role')
  pre.removeAttribute('aria-label')
}

/** Re-reads the page. Cheap enough to call on every navigation. */
export function nameScrollableCodeBlocks() {
  if (!observer) return

  observer.disconnect()

  for (const pre of document.querySelectorAll('pre.shiki')) {
    apply(pre)
    observer.observe(pre)
  }
}
