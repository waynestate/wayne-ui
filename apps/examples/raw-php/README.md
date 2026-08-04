# WayneUI 2.0 in raw PHP

A complete Wayne State application in plain PHP. No Composer, no autoloader, no
framework, no build step, no `node_modules`, and no network request to anything
outside this folder.

```
php -S localhost:8000 -t apps/examples/raw-php
```

| | |
|---|---|
| <http://localhost:8000/index.php> | internal application: compact bar, shield, staging ribbon |
| <http://localhost:8000/public.php> | publicly reachable application: official wayne.edu masthead and footer |

Any PHP 8.2 or newer will do. There is nothing to install first.

## What is here

```
index.php            the internal template
public.php           the public template
assets/wayne-ui/     a copy of packages/css/dist: stylesheets, sprite, marks, fonts
```

The library itself is one file, `php/standalone/wayne-ui.php`, two directories
up. In a real application you would copy that one file next to your code, copy
`assets/wayne-ui` into your web root, and be finished:

```php
require_once __DIR__.'/wayne-ui.php';

echo wsu_shell_start([
    'app_name' => 'My Application',
    'assets'   => '/assets/wayne-ui',
    'nav'      => [['label' => 'Home', 'url' => '/']],
]);

echo wsu_alert(['variant' => 'success', 'title' => 'Saved', 'body' => 'Your changes are in.']);

echo wsu_shell_end();
```

That is the entire integration. It is deliberately not more than that, because
the applications this path exists for cannot afford an integration that is more
than that. That is why WayneUI 1.x, a Laravel package and nothing else, reached
about a tenth of the estate.

## The two templates

Both are **application** templates. The difference is only who can reach them,
and therefore how much university identity they carry:

```
internal application  ->  compact bar, shield only, full-bleed        index.php
publicly accessible   ->  official masthead and footer, 1200px        public.php
```

`'template' => 'public'` switches the chrome, the stylesheet bundle and the
favicon together, so those three cannot be set inconsistently.

The official masthead and footer are read from
`assets/wayne-ui/official-header.html` and `official-footer.html` at render time.
They come from `@waynestate/wsuheader` and `@waynestate/wsufooter` and they are
never copied into a PHP file. 1.x pasted a 2017 snapshot of the header into a
template and nobody noticed for nine years that the official component had
renamed its wrapper. If the fragment is missing, the page raises a
`RuntimeException` saying so rather than quietly shipping a public application
with no university identity.

## Escaping

Everything is escaped on the way out. The one way to emit raw HTML is an option
whose name ends in `_html`, so it is visible at the call site and greppable
across a codebase:

```php
wsu_alert(['title' => $fromBanner]);        // escaped
wsu_alert(['body_html' => $trustedMarkup]); // not escaped, and says so
```

URLs additionally go through a scheme allow-list, because `htmlspecialchars()`
does nothing at all about `javascript:alert(1)` in an `href`.

## Includes instead of function calls

If your codebase is built out of `include` rather than function calls, the same
components are in `php/standalone/templates/`:

```php
<?php $wsu = ['app_name' => 'My Application']; ?>
<?php include __DIR__.'/wayne-ui/templates/shell-start.php'; ?>
    <p>Your page.</p>
<?php include __DIR__.'/wayne-ui/templates/shell-end.php'; ?>
```

Those partials contain no markup of their own. Each one is three lines that call
the same function this page does, so the two calling styles cannot drift into
emitting different HTML.

## Why this markup and not some other markup

`apps/examples/static-html/index.html` and `public-app.html` are the source of
truth for what WayneUI markup looks like. They are extracted into
`contract/markup-contract.json`, and `php/tests/StandaloneTest.php` renders
**these two pages** and checks the result against it: every class, every
`data-wsu-*` hook, the tag each component uses and the ARIA it carries.

So if the templates change, this example fails the suite until it changes too.
That check is the only reason the four consumer paths (static HTML, Vue, Blade
and this one) render identically rather than merely similarly.

## Things worth trying

- Tab through the page. The skip link is first, `<main>` takes focus, and the
  sidebar's links are genuinely out of the tab order while the drawer is closed.
- Narrow the window to 320 pixels. The bar's search collapses to a button that
  reveals a full-width row; the sidebar becomes a drawer with a backdrop, Esc to
  close, and focus returned to the button that opened it.
- Press <kbd>⌘K</kbd> or <kbd>Ctrl+K</kbd>.
- Use the theme toggle, then reload. The theme is applied before first paint by
  an inline script, so there is no flash of the wrong one. Reload without ever
  touching the toggle and the page follows your machine's `prefers-color-scheme`
  setting; toggle it once and that explicit choice, stored under `wsu-theme`,
  outranks the OS from then on.
- Look at `index.php` with the staging ribbon in mind: it says which environment
  this is in words, because 1.x said it by turning the bar maroon and that is
  information by colour alone.
