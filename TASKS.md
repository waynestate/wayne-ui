# TASKS.md

Ordered task list and current state. This is the handoff artifact: if nobody
touches this repository for a month, this file says where it was left.

```
- [x] done   - [ ] open   - [!] blocked, on whom
```

---

## Foundation

- [x] Monorepo scaffold. pnpm workspace, one Composer package at the root,
      Laravel as a `suggest` so the raw-PHP path needs no framework.
- [x] Design tokens. Ramps match `waynestate/base-site` stop for stop. Contrast
      minima declared on the tokens and enforced in both themes. 119 assertions.
- [x] CSS package. Semantic layer, daisyUI and shadcn-vue adapters, WSU chrome,
      components, self-hosted Lato, Lucide sprite, prebuilt bundles.
- [x] Markup contract. `scripts/extract-contract.mjs` extracts the two static
      templates to JSON; every other consumer path tests against it.
- [x] ESLint and Stylelint. `pnpm lint` runs clean.

## Consumer paths

- [x] Static HTML. `apps/examples/static-html`, both templates.
- [x] Raw PHP. `php/standalone` works with one `require` and no framework;
      `apps/examples/raw-php` demonstrates both templates.
- [x] Vue library. 35 components, no CSS emitted, behavior reused from
      `packages/css/src/theme.js`. 153 tests.
- [x] Laravel package. Provider, 29 Blade components, request-scoped
      breadcrumbs, Inertia middleware, install command. 403 assertions.
- [x] shadcn-vue registry. 8 items, theme variables generated from the tokens.
- [x] Vite and Vue SPA example.
- [x] Laravel Blade example app. `apps/examples/laravel-blade`, both templates:
      registration draws its nav from `config/wayne-ui.php`, catalog declares
      `:sidebar-items` inline. 212 assertions against the markup contract and
      the error bag.
- [x] Laravel Inertia example app. `apps/examples/laravel-inertia`, both
      templates, driven by `HandleWayneUi`'s five shared props. 208 PHP
      assertions on the props, 16 Vitest cases mounting the pages against the
      markup contract, since an Inertia response has no markup of its own to
      check server-side.

## Documentation and gates

- [x] Documentation site. A guide per consumer path, describing what the code
      does now rather than what it used to. A tokens page generated from
      `packages/tokens/dist/tokens.json`, contrast ratios included. Component
      pages generated from `components.mjs` and checked against the markup
      contract and the built stylesheet. The 1.x migration mapping, an
      accessibility statement, and a VPAT.
- [x] Accessibility harness. axe in both themes at three viewports, reflow at
      320px, 200% and 400% zoom, text spacing, target size including the 2.5.8
      spacing exception, keyboard and focus management.
- [x] Architecture decision records. 12, covering the tokens, the templates,
      theme resolution, the official chrome, the icon sprite and the boundary
      between a page's own styling and a WayneUI component's.
- [x] CI pipeline. Every job real, nothing `allow_failure`, publish and Pages
      manual. It has never run: this GitLab instance has no runners, so every
      gate the pipeline describes is a command someone types. `pnpm verify` is
      the one that runs them all.
- [x] Citadel fidelity harness (`apps/site/Dockerfile`) matches Citadel's real
      module set instead of enabling `mod_headers` for itself. It used to
      certify the headers in `.htaccess` as working when the real deployment
      target silently drops them, which is now the harness's own defect fixed;
      it fails the same way Citadel does until Citadel's image is fixed.
      `apps/site/citadel/health-check` (written by
      `apps/site/scripts/pack-citadel.mjs`) now asserts `mod_headers` is loaded
      via `apache2ctl -M`, so a deploy missing it reports unhealthy instead of
      looking fine. `public/v2/.htaccess` now sets
      `Access-Control-Allow-Origin: *`, scoped to that directory only, for the
      CDN fetch of the icon sprite. See `CITADEL-HANDOFF.md`.

## Blocked

- [!] Publish to npm and Packagist. Waiting on being added to the `waynestate`
      npm org and Packagist vendor. Nick is adding; expected before release.
      The package names already say `@waynestate/*` and `waynestate/wayne-ui`,
      so nothing renames on the day. Only the publish credentials are missing. The GitLab project stays at `enterprise-apps/wayne-ui`;
      repository location and package namespace are independent.
