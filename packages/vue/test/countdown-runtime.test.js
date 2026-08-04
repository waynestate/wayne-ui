/**
 * The countdown, in the shared runtime.
 *
 * The ticking carries no logic in any of the four consumer paths; it lives
 * once in @waynestate/wayne-ui-css/theme and every path loads the same
 * module. Lives in the Vue package for the same reason
 * codeblock-runtime.test.js does: Vue imports the exact module every path
 * shares, and jsdom gives it a real DOM and fake timers to assert against.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { init } from '@waynestate/wayne-ui-css/theme'

const countdown = (target) => `
  <div class="wsu-countdown" data-wsu-countdown data-wsu-countdown-target="${target}" data-wsu-countdown-label="Registration">
    <p class="wsu-countdown__label" id="countdown-label">Registration closes in</p>
    <time class="wsu-countdown__value" role="timer" aria-live="off" aria-labelledby="countdown-label" data-wsu-countdown-time datetime="P0DT0H0M0S">
      <span data-wsu-countdown-days>00</span>
      <span data-wsu-countdown-hours>00</span>
      <span data-wsu-countdown-minutes>00</span>
      <span data-wsu-countdown-seconds>00</span>
    </time>
    <button type="button" data-wsu-countdown-pause aria-pressed="false">
      <span data-wsu-countdown-pause-state="running">Pause</span>
      <span data-wsu-countdown-pause-state="paused" hidden>Resume</span>
    </button>
    <p data-wsu-countdown-status role="status"></p>
  </div>`

const days = () => document.querySelector('[data-wsu-countdown-days]').textContent
const hours = () => document.querySelector('[data-wsu-countdown-hours]').textContent
const minutes = () => document.querySelector('[data-wsu-countdown-minutes]').textContent
const seconds = () => document.querySelector('[data-wsu-countdown-seconds]').textContent
const time = () => document.querySelector('[data-wsu-countdown-time]')
const pauseButton = () => document.querySelector('[data-wsu-countdown-pause]')
const status = () => document.querySelector('[data-wsu-countdown-status]').textContent
const visiblePauseState = () =>
  [...document.querySelectorAll('[data-wsu-countdown-pause-state]')]
    .find((el) => !el.hidden)
    ?.getAttribute('data-wsu-countdown-pause-state')

describe('the countdown in the shared runtime', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2027-01-01T00:00:00-05:00'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('writes the remaining time on init, before the first tick', () => {
    document.body.innerHTML = countdown('2027-01-04T06:01:02-05:00')
    init(document)

    expect(days()).toBe('03')
    expect(hours()).toBe('06')
    expect(minutes()).toBe('01')
    expect(seconds()).toBe('02')
    expect(time().getAttribute('datetime')).toBe('P3DT6H1M2S')
  })

  it('ticks the seconds down once a second', () => {
    document.body.innerHTML = countdown('2027-01-01T00:00:05-05:00')
    init(document)

    expect(seconds()).toBe('05')
    vi.advanceTimersByTime(1000)
    expect(seconds()).toBe('04')
    vi.advanceTimersByTime(3000)
    expect(seconds()).toBe('01')
  })

  it('settles at zero, announces completion once, and removes the pause button', () => {
    document.body.innerHTML = countdown('2027-01-01T00:00:02-05:00')
    init(document)

    vi.advanceTimersByTime(2000)

    expect(seconds()).toBe('00')
    expect(status()).toBe('Registration has ended.')
    expect(pauseButton().hidden).toBe(true)

    // Nothing left to tick: advancing further does not throw or change anything.
    vi.advanceTimersByTime(5000)
    expect(seconds()).toBe('00')
  })

  it('freezes the display on pause and resumes counting from the real remaining time', () => {
    // Kept under a minute so the seconds digit is a plain countdown rather
    // than something that wraps at :00, which the assertions below compare.
    document.body.innerHTML = countdown('2027-01-01T00:00:50-05:00')
    init(document)

    pauseButton().click()
    expect(pauseButton().getAttribute('aria-pressed')).toBe('true')
    expect(visiblePauseState()).toBe('paused')

    const secondsAtPause = seconds()
    // Real time keeps moving while paused; the display must not.
    vi.advanceTimersByTime(10_000)
    expect(seconds()).toBe(secondsAtPause)

    pauseButton().click()
    expect(pauseButton().getAttribute('aria-pressed')).toBe('false')
    expect(visiblePauseState()).toBe('running')
    // Resuming reads the clock again rather than continuing from the frozen value.
    expect(Number(seconds())).toBeLessThan(Number(secondsAtPause))
  })

  it('binds once, so a second init does not double the interval', () => {
    document.body.innerHTML = countdown('2027-01-01T00:00:10-05:00')
    init(document)
    init(document)

    vi.advanceTimersByTime(1000)
    expect(seconds()).toBe('09')
  })
})
