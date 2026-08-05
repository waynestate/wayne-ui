---
title: Laravel, Inertia and Vue
description: WayneUI in an Inertia application. Shared props from Laravel, Vue 3 components in the pages.
outline: [2, 3]
---

# Laravel, Inertia and Vue

Laravel serves the chrome's data, Vue renders it. The Blade components and the
Vue components emit the same class names, the same ARIA and the same data
attributes, so an application that has half its pages in Blade and half in
Inertia does not look like two applications.

Laravel 11 or 12, PHP 8.2 or newer, Vue 3.5, Vite.

## 1. Install

```bash
composer require waynestate/wayne-ui
php artisan wayne-ui:install --stack=inertia

pnpm add @waynestate/wayne-ui-vue @waynestate/wayne-ui-css
```

The install command detects Inertia and turns on the Vite asset strategy. See
[the Blade guide](/guide/laravel-blade#_1-install) for what else it does, which
is the same.

## 2. Wire it up

Three lines in `resources/js/app.js`:

```js
import { createApp, h } from 'vue'
import { createInertiaApp } from '@inertiajs/vue3'
import WayneUI from '@waynestate/wayne-ui-vue'

import '../css/app.css'

createInertiaApp({
  resolve: (name) => resolvePageComponent(name, import.meta.glob('./Pages/**/*.vue')),
  setup({ el, App, props, plugin }) {
    createApp({ render: () => h(App, props) })
      .use(plugin)
      // The sprite sits at a different URL in every application. Provide it
      // once here and every <Icon> reads it from there rather than guessing.
      .use(WayneUI, { sprite: '/vendor/wayne-ui/icons.svg' })
      .mount(el)
  },
})
```

and the stylesheet in `resources/css/app.css`:

```css
@import "tailwindcss";
@import "@waynestate/wayne-ui-css";
```

### Pointing the sprite at the CDN

`sprite` is the one place icons are configured on this path, and the default
above, `/vendor/wayne-ui/icons.svg`, assumes `wayne-ui:install` copied the
sprite into `public/vendor/wayne-ui`. To fetch it from the CDN instead:

```js
.use(WayneUI, { sprite: 'https://wayneui.apps.wayne.edu/v2/icons.svg' })
```

This is exactly as safe as moving `icons` on its own now is on the Blade and
raw-PHP paths. The plugin does not just hand `sprite` to every `<Icon>`; it
also writes the same value to `data-wsu-sprite` on `<html>`, which is what
`@waynestate/wayne-ui-css/theme` reads to know where to fetch the sprite from.
Both sides always agree, because both read the one option you set here.

That is also why `sprite` cannot be left unset the way the CDN case can
elsewhere. `wayne-ui-theme.js` normally defaults the sprite to a sibling of its
own script tag, worked out from `import.meta.url`, but this path imports the
runtime as source through Vite rather than loading a built file by URL, so
`import.meta.url` is the bundler's fingerprinted module path, not anything
useful. Pass `sprite` explicitly whenever it is not the install command's own
default.

Add the CDN host to your Content-Security-Policy's `connect-src`. The bundled
stylesheet and script need nothing extra here, since Vite serves them from your
own origin either way, but the sprite is loaded with `fetch()`, which
`connect-src` governs on its own and `style-src` or `script-src` do not cover.

The plugin registers every component globally under a `Wsu` prefix, so a page can
write `<WsuButton>` without importing anything. Importing the named exports per
file works identically and tree-shakes, which is what a Vite application should
prefer:

```js
import { AppShell, AppBar, Button, DataTable } from '@waynestate/wayne-ui-vue'
```

The prefix exists because `Footer`, `Dialog`, `Input` and `Select` all collide
with something, either a real HTML element or a component your application
already has, and a silent collision with a native element is a confusing thing to
debug. Pass `prefix: ''` to opt out.

## 3. The pre-paint theme script

This one has to go in `resources/views/app.blade.php`, in the `<head>`, before
anything else:

```blade
<script>
  (function () {
    try {
      var stored = localStorage.getItem('wsu-theme')
      var dark = stored === 'wsu-dark' || (stored !== 'wsu' &&
          matchMedia('(prefers-color-scheme: dark)').matches)
      var root = document.documentElement
      root.setAttribute('data-theme', dark ? 'wsu-dark' : 'wsu')
      root.classList.add(dark ? 'dark' : 'light')
      root.style.colorScheme = dark ? 'dark' : 'light'
    } catch (e) {}
  })()
</script>
```

It cannot live in `app.js`. A module script is deferred, so by the time the
bundle runs the page has already painted light and anyone who chose dark watches
it flip.

The stored choice is checked first; `prefers-color-scheme` is only read when
`wsu-theme` has nothing usable in it, including when it holds a value the
script does not recognize.
[Theming](/theming#which-theme-a-page-opens-in) has the full resolution order.

## 4. Share the chrome's data

Add the middleware alias to the `web` group, or to the routes that render Inertia
pages:

```php
// bootstrap/app.php
->withMiddleware(function (Middleware $middleware) {
    $middleware->web(append: [
        \WSU\WayneUi\Http\Middleware\HandleWayneUi::class,
    ]);
})
```

It is registered as an alias rather than pushed onto `web` automatically, because
a package that silently rewrites every response's shared props is hard to debug
from the application's side.

That gives every page one prop, `wayneUi`, with five keys under it:

```js
const { wayneUi } = usePage().props

wayneUi.app          // { name, title, heading, subheading, home, template }
wayneUi.user         // { label, name, email } or null
wayneUi.breadcrumbs  // [{ label, url, icon, current }]
wayneUi.nav          // { primary: [...], sidebar: [...] }
wayneUi.environment  // { name, production, ribbon, label }
```

Everything is nested under one key rather than scattered at the top level, so
your own `auth` or `flash` prop cannot be clobbered. The key is configurable:

```php
'inertia' => [
    'enabled'   => true,
    'namespace' => 'wayneUi',
    'share'     => [
        'app' => true, 'user' => true, 'breadcrumbs' => true,
        'nav' => true, 'environment' => true,
    ],
],
```

Turn off anything your application shares itself, so a prop is never written from
two places.

`wayneUi.user` is a label, a name and an email, not the user model. A shared prop
is serialised into the HTML of every page, and handing the Vue app the whole
record publishes every column on it in the page source, including anything the
application adds later.

Each value is a closure, resolved when the response renders. That matters for
breadcrumbs: a controller pushes crumbs after the middleware has run, and a
closure sees them.

## 5. A layout

```vue
<!-- resources/js/Layouts/AppLayout.vue -->
<script setup>
import { computed } from 'vue'
import { Link, usePage } from '@inertiajs/vue3'
import {
  AppShell, AppBar, Sidebar, SidebarNav, SkipLink,
  Breadcrumbs, PageHeader, Footer, EnvRibbon, Toasts,
} from '@waynestate/wayne-ui-vue'

const wsu = computed(() => usePage().props.wayneUi)
</script>

<template>
  <SkipLink target="main" />

  <AppShell main-id="main">
    <template #ribbon>
      <EnvRibbon :environment="wsu.environment.name" :label="wsu.environment.label" />
    </template>

    <template #bar>
      <AppBar
        :title="wsu.app.name"
        :title-href="wsu.app.home"
        mark="/vendor/wayne-ui/marks/wsu-shield.svg"
        :nav="wsu.nav.primary"
        :user="wsu.user?.label ?? ''"
        search
        search-action="/search"
      />
    </template>

    <template #sidebar>
      <Sidebar label="Sections">
        <SidebarNav :items="wsu.nav.sidebar" :link-as="Link" />
      </Sidebar>
    </template>

    <Breadcrumbs :items="wsu.breadcrumbs" :link-as="Link" />
    <PageHeader :title="wsu.app.heading" :subtitle="wsu.app.subheading">
      <template v-if="$slots.actions" #actions><slot name="actions" /></template>
    </PageHeader>

    <slot />

    <template #footer>
      <Footer :links="[
        { label: 'wayne.edu', href: 'https://wayne.edu/' },
        { label: 'Help Desk', href: 'https://tech.wayne.edu/' },
        { label: 'Accessibility', href: 'https://wayne.edu/accessibility/' },
        { label: 'Privacy and University Policies', href: 'https://wayne.edu/policies' },
      ]" />
    </template>
  </AppShell>

  <Toasts label="Notifications" />
</template>
```

`link-as` is how the navigation components use Inertia's `Link` instead of a full
page load. `Breadcrumbs`, `SidebarNav` and `Pagination` all take it.

`AppShell` calls `useChromeRuntime()`, which wires the same
`wayne-ui-theme.js` the static and Blade paths use. The drawer, the theme toggle
and the search shortcut behave identically on all four paths because they are
literally the same code, not a Vue reimplementation of it.

## 6. A page

```vue
<script setup>
import { router } from '@inertiajs/vue3'
import { Badge, Card, DataTable, Input, Textarea, Button, ErrorSummary }
  from '@waynestate/wayne-ui-vue'
import AppLayout from '@/Layouts/AppLayout.vue'

defineProps({ courses: Array })

const form = useForm({ course: '', reason: '' })
</script>

<template>
  <AppLayout>
    <template #actions>
      <Button variant="primary" as="a" href="/courses/new">Add course</Button>
    </template>

    <DataTable
      caption="Available courses, Winter 2027"
      :columns="[
        { key: 'number', label: 'Course', sortable: true },
        { key: 'title', label: 'Title' },
        { key: 'status', label: 'Status' },
      ]"
      :rows="courses"
    >
      <template #cell-status="{ value }">
        <Badge :variant="value === 'Open' ? 'success' : 'danger'">{{ value }}</Badge>
      </template>
    </DataTable>

    <form @submit.prevent="form.post('/overrides')">
      <ErrorSummary :errors="form.errors" />

      <Card title="Request an override">
        <Input v-model="form.course" name="course" label="Course number"
               :error="form.errors.course" required autocomplete="off" />
        <Textarea v-model="form.reason" name="reason" label="Reason"
                  :error="form.errors.reason" required />

        <template #footer>
          <Button variant="primary" type="submit" :loading="form.processing">
            Submit request
          </Button>
        </template>
      </Card>
    </form>
  </AppLayout>
</template>
```

### Validation errors without passing them one by one

`provideFormErrors` puts the whole error object in context and every field picks
up its own:

```vue
<script setup>
import { provideFormErrors } from '@waynestate/wayne-ui-vue'
import { usePage } from '@inertiajs/vue3'
import { computed } from 'vue'

provideFormErrors(computed(() => usePage().props.errors))
</script>
```

After that, `<Input name="course" label="Course number" />` finds
`errors.course` on its own, sets `aria-invalid`, renders the message and wires
`aria-describedby`.

`ErrorSummary` takes focus when it appears. That is what gets the errors to a
screen reader user who has just submitted, without an assertive live region
interrupting them mid-sentence.

## 7. Toasts

```js
import { pushToast } from '@waynestate/wayne-ui-vue'

router.post('/courses', data, {
  onSuccess: () => pushToast({
    variant: 'success',
    title: 'Course added',
    message: 'CSC 2110 is on your schedule.',
  }),
})
```

The container pauses its timers on hover and on focus, because a message that
disappears while someone is reading it or tabbing to its dismiss button fails
WCAG 2.2.1. Do not put anything the user has to act on in a toast. If it matters,
it belongs on the page.

## 8. A Vue application with no Laravel

The Vue package does not require Inertia or Laravel. A plain Vite single-page
application uses the same components and supplies the data itself. See the
[Vue guide](/guide/vue) for that path from an empty directory. There is also a
complete one in this repository:

```bash
pnpm --filter @waynestate/wayne-ui-example-vue-spa dev
```

`apps/examples/vue-spa` has both templates as two routes, and its `index.html`
shows where the pre-paint script goes when there is no Blade view.

## Check it before you ship it

- Navigate between pages with the keyboard. Focus should land in `<main>` after
  an Inertia visit, not stay on the link you clicked.
- Submit a form with everything empty. The summary takes focus and links to each
  field.
- Narrow to 320px, open the drawer, and Tab. Focus must stay inside it, Escape
  must close it, and focus must return to the button that opened it.
- Read a page in dark.

## Next

- [Components](/components/) for every component and its props
- [Theming](/theming) for shadcn-vue and the registry at `/r`
- [Accessibility](/accessibility) for what the gates check