- [!] Refresh the university marks from MarComm's Digital Asset Management
      Library. The shield, wordmark and Warrior Strong currently come from the
      2017 copy in the 1.x package. The architecture is right, the source files
      are stale.
- [!] Confirm whether a web-licensed Stratium 1 Black exists. Until then
      `--wsu-font-display` falls through to Lato Black. Swapping it is a
      one-token change and touches no component.
- [x] Citadel's own images never enabled `mod_headers`, and Debian's Apache
      does not enable it by default either. Every Cache-Control, CORS and
      security header in `apps/site/citadel/public/.htaccess` is wrapped in
      `<IfModule mod_headers.c>`, which skips its contents rather than erroring
      when the module is absent, so the deployed showcase site served with no
      CSP, no nosniff, no Referrer-Policy and no cache headers while looking
      completely healthy. Eight years of it. Measured empirically:
      `debian:bullseye-slim` plus `apt-get install apache2` has no `headers` in
      `mods-enabled`, and building `apps/site/Dockerfile` with Citadel's module
      set reproduced the missing headers over a live `curl`. The module is now
      enabled on the 8.3, 8.4 and 8.5 Apache images in the separate `citadel`
      repository, merged to `master` and `pre-production`. Full detail is in
      `CITADEL-HANDOFF.md` at the repository root.
- [!] The same one-line change to Citadel's stretch `php-apache:7.2r1` image is
      still open. Nothing on this side depends on it, since the showcase runs on
      8.3, but any 7.2 application on the platform has the same silent gap.

## Next release

**What a version bump means here.** A release is not a version number. It is the
point at which every documented claim becomes true of something deployed. So a
bump carries all of the work needed to go from "the documentation says this" to
"this is deployed and behaves as worded", and nothing is deferred past it on the
grounds that the number can be raised again later. If a guide is wrong, the fix
ships in the release, not after it. If a page says a thing the artefact does not
do, one of the two changes before the tag exists.

The reason is that installation is the one thing there is no second chance at.
A reader who follows a broken guide does not file an issue, they conclude the
system does not work and leave.


- [x] Cut v2.0.1 so the Composer archive is what the package is rather than the
      whole repository. `.gitattributes` with `export-ignore` took effect from
      that tag. It could not be applied to v2.0.0, because Packagist serves the
      archive built from the tag that already exists.

      Measured again on v2.0.3, installed from Packagist into an empty
      directory: 120 files, 1.15 MB, and the top level is `composer.json`,
      `LICENSE.md`, `README.md` and `php/`. The earlier note here said 0.58 MB,
      which no longer matches anything and is corrected rather than kept.
- [ ] `php/tests` ships to every Composer consumer: 11 files, 218 KB, 19 percent
      of the package, to run a suite nobody downstream runs. `autoload-dev` is
      the only thing that references it, and dev autoloading is not installed
      for a consumer, so nothing downstream can even reach it. One line in
      `.gitattributes` fixes it and it takes effect from the next tag.

      Not worth a tag of its own. It is waste rather than a broken claim, and
      re-tagging to save 218 KB would spend a version number on nothing a
      reader can see.
- [x] npm trusted publishers. All three packages now name organization
      `waynestate`, repository `wayne-ui`, workflow `release.yml`, action
      `npm publish`. Verified by the workflow getting past the registry: the
      v2.0.2 dispatch failed at provenance rather than at authentication, which
      is only reachable once OIDC has been accepted. A trusted publisher cannot
      be configured for a package that does not exist, which is why 2.0.0 went
      out by other means and is recorded as finding 111.

      Worth knowing for the next person at that form: submitting it redirects to
      a security key challenge. If anything reloads the page before the key is
      touched, the connection is silently not saved and the form comes back
      empty, which reads as a click that did not register.
- [x] Revoke the granular access token generated for the 2.0.0 bootstrap. Done,
      and it was never used in the first place: `NPM_CONFIG_TOKEN` is not a real
      npm config, so the CLI fell through to browser authentication and the
      publish happened by passkey. Trusted publishing had already left it with
      nothing to be for.

      There is now no npm credential anywhere in this project: not in the
      repository, not in CI, not in an environment variable. Releases
      authenticate by OIDC at the moment of publishing and nothing persists
      between them.
