# WayneUI 2.0 with Laravel, Inertia and Vue 3

A Laravel 12 application whose pages are Vue components, rendered with
`@waynestate/wayne-ui-vue` and driven entirely by props the server shares.

| Route | Page component | Template | Chrome |
|---|---|---|---|
| `/` | `resources/js/Pages/Registration.vue` | internal application | compact bar, WSU shield, full-bleed |
| `/catalog` | `resources/js/Pages/Catalog.vue` | publicly reachable | official wayne.edu masthead and footer, 1200px |

Both are application templates. The difference is who can reach them, and
therefore how much university identity they carry, not what they are for.

## Running it

From the repository root, once:

```bash
pnpm install
pnpm --filter @waynestate/wayne-ui-css build     # sprite, marks, bundles
pnpm --filter @waynestate/wayne-ui-vue build     # the component library
```

Then:

```bash
cd apps/examples/laravel-inertia

composer install
cp .env.example .env
php artisan key:generate
php artisan vendor:publish --tag=wayne-ui-assets --force

php artisan serve            # terminal 1
pnpm dev                     # terminal 2
```

Open <http://localhost:8000/> and <http://localhost:8000/catalog>.

For a production-shaped run, `pnpm build` once and skip `pnpm dev`.

`composer install` resolves `waynestate/wayne-ui` from a Composer **path
repository** pointing at the repository root, and `pnpm` resolves
`@waynestate/wayne-ui-vue` as a workspace package. Both are the source in this
checkout, not a published release, so an edit under `php/` or
`packages/vue/src/` shows up here without a reinstall.

`public/vendor/wayne-ui` and `public/build` are gitignored. They are copies of
generated files, and a second copy in version control is a copy that goes stale,
which is how WayneUI 1.x ended up serving a 2017 snapshot of the masthead for
nine years.

### The stylesheet is linked, not bundled

Vite handles JavaScript only. `resources/views/app.blade.php` links the
stylesheet that `vendor:publish --tag=wayne-ui-assets` copies into
`public/vendor/wayne-ui`:

```blade
<link rel="stylesheet" href="{{ \WSU\WayneUi\Support\Asset::url('css_public') }}">
```

The bundle references the university marks and the twelve Lato files by relative
URL, and they sit next to it in the directory the CSS build arranged. Pulling it
through Vite moves the stylesheet to `/build/assets/` and makes every one of
those URLs the bundler's problem to rewrite, which it does not get entirely
right: `.wsu-footer__mark` sets the Warrior Strong mark twice, as `mask` and
`-webkit-mask`, and only the first URL comes out rewritten. The second is a 404
on every page with a footer.

The *official* bundle, because `/catalog` renders the real @waynestate masthead
and footer and those need their vendored stylesheets. An application with only
internal pages should link `wayne-ui.css` instead. The official chrome is not
free, and an internal tool is not a marketing surface.

## Tests

```bash
./vendor/bin/phpunit     # 14 tests, 208 assertions: the shared props
pnpm test                # 16 tests: the rendered markup
```

The split is deliberate. An Inertia response body is `<div id="app"
data-page="…">` and nothing else, so the markup this application ships does not
exist until Vue runs. Checking it in a Laravel feature test would mean standing
up an SSR process or a real browser.

`tests/js/markup-contract.test.js` mounts both page components and checks the
rendered DOM against `contract/markup-contract.json`: every class, every
`data-wsu-*` hook, the tag each component uses and the ARIA it carries. It is the
same JSON and the same four assertions as
`php/tests/Feature/MarkupContractTest.php`, and it re-runs
`scripts/extract-contract.mjs --check` first, so a stale contract cannot quietly
validate the pages against yesterday's templates.

`tests/Feature/InertiaPropsTest.php` checks the input to that markup: the five
shared props, the trail resolved after the controller ran, the current
navigation item decided on the server, and validation errors reaching the page.
It also asserts the exact key set at each level, which is the same shape
`tests/js/props.js` writes out, so a fixture that drifted from the middleware
fails the PHP suite rather than silently testing the pages against props they
never receive.

