# ADR-0001: Two application templates, internal and publicly accessible

- **Status:** Accepted
- **Date:** 2026-07-31
- **Deciders:** Adam Perkins (Enterprise Applications). Recorded retroactively from `git log`, the two static templates and `CONVENTIONS.md`.
- **Resolves:** n/a. Decided in implementation, in `4471fb4` and `3eb39c0`.

## Context

WayneUI serves C&IT and DSOE internal applications and dashboards.
`waynestate/base-site` serves marketing's public-facing websites. Some WayneUI
applications are nonetheless reachable by people who are not staff, and those
need to look like Wayne State to a visitor rather than to a colleague.

The first internal template was shaped like a public site: an environment
ribbon, a full masthead with a wayne.edu search box, then an application bar.
That is roughly 140px of chrome, and a good deal of attention, before the user
reaches anything they came for. An internal tool is not a marketing surface.

## Decision

Two templates, both of them application templates. The only difference is who
can reach them, and therefore how much university identity they carry.

```
internal application   compact bar, shield only, full-bleed   index.html
publicly accessible    official masthead and footer, 1200px   public-app.html
```

The internal bar collapsed from about 140px to 89px. The shield alone
establishes Wayne State, the application name establishes the tool, and the rest
of the bar belongs to the tool.

Everything else is the same in both. In particular both carry application-level
search, because searching the application's own records is a requirement either
way. The wayne.edu search inside the official masthead is a different control
with a different job: it searches the university website, not the application.
On the public template the application search collapses to an icon rather than
sitting beside the masthead's own search box.

On the Laravel path the switch is a single config key, `template`, set to
`internal` or `public`. It selects the chrome, the stylesheet and the favicon
together.

## Consequences

- A shield-only mark was added. Extracting it from the lockup by fill dropped
  the W, which shares a fill with the wordmark lettering, so it is extracted by
  class instead.
- The public template's content wrapper is 1200px with a 15px gutter, which is
  the official header's `.wsuheaderwrap` width and padding exactly. Application
  content has to line up with the wordmark above it, so the gutter is not
  rounded to 1rem.
- Two templates now have to stay in step with each other and with four consumer
  paths. That is what the markup contract in ADR-0006 exists for.

## Alternatives considered

One template with the official masthead switched off. This is what 1.x did, with
`use-wsu-header`, and it had to agree with `show-user-info` while nothing
enforced the agreement. A single `template` key that selects chrome, stylesheet
and favicon at once cannot be set inconsistently.