- [x] v2.0.3 published to npm by OIDC, with no token anywhere in the pipeline.
      Verified against the registries rather than against the green tick:

      - All three at 2.0.3, and `latest` points at it.
      - Each carries a SLSA provenance attestation, which is what the missing
        `repository` field had been blocking.
      - `@waynestate/wayne-ui-vue` depends on `@waynestate/wayne-ui-css` at
        `2.0.3`, so pnpm's rewrite of `workspace:*` held.
      - Installed into an empty directory: all thirteen documented export
        subpaths resolve across the three packages.
      - Packagist serves v2.0.3 from the same tag.

      Every release after this one is a tag push.
- [x] Give the release mirror a permanent home. It spent its first four releases
      in a session scratchpad under `/private/tmp`, as the only clone with the
      GitHub remote and the squashed release history, one cleanup away from not
      existing. It is now at `../wayne-ui-mirror`.

      The location was only half of it. The procedure was unwritten, and the
      obvious way to do it is wrong: `git archive` honors `export-ignore`, so it
      ships the Composer subset and leaves everything else at the previous
      release, with the right file count and no error. That nearly went out as
      2.0.3. `scripts/release-mirror.mjs` now does it with `git read-tree` and
      proves every blob hash against HEAD before committing. `--check` reports
      what a release would change without touching anything.

      Recorded as ADR-0014, which closes D-012 and D-013.
- [x] The Packagist GitHub hook. In place and working: v2.0.3 appeared on
      Packagist from the tag push alone, and `composer require
      waynestate/wayne-ui:2.0.3` resolves it in an empty directory.

## Defects found by the 2.0.1 install verification

Every one was found by following a deployed guide from an empty directory
against the published packages. None were visible to any gate. All eight
blocking ones are closed; the full gate set is green at 252 PHP, 255 Vue, 743
examples, 285 showcase, 669 documentation.

**Closed**

- [x] daisyUI foreground unreadable on native-element components, 1.27:1 dark
      and 2.01:1 light. `base.css` shipped its form-element reset unlayered, and
      unlayered CSS beats layered regardless of specificity, so it overrode
      daisy's own foreground. Wrapped in `@layer base`, the layer Tailwind
      itself declares. All eight color roles and four alert roles now measure
      7.56:1 to 16.12:1. A second defect surfaced in the same pass:
      `--color-neutral-content` referenced `--wsu-on-inverse`, a token that has
      never existed, so every filled `btn-neutral` measured 1.00:1. `3030f4e`
- [x] The static HTML guide's CSP blocked the guide's own inline anti-flash
      script. Pinned with a `sha256-` hash, and the guide now tells a reader to
      read the hash off the browser's own violation message, because hashing the
      visible code fence gives the wrong value: the parsed script includes a
      newline a reader cannot see. `413984f`
- [x] The docked sidebar never appeared for any consumer with Tailwind.
      Preflight's `[hidden] { display: none !important }` cannot be beaten from
      `chrome.css` at all, because importance resolves before layer order and
      the earlier layer wins for important declarations. The runtime now removes
      the attribute when docked, which no rule can match. `main` measured 272px
      to 1168px at 1440. `4ab3c60`
- [x] The error summary did not take focus on the three non-Vue paths, and a
      comment claimed the runtime handled it. Finding 114. `4ab3c60`
- [x] A missing `wayne-ui-official.css` returned HTTP 200 and an identity-free
      page while its two sibling files threw. Two Pest cases added so it cannot
      return quietly. `5ec2810`
- [x] Registry items pointed at repository paths their audience cannot reach,
      the theme item alone styled nothing and never said the stylesheet was also
      needed, and `WsuDashboard.vue` was claimed but never installs outside Nuxt
      and Laravel. The stylesheet sentence went on `wsu-theme`, which every other
      item depends on, so one sentence reaches every install. `7bf08a6`
- [x] `laravel new --vue` scaffolds Tailwind 3 and no guide said so. Measured:
      the base stylesheet renders fully either way, `npm install` fails outright,
      `pnpm add` succeeds silently, and the adapters go inert with the build
      exiting 0. Also stopped the install command printing `-D` for packages that
      ship in the bundle. `4a752af`
- [x] The documented daisy snippet omitted `@import ".../daisy"`, so it compiled
      clean and left every daisy color undefined, not stock, undefined. `4a7f4ff`

**Closed in the second pass**

- [x] Both Laravel CSP recipes blocked the inline theme script they describe,
      and neither mentioned `img-src`. The shell now reads `Vite::cspNonce()`,
      Laravel's own per-response facility, null until an application opts in so
      output is unchanged otherwise. `6defb81`
