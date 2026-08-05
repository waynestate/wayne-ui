/**
 * The accessibility figures, and where each one comes from.
 *
 * The browser figures below are not typed in. They come from
 * src/generated/gates.json, which scripts/generate-gates.mjs produces by
 * asking Playwright to list the suites in apps/a11y with `--list`: the same
 * test trees `pnpm test:a11y` and `pnpm test:showcase` run, built in under a
 * second because listing them starts no browser and no example server. A
 * hand-maintained count is what put 465 on the home page while the suite it was
 * describing ran 743: eight files had each grown past the number recorded for
 * them, and six more had been added and never recorded at all. Reading the tree
 * instead of remembering it means a seventh file added tomorrow changes this
 * total the next time the site builds, without anyone editing a number here.
 *
 * The showcase suite is counted for the same reason. It lives in a Playwright
 * configuration of its own, because the server it needs is this site rather
 * than the five example applications, and while the generator asked only for
 * the default configuration the published figure left out every test measuring
 * the page the figure is printed on.
 *
 * The prose below it is still written by hand, because "what this checks and
 * why" is not something a test count can say. It is checked against the
 * suite's own file names, so an entry naming a file that does not exist would
 * be an immediate, obvious mismatch.
 *
 * The PHP, token and Vue figures are still literal, because deriving them
 * would mean running Composer and Vitest as part of a `vite build`, and those
 * suites do not have a `--list` that costs under a second the way
 * Playwright's does.
 *
 * Last verified against the repository on 2026-08-02.
 */
import gates from '../generated/gates.json'

/** Pull a suite's own count out of the generated file, loudly if it moved. */
function figureFor(file) {
  const count = gates.byFile[file]
  if (count === undefined) {
    throw new Error(
      `apps/a11y/tests/${file} is not in src/generated/gates.json. Either the file was renamed ` +
        `and this table still names the old one, or the generator did not see it.`,
    )
  }
  return String(count)
}

