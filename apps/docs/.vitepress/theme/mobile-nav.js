/**
 * Keep the keyboard inside the mobile navigation panel, and close it on Escape.
 *
 * The default theme's panel locks body scroll and closes itself when the
 * viewport grows past the breakpoint, so it behaves like a drawer for a mouse.
 * For the keyboard it behaved like nothing at all. At 320px, five stops took
 * you through the panel and the sixth landed on the local nav button
 * underneath it, then on the outline button beside that, and then into the
 * documentation sidebar sitting off screen at x=-224. Escape did nothing. So a
 * keyboard user could open the menu and then tab through a page they could not
 * see, with no way back except finding the hamburger again.
 *
 * This site documents its own drawer as containing tab and closing on Escape,
 * which makes that a bad advertisement as well as a defect.
 *
 * The trigger is the first stop in the cycle rather than being excluded from
 * it. It is the only control still visible while the panel is open, it is what
 * Escape hands focus back to, and a menu whose own button is unreachable while
 * the menu is open is its own small trap.
 *
 * Everything is recomputed on each key rather than captured when the panel
 * opens, because the Reference group inside it collapses and expands and its
 * links come and go with it.
 */
const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

const panel = () => document.querySelector('.VPNavScreen')
const trigger = () => document.querySelector('.VPNavBarHamburger')

/** The tab cycle: the hamburger, then whatever is visible inside the panel. */
function stops() {
  const open = panel()
  if (!open) return []

  const inside = [...open.querySelectorAll(FOCUSABLE)].filter(
    (element) => element.getClientRects().length > 0,
  )

  const button = trigger()
  return button ? [button, ...inside] : inside
}

function onKeydown(event) {
  if (!panel()) return

  // The search dialog opens over the top of everything and runs its own key
  // handling, including its own Escape. Two handlers fighting over one key is
  // worse than the panel staying open for the moment the dialog is up.
  if (document.querySelector('.VPLocalSearchBox')) return

  if (event.key === 'Escape') {
    event.preventDefault()
    const button = trigger()
    button?.click()
    button?.focus()
    return
  }

  if (event.key !== 'Tab') return

  const order = stops()
  if (order.length === 0) return

  const at = order.indexOf(document.activeElement)
  const wrap = () => {
    event.preventDefault()
    order[event.shiftKey ? order.length - 1 : 0].focus()
  }

  // Focus is somewhere the panel has covered up. Bring it back.
  if (at === -1) return wrap()

  const next = event.shiftKey ? at - 1 : at + 1
  if (next >= 0 && next < order.length) return

  wrap()
}

/** Returns the function that removes the listener again. */
export function containMobileNav() {
  document.addEventListener('keydown', onKeydown, true)
  return () => document.removeEventListener('keydown', onKeydown, true)
}
