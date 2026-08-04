# ADR-0008: Bar controls are 36px, which is AA rather than the AAA used elsewhere

- **Status:** Accepted
- **Date:** 2026-07-31
- **Deciders:** Adam Perkins (Enterprise Applications). Recorded retroactively from `3eb39c0` and `packages/tokens/src/dimension.json`.
- **Resolves:** n/a. Decided in implementation.

## Context

Every interactive target in WayneUI is 44px, applied as `min-block-size` and
`min-inline-size` so controls still grow with content. WCAG 2.2 requires 24px at
AA (2.5.8) and 44px at AAA (2.5.5), so the system meets the AAA figure
everywhere by default.

Application search was then added to both templates. A 44px field fills the
application bar edge to edge, leaving it looking cramped and pushing the whole
chrome taller on every page of the application. The bar is the one place in the
system where density genuinely matters, because it is on screen constantly and
it is not the content.

## Decision

Controls inside the application bar, and only there, use a 36px minimum target,
carried by its own token so the exception is visible rather than inlined. The
44px default stands everywhere else.

36px clears the 24px AA requirement by half again. It does not meet the 44px AAA
figure, so within the application bar WayneUI meets AA and not AAA. That is
recorded here and in the token source rather than left for someone to discover
by measuring.

The trade is bounded by one condition: nothing in the bar is a pointer-only
target. Every bar control is also reachable by keyboard and by its shortcut.

## Consequences

- The system's accessibility claim is "AA as a floor, AAA wherever the palette
  and the layout allow", not "AAA throughout". Any statement to the contrary,
  including in the VPAT, is wrong.
- Dense controls leave less room for a layout error. Icon-only bar buttons
  inherited inline padding and ended up with a 12px content box inside the 36px
  control, with `max-inline-size` clamping the glyph to fit. That was a
  measurement finding, not a source-reading one.
- If the bar ever gains a control that is genuinely pointer-only, this decision
  has to be revisited rather than extended.

## Alternatives considered

Keeping 44px in the bar was the original state. It cost the bar's usable width
and made every page of every application taller, which is a cost paid constantly
against a benefit that applies to a small number of controls that are also
reachable another way.