export const SUITES = [
  {
    id: 'axe',
    name: 'axe-core, every page, both themes, three widths',
    figure: figureFor('axe.spec.mjs'),
    unit: 'runs',
    detail:
      '10 pages times 2 themes times 3 viewport widths, plus a best-practice pass and runs with the navigation drawer open. Zero violations, with wcag2a, wcag2aa, wcag21a, wcag21aa and wcag22aa all in scope.',
    command: 'pnpm test:a11y',
    file: 'apps/a11y/tests/axe.spec.mjs',
  },
  {
    id: 'keyboard',
    name: 'Keyboard operability',
    figure: figureFor('keyboard.spec.mjs'),
    unit: 'tests',
    detail:
      'Covers 2.1.1, 2.1.2, 2.4.1, 2.4.3, 2.4.7 and 2.4.11. It tabs through up to 150 stops per page checking that every one is on screen and that focus never sticks, then screenshots each focused control and diffs it against the unfocused one, because a focus style that computes correctly and paints nothing is still invisible.',
    command: 'pnpm test:a11y',
    file: 'apps/a11y/tests/keyboard.spec.mjs',
  },
  {
    id: 'target-size',
    name: 'Target size, 2.5.8 with the spacing exception',
    figure: figureFor('target-size.spec.mjs'),
    unit: 'tests',
    detail:
      'Every target is either 24 by 24 CSS pixels or has a 24 pixel circle that intersects no other target. One test asserts the spacing exception is genuinely exercised, so that branch cannot rot untested.',
    command: 'pnpm test:a11y',
    file: 'apps/a11y/tests/target-size.spec.mjs',
  },
  {
    id: 'overlay',
    name: 'Focus management for the drawer and the search',
    figure: figureFor('overlay.spec.mjs'),
    unit: 'tests',
    detail:
      'Four facts per overlay: opening moves focus into it, the rest of the page is inert while it is open, Escape closes it, and focus returns to the control that opened it. The inert test presses Tab thirty times and asserts focus never leaves.',
    command: 'pnpm test:a11y',
    file: 'apps/a11y/tests/overlay.spec.mjs',
  },
  {
    id: 'text-spacing',
    name: 'Text spacing, 1.4.12',
    figure: figureFor('text-spacing.spec.mjs'),
    unit: 'tests',
    detail:
      'Line height 1.5, letter spacing 0.12em, word spacing 0.16em and 2em after every paragraph, injected as the user stylesheet the criterion describes. Then nothing may clip, overlap or scroll sideways. This is the criterion a fixed height breaks, which is why every control height in WayneUI is a min-block-size in rem.',
    command: 'pnpm test:a11y',
    file: 'apps/a11y/tests/text-spacing.spec.mjs',
  },
  {
    id: 'reflow',
    name: 'Reflow at 320 pixels, 1.4.10',
    figure: figureFor('reflow.spec.mjs'),
    unit: 'tests',
    detail:
      'No horizontal scrolling at 320 pixels, drawer open and closed. It also asserts that the root and the body are not hiding their own overflow, because clipping a reflow failure looks identical to fixing one.',
    command: 'pnpm test:a11y',
    file: 'apps/a11y/tests/reflow.spec.mjs',
  },
  {
    id: 'width-parity',
    name: 'What 1440 can do, 320 can still do',
    figure: figureFor('width-parity.spec.mjs'),
    unit: 'tests',
    detail:
      'Every affordance the wide layout offers (a search field, primary navigation, a sortable column) is checked for at 320, whether in place, behind a disclosure or inside the drawer. 1.4.10 asks for no loss of functionality on reflow, not only no horizontal scrollbar, and this is the half of that sentence a screenshot at 320 cannot confirm by itself.',
    command: 'pnpm test:a11y',
    file: 'apps/a11y/tests/width-parity.spec.mjs',
  },
  {
    id: 'zoom',
    name: 'Zoom to 200% and 400%, 1.4.4 and 1.4.10',
    figure: figureFor('zoom.spec.mjs'),
    unit: 'tests',
    detail:
      'A 1280 pixel window at 200% is a 640 pixel viewport and at 400% a 320 pixel one, which is why the 320 CSS pixels in 1.4.10 and 400% of 1280 are the same requirement written down twice.',
    command: 'pnpm test:a11y',
    file: 'apps/a11y/tests/zoom.spec.mjs',
  },
  {
    id: 'contrast',
    name: 'Contrast against the pixels actually painted',
    figure: figureFor('contrast.spec.mjs'),
    unit: 'tests',
    detail:
      'axe resolves a background by walking up for a background-color and gives up at a gradient, so text sitting on one is never measured. This photographs the page with the glyphs made transparent and reads the background straight out of the photograph, in both themes and at all three widths.',
    command: 'pnpm test:a11y',
    file: 'apps/a11y/tests/contrast.spec.mjs',
  },
  {
    id: 'landmarks',
    name: 'One banner, one contentinfo, one main',
    figure: figureFor('landmarks.spec.mjs'),
    unit: 'tests',
    detail:
      'The vendored masthead and footer are excluded from the best-practice axe pass this project does not own, and the landmark rules lived under that exclusion too. This checks the count directly, on every page, at every width, so a landmark laid out away below a breakpoint counts as absent.',
    command: 'pnpm test:a11y',
    file: 'apps/a11y/tests/landmarks.spec.mjs',
  },
  {
    id: 'controls',
    name: 'A control that looks operable has something behind it',
    figure: figureFor('controls.spec.mjs'),
    unit: 'tests',
    detail:
      'A sortable column header shipped as a button with nothing bound to it on three of four consumer paths, and no attribute or ARIA state tells a decorative button apart from a wired one. This asks whether a control that declares a WayneUI hook has a listener, and whether the same control behaves the same way on every path that renders it.',
    command: 'pnpm test:a11y',
    file: 'apps/a11y/tests/controls.spec.mjs',
  },
  {
    id: 'references',
    name: 'Every in-page reference resolves',
    figure: figureFor('references.spec.mjs'),
    unit: 'tests',
    detail:
      'An error summary once linked a failure to a field id nothing in the document had. Checks every href="#id", aria-labelledby, aria-describedby and aria-controls, twice per page: once at the widest viewport and once at 320 with the drawer open, because the runtime writes some of these references itself.',
    command: 'pnpm test:a11y',
    file: 'apps/a11y/tests/references.spec.mjs',
  },
  {
    id: 'theme',
    name: 'Theme resolution, ADR-0005',
    figure: figureFor('theme.spec.mjs'),
    unit: 'tests',
    detail:
      'An explicit stored choice wins, then prefers-color-scheme, then light, and an unrecognised stored value falls through to the operating system rather than to light. Checks what the page decided, what it painted and when it decided it, because the pre-paint snippet runs before theme.js does and a reader with the OS set to dark should never see the page open light and then turn.',
    command: 'pnpm test:a11y',
    file: 'apps/a11y/tests/theme.spec.mjs',
  },
  {
    id: 'harness',
    name: 'The harness testing itself',
    figure: figureFor('harness.spec.mjs'),
    unit: 'tests',
    detail:
      'Asserts the matrix is still 2 themes and 320, 768, 1440; that every consumer path is covered; that no page made a failed request; and that the assets copied into each example are byte-identical to packages/css/dist.',
    command: 'pnpm test:a11y',
    file: 'apps/a11y/tests/harness.spec.mjs',
  },
  {
    id: 'showcase',
    name: 'This site, held to the same bar',
    figure: String(gates.showcaseTests),
    unit: 'tests',
    detail:
      'apps/site is built with WayneUI, so a defect in the design system is a defect on this page. The same axe, reflow, zoom, text spacing, target size, keyboard and focus passes run against all five pages of it. The live previews are measured one document at a time: the page without the contents of its frames, then every frame as the document it is, because a preview carries the component’s own landmark names on purpose and merging them into the page would report a boundary as a collision.',
    command: 'pnpm test:showcase',
    file: 'apps/a11y/tests-showcase',
  },
  {
    id: 'visual',
    name: 'Visual regression on the chrome',
    figure: String(gates.visualTests),
    unit: 'snapshots',
    detail:
      'The masthead, the application bar, the sidebar and the page header, on both canonical templates, in both themes, at all three widths. Tolerance is one percent of pixels.',
    command: 'pnpm test:visual',
    file: 'apps/a11y/tests/visual.spec.mjs',
  },
]

