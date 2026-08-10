/**
 * The carousel in the shared runtime, which is what the paths with no
 * component layer under them get.
 *
 * Vue's Carousel holds selection in reactive state and implements the
 * keyboard pattern itself; the static, raw-PHP and Blade paths render the same
 * dots and arrow buttons with nothing behind them, so this is what makes
 * pressing one of them do anything at all.
 *
 * The dots reuse the exact `selectTab()` the tab set uses, so most of this
 * mirrors tabs-runtime.test.js. What is specific to the carousel is that
 * Previous and Next drive the same selection a dot does, which is asserted
 * here rather than there.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { init } from '@waynestate/wayne-ui-css/theme'

const CAROUSEL = `
  <div class="wsu-carousel" data-wsu-carousel role="region" aria-roledescription="carousel" aria-label="Campus highlights">
    <div class="wsu-carousel__slides">
      <div class="wsu-carousel__slide" role="tabpanel" aria-roledescription="slide" id="highlight-panel-1" aria-labelledby="highlight-tab-1" tabindex="0">Apply for financial aid</div>
      <div class="wsu-carousel__slide" role="tabpanel" aria-roledescription="slide" id="highlight-panel-2" aria-labelledby="highlight-tab-2" tabindex="0" hidden>Extended advising hours</div>
      <div class="wsu-carousel__slide" role="tabpanel" aria-roledescription="slide" id="highlight-panel-3" aria-labelledby="highlight-tab-3" tabindex="0" hidden>Career fair</div>
    </div>
    <p class="wsu-carousel__status wsu-sr-only" role="status" data-wsu-carousel-status></p>
    <div class="wsu-carousel__controls">
      <button type="button" class="wsu-carousel__prev" aria-label="Previous slide"></button>
      <div class="wsu-carousel__dots" role="tablist" aria-label="Slides in Campus highlights">
        <button class="wsu-carousel__tab" type="button" role="tab" id="highlight-tab-1" aria-controls="highlight-panel-1" aria-selected="true" tabindex="0"><span class="wsu-sr-only">Slide 1: Apply for financial aid</span></button>
        <button class="wsu-carousel__tab" type="button" role="tab" id="highlight-tab-2" aria-controls="highlight-panel-2" aria-selected="false" tabindex="-1"><span class="wsu-sr-only">Slide 2: Extended advising hours</span></button>
        <button class="wsu-carousel__tab" type="button" role="tab" id="highlight-tab-3" aria-controls="highlight-panel-3" aria-selected="false" tabindex="-1"><span class="wsu-sr-only">Slide 3: Career fair</span></button>
      </div>
      <button type="button" class="wsu-carousel__next" aria-label="Next slide"></button>
    </div>
  </div>`

const dots = () => [...document.querySelectorAll('.wsu-carousel__tab')]
const selected = () => dots().map((t) => t.getAttribute('aria-selected'))
const dotIndexes = () => dots().map((t) => t.getAttribute('tabindex'))
const hiddenSlides = () => [...document.querySelectorAll('.wsu-carousel__slide')].map((p) => p.hidden)
const prev = () => document.querySelector('.wsu-carousel__prev')
const next = () => document.querySelector('.wsu-carousel__next')
const status = () => document.querySelector('[data-wsu-carousel-status]')

describe('carousel in the shared runtime', () => {
  beforeEach(() => {
    document.body.innerHTML = CAROUSEL
    init(document)
  })

  it('selects a dot on click and hides every other slide', () => {
    dots()[1].click()
    expect(selected()).toEqual(['false', 'true', 'false'])
    expect(hiddenSlides()).toEqual([true, false, true])
  })

  it('keeps a single dot stop with a roving tabindex', () => {
    expect(dotIndexes()).toEqual(['0', '-1', '-1'])
    dots()[2].click()
    expect(dotIndexes()).toEqual(['-1', '-1', '0'])
  })

  it('moves and selects with the arrow keys on a dot, wrapping at the ends', () => {
    dots()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    expect(selected()).toEqual(['false', 'true', 'false'])

    dots()[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
    expect(selected()).toEqual(['true', 'false', 'false'])
  })

  it('moves Next and Previous through the same selection a dot uses', () => {
    next().click()
    expect(selected()).toEqual(['false', 'true', 'false'])

    next().click()
    expect(selected()).toEqual(['false', 'false', 'true'])

    // Wraps past the last slide back to the first.
    next().click()
    expect(selected()).toEqual(['true', 'false', 'false'])

    // Previous wraps the other way, to the last slide.
    prev().click()
    expect(selected()).toEqual(['false', 'false', 'true'])
  })

  it('moves focus along with selection on a dot, so a screen reader lands in the slide it announced', () => {
    dots()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    expect(document.activeElement).toBe(dots()[1])
  })

  it('leaves Previous and Next alone; they do not move focus, so pressing one repeatedly stays put', () => {
    next().click()
    expect(document.activeElement).not.toBe(dots()[1])
  })

  it('leaves a carousel alone when a component layer says it owns selection', () => {
    // Vue's Carousel binds its own click and keydown handlers. Binding here as
    // well would put two handlers on one dot, the same failure tabs-runtime
    // already documents for its own set, one press selecting and immediately
    // reverting.
    document.body.innerHTML = CAROUSEL.replace(
      'class="wsu-carousel" data-wsu-carousel',
      'class="wsu-carousel" data-wsu-carousel="component"',
    )
    init(document)

    const dot = document.querySelector('.wsu-carousel__tab')
    expect(dot.dataset.wsuCarouselBound).toBeUndefined()

    dots()[1].click()
    expect(selected()).toEqual(['true', 'false', 'false'])
  })

  it('binds once, so a second init does not double-fire a selection', () => {
    init(document)
    dots()[1].click()
    expect(selected()).toEqual(['false', 'true', 'false'])
  })

  /**
   * Previous and Next keep focus on themselves rather than moving it to a
   * dot, so nothing else on the page tells a screen reader user the slide
   * changed. Reported externally against the deployed 2.0.7 showcase: pressing
   * either button reads as silence.
   */
  it('announces the new slide through the status paragraph when Next is pressed', () => {
    expect(status().textContent).toBe('')

    next().click()

    expect(status().textContent).toBe('Slide 2: Extended advising hours')
  })

  it('announces the new slide when Previous is pressed', () => {
    next().click()
    next().click()
    status().textContent = ''

    prev().click()

    expect(status().textContent).toBe('Slide 2: Extended advising hours')
  })

  it('announces the new slide when a dot is clicked', () => {
    dots()[2].click()
    expect(status().textContent).toBe('Slide 3: Career fair')
  })

  it('announces the new slide when a dot is reached by arrow key', () => {
    dots()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    expect(status().textContent).toBe('Slide 2: Extended advising hours')
  })

  it('never marks the whole carousel live, only the status paragraph', () => {
    // A live region on the track itself would announce on every autoplay
    // tick too. This carousel has no autoplay, but the markup discipline is
    // shared with the rotator that does, so the assertion stays here.
    const wrapper = document.querySelector('.wsu-carousel')
    expect(wrapper.getAttribute('aria-live')).toBeNull()
  })
})
