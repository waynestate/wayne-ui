# ADR-0015: The official chrome is vendored, and its two artifacts may diverge

- **Status:** Accepted
- **Date:** 2026-08-06
- **Deciders:** the project, after measuring the divergence at
  `@waynestate/wsuheader@2.2.2`
- **Resolves:** the open question recorded in TASKS.md as "needs a decision, not
  a fix"

## Context

ADR-0004 decided that the official university masthead and footer are npm
dependencies and are never copied. That decision holds and this record does not
reopen it. WayneUI 1.x pasted a 2017 snapshot into a Blade template and nobody
noticed for nine years while the real component moved on; depending on the
package makes that impossible.

What ADR-0004 did not anticipate is that the package ships **two** artifacts
which do not agree with each other.

`@waynestate/wsuheader@2.2.2` contains `dist/header.html`, which static HTML,
raw PHP and Blade render as a fragment, and `src/Header.vue`, which the Vue
path renders as a component. Same installed version, confirmed by reading both
files out of `node_modules`:

| | `dist/header.html` | `src/Header.vue` |
|---|---|---|
| wrapper class | `wsuheaderwrap` | `wsuwrap` |
| login label class | `wsuloginlabel` | absent |
| `aria-label="Primary"` on the nav | present | absent |
| `wsuhidesmall` occurrences | 1 | 4 |

So the four consumer paths cannot render identical official chrome while we
consume both artifacts. That is a real exception to the promise the rest of this
system makes, and it is worth being precise about its size: it applies only to
the vendored masthead and university footer, and to nothing WayneUI itself
emits.

One of those rows is not cosmetic. `aria-label="Primary"` is missing from the
Vue artifact, so on the Vue path the primary navigation landmark has no
accessible name. A screen reader user listing landmarks hears an unnamed
navigation there and a named one on the other three paths.

## Decision

**Document the divergence as vendored and out of our hands, and raise it
upstream. Do not absorb it.**

Concretely:

1. The markup contract does not cover the vendored chrome, and will not be
   extended to. Comparing four paths against each other is only meaningful for
   markup this project controls.
2. The documentation says plainly that the official masthead and footer come
   from `@waynestate/wsuheader` and `@waynestate/wsufooter`, that their markup
   differs slightly between the HTML and Vue artifacts, and that the difference
   is upstream's to resolve.
3. The accessible-name gap is reported to the web team as a defect in their
   package, because that is where it can actually be fixed for everyone who
   consumes it, not just for us.

## Consequences

**The four path promise now has a stated exception, in writing.** That is worse
than not having one and better than having an unstated one. Anyone comparing the
official chrome across paths will find a difference; this record is what tells
them it is known, measured, and not theirs to fix.

**A Vue application's primary nav landmark stays unnamed until upstream fixes
it.** We are not patching it locally. A local patch would mean forking the
markup we just decided not to fork, and it would silently diverge again the next
time the package updates, which is the exact 1.x failure ADR-0004 exists to
prevent. The cost is real and is accepted with its eyes open.

**We take upstream's updates as they come.** When the two artifacts converge,
nothing here needs changing; the exception simply stops being observable.

## Alternatives considered

**Render the vendored HTML on the Vue path too, so all four match.** This was
the tempting one, and it is a bad trade. It would mean `v-html` of a static
string in place of a real component: no props, no reactivity, no SSR guarantees,
no unit testability, and a second copy of the fragment to keep in step. It buys
agreement on markup we do not own and cannot fix, and it makes upstream's bug
look like our design.

**Patch the Vue artifact locally to add the missing `aria-label`.** Smaller than
the above and the same category of mistake. The moment `@waynestate/wsuheader`
publishes 2.2.3, the patch is either silently stale or silently reapplied over
changed markup. ADR-0004 exists because exactly this went unnoticed for nine
years.

**Vendor neither and rebuild the official chrome ourselves.** Rejected outright.
The university masthead is not WayneUI's to reimplement, and a reimplementation
is a fork with extra steps.