/** Suites that are not part of the browser matrix but are still gates. */
/**
 * These three are still literal, not read out of a file the way the browser
 * figures above are.
 *
 * Vitest and Pest both have a fast, no-run listing mode (`vitest list`, `pest
 * --list-tests`), the same kind of thing Playwright's `--list` gives
 * generate-gates.mjs, but nothing here calls it: this file is bundled into the
 * page the reader's browser downloads, and Vitest and Pest are not things a
 * browser can run. Wiring that up means a small script under apps/site/scripts
 * shelling out to both at build time and writing a JSON file gates.mjs can
 * import, the same shape generate-gates.mjs already uses for Playwright. Until
 * that exists, re-run the commands below and correct the figure by hand.
 *
 * Checked against the repository on 2026-08-02:
 *   pnpm --filter @waynestate/wayne-ui-tokens exec vitest list | grep -c '>'
 *   pnpm --filter @waynestate/wayne-ui-vue exec vitest list | grep -c '>'
 *   ./vendor/bin/pest --test-directory=php/tests --list-tests | grep -c '^ - '
 */
export const UNIT_SUITES = [
  {
    id: 'tokens',
    name: 'Token contrast',
    figure: '139',
    unit: 'tests',
    detail:
      'One test per declared contrast pairing, plus a coverage check that every semantic text and brand token in both themes is gated against a surface, plus 31 assertions that each ramp stop still matches waynestate/base-site, plus one that #006666 appears nowhere.',
    command: 'pnpm --filter @waynestate/wayne-ui-tokens test',
    file: 'packages/tokens/test/contrast.test.mjs',
  },
  {
    id: 'vue',
    name: 'Vue components',
    figure: '247',
    unit: 'tests',
    detail: 'Includes an axe pass over each component and a test against the extracted markup contract.',
    command: 'pnpm --filter @waynestate/wayne-ui-vue test',
    file: 'packages/vue/test',
  },
  {
    id: 'php',
    name: 'Blade components and the framework-free helpers',
    figure: '221',
    unit: 'tests',
    detail:
      'The framework-free suite deliberately does not boot Laravel, so if any of it ever needs a container the raw-PHP audience has quietly lost the path again.',
    command: 'composer test',
    file: 'php/tests',
  },
]

/**
 * pages and, below, LIGHTHOUSE.audits are also still literal.
 *
 * Both come from PAGES and THEMES in apps/a11y/src/apps.mjs: pages is
 * PAGES.length, and a Lighthouse audit runs once per page per theme, so
 * audits is PAGES.length * THEMES.length. gates.json does not carry either
 * count today, only per-file test totals, and apps.mjs itself cannot be
 * imported here to compute them directly: this module ships to the browser,
 * and apps.mjs reads the filesystem to build the app registry, which does not
 * exist client-side. Reading it into gates.json is scripts/generate-gates.mjs's
 * job, outside this file.
 *
 * Checked against the repository on 2026-08-02:
 *   node -e "import('./apps/a11y/src/apps.mjs').then(m => console.log(m.PAGES.length, m.THEMES.length))"
 */
export const MATRIX = {
  pages: 10,
  showcasePages: gates.showcasePages,
  themes: 2,
  widths: [320, 768, 1440],
  browserTests: gates.browserTests,
  visualTests: gates.visualTests,
  get total() {
    return this.browserTests + this.visualTests
  },
}

