# DECISIONS.md

Open questions the project owes itself an answer for. These are not tasks and
they are not bugs. Each one is something WayneUI cannot settle on its own,
either because it needs an answer from outside the team or because it needs
access nobody here has yet.

Decided questions leave this file and become an ADR in [ADR/](./ADR/). Work in
progress lives in `TASKS.md`.

Each row carries an ID, a status, what it blocks, and who can answer it.

```
- [ ] open      - [x] answered, with a pointer to the ADR
{status:OPEN}   nobody is waiting on anyone; the project has to decide
{status:BLOCKED} waiting on a named person or team outside the project
```

---

## D-001 Publishing rights on the waynestate npm org and Packagist vendor

- **Status:** `{status:BLOCKED}`
- **Blocks:** publishing anything at all. `pnpm verify` and the whole
  development loop work today, but no consumer outside this repository can
  install a released package.
- **Who can answer:** Nick, who is adding the project to the `waynestate` npm
  org and the Packagist vendor. Expected Monday 2026-08-03, confirmed
  2026-07-31.

The names themselves are settled and already in the source. Commit `4904bbf`
moved the packages to `@waynestate/wayne-ui-*` on npm and `waynestate/wayne-ui`
on Composer, 167 references across 67 files, with every gate re-run. Nothing
renames on the day the credentials arrive.

What is missing is membership. Until the account can publish under that scope
and that vendor, the packages exist only in this repository.

The GitLab project stays at `enterprise-apps/wayne-ui`. Where the repository
lives and what the package is called are independent, and conflating them is
what would make this look like a bigger change than it is.

How the documentation handles the gap is settled and recorded in
[ADR-0010](./ADR/ADR-0010-docs-describe-the-launch-install-route.md): the
install instructions name the npm and Packagist routes and keep naming them, so
an install that fails before the credentials arrive is expected rather than a
docs defect. Read that before rewriting any install URL.

## D-002 Whether a web-licensed Stratium 1 Black exists

- **Status:** `{status:BLOCKED}`
- **Blocks:** nothing structurally. Headline type currently falls through to
  Lato Black, so pages are correct but not fully on brand.
- **Who can answer:** Marketing and Communications, who own the Identity Style
  Guide that names Stratium 1 Black for headlines.

`--wsu-font-family-display` already lists `"Stratium 1"` first and falls through
to Lato. Stratium is proprietary and is not redistributed with this package.

If a web licence exists, dropping the files in and pointing the token at them is
a one-token change that touches no component. If it does not, the fallback is
the permanent answer and the token comment should say so instead of implying a
licence is coming.

## D-003 Refreshing the university marks from the Digital Asset Management Library

- **Status:** `{status:BLOCKED}`
- **Blocks:** nothing structurally. The risk is shipping a nine-year-old mark
  under the university's name across every internal application at once.
- **Who can answer:** whoever has access to MarComm's Digital Asset Management
  Library. The library is the source; someone with access has to pull current
  files.

`packages/css/assets/marks/` holds the shield, the wordmark, the reverse
wordmark, Warrior Strong and a reverse of Warrior Strong. All five trace back to
the 1.x package, where they lived as raw path data inlined into a Blade template
and duplicated per layout. They date from 2017. The reverse Warrior Strong is
newer only as a file: it is the same 2017 artwork in the other colour, because a
mark carrying a fixed colour needs a second file rather than a CSS mask.

The architecture around them is right. They are built once by `packages/css`,
drawn as CSS masks where they need to inherit colour, and referenced by every
consumer path. The source files are the stale part, and replacing them is a file
swap. This is the same class of problem ADR-0004 solved for the masthead by
depending on a package rather than copying it, except that no package exists for
the marks.

## D-004 How consumers outside the enterprise-apps group install anything

- **Status:** `{status:BLOCKED}` on D-001
- **Blocks:** adoption by any team that is not in the `enterprise-apps` GitLab
  group, which is most of the intended audience.
- **Who can answer:** the same work as D-001. If it does not land, whoever
  administers the GitLab group has to decide the stopgap.

The GitLab project is private, so a consumer outside the group needs Reporter on
it before they can install from the project registry. That puts a permissions
request in front of the first five minutes of using the design system.

The scope move in `4904bbf` closed even that route for the npm packages.
GitLab's npm registry only resolves a scope that matches a group path, and
`@waynestate` is not a group here, so the project registry cannot serve
`@waynestate/wayne-ui-*` at all. Publishing to npm and Packagist is now the only
distribution route rather than the preferred one, which is why this sits
downstream of D-001.

The two publish jobs in `.gitlab-ci.yml` are deliberately not symmetrical, and
it is worth knowing why before anyone "fixes" the odd one out.

`publish:npm` already targets npm. It writes a `registry.npmjs.org` auth line
and publishes there, because the scope move closed the GitLab route entirely
rather than merely making it less convenient. There is no interim GitLab
registry for these packages: GitLab resolves an npm scope only when it matches a
group path, and `@waynestate` is not a group here. That job is waiting on
credentials, not on a decision.