- [x] The raw PHP recipe needed `data:` on `img-src` for the public template's
      masthead search icon, a base64 background image. The original fix missed
      it by verifying the internal template. `0eed715`
- [x] The Inertia wire-up called `resolvePageComponent` with the bare page name,
      so the guide's own first page threw and rendered nothing. `6defb81`
- [x] Every Inertia nav and sidebar link rendered with no `href`, because the
      middleware emitted `url` and the components read `href`. `bd739e2`
- [x] Breadcrumbs had the same mismatch one file over, and worse: with
      `link-as="Link"` Inertia filled the missing target with the current page's
      own path, so every crumb silently linked to the page already on screen.
      `a696ea4`
- [x] The sprite 404'd on every Inertia page load once the guide's own lazy
      glob code split the page, because resolving it became a network fetch
      that outlasted a same tick timeout. `e0b8923`
- [x] The drawer dropped focus to `body` at the trap boundary. Adjudicated
      rather than patched: not a 2.1.2 trap, but a real 2.4.3 gap in a windowed
      browser, roughly one press in ten, not a harness artifact as an earlier
      pass had assumed without testing. `e0b8923`

**Open**

- [ ] `select` appears in the internal template only, so its public side has no
      contract coverage. Noted while closing the other gaps.
      `qa/parity/contract-coverage-closed.md`
- [ ] Raw PHP has no native masthead or university footer variant, so those two
      are compared across three paths rather than four.
- [ ] `wsu-dialog__title` is unstyled and its class is inconsistent with the
      neighboring components.

- [ ] `apps/docs/.vitepress/data/components.mjs` uses the slug `table` for
      `DataTable` while the gallery and the registry both use `data-table`, so
      anything joining the three by slug silently fails to match for that one
      component. The registry generator now matches on `name` to work around it.
      Found while fixing the registry docs strings.
      `qa/adapters/registry-curated-fixes.md`

- [ ] `laravel new --vue` today scaffolds a shadcn-vue starter kit with `app.ts`
      rather than `app.js`, a lowercase `pages/` directory, and its own
      `AppShell.vue`. The Inertia guide assumes the older blank structure
      throughout, so a reader on a current Laravel installer is following
      instructions for an application they do not have. Found while fixing the
      guide's missing import; not the same defect and not fixed.
      `qa/claims/round4-blade-and-inertia.md`

- [ ] `apps/examples/laravel-inertia/resources/views/app.blade.php`'s pre-paint
      script has no nonce wired to it, unlike the pattern the guide itself now
      prints, so the example violates the recipe the guide gives its readers.
      `qa/claims/round4-static-and-php.md`

- [ ] `wsu-sidebar` drops the `primary-nav` slot, and `wsu-app-shell` composes
      it, so a shadcn consumer has no primary navigation at all below the
      breakpoint. That slot exists precisely so narrow viewport users can reach
      it, per `Sidebar.vue`'s own comment. Confirmed at 400px: the app bar nav
      hidden, the sidebar slot never rendered. `wsu-footer` drops `#mark` and
      `#meta` the same way. Both are hand written curated items, not generated
      wrappers. `qa/adapters/registry-wrapper-sweep.md`
- [ ] `wsu-countdown`, `wsu-text-rotate` and `wsu-code-block` install and render
      permanently inert unless the page calls `useChromeRuntime()`, which
      `AppShell` normally does once. No docs string mentions it. Proved to be a
      documentation gap rather than a wrapper defect by wiring the composable in
      and watching all three work.
- [ ] `wsu-toast`'s docs string tells the reader to add `wsu-toasts`, which is
      not a registry item. It 404s and the CLI fails fetching it.
- [ ] Eight registry items have no documentation entry at all: `app-search`,
      `sidebar-nav`, `masthead`, `official-header`, `official-footer`,
      `university-footer`, `textarea`, `radio-group`. Two of those, `masthead`
      and `university-footer`, are the same pair the contract map found least
      covered anywhere in the system.

- [ ] The footer's Warrior Strong mark measures 2.04:1 in dark theme on Blade
      and Vue. Those two nest a literal `<img>` hardcoded to the light theme
      file on top of a background that does swap; static HTML and raw PHP use an
      empty `role="img"` div whose background swaps correctly. Measured by
      sampling pixels, not judged. `qa/parity/behaviour-chrome.md`