export const LIGHTHOUSE = {
  required: 100,
  audits: 20,
  detail:
    'Accessibility only, desktop, no throttling. The threshold is a literal 1.0 in apps/a11y/lighthouse.mjs, with a comment explaining that negotiating it is how thresholds drift downwards.',
}

/**
 * The decisions the system makes so an application does not have to.
 * Each one names the criterion it is answering.
 */
export const DECISIONS = [
  {
    title: 'The current page is aria-current, not a class',
    criterion: '1.4.1',
    body: 'The stylesheet keys its highlight off aria-current="page", so the visible state and the announced state are the same fact and cannot drift. WayneUI 1.x emitted class="active" and nothing else, which conveyed the current page by color alone.',
  },
  {
    title: 'Every status carries an icon and a word',
    criterion: '1.4.1',
    body: 'A badge whose content is a colored dot is not something the component can produce. The staging ribbon says "Staging. Data here is not real" rather than turning the navigation bar maroon, which is what 1.x did.',
  },
  {
    title: 'Errors are text, wired to their field',
    criterion: '1.4.1, 3.3.1',
    body: 'Never the red border alone. aria-invalid comes from the same value that renders the message, and aria-describedby lists the hint and the error in DOM order, or is absent rather than empty.',
  },
  {
    title: 'Hidden means out of the tab order',
    criterion: '2.4.3',
    body: 'The navigation drawer closes with display: none, not a transform. A transformed drawer keeps its links focusable, so a keyboard user tabs into a menu that is not on screen, and nothing about the page looks wrong to anyone using a mouse.',
  },
  {
    title: 'The skip link moves focus, not just the scroll position',
    criterion: '2.4.1',
    body: 'It targets an element with tabindex="-1". A skip link that only scrolls leaves the next Tab press back at the top of the document, which makes the bypass mechanism do nothing.',
  },
  {
    title: 'Overlays use inert and the platform',
    criterion: '2.1.2',
    body: 'The dialog is a real dialog element using showModal, so the focus trap, the background inerting and the Escape handler come from the browser rather than from a script somebody has to maintain.',
  },
  {
    title: 'Pinch zoom is never disabled',
    criterion: '1.4.4',
    body: 'No maximum-scale and no user-scalable=no, asserted by a test. It is the most common mobile accessibility defect there is and it is invisible on a desktop.',
  },
  {
    title: 'The theme follows the operating system',
    body: 'A stored choice wins, then prefers-color-scheme, then light. Someone who has set their machine to dark has already said what they want, and should not have to say it again in every application. An unrecognised stored value falls back to the operating system rather than to light, so a corrupted preference cannot strand someone in a theme they did not choose and may not know how to leave. The pre-paint script and the CSS media query are tested against each other, because a page that resolves one theme in CSS and another in script flashes.',
  },
]

/** The exceptions. On the page, not in a footnote. */
export const LIMITS = [
  {
    title: 'Application bar controls are 36 pixels, which is AA and not AAA',
    body: 'Every other target in the system is 44 pixels, which is the 2.5.5 AAA figure. Inside the bar, where density genuinely matters because it is on screen on every page and never scrolls away, controls are 36. That clears the 24 pixel AA requirement in 2.5.8 by half again. The exception is bounded to the bar rather than applied wherever it would be convenient, and it is carried by its own token, so it is one value to find and one value to change if the trade is ever judged the wrong way round.',
  },
  {
    title: 'The official masthead is not ours to fix',
    body: 'The wayne.edu header and footer come from @waynestate/wsuheader and @waynestate/wsufooter and are rendered unmodified. Their login link, search icon and Warrior Strong lockup are all smaller than 24 pixels and pass 2.5.8 only through the spacing exception. Forcing 44 pixels onto them would distort marks the university owns. The best-practice axe pass excludes them for the same reason.',
  },
  {
    title: 'No assistive technology has been used on this system',
    body: 'Everything on this page is a machine check, and automated tooling finds somewhere between a third and a half of accessibility defects. There has been no testing with VoiceOver, NVDA or JAWS, and no review by an accessibility specialist. A green run means no defect a machine can see, which is a floor rather than a finding. A manual review is the next thing this system needs.',
  },
  {
    title: 'Headline type is not yet the brand face',
    body: 'The Identity Style Guide names Stratium 1 Black for headlines. No web license has been confirmed, so --wsu-font-family-display falls through to Lato Black. Pages are correct and not fully on brand. Swapping it is a one-token change that touches no component.',
  },
]