`publish:composer` still posts the tag to the project's Composer endpoint on
GitLab, and stays there for now. It is the only publish route that works before
the Packagist vendor exists, and pointing it at Packagist early would trade a
working job for a broken one to no benefit. Retarget it once the vendor lands.

Neither job has ever run. Both are manual and nothing has been published, so
neither destination has been exercised against a real credential.

## D-005 Whether MarComm accepts the WayneUI mark

- **Status:** `{status:BLOCKED}`
- **Blocks:** nothing structurally. The mark is already on the showcase site and
  on the GitLab project. The risk is putting a mark in front of the university
  under its own name without the people who own the identity having seen it.
- **Who can answer:** Marketing and Communications, who own the Identity Style
  Guide.

`brand/` holds a mark for the design system itself, deliberately not a shield
and not a W, so that it sits beside the university identity rather than
imitating it. Its colours are PMS 561c and PMS 1225c from the Identity Style
Guide, and the type in the lockups is Lato, which the guide names for unit
lockups.

Nothing about it imitates the shield or the wordmark, which should make the
conversation short. It has not happened. `brand/README.md` carries the full
description and the constraints on retracing it.

---

## D-006 Whether a hand publish with npm is a supported route

- **Status:** `{status:OPEN}`
- **Blocks:** nothing today, and the day someone publishes without reading this.
  Found by packing the packages for the first time during the QA pass.
- **The problem:** `npm pack` inside `packages/css` or `packages/vue` leaves the
  literal `workspace:*` in the packed `package.json` for the sibling dependency,
  and installing that tarball fails immediately with `EUNSUPPORTEDPROTOCOL`.
  `pnpm pack` rewrites it to the real version correctly, and CI publishes with
  `pnpm -r --filter=./packages/* publish`, so the release path in
  `.gitlab-ci.yml:314` is safe. Anyone reaching for npm out of habit is not.
- **The question:** is pnpm the only supported way to publish, in which case say
  so where somebody would look before publishing, or should the packages carry
  real version ranges so either tool produces a working tarball.
- **Who can answer:** the project. Nobody outside it is involved.

## D-007 What a missing peer dependency should do

- **Status:** `{status:OPEN}`
- **Blocks:** nothing, but the documentation currently claims something untrue.
- **The problem:** `packages/css` declares Tailwind 4 and daisyUI 5 as peer
  dependencies, and the guides describe them as required. Installing the package
  without either warns about nothing and exits 0 under both npm and pnpm. The
  gap surfaces only if somebody runs `npm ls` afterwards, or later and
  mysteriously when a build produces unstyled output.
- **The question:** three answers are defensible. Make the peers strict so the
  install fails loudly. Keep them optional and correct the documentation to say
  what actually happens. Or add a postinstall check that warns. The first is
  the most honest and the most likely to annoy somebody mid install.
- **Who can answer:** the project.

## D-008 Whether the registry package is protected from publishing

- **Status:** `{status:OPEN}`
- **Blocks:** nothing today. Recorded because the protection is narrower than it
  reads.
- **The problem:** `packages/registry` is `private: true`, which reads as "this
  can never be published". npm's own check only fires under `execWorkspaces`, so
  `pnpm -r --filter=./packages/* publish`, the real release command, does skip
  it correctly. A standalone `npm publish` from inside that directory proceeds
  as though the package were public and stops only for missing credentials.
- **The question:** whether to harden this, and how. The answer may simply be
  that D-006 settles it: if pnpm is the only supported route, the guard already
  holds on that route.
- **Who can answer:** the project.

## D-009 What a shadcn registry item should contain for a plain component

- **Status:** `{status:OPEN}`
- **Blocks:** nothing. The registry now covers every gallery entry either way,
  so this is a question about what a reader receives, not about coverage.
- **The problem:** the registry went from 8 items to 51 so that every component
  is reachable from either adapter. The 8 chrome blocks are hand-assembled
  source a reader can edit. The 43 new ones are generated wrappers that import
  the named export from `@waynestate/wayne-ui-vue` and forward props, attrs and
  slots. Both install cleanly. They differ in what the reader ends up owning.
  shadcn's usual bargain is that the source lands in your project and becomes
  yours, and a wrapper does not deliver that: the component stays upstream, and
  the npm package becomes a hard dependency of using the registry at all.
- **The question:** whether the wrapper is the intended shape, or whether plain
  components should also vendor real source. Vendoring 43 components means the
  registry carries a second copy of every component and can drift from the Vue
  package, which is the failure this project has spent the most time on. The
  wrapper cannot drift, and it cannot be edited either.
- **Worth knowing:** a middle answer exists. Chrome stays vendored because it is
  composition a reader is meant to change, plain components stay wrapped because
  they are behaviour a reader is meant to receive, and the README says so
  plainly. That is what is built today, but it was arrived at by generation
  rather than chosen.
- **Who can answer:** the project.

## D-010 What a second `wayne-ui:install` owes a copy somebody already published

