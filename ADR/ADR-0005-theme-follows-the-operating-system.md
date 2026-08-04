# ADR-0005: The theme follows the operating system, and falls back to light

- **Status:** Accepted
- **Date:** 2026-07-31
- **Deciders:** Adam Perkins (Enterprise Applications).
- **Supersedes:** the behaviour recorded in `eaac13a` and `70cf46c`, which removed `prefers-color-scheme` support entirely.

## Context

Dark mode is new in 2.0; 1.x had neither a dark theme nor a toggle.

WayneUI briefly shipped a version that ignored the operating system and always
opened light. The argument was that an internal application is a shared surface,
so two people looking at the same record should see the same page. That argument
does not survive contact with how people actually work: someone who has set
their machine to dark has already said what they want, and a tool that ignores
it makes them say it again in every application, in every browser profile, on
every new machine. The shared-surface case is real but rare, and the toggle
already covers it.

## Decision

Theme resolution has three steps, in order:

1. An explicit choice, persisted in `localStorage` under `wsu-theme`. This
   always wins, including over a later change to the OS setting.
2. `prefers-color-scheme: dark`.
3. Light.

Anything unrecognised in storage is discarded rather than trusted, so a
corrupted value cannot strand someone in a theme they did not choose and may not
know how to leave. Discarding it falls through to step 2, not straight to light.

While no explicit choice is stored the page follows the OS live: `theme.js`
listens for changes to the media query and re-applies. Once a choice is stored
the listener stops having an effect, because the stored value is checked first.

Five places have to agree, or the page resolves one theme and the script
another:

1. The `@media (prefers-color-scheme: dark)` block in the token CSS, guarded so
   it stops applying once `data-theme` or `.light` is set. Without JavaScript
   this is the only thing that reads the preference.
2. `color-scheme: light dark` on `:root`, so form controls and scrollbars follow.
3. `resolveTheme()` in `theme.js`.
4. The inline pre-paint snippet, which exists in both static templates, the
   Blade app shell, the Inertia root view, the Vue SPA host page and the
   standalone PHP helper.
5. The daisyUI adapter, where `wsu-dark` carries `prefersdark: true`.

## Consequences

- A reader who runs their OS dark gets a dark page on first load, with no
  interaction and no flash of light, because the pre-paint snippet runs before
  first paint.
- Two people with different OS settings see the same record differently. Either
  can set an explicit preference to pin it.
- The CSS media block and the JavaScript resolver both have to produce the same
  answer for a page that has neither. They do, and both are covered by the
  accessibility suite rather than left to inspection.
- `applyTheme` sets both switching mechanisms, the `data-theme` attribute
  daisyUI reads and the `.dark` class Tailwind and shadcn-vue read, because a
  page may have either, both or neither, and WayneUI does not make the author
  declare which.
- Anything that renders an asset has to follow the theme rather than assume
  light. Warrior Strong ships as two coloured SVGs swapped by a `data-theme`
  rule, because an `img` has no parent colour to inherit. That is the same trap
  that left the wordmark dark on dark.

## Alternatives considered

**Always open light, ignore the OS.** Shipped briefly, then reversed. It treats
the OS preference as being about the OS, which is not how people who set it
understand it.

**Always open dark.** Never seriously considered. Dark is a preference, not a
house style, and light is the safe answer when nothing is known.

**Follow the OS with no persistence at all.** Rejected because it gives someone
who wants the opposite of their OS setting no way to say so.
