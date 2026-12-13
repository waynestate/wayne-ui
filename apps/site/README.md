# WayneUI showcase site

The site a Wayne State developer lands on before they decide whether to use
WayneUI. It ties together the documentation, the component gallery, the two
templates and the tokens.

It is built with WayneUI. Every page imports `@waynestate/wayne-ui-css` and
renders `@waynestate/wayne-ui-vue` components, with no wrapper of any kind. If
a component looks wrong here it looks wrong everywhere, and that is meant to be
uncomfortable rather than hidden. `apps/docs` takes the opposite decision on
purpose: it retints the VitePress theme and shows components in isolated
frames, so the two sites fail differently and neither hides what the other
would.

## The front page

`/` is a marketing front page in the family of the other stack members' (ADR-0016):
`src/pages/Home.vue`, with its look in `src/front/front.css` and its motion in
`src/front/front.js`. The idea is the frame, and every control on it is a WayneUI
component. Motion is gated on `prefers-reduced-motion` twice and the page is
complete without it. The previous landing page lives at `/overview/`.

Static files for the root of the site (`stack-env.js`, the agent-ready kit's
`agent-ready.css` and `.js`, the marks on the wall, and the agent-ready set:
`index.md`, `overview/index.md`, `llms.txt`, `llms-full.txt`, `robots.txt`,
`sitemap.xml`) live in `static/` and are copied by `scripts/copy-assets.mjs`.

`/` and `/overview/` are prerendered at build time (`scripts/prerender.mjs`, which
server-renders the same Vue pages and writes the markup into the built HTML), so
the pages are complete without JavaScript and Squire's generator reads the real
text. The Markdown twins and the other agent-ready files are generated, not
written: after the page's text changes, build, then run
`php scripts/agent-ready.php --root=<dir>` on a folder holding the built `site/`
(from `dist/`, without `docs/`), the README, `composer.json` and
`agent-ready.json`, and copy the six written files back into `static/`. Add
`--check` to see drift. The kit script and `assets/agent-ready.*` are Squire's
bytes; do not edit them.

## Running it

```bash
pnpm --filter @waynestate/wayne-ui-site dev      # http://localhost:4180
pnpm --filter @waynestate/wayne-ui-site build    # dist/ and citadel/
pnpm --filter @waynestate/wayne-ui-site serve    # citadel/public, as Apache serves it
```

`build` runs the generators first. They need `packages/*/dist` and a
`composer install`, because they render the real packages rather than reading
about them.

Use `serve` rather than `vite preview` before believing a link works. `preview`
serves the Vite conventions; `serve` serves a document root, so a page that
only resolves under a dev server 404s here the way it would in production.

## Nothing on this site is transcribed

Four generators run before Vite does, and two packers run after it. Each one
fails the build rather than producing a page that is quietly wrong.

| Script | Produces | Fails when |
|---|---|---|
| `scripts/copy-assets.mjs` | `public/v2/`, `public/assets/`, `public/examples/`, `public/r/` | `packages/css` is not built, or a copied directory would collide with a page |
| `scripts/generate-tokens.mjs` | `src/generated/tokens.json` | a declared contrast pairing misses its minimum, or a color token belongs to no group |
| `scripts/generate-gallery.mjs` | `src/generated/gallery.json` | a sample will not render, emits an undefined class, or the Blade and Vue paths disagree |
| `scripts/generate-gates.mjs` | `src/generated/gates.json` | Playwright cannot list the suite in `apps/a11y` |
| `scripts/pack-docs.mjs` | `dist/docs/` | the documentation has not been built |
| `scripts/pack-citadel.mjs` | `citadel/` | `dist/` is missing |

### The gallery

There is one authored string per component per path, in
`src/gallery/examples.mjs`. Everything else is derived:

- **HTML tab.** The Vue sample, compiled against the real
  `@waynestate/wayne-ui-vue` build and server-rendered by the generator.