- **Status:** `{status:OPEN}`
- **Blocks:** nothing in this repository. It is a defect for an outside Laravel
  and Inertia consumer, recorded as finding 105.
- **The problem:** `vendor:publish --tag=wayne-ui-vue` skips files already at
  the destination. On a republish after an upgrade, new component files are
  copied in because they are absent, and `index.js` is skipped because it is
  present, so the copy carries components it does not export. Importing one by
  name is a build error whose message points at the import rather than at the
  publish. It has already happened here: 35 exports against the package's 52.
- **The question:** who owns the published copy after the first publish.
  - If the consumer owns it, the command should copy nothing on a second run,
    and should say that an upgrade is available and what publishing again with
    `--force` would overwrite. That keeps their edits and never leaves the copy
    inconsistent, at the cost of an upgrade needing a deliberate act.
  - If the package owns it, `--force` on republish is correct, and the guides
    need to say plainly that editing a published copy is not supported.
  - A third answer is to keep copying but detect the inconsistency and fail
    loudly with the missing exports named. That preserves both properties and is
    the most code.
- **Worth knowing:** the current behaviour is not any of these. It is the first
  answer's ownership rule applied to one file and the second answer's applied to
  the rest, which is why the result is a copy that is neither.
- **Who can answer:** the project.

## D-011 No unauthenticated route to the standalone PHP file

- **Status:** `{status:OPEN}`
- **Blocks:** nothing structurally today, since the raw PHP guide's `curl`
  already assumed a signed-in session. It blocks a reader outside
  `enterprise-apps` from following that guide at all.
- **The problem:** `apps/docs/guide/raw-php.md` pointed its `curl` at
  `git.wayne.edu/waynestate/wayne-ui`, a namespace that has never existed;
  the project has always been at `enterprise-apps/wayne-ui` (see D-001). That
  was a plain error and is fixed. Fixing the namespace did not fix reachability:
  `enterprise-apps/wayne-ui` is private (D-004), so both the wrong and the
  right URL return the same 302 to the GitLab sign-in page for a reader with no
  session, and there is no way to tell them apart from outside one.
  `wayneui.apps.wayne.edu/v2` was checked and does not serve `wayne-ui.php` or
  any guessed path to it, only the built CSS, JS, icon sprite, marks and fonts,
  so it is not a working substitute today.
- **The question:** what a reader with no GitLab access is supposed to run.
  Candidates: publish `wayne-ui.php` to the CDN alongside the other built
  assets, wait for D-001 so `composer require waynestate/wayne-ui` reaches the
  same file publicly, or accept that this path is only for readers already in
  the `enterprise-apps` group until one of those lands.
- **Who can answer:** the project, once D-001 and D-004 are further along.

## D-012 Where the Composer package's source has to live

- **Status:** `{status:OPEN}`
- **Blocks:** publishing to Packagist. npm is unaffected and can go ahead.
- **The problem:** Packagist does not host code. It crawls a public repository
  and reads tags from it. Every existing `waynestate/*` package on Packagist
  names `github.com/waynestate/<name>` as its source. This project's source is
  `git.wayne.edu:enterprise-apps/wayne-ui`, which is private, and searching the
  `waynestate` GitHub organisation for `wayne-ui` returns nothing across all 39
  repositories. So `composer require waynestate/wayne-ui` cannot resolve today,
  and no amount of Packagist permission changes that. Publishing rights were the
  gap everyone was waiting on. This is a second one underneath it.
- **What the documentation currently promises:** `composer require
  waynestate/wayne-ui`, in the Blade guide, the Inertia guide and the raw PHP
  guide, none of which carry a `repositories` block. Every one of those is
  untrue until this is settled.
- **The question:** three answers, and they are not equivalent.
  - A public mirror at `github.com/waynestate/wayne-ui`, pushed on release, with
    Packagist crawling that. Matches what every other `waynestate` package does,
    and the guides stay exactly as written. It also means the source is public,
    which is a decision about this repository rather than about packaging.
  - Move the project to GitHub outright and leave GitLab behind. Simplest to
    reason about afterwards, largest change now, and Citadel deploys from
    GitLab.
  - Keep it private and serve Composer from a private repository, either Satis
    or Private Packagist. Then the guides must tell a reader to add a
    `repositories` entry before requiring anything, and the install stops being
    one line.
- **Worth knowing:** whichever is chosen, the version tag matters immediately.
  Packagist reads tags, and no tag exists yet.
- **Who can answer:** the project.

### D-006, measured on 2026-08-04

Not a preference. `packages/vue` declares `"@waynestate/wayne-ui-css":
"workspace:*"`. Packed with pnpm, the tarball's manifest reads `"2.0.0"`. Plain
`npm publish` does not rewrite the workspace protocol, so it would upload
`workspace:*` as a dependency specifier that npm cannot resolve. The result is a
`2.0.0` that fails on install for everyone, and a version number that can never
be reused, only deprecated and replaced by `2.0.1`.

So the release command must be pnpm. The remaining question in D-006 is only
whether to enforce that, since nothing currently stops somebody running the
wrong one.