- [ ] The public template's environment ribbon is baked into every page by
      Blade's `app-shell` and has no equivalent default in Vue's `AppShell`, so
      both live Vue examples omit it entirely.
- [ ] **Needs a decision, not a fix.** `@waynestate/wsuheader@2.2.2` ships a
      `dist/header.html` that static HTML, raw PHP and Blade render, and a
      `src/Header.vue` that Vue renders, and the two disagree: wrapper class
      `wsuheaderwrap` against `wsuwrap`, a different login label class, and
      `aria-label="Primary"` present on one and absent on the other. Same
      installed version, confirmed. So the four paths cannot render identical
      official chrome while we consume both artifacts. Either Vue renders the
      same HTML the other three do, losing the Vue component, or the divergence
      is documented as vendored and out of our hands.

- [ ] The documentation previews are not the components. Each is hand written
      HTML in `components.mjs`'s `preview` field, run against the real CSS and
      runtime but never rendered by mounting Vue, Blade or PHP. So a preview can
      differ from the component it depicts, silently and permanently, and
      several already do. Same shape as the templates being the contract: a
      parallel artifact with nothing comparing it to the real thing.
      `qa/claims/docs-previews.md`
- [ ] The preview theme switch does nothing on all 42 pages. `Preview.vue`
      recomputes the iframe `srcdoc` correctly, then `theme.js`'s `init()` runs
      inside that iframe and overwrites it from `resolveTheme()`. The docs
      site's own dark toggle shares the same `localStorage` key, so a reader's
      site wide choice dictates every preview regardless of the button.
- [ ] Toast's preview dismiss button does nothing: the preview markup omits the
      `.wsu-toasts` region the runtime binds against.
- [ ] The mobile drawer is never demonstrated as functional in any of the 42
      previews. `AppBar`'s preview also omits its own shipped theme toggle, and
      `Divider`'s HTML tab shows a different example than its Blade and Vue
      tabs.

- [ ] `Card`'s documented claim that `aria-labelledby` points the card region at
      its own title is false on Vue, Blade and static HTML alike. A bare
      `<div aria-labelledby>`, which is what the docs' own sample shows, exposes
      no name and no region without `role="region"`. Confirmed against a real
      accessibility tree. `qa/claims/a11y-claims-remaining.md`
- [ ] `Footer`'s mark carries `role="img"` and a name only on static HTML. Blade
      uses `<img alt>`, a different mechanism, and Vue's own documented usage
      renders no mark element at all. Three paths, three answers.
- [ ] `AppBar`'s theme toggle takes its accessible name from `aria-label` on Vue
      and static HTML, not from `.wsu-sr-only` as documented. Only Blade matches
      the claim.
- [ ] `EmptyState` emits no `role="status"` on Vue or static HTML. Found
      independently by the a11y claims audit and the forms parity sweep.
- [ ] `PageHeader` on static HTML never includes the h1 text in `<title>`,
      unlike the other three paths.
- [ ] `vue-spa` never renders Browser, Window, Phone or Terminal on either page,
      so the Vue rendering of all four mockup frames is unobservable. The
      components exist and pass their unit suite; the example omits them.
      `qa/parity/behaviour-content.md`
- [ ] Laravel Blade's registration page omits the `error` attribute on the
      Reason textarea that the other three paths set, so it demonstrates a clean
      field where they demonstrate the error state. Invisible to the contract
      check, which records a count and never compares it.

- [ ] The Inertia guide's wire-up block never imports `resolvePageComponent`.
      Pasted verbatim it throws `ReferenceError` and renders a blank page on
      every load. This is a second, different defect in the same block: the
      first was the wrong call signature, fixed in `6defb81`, and this one was
      invisible until that was fixed. `qa/claims/round4-blade-and-inertia.md`
- [ ] Inertia's own default progress bar injects a nonce-less `<style>` tag,
      which violates the CSP recipe the guide prints, on every load. Not our
      code, but the guide claims zero violations, so either the recipe gains an
      allowance with an honest explanation, or the guide tells the reader to
      disable the progress bar, or the claim changes.
- [ ] The Inertia checklist says focus should land in `<main>` after a visit.
      That works through a `router.on('finish')` handler that exists only in the
      example application and appears nowhere in the guide's own instructions,
      so a reader following the guide fails their own checklist.