- **Vue tab.** That same string. The browser compiles and mounts it too, so the
  live component on the page, the HTML tab and the Vue tab are one thing seen
  three ways.
- **Blade tab.** The Blade sample, rendered by a real Blade compiler in
  `scripts/render-blade.php`, which boots the package through Testbench with
  only `WayneUiServiceProvider` registered and publishes nothing.

Then three gates:

1. Every `wsu-*` class either path emits must exist in
   `contract/markup-contract.json` or `packages/css/dist/wayne-ui.css`. Two
   classes the components emit have no rule anywhere; they are allowlisted in
   the generator with a reason and printed at the bottom of the gallery page,
   because "a hook we chose not to style" and "a rule somebody deleted" look
   identical from the markup.
2. The set of classes the Blade render emits must equal the set the Vue render
   emits. An entry that legitimately differs sets `bladeCompare: false` with a
   `bladeNote`; an entry where the two implementations genuinely disagree sets
   `divergence`, and the page prints it at full width rather than exempting it
   quietly.
3. A sample that will not compile or throws stops the build. A gallery that
   drops the entry it could not render is a gallery that looks complete.

### The tokens page

Generated from `packages/tokens/dist/tokens.json` using
`packages/tokens/src/contrast.mjs`, which is the same module the token test
suite uses. Every ratio on that page was measured by the build that produced
it.

### The accessibility page

The browser figures in `src/lib/gates.mjs` come from `src/generated/gates.json`,
which `scripts/generate-gates.mjs` builds by asking Playwright to list the suite
in `apps/a11y`. Listing the tree costs under a second where running it costs
minutes, and it is the same tree, so the count on the page cannot drift from the
count the suite runs. It did once: the home page said 465 while the suite ran
743.

The token, Vue and PHP figures on that page are still literal, because those
suites have no equivalent of `--list`. Every figure carries the command that
reproduces it and the file it lives in, which is the only thing keeping them
honest.

## Deploying to Citadel

**Citadel does not read a `Dockerfile` from an application repository.** The
dashboard wizard saves a configuration, and the deployment host generates
`Dockerfile`, `docker-compose.yml` and `CitadelFile` next to a clone of the
repo (`bootstrap/lib/commands/Build.php`). What a repository provides is a
document root, a build script, a health check and somewhere to write logs.

`pnpm build` produces exactly that shape in `apps/site/citadel/`:

```
citadel/
├── public/          the document root, including .htaccess
├── build.sh         copied into the image and run during docker build
├── health-check     the Docker HEALTHCHECK command
└── logs/.gitkeep    bind-mounted to the host's log directory
```

Push that directory to the deployment repository. It is a build artefact: the
Citadel `php-apache` base image has no Node, so the site cannot be compiled in
the container.

### Wizard settings

| Field | Value |
|---|---|
| Handles web requests | Yes |
| Subdomain | `wayne-ui` (matches `^(?!headless-)[a-z0-9-]{3,}$`) |
| Base image | `citadel/php-apache:8.3` |
| Public web server directory | `./public/` |
| Build script | `./build.sh` |
| Health check | `./health-check` |
| Writable paths | `./logs/` |
| Log paths | `./logs/` |
| Force HTTPS | Yes |

The base image matters more than it looks. Only the `php-apache` family gets
`build-applications/vhost.conf`, a `DocumentRoot` and `EXPOSE 80`. A vanilla
image would leave the site with no vhost, no document root and no exposed port,
and would need a hand-written `ENTRYPOINT`.

Nothing here terminates TLS. HA-Proxy does that and forwards plain HTTP with
`X-Forwarded-Proto`, so Force HTTPS is a proxy setting rather than anything the
application does.

### The Dockerfile in this directory

Citadel will not use it. It exists so `citadel/` can be served under Apache,
with the same vhost and the same `.htaccess`, on a machine that is not Citadel.
Without it the only way to find out whether the document root, the MIME types,
the cache headers or the Content-Security-Policy are right is to deploy and
see.

