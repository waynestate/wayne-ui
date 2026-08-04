# ADR-0007: Contrast minima are declared on the tokens themselves

- **Status:** Accepted
- **Date:** 2026-07-31
- **Deciders:** Adam Perkins (Enterprise Applications). Recorded retroactively from `e66f151`, `f12591f` and `packages/tokens/`.
- **Resolves:** n/a. Decided in implementation.

## Context

WayneUI holds body copy to 7:1 and the rest of the system to WCAG 2.2 AA as a
floor. Enforcing that in a hand-written test file has one failure mode that
matters: a colour added later, with no assertion written for it, passes because
nothing looks for it. The gate reports green and the pairing was never checked.

## Decision

Every semantic token that participates in a contrast requirement declares that
requirement inline, under `$extensions['wsu.contrast']`, naming the token it is
measured against, the minimum ratio and an optional note.

```json
{ "against": "semantic.light.surface.base", "min": 7, "note": "AAA body text" }
```

The build emits those declarations into `dist/tokens.json` as contrast pairs.
The test suite reads them back and verifies them against the built values in
both themes, one test per declaration, so a failure names the exact pair and the
rule it broke rather than saying that contrast is wrong somewhere.

The declarations are the specification. The test file only enforces them. It
also carries a coverage check listing the load-bearing pairs that must exist,
which is what stops a token being made exempt by quietly deleting its
declaration.

Contrast maths lives in `packages/tokens/src/contrast.mjs` and is exported, so
the token tests, the component tests, the docs site and any consuming
application compute a ratio the same way instead of each reimplementing it
slightly wrong. Ratios round down, so 4.4999 never reads as 4.5.

## Consequences

- Adding a colour and adding its contrast rule are the same edit, made in the
  same file, by the same person, at the same moment.
- The docs site publishes the measured figures from the same manifest, so the
  numbers a reader sees are the numbers the token suite checked.
- The gate is only as good as the pairs declared. It caught `border-strong` at
  2.81:1 on raised surfaces, under the 3:1 that 1.4.11 needs, and the reason the
  problem existed at all is that the token was declared against the page surface
  only. Inputs sit on cards as well. A missing pairing is still the way through.

## Alternatives considered

Asserting the ratios in a separate test file was rejected for the reason in the
context above: a colour with no assertion escapes silently, and the assertion
lives far enough from the value that the two drift.