- [ ] The canonical template carries a defect the contract then enshrines.
      `apps/examples/static-html/index.html:612` renders the empty state with no
      `role="status"` and an inline styled icon rather than `.wsu-icon--lg`,
      contradicting the unconditional claims in `components.mjs`.
      `EmptyState.vue` omits the role too. Invisible to the contract because
      `wsu-empty`'s extracted `a11y` array is empty, so there is nothing to
      require. The templates are what the contract is extracted from, so a
      defect there is not caught, it is propagated. `qa/parity/behaviour-forms.md`
- [ ] The error summary title is a `<p class="wsu-alert__title">` on Blade and
      raw PHP, never a heading, contradicting the documented claim that it is a
      heading so it appears in the outline. Vue renders a real heading.
- [ ] Blade's error summary combines `role="alert"` with programmatic focus,
      the double announcement Vue's own component comment is written to avoid.
- [ ] `dialog`, `toast`, `skeleton` and `radio-group` have no live instance in
      any of the five example applications. Markup exists on every path and
      nothing loads it, so no accessibility suite, no contract entry and no
      behavioral test has ever touched them. The same four the contract map
      found absent from both templates, for the same reason.

- [ ] **A form built from `Options::map()` submits the label instead of the
      value.** `map()` returns an associative array, `value => label`, which the
      Blade partials consume correctly. `RadioGroup.vue` and `Select.vue` type
      `options` as `Array` and `v-for` over it, so Vue iterates the object's
      values, each is a plain string, and both the value and the label collapse
      to the label. Rendered: `<option value="Fall 2027">Fall 2027</option>`.
      The identifier is gone and the server receives the display text.
      Confirmed by mounting. This is the only defect found today that corrupts
      data rather than presentation, and it warns only in a development build.
      `qa/parity/prop-key-audit.md`

- [ ] The contract compares attribute names and tag-name sets, never values.
      Link targets, text, order and counts are outside it, which is exactly
      where all six `href` versus `url` defects lived. Extending it to compare
      the values whose purpose is to point at something, `href`, `src`, `for`,
      `aria-controls`, `aria-describedby`, would have caught them in one run.
      Finding 116. `qa/parity/contract-coverage-map.md`
- [ ] Four components are absent from the contract only because the docs page
      never sets the `contract:` key: `badge`, `card`, `stat`, `tabs`. The data
      is already extracted. One line each.
- [ ] Four are in the static templates but were never added to the extractor's
      `COMPONENTS` list: `icon`, `button`, `select`, `checkbox`. `select` is in
      the internal template only.
- [ ] Four are genuinely absent from both static templates and so have never
      been compared across paths at all: `dialog`, `toast`, `skeleton`,
      `error-summary`. All four are built on all four paths.
- [ ] `masthead` and `university-footer` are the least covered components in the
      system: in the extractor list, absent from both templates, undocumented.
      Their Vue and Blade implementations have never been compared. `Masthead`
      is one of the six carrying the `href` defect.

- [ ] `EnvRibbon.vue`'s `production` prop is typed `Array`, and
      `HandleWayneUi::environment()` shares a `bool` under that same name.
      Binding the obvious thing throws `TypeError: props.production.includes is
      not a function` at mount, so the page does not render at all. Confirmed by
      mounting. `qa/parity/prop-key-audit.md`
- [ ] `Footer.vue`, `UniversityFooter.vue` and `Masthead.vue` read `.href` while
      the config that feeds them uses `url`. The same mismatch already fixed for
      nav and sidebar in `bd739e2` and for breadcrumbs in `a696ea4`, unfixed in
      three more components. Anchors render with no `href`. Confirmed by
      mounting. That makes six components carrying one defect, each found
      separately.
- [ ] `wsu.app.template` is shared to Inertia and never read by the documented
      `AppLayout.vue`, so an application configured for the public template
      silently gets internal chrome. Read, not yet confirmed by operating.
- [ ] `wayne-ui.sidebar.enabled` is never shared to Inertia at all, so Blade can
      suppress the sidebar from config and Vue cannot. Read, not yet confirmed.

- [ ] A missing `icons.svg` renders empty boxes with nothing in the console.
      Making it throw is a behavior decision nobody has made, and no guide
      claims an exception for it.
- [ ] `useSprite()` and the `mark` prop emit root absolute paths rather than
      deriving from `import.meta.env.BASE_URL`, so icons vanish for an
      application deployed under a non root base. No guide documents a subpath
      deploy, so this is shippable as a written down limitation.
      `qa/claims/verify-201-vue.md`
