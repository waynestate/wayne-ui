# WayneUI 2.0 in a Laravel 12 application

A Laravel application rendered entirely with the `<x-wsu::*>` Blade components,
carrying both WayneUI templates:

| Route | Template | Chrome |
|---|---|---|
| `/` | internal application | compact bar, WSU shield, full-bleed |
| `/catalog` | publicly reachable | official wayne.edu masthead and footer, 1200px |

Both are application templates. The difference is who can reach them, and
therefore how much university identity they carry, not what they are for.

There is no database, no queue, no Node and no build step. The stylesheet, the
theme module, the icon sprite and the university marks are published into
`public/vendor/wayne-ui` from `packages/css/dist`.

## Running it

```bash
cd apps/examples/laravel-blade

composer install
cp .env.example .env
php artisan key:generate
php artisan vendor:publish --tag=wayne-ui-assets --force

php artisan serve
```

Then open <http://localhost:8000/> and <http://localhost:8000/catalog>.

`composer install` resolves `waynestate/wayne-ui` from a Composer **path
repository** pointing at the repository root, so the components you see are
`php/src` and `php/resources/views` in this checkout, not a published release:

```json
"repositories": [
    { "type": "path", "url": "../../..", "options": { "symlink": true, "versions": { "waynestate/wayne-ui": "2.0.0" } } }
]
```

Edit a Blade component in `php/resources/views/components/` and reload the page.
The symlink means there is no reinstall step.

If `packages/css/dist` is missing, build it first from the repository root:

```bash
pnpm install
pnpm --filter @waynestate/wayne-ui-css build
```

`public/vendor/wayne-ui` is gitignored. It is a copy of generated files, and a
second copy in version control is a copy that goes stale, which is exactly how
WayneUI 1.x ended up serving a 2017 snapshot of the masthead for nine years.

## Tests

```bash
composer test          # or: ./vendor/bin/phpunit
```

`tests/Feature/MarkupContractTest.php` fetches this application's real HTTP
responses and checks them against `contract/markup-contract.json`: every class,
every `data-wsu-*` hook, the tag each component uses and the ARIA it carries. If
`apps/examples/static-html/index.html` changes, this suite fails until the
application changes too.

26 tests, 212 assertions. They cover:

- both templates against the contract (classes, data attributes, component tags
  and ARIA, landmarks);
- the recorded chrome decisions, including that the internal page carries no
  `class="wsuheader"` and the public page carries no `wsu-app-bar--compact`;
- that the theme script reads one `localStorage` key before falling back to
  `prefers-color-scheme`, and that an unrecognised stored value falls through
  to the OS preference rather than straight to light;
- that a failed `POST /override` produces a real error bag and the form
  components wire it up on their own.

## What the application actually writes

### The controller pushes a trail; the view says nothing about it

```php
Breadcrumbs::push('Home', route('registration.index'))
    ->push('Registration', route('registration.index'))
    ->pushAsHeading('Select courses')
    ->setSubheading('Winter 2027, registration closes 8 November');
```

`pushAsHeading` sets the last crumb and the `<h1>` from one string, so the two
cannot say different things, and the shell derives `<title>` from the same trail.
`resources/views/registration.blade.php` contains no `<h1>`, no `<title>` and no
breadcrumb markup.

### The view is components and page data

```blade
<x-wsu::app-shell description="Course registration for Winter 2027.">
    <x-slot:actions>
        <x-wsu::button variant="outline" icon="download">Export</x-wsu::button>
    </x-slot:actions>

    <x-wsu::table caption="Available courses, Winter 2027"> … </x-wsu::table>
</x-wsu::app-shell>
```

The bar, the sidebar, the ribbon, the footer and the skip link come from
`config/wayne-ui.php`. `/catalog` differs from `/` by one prop,
`template="public"`, which switches the chrome, the stylesheet bundle and the
favicon together so the three cannot be set inconsistently.

