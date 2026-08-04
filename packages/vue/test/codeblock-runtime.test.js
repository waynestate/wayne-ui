/**
 * The code block's copy button, in the shared runtime.
 *
 * The button carries no logic in any of the four consumer paths; the actual
 * clipboard write, and the swap between the idle, copied and failed states,
 * lives once in @waynestate/wayne-ui-css/theme and every path loads the same
 * module. Lives in the Vue package for the same reason tabs-runtime.test.js
 * does: Vue imports the exact module every path shares, and jsdom gives it a
 * real DOM and a mockable clipboard to assert against.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { init } from '@waynestate/wayne-ui-css/theme'

const CODE_BLOCK = `
  <div class="wsu-codeblock" data-wsu-codeblock data-wsu-codeblock-label="install command">
    <div class="wsu-codeblock__head">
      <span class="wsu-codeblock__lang">bash</span>
      <button class="wsu-codeblock__copy" type="button" data-wsu-codeblock-copy>
        <span class="wsu-codeblock__copy-state" data-wsu-codeblock-state="idle">Copy</span>
        <span class="wsu-codeblock__copy-state" data-wsu-codeblock-state="copied" hidden>Copied</span>
        <span class="wsu-codeblock__copy-state" data-wsu-codeblock-state="failed" hidden>Press Control or Command C</span>
      </button>
    </div>
    <p class="wsu-codeblock__status" role="status" data-wsu-codeblock-status></p>
    <pre class="wsu-codeblock__pre"><code class="wsu-codeblock__code">npm install @waynestate/wayne-ui-vue</code></pre>
  </div>`

const button = () => document.querySelector('[data-wsu-codeblock-copy]')
const visibleState = () =>
  [...document.querySelectorAll('[data-wsu-codeblock-state]')]
    .find((el) => !el.hidden)
    ?.getAttribute('data-wsu-codeblock-state')
const status = () => document.querySelector('[data-wsu-codeblock-status]').textContent

/** Lets the microtasks copyCodeBlock() awaits settle before an assertion. */
const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

function setClipboard(impl) {
  Object.defineProperty(navigator, 'clipboard', { value: impl, configurable: true })
}

describe('the code block copy button in the shared runtime', () => {
  beforeEach(() => {
    document.body.innerHTML = CODE_BLOCK
  })

  afterEach(() => {
    // @ts-expect-error jsdom has no clipboard of its own; only ever set by a test.
    delete navigator.clipboard
  })

  it('copies the code element text, not the label or the language', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    setClipboard({ writeText })
    init(document)

    button().click()
    await flush()

    expect(writeText).toHaveBeenCalledWith('npm install @waynestate/wayne-ui-vue')
  })

  it('shows the copied state and announces it, then reverts to idle', async () => {
    vi.useFakeTimers()
    const writeText = vi.fn().mockResolvedValue(undefined)
    setClipboard({ writeText })
    init(document)

    expect(visibleState()).toBe('idle')
    button().click()
    await vi.advanceTimersByTimeAsync(0)

    expect(visibleState()).toBe('copied')
    expect(status()).toContain('copied to the clipboard')

    await vi.advanceTimersByTimeAsync(2500)
    expect(visibleState()).toBe('idle')
    vi.useRealTimers()
  })

  it('shows the failed state and a keyboard fallback when the clipboard rejects', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'))
    setClipboard({ writeText })
    init(document)

    button().click()
    await flush()

    expect(visibleState()).toBe('failed')
    expect(status()).toContain('Control or Command C')
  })

  it('shows the failed state when there is no clipboard at all', async () => {
    init(document)

    button().click()
    await flush()

    expect(visibleState()).toBe('failed')
  })

  it('binds once, so a second init does not double-write on one click', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    setClipboard({ writeText })
    init(document)
    init(document)

    button().click()
    await flush()

    expect(writeText).toHaveBeenCalledTimes(1)
  })
})
