/**
 * The front page's script.
 *
 * The page is complete without it: the first picture hangs, every number is
 * final, every word is present. This only adds the things that move, plus the
 * controls that go with them. Plain browser APIs, no framework, no network.
 *
 * Motion is gated twice. The <head> script adds .motion only when the system
 * has no reduced-motion request, and motionOn() checks again before anything
 * starts. If someone turns reduce motion on mid-visit, the page cools at once:
 * without .motion every animated state in front.css falls away.
 *
 * Sections: 1. setup  2. the wall  3. reveals and counters  4. the wipe
 *           5. the flip  6. small things  7. the easter egg (shh)
 */

const root = document.documentElement
const reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null
const motionOn = () => root.classList.contains('motion') && !(reduce && reduce.matches)

/* ---------------------------------------------------------------- 1. setup */


if (reduce && reduce.addEventListener) {
  reduce.addEventListener('change', (event) => {
    if (event.matches) root.classList.remove('motion')
  })
}

const hasObserver = 'IntersectionObserver' in window

/** Calls fn once, the first time an element is on screen. Everything shows at once without an observer. */
function onceVisible(elements, threshold, fn) {
  if (!hasObserver) {
    elements.forEach(fn)
    return
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        io.unobserve(entry.target)
        fn(entry.target)
      }
    },
    { threshold, rootMargin: '0px 0px -8% 0px' },
  )
  elements.forEach((element) => io.observe(element))
}

/* ------------------------------------------------------------- 2. the wall */

function initWall() {
  const wall = document.querySelector('[data-wall]')
  if (!wall) return

  const stage = wall.querySelector('[data-wall-stage]')
  const containers = [...wall.querySelectorAll('[data-scenes]')]
  const controls = wall.querySelector('[data-wall-controls]')
  const dots = [...wall.querySelectorAll('[data-wall-dot]')]
  const pauseButton = wall.querySelector('[data-wall-pause]')
  const pauseLabel = wall.querySelector('[data-wall-pause-label]')
  const bigTab = wall.querySelector('[data-tab-text]')
  const smallTab = wall.querySelector('[data-tab-text-small]')
  const count = containers[0].querySelectorAll('.scene').length
  const INTERVAL = 5000

  let index = 0
  let paused = !motionOn() // Reduced motion never auto-plays; the dots still work.
  let visible = true
  let hovering = false
  let timer = null

  controls.hidden = false

  function show(next) {
    index = (next + count) % count
    for (const container of containers) {
      container.querySelectorAll('.scene').forEach((scene, i) => {
        const active = i === index
        scene.classList.toggle('is-active', active)
        if (active) {
          scene.removeAttribute('aria-hidden')
          scene.removeAttribute('inert')
        } else {
          scene.setAttribute('aria-hidden', 'true')
          scene.setAttribute('inert', '')
        }
      })
    }
    const name = containers[0].querySelectorAll('.scene')[index].dataset.scene
    const title = wall.querySelector('.wsu-window__title')
    if (title) title.textContent = name
    bigTab.textContent = name
    smallTab.textContent = name
    dots.forEach((dot, i) => dot.setAttribute('aria-pressed', String(i === index)))
  }

  function schedule() {
    clearTimeout(timer)
    if (paused || !visible || hovering || !motionOn()) return
    timer = setTimeout(() => {
      show(index + 1)
      schedule()
    }, INTERVAL)
  }

  function setPaused(value) {
    paused = value
    pauseButton.setAttribute('aria-pressed', String(value))
    pauseLabel.textContent = value ? 'Play the pictures' : 'Pause the pictures'
    pauseButton.querySelector('[data-pause-icon="pause"]').hidden = value
    pauseButton.querySelector('[data-pause-icon="play"]').hidden = !value
    schedule()
  }

  dots.forEach((dot, i) =>
    dot.addEventListener('click', () => {
      show(i)
      // Choosing a picture means the reader wants that one to stay.
      setPaused(true)
    }),
  )
  pauseButton.addEventListener('click', () => setPaused(!paused))
  setPaused(paused)

  wall.addEventListener('pointerenter', () => {
    hovering = true
    schedule()
  })
  wall.addEventListener('pointerleave', () => {
    hovering = false
    schedule()
  })

  if (hasObserver) {
    new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        schedule()
      },
      { threshold: 0.2 },
    ).observe(wall)
  }

  // Pointer parallax: a few pixels, only for a fine pointer, only with motion.
  const fine = window.matchMedia && window.matchMedia('(pointer: fine)')
  if (fine && fine.matches) {
    let frame = 0
    wall.addEventListener('pointermove', (event) => {
      if (!motionOn()) return
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const box = wall.getBoundingClientRect()
        stage.dataset.live = ''
        stage.style.setProperty('--px', (((event.clientX - box.left) / box.width) * 2 - 1).toFixed(3))
        stage.style.setProperty('--py', (((event.clientY - box.top) / box.height) * 2 - 1).toFixed(3))
      })
    })
    wall.addEventListener('pointerleave', () => {
      stage.style.setProperty('--px', '0')
      stage.style.setProperty('--py', '0')
    })
  }
}