- [ ] `hidden` on an `<svg>` is not honored without a stylesheet. Fixing it
      properly means not putting `hidden` on an `<svg>`, a markup change across
      four paths and the contract. Cosmetic, deferred.

**Considered and left, so nobody reopens them**

- The `wayne-ui-views` publish tag has the same half update shape as the retired
  `wayne-ui-vue` one. Left because publishing Blade views is a standard Laravel
  idiom and developers already expect to reconcile them on upgrade.
- The GitHub Actions runs use actions targeting Node 20, deprecated and force
  run on Node 24. They work. Bump to v5 when convenient.

## Found by the 2.0.3 install verification, left open on purpose

Seven parallel passes followed the deployed guides from empty directories
against the published packages. Six defects were fixed. These were found in the
same pass and deliberately not fixed, which is recorded so that "not fixed"
stays a decision rather than an oversight.

Worth keeping from that pass: the first proposed fix for the registry was
wrong, and only running the real CLI showed it. The reported defect was that
every item's `target` put files at the project root, outside `src/`. The
obvious repair, prefixing `@/`, creates a directory literally named `@`,
because the CLI writes a target verbatim and never expands an alias in one.
Both spellings report success and neither is loadable. Reading the report and
applying its suggestion would have shipped a second broken release.

- [ ] The Inertia example under `apps/examples/laravel-inertia` was hand built
      and does not match what `laravel new --vue` scaffolds: it uses
      `resources/js/Pages` and `app.js` where the real scaffold now writes
      `resources/js/pages` and `app.ts`. The guide was corrected against the
      real scaffold, so the guide and the example now disagree, and the example
      is the one that is wrong.

      This is the third-implementation problem again, and the reason all five
      Inertia findings existed: the guide was written against the example rather
      than against the thing a reader runs. Aligning the example is a real piece
      of work, since its tests and the a11y suite both drive it.

- [ ] `config('wayne-ui.vite.entries')` defaults to
      `['resources/css/app.css', 'resources/js/app.js']`. Correct for the Blade
      stack, whose scaffold does ship `app.js`. Stale for Inertia, whose
      scaffold ships `app.ts`. Harmless today because the Inertia path renders
      its shell from the Vue `AppShell` rather than from the Blade component
      that reads this key, so nothing consults it. Worth fixing the day
      anything does.

- [ ] `wsu-app-shell` ships `WsuDashboard.vue` as a `registry:page`, and the
      shadcn-vue CLI silently does not place page-type files in a plain Vite
      project. Seven components arrive, the page does not, and nothing in the
      CLI output says a file was skipped.

      Not filed as a defect, because the item's own docs string already says so:
      "On a plain Vite project the CLI does not place page-type files, so it
      never arrives: build your own page instead." The behaviour matches the
      documentation, which is the bar.

      What is new is that it does not have to be true. Measured against the real
      CLI: retyping that file to `registry:file` with the target
      `~/src/pages/WsuDashboard.vue` places it correctly on plain Vite, and the
      block then delivers everything it advertises. Left alone for now because
      the current state is honest and the change would alter placement on Nuxt
      and Laravel, where `registry:page` works today and nothing has measured
      what `registry:file` would do there instead. Measure those two before
      changing it.

- [ ] A daisyUI class and a `wsu-` class on the SAME element produces an
      invisible control: `class="btn wsu-btn"` renders nothing, because bare
      `.wsu-btn` sets `background` and `border` to transparent and expects a
      modifier. The documentation does not claim this combination works, and
      page-level coexistence, which is what ADR-0002 actually promises, was
      measured and does work. So this is not a violated claim. It is a sharp
      edge a reader could reasonably walk into, and the theming page should say
      plainly that the two vocabularies coexist on a page and not on an element.

## Known gaps

- The Warrior Strong mark may still show its green variant in dark mode on the
  site. The fill and mask cause behind it is fixed, and the
  `[data-theme='wsu-dark']` rule in chrome.css is correct and more specific, so
  anything left is in how apps/site builds or orders the stylesheet. Needs
  checking against the built site rather than the source. Light is right.

- The docs site and accessibility harness were briefed before the writing rules
  and before the role definitions existed. Sweep their output when they land.
- Consumers outside the `enterprise-apps` group need Reporter on the project to
  install from the GitLab registry, because the group is private. Publishing to
  npm and Packagist removes the problem.