### The form components read the error bag themselves

`resources/views/registration.blade.php` passes no error message, no id, no
`aria-describedby` and no `aria-invalid`:

```blade
<x-wsu::form.error-summary autofocus />

<x-wsu::form.textarea name="reason" label="Reason" required
    hint="The registrar reads this, so say what a seat in the section would let you finish." />
```

Submit the form with the Reason box empty and the advisor box unticked.
`CourseRegistrationController::store()` validates, Laravel redirects back with
the messages in the session, and the component renders:

```html
<textarea class="wsu-textarea" id="reason" name="reason" required
          aria-invalid="true" aria-describedby="reason-hint reason-error"></textarea>
<p class="wsu-field__error" id="reason-error">
  <svg class="wsu-icon" aria-hidden="true">…</svg>
  Tell us why you need this override.
</p>
```

The message is text, it has an icon, and it is associated with the field. Never
the red border alone (WCAG 1.4.1, 3.3.1). The summary lists every failure at the
top and links each entry to its field, because after a failed submit the browser
leaves the user at the top of the document with no idea which of four fields is
wrong (WCAG 3.3.1). It carries `autofocus` rather than a script: it only renders
when something failed, so focusing it is always right when it exists, and a
server-rendered page should not need JavaScript to do that.

The form carries `novalidate`. The fields still declare `required`, so assistive
technology is told which answers are needed; what is turned off is the browser's
own constraint bubble, which reports one field at a time, disappears on blur, is
not reliably announced and cannot be given a summary. The server validates either
way, and this is what lets its answer be the one the user sees.

Typed values survive the round trip, because `old()` is what the components read
first. Re-typing a long form is hardest for exactly the people who find typing
hardest (WCAG 3.3.4).

### The signed-in user comes from the auth guard

`app/Http/Middleware/SignInDemoUser.php` calls `Auth::setUser(new DemoUser)`.
That is the whole of the "authentication" here, and it exists so
`<x-wsu::app-bar>` reads the identity with `auth()->user()`, the same call it
makes behind real AccessID single sign-on. `config('wayne-ui.user.attributes')`
tries `accessid` first, which is why the bar shows `ee6515` rather than a full
name: the AccessID is what people cross-reference between systems.

## The theme

The machine's preference, until a person chooses otherwise. The shell emits a
synchronous inline script in `<head>` that reads one `localStorage` key before
falling back to the media query:

```js
var stored = localStorage.getItem('wsu-theme')
      var dark = stored === 'wsu-dark' || (stored !== 'wsu' &&
          matchMedia('(prefers-color-scheme: dark)').matches)
```

So someone running their machine dark gets a dark page without touching
anything, and a choice made in the bar is remembered under `wsu-theme` and
outranks the machine from then on.

Inline and synchronous because an external script, even a blocking one, is a
round trip during which the wrong theme is already on screen. That flash is
unpleasant for everyone and a real problem for anyone sensitive to sudden
luminance changes.

## What is not here

No `vendor/`, no `node_modules/`, no `.env`, no `public/vendor/wayne-ui`, no
database file. `.env.example` has no secrets in it: the application has no
external service to hold credentials for. `phpunit.xml` carries a throwaway
`APP_KEY` so the suite runs on a fresh clone with nothing configured.

## Things worth trying

- Tab through `/`. The skip link is first, `<main>` takes focus, and the
  sidebar's links are genuinely out of the tab order while the drawer is closed.
- Narrow the window to 320 pixels. The bar's search collapses to a button that
  reveals a full-width row; the sidebar becomes a drawer with a backdrop, Esc to
  close, and focus returned to the button that opened it.
- Press <kbd>⌘K</kbd> or <kbd>Ctrl+K</kbd>.
- Submit the override form empty, then read the rendered HTML.
- Compare `/catalog` with `apps/examples/static-html/public-app.html` and
  `apps/examples/raw-php/public.php`. Same markup, three consumer paths.