/* ------------------------------------------------- 3. reveals and counters */

function initReveals() {
  const targets = [...document.querySelectorAll('[data-reveal], .hang, .agree, .journey, .level')]
  onceVisible(targets, 0.15, (element) => element.classList.add('is-in'))
}

function initCounters() {
  const facts = document.querySelector('.facts')
  if (!facts) return
  const numbers = [...facts.querySelectorAll('[data-count]')]
  numbers.forEach((element, i) => element.closest('.facts__item').style.setProperty('--n', String(i)))

  onceVisible([facts], 0.5, () => {
    if (!motionOn()) return
    const started = performance.now()
    const DURATION = 1100
    const finals = numbers.map((element) => element.textContent)

    function tick(now) {
      const t = Math.min(1, (now - started) / DURATION)
      const eased = 1 - Math.pow(1 - t, 3)
      numbers.forEach((element, i) => {
        if (t === 1) {
          element.textContent = finals[i]
          return
        }
        const target = Number(element.dataset.count)
        const decimals = Number(element.dataset.decimals ?? 0)
        element.textContent = (target * eased).toFixed(decimals) + (element.dataset.suffix ?? '')
      })
      if (t < 1) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
}

/* ------------------------------------------------------------- 4. the wipe */

function initWipe() {
  const wipe = document.querySelector('[data-wipe]')
  if (!wipe) return
  const range = wipe.querySelector('[data-wipe-range]')

  range.hidden = false
  wipe.classList.add('wipe--live')

  const set = (value) => wipe.style.setProperty('--wipe', `${value}%`)
  range.addEventListener('input', () => set(range.value))
  set(range.value)

  // Once, when it first comes into view, scrub across to show it can be dragged.
  onceVisible([wipe], 0.6, () => {
    if (!motionOn()) return
    const started = performance.now()
    const DURATION = 1800
    function tick(now) {
      const t = Math.min(1, (now - started) / DURATION)
      // Out to the right, back past the left, home to the middle.
      const value = 50 + Math.sin(t * Math.PI * 2) * 38 * (1 - t * 0.2)
      range.value = String(value)
      set(value)
      if (t < 1) requestAnimationFrame(tick)
      else {
        range.value = '50'
        set(50)
      }
    }
    requestAnimationFrame(tick)
  })
}

/* ------------------------------------------------------------- 5. the flip */

function initFlip() {
  const button = document.querySelector('[data-flip]')
  const toggle = document.querySelector('[data-wsu-theme-toggle]')
  if (!button || !toggle) return
  button.hidden = false

  button.addEventListener('click', (event) => {
    if (!document.startViewTransition || !motionOn()) {
      toggle.click()
      return
    }
    const box = button.getBoundingClientRect()
    root.style.setProperty('--flip-x', `${event.clientX || box.left + box.width / 2}px`)
    root.style.setProperty('--flip-y', `${event.clientY || box.top + box.height / 2}px`)
    root.classList.add('is-flipping')
    const transition = document.startViewTransition(() => toggle.click())
    transition.finished.finally(() => root.classList.remove('is-flipping'))
  })
}

/* --------------------------------------------------------- 6. small things */

function initSmallThings() {
  document.querySelectorAll('[data-pulse]').forEach((button) => {
    const pulse = () => {
      button.classList.remove('is-pulsing')
      void button.offsetWidth
      button.classList.add('is-pulsing')
    }
    // The button pulses when a path is chosen, and when it is pressed.
    button.addEventListener('click', pulse)
  })
  document.querySelectorAll('.same [role="tab"]').forEach((tab) =>
    tab.addEventListener('click', () => {
      const button = document.querySelector('[data-pulse]')
      if (!button || !motionOn()) return
      button.classList.remove('is-pulsing')
      void button.offsetWidth
      button.classList.add('is-pulsing')
    }),
  )
}

/* -------------------------------------------------------- 7. the easter egg */

function initEgg() {
  const word = 'frame'
  let typed = ''
  let tag = null
  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    if (event.target && /^(input|textarea|select)$/i.test(event.target.tagName)) return
    typed = (typed + event.key.toLowerCase()).slice(-word.length)
    if (typed !== word) return
    typed = ''
    const straight = root.classList.toggle('is-straight')
    if (tag) tag.remove()
    tag = document.createElement('p')
    tag.className = 'front__level'
    tag.setAttribute('role', 'status')
    tag.textContent = straight ? 'Level.' : 'Crooked again. Charming.'
    document.body.append(tag)
    const mine = tag
    setTimeout(() => mine.remove(), 2600)
  })
}

/** Called once from Home.vue's onMounted, when the page's elements exist. */
export function initFront() {
  root.classList.add('js-ready')
  initWall()
  initReveals()
  initCounters()
  initWipe()
  initFlip()
  initSmallThings()
  initEgg()
}