## HandleWayneUi

`bootstrap/app.php` appends `WSU\WayneUi\Http\Middleware\HandleWayneUi` to the
`web` group. The package registers it as the alias `wayne-ui` and deliberately
does not push it onto the group itself, because a package that silently appends
props to every Inertia response is hard to debug from the application's side.

It shares five things under one `wayneUi` key, so an application's own `auth` or
`flash` prop can never be clobbered:

```json
{
  "app":  { "name": "Course Registration", "title": "Course Registration | Select courses",
            "heading": "Select courses", "subheading": "Winter 2027, registration closes 8 November",
            "home": "/", "template": "internal" },
  "user": { "label": "ee6515", "name": "Erin Ellis", "email": "ee6515@wayne.edu" },
  "breadcrumbs": [ { "label": "Home", "url": "…", "icon": null, "current": false }, … ],
  "nav":  { "primary": [ { "label": "Term", "url": "/", "route": "registration.*", "current": true }, … ],
            "sidebar": [ { "heading": "Registration", "items": [ … ], "current": true }, … ] },
  "environment": { "name": "local", "production": false, "ribbon": true,
                   "label": "Local development. Data here is not real" }
}
```

Four things that shape is doing on purpose.

**The props are closures.** Middleware runs before the controller, and the
controller is where breadcrumbs get pushed, so a value read in the middleware
would always be the empty trail. Inertia resolves closure props at render time,
after the controller. `InertiaPropsTest::test_the_trail_is_resolved_after_the_controller_has_run`
is the assertion that fails if anyone changes them to values.

**The user is one label, not a model.** A shared prop is serialised into the
HTML of every page. Handing the Vue app the whole user record publishes every
column on it, including anything the application adds later, in the page source.
The bar shows one label, so one label is shared. `wayne-ui.user.attributes` tries
`accessid` first, because that is the identifier people cross-reference between
Banner, Academica and here.

**The server decides what is current.** Only the server knows the route name. A
Vue component comparing `window.location.pathname` gets it wrong for every route
with a parameter, and gets it differently wrong from the Blade components, which
is exactly the drift the middleware exists to prevent. A collapsed sidebar group
whose child is current reads as current too, otherwise the open section gives no
indication of where you are.

**The environment is words, not colour.** 1.x signalled a non-production
environment by turning the whole navigation bar maroon. Anyone who cannot tell
the two greens apart had no way to know whether the record on screen was real.

`app/Http/Middleware/SignInDemoUser.php` stands in for AccessID single sign-on:
`Auth::setUser(new DemoUser)`, for this request only, writing nothing to the
session and touching no database. `HandleWayneUi` then calls `Auth::user()`, the
same call it makes behind real SSO.

## Where the chrome comes from

`resources/js/chrome.js` is the only translation layer: the server says `url`,
Vue components take `href`. Everything else is passed straight through.

```vue
<AppBar variant="compact" :title="wayneUi.app.name" :user="wayneUi.user?.label ?? ''" …>
  <template #nav>
    <Link v-for="item in primary" class="wsu-app-bar__item"
          :href="item.href" :aria-current="item.current ? 'page' : undefined">{{ item.label }}</Link>
  </template>
</AppBar>

<Breadcrumbs :items="crumbs" :link-as="Link" />
<PageHeader :title="wayneUi.app.heading" :subtitle="wayneUi.app.subheading" />
```

The nav slot rather than the `nav` prop, so the links are Inertia `<Link>`s and
stay client-side. `aria-current` is what the stylesheet keys off, so the
highlighted item and the announced item are one fact rather than two that can
drift apart.

## The form

`resources/js/Pages/Registration.vue` publishes the error bag once:

```js
provideFormErrors(() => props.errors)
```

and then passes no error message, no `aria-describedby` and no `aria-invalid` to
anything:

