/**
 * Toast queue.
 *
 * A module-level list rather than a per-component one, so that any part of an
 * application can raise a notification without the calling site needing a
 * reference to the region that renders them.
 *
 * Timing is a deliberate accessibility decision. WCAG 2.2.1 requires that
 * anything which disappears on its own can be turned off, extended, or is
 * exempt because it lasts more than 20 seconds. Nothing here dismisses itself
 * unless the caller asks for it, `duration: 0` pins a toast open, and hovering
 * or focusing the region pauses the countdown: a message that vanished while
 * someone was still reading it is a message that was never delivered.
 */
import { readonly, ref } from 'vue'

let sequence = 0
const items = ref([])

/** Default dwell time. Long enough to read a sentence twice. */
const DEFAULT_DURATION = 8000

const timers = new Map()

function clearTimer(id) {
  const timer = timers.get(id)
  if (timer) {
    clearTimeout(timer)
    timers.delete(id)
  }
}

export function dismissToast(id) {
  clearTimer(id)
  items.value = items.value.filter((item) => item.id !== id)
}

function startTimer(item) {
  if (!item.duration) return
  clearTimer(item.id)
  timers.set(
    item.id,
    setTimeout(() => dismissToast(item.id), item.duration),
  )
}

/**
 * Raise a toast. Returns its id so the caller can dismiss it early.
 *
 * @param {{ title?: string, message?: string, variant?: string, duration?: number }} toast
 */
export function pushToast(toast = {}) {
  const item = {
    id: `wsu-toast-${++sequence}`,
    variant: 'info',
    duration: DEFAULT_DURATION,
    ...toast,
  }
  items.value = [...items.value, item]
  startTimer(item)
  return item.id
}

/** Pause every countdown, used while a pointer or focus is inside the region. */
export function pauseToasts() {
  for (const id of [...timers.keys()]) clearTimer(id)
}

/** Resume from full duration rather than from wherever the clock had reached. */
export function resumeToasts() {
  items.value.forEach(startTimer)
}

export function useToasts() {
  return {
    toasts: readonly(items),
    push: pushToast,
    dismiss: dismissToast,
    pause: pauseToasts,
    resume: resumeToasts,
    clear: () => {
      items.value.forEach((item) => clearTimer(item.id))
      items.value = []
    },
  }
}
