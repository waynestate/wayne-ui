# Changelog

Notable changes to WayneUI, newest first.

## [2.1.0] - 2026-12-12

Upgrade with `npm install @waynestate/wayne-ui-vue@2.1.0 @waynestate/wayne-ui-css@2.1.0`, `composer update waynestate/wayne-ui`, or a new copy of `wayne-ui.php`. No class, prop, event or function is gone, and PHP 8.2 and Node 20 are still the floors. **If you import the stylesheet through a bundler, read the first line under Changed.** Everyone else has nothing to do beyond the upgrade itself.

### Added

- Raw PHP: every release of `wayne-ui.php` has its own download address, `https://wayneui.apps.wayne.edu/v2/releases/2.1.0/wayne-ui.php`, and the file there never changes. 2.0.0 and 2.0.8 are there too. `/v2/wayne-ui.php` still follows the latest 2.x. Nothing to do; pin the numbered address the next time you copy the file.
- Runtime: `releaseDrawers(root)` is exported from `@waynestate/wayne-ui-css/theme` and from `wayne-ui-theme.js`, with its TypeScript declaration. It closes every open drawer inside `root` and gives back the page behind it, without moving focus. Call it before you remove a drawer's markup yourself. The Vue components already do.
- Laravel 13: the Composer package's suggestion now names it, and the PHP suite runs against it on PHP 8.6. The package also passes on PHP 8.5 and 8.2. Nothing to do.

### Changed

- **Bundler stylesheet: `@import "@waynestate/wayne-ui-css"` now puts its rules in the cascade layers the built `wayne-ui.css` has always had** (`wsu.base`, `wsu.components`, `wsu.chrome`). A rule of yours outside a layer now wins over WayneUI's however short its selector is, so a bare `a { color: … }` also recolors links drawn as buttons. Move rules for plain elements into `@layer wsu.base`, and import Tailwind before WayneUI. MIGRATING.md has the same file before and after. Applications that link a built `wayne-ui.css` are not affected.
- App bar: from 768 to 1023px the navigation items show their labels without their icons, so a bar with six items fits on one row. The icons return at 1024px, and an item that is only an icon keeps it at every width. Names, tab order and reading order are the same. Nothing to do.

### Fixed

- Bundler stylesheet: the app bar's menu button and the sidebar's close button no longer show on a wide screen. The built file never had the fault. Delete any rule you wrote to hide them.
- Drawer: a page is usable again when an open drawer goes away with its markup, as it does when a link in the drawer starts an Inertia visit. Everything outside the app's own element (toasts, the skip link, Inertia's progress bar) stayed `inert` on the page that arrived. `AppShell` and `Sidebar` now release it as they unmount, and `init()` does it after an htmx, Turbo or Livewire swap. Nothing to do.
- App bar: when the navigation items do not fit on one line, they wrap onto a second row instead of running up to 48px past the window, which happened at 768px with wider text spacing. Nothing to do.
- App bar: an item's icon is the same size (1.15em) and strength on every path. Blade and the framework-free `wsu_app_bar()` now put `wsu-app-bar__item-icon` on it, as Vue did; both drew it larger and at full strength. If you wrote the bar by hand in HTML, add the class to your icons. On raw PHP, the new look arrives with the new copy of `wayne-ui.php`.
- Table: a caption hidden with `wsu-sr-only` stays a one pixel box. It kept the caption's padding, so tools that look for cut-off text reported it. Nothing to do.
- Raw PHP: `/v2/wayne-ui.php` and the numbered addresses download the PHP source as text. The server used to run the file, so `curl` saved an empty one. If you fetched it from there before, fetch it again.

### Documentation

- Migration guide: a section for applications already on 2 says what the cascade layers change, with a before and after. The raw PHP guide pins 2.1.0, the static HTML and Vue guides describe `releaseDrawers()`, and the Laravel and Inertia guide says how to point Laravel at a lowercase `pages` folder.
- Contributor guide: every change adds a line here, under `[Unreleased]`.

### Working on WayneUI itself

None of this reaches an application.

- Contract: `pnpm check:contract` fails if Vue, Blade or the framework-free PHP stops adding `wsu-app-bar__item-icon`, and each path's tests read the class from `contract/markup-contract.json`.
- CSS build: the form control reset is its own file, `form-reset.css`, and the build fails if the bundler entry puts it, or any other part, in the wrong layer. Inside `wsu.base` it took the text color of every filled daisyUI button, 1.00:1 at worst. That fault was only ever on the development branch.
- PHP 8.6: the dev tools install and the suite passes on 8.6 as well as 8.5 and 8.2. `composer.lock` moves paratest to 7.8.6, nette/schema to 1.4.0 and nette/utils to 4.1.6, and `config.platform.php` is 8.2.0 so the lock stays installable on the lowest PHP. Laravel 12 calls a function PHP 8.6 deprecates, so the 8.6 job runs against Laravel 13 (`orchestra/testbench` `^11.0`).
- Security: `laravel/framework` is 12.77.0 in the root lock and in both example Laravel locks (PKSA-t3j2-z489-s8s7), with nesbot/carbon 3.15.2 and the Symfony 7.4 patch releases. `composer audit --locked` reports nothing for the examples and one advisory for the root: Laravel Pint, the code formatter (PKSA-dsy9-9bhh-pkx6), whose fix needs PHP 8.3 while the lock stays installable on 8.2. The library itself requires only PHP.
- Example apps: both Laravel locks resolve `waynestate/wayne-ui` from this checkout again instead of the published v2.0.0, which had turned three CI jobs red. `apps/a11y/prepare-examples.mjs` now refuses such a lock in its first second. The Inertia example finds its pages on a case-sensitive file system.
- Accessibility gate: in CI, Playwright stops after 40 failures, so a fault shared by a whole example app fails the job in minutes. Local runs still run every test.
- Lint: `pnpm lint` runs stylelint over the showcase site and the documentation theme too.
- Release check: a release commit can carry `releases/<version>/wayne-ui.php` before its tag exists. Every other published release must still match its tag byte for byte.

### Site and deploy

- Deploy layer (`deploy/`): HELMET `^1.3`, PROCTOR `^0.18` and CREED `^0.1`, stable releases only, with Squire's kit 0.5.0. `squire init --check` passes, including `deploy/.env.squire.example`, which a `.gitignore` rule had kept out of the repository. A directory asked for without its trailing slash redirects with a relative `Location` that keeps the query string. The layer is not live yet: the Citadel app serves `apps/site/citadel/` until its settings are switched (`apps/site/README.md`, "Deploying behind HELMET").
- Front page: `assets/stack-env.js` is the copy every stack site shares, so links to the other parts stay in the same environment.