```vue
<ErrorSummary :errors="errors" title="There is a problem with this request" />

<Input    id="course" v-model="form.course" label="Course number" name="course" required />
<Textarea id="reason" v-model="form.reason" label="Reason"        name="reason" required hint="…" />
```

Submit it with the Reason box empty. `CourseRegistrationController::store()`
validates, Laravel flashes the messages, `HandleInertiaRequests` shares them as
`errors`, and each field finds its own by name:

```html
<textarea id="reason" class="wsu-textarea" name="reason" required
          aria-invalid="true" aria-describedby="reason-hint reason-error"></textarea>
<p id="reason-error" class="wsu-field__error">
  <svg class="wsu-icon" aria-hidden="true">…</svg>
  Tell us why you need this override.
</p>
```

The message is text, it has an icon, and it is associated with the field. Never
the red border alone (WCAG 1.4.1, 3.3.1). `ErrorSummary` takes focus and links
each entry to its field, because after a failed submit the user is left at the
top of the page with no idea which of four fields is wrong (WCAG 3.3.1).

The form carries `novalidate`. The fields still declare `required`, so assistive
technology is told which answers are needed; what is turned off is the browser's
own constraint bubble, which reports one field at a time, disappears on blur, is
not reliably announced and cannot be given a summary. The server validates
either way, and this is what lets its answer be the one the user sees.

## The theme

The machine's preference, until a person chooses otherwise.
`resources/views/app.blade.php` carries a synchronous inline script that reads
one `localStorage` key before falling back to the media query:

```js
var stored = localStorage.getItem('wsu-theme')
      var dark = stored === 'wsu-dark' || (stored !== 'wsu' &&
          matchMedia('(prefers-color-scheme: dark)').matches)
```

Someone running their machine dark gets a dark page without touching anything.
A choice made through the toggle is remembered under `wsu-theme` and outranks
the machine from then on, and an unrecognised value in that key is discarded
and falls back to the OS preference rather than straight to light.

It has to be in the root view rather than in `app.js`, because a module script
is deferred: by the time the bundle runs the page has already painted light and
anyone who chose dark watches it flip.

## What a single-page application has to do by hand

`resources/js/app.js` listens for `navigate` and does two things a full page load
gets for free.

**The title**, from `wayneUi.app.title`, which the server computed from the same
breadcrumb trail the Blade path uses, so the two cannot disagree about what a
page is called.

**Focus**, moved to `<main>` after each visit. After a full page load focus is at
the top of the document; after an Inertia visit it is wherever the link was,
inside chrome that has just been replaced, so the next Tab lands somewhere
arbitrary and a screen reader user gets no signal that anything happened.
`AppShell` puts `tabindex="-1"` on `<main>` for exactly this.

Not on the first visit, though. `navigate` fires for the initial page too, when
focus is already where it belongs. Moving it into `<main>` there would put the
skip link and the whole of the navigation behind the user before they had pressed
anything, so the bypass mechanism in WCAG 2.4.1 could never be reached.

## What is not here

No `vendor/`, no `node_modules/`, no `.env`, no `public/build`, no
`public/vendor/wayne-ui`, no database file. `.env.example` has no secrets in it:
the application has no external service to hold credentials for. `phpunit.xml`
carries a throwaway `APP_KEY` so the suite runs on a fresh clone with nothing
configured.

## Things worth trying

- Navigate between `/` and `/catalog` with the bar. The whole chrome swaps,
  because the two templates are different chrome, and the title and focus follow.
- Narrow the window to 320 pixels. The bar's search collapses to a button that
  reveals a full-width row; the sidebar becomes a drawer with a backdrop, Esc to
  close, and focus returned to the button that opened it.
- Press <kbd>⌘K</kbd> or <kbd>Ctrl+K</kbd>.
- Submit the override form empty and watch where focus lands.
- Open `/catalog` next to `apps/examples/static-html/public-app.html` and
  `apps/examples/laravel-blade` at the same route. Same markup, three consumer
  paths.