```bash
pnpm --filter @waynestate/wayne-ui-site build
docker build -t wayne-ui-site apps/site
docker run --rm -p 8080:80 wayne-ui-site
```

It uses `php:8.3-apache` rather than `citadel/php-apache:8.3`, which is built
on the deployment hosts and is not on any registry. Both are Debian with Apache
and mod_php, and nothing this site serves is PHP.

## Deploying behind HELMET (deploy/)

`deploy/` is the Squire raw deploy layer (ADR-0017): it serves the same
committed `apps/site/citadel/public/` through `deploy/public/index.php`, a
front controller that boots HELMET. The work the old `.htaccess` files did by
hand now lives in that one file: the CORS answers on `/v2/`, the
`wayne-ui.php` download rule, the fingerprint cache headers and the
Content-Security-Policy, with the security headers on every answer coming
from HELMET rather than from Apache.

Switching the Citadel app over is a dashboard change, made by a Citadel admin
of the app; nothing in this repository changes it. The settings that switch
it:

| Field | Value |
|---|---|
| Public path | `./deploy/public/` |
| Build script | `./deploy/build.sh` |
| Deployments | `./deploy/deployments/` |
| Health check | `["php","deploy/health.php"]` |
| Quick Update post-script | `./deploy/scripts/release.sh` (user `citadel`) |

The dashboard has no environment field, so the value
`SQUIRE_STATIC_ROOT=../../apps/site/citadel/public` cannot be set there. The
controller defaults to that path when the variable is unset or empty, which
is the value the local check runs with. Until the switch happens, the old
`apps/site/citadel/` settings above keep working unchanged.

The layer is pinned like the other stack member sites: HELMET `^1.3`,
PROCTOR `^0.18` and CREED `^0.1`, stable releases only, with the Squire 0.5.0
kit. `deploy/.squire.json` records every kit file's hash, so drift is one
command away. From `deploy/`, with Squire installed anywhere (it is not a
dependency of the layer):

```sh
# Linux and macOS
mkdir -p /tmp/squire
composer require --working-dir=/tmp/squire waynestate/squire:0.5.0
php /tmp/squire/vendor/bin/squire init --check
```

```powershell
# Windows
New-Item -ItemType Directory -Force "$env:TEMP\squire" | Out-Null
composer require --working-dir="$env:TEMP\squire" waynestate/squire:0.5.0
php "$env:TEMP\squire\vendor\bin\squire" init --check
```

`RESULT: pass` means every kit file matches its template. `index.php` and
`.htaccess` are reported as `app-owned`, which is not drift: they are this
site's own, and Squire never overwrites them. The root `pint.json` keeps Pint
away from `health.php` and `public/up.php`, because a reformat there is drift
too, and `.gitignore` lets `.env.squire.example` through its `.env.*` rule:
the parity scripts copy it to `.env.squire` and stop without it.

## Why it is a multi-page build and not a single-page application

Every page is a real document at a real path, so Apache serves it with
`DirectoryIndex` and nothing needs a rewrite. Citadel's vhost has no rewrite
rules, and a deep link that only works because of a history-mode fallback is
one that 404s the first time somebody pastes it into a ticket.

It also means each page is independently measurable. axe and Lighthouse load a
document rather than a shell that then paints, which is the same thing a
consumer's server-rendered Laravel page is.

## Conventions

- `src/styles/site.css` never styles a `.wsu-*` class. If the site needs
  something a component does not do, the site gets its own class for it. That
  is the rule applications are given, and this site is an application.
- It is unlayered, so it beats everything in `@layer wsu.*` without a single
  `!important` and without a specificity fight.
- Every value is a `--wsu-*` token. A site about a token system that hardcoded
  a color would be arguing against itself.
- Nothing in `public/` or `src/generated/` is committed. A second copy of the
  stylesheet, the sprite or a template is a copy that goes stale, and a stale
  copy has no way to say so.
