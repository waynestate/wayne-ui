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
- [x] Vue library. 35 components, no CSS emitted, behaviour reused from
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
