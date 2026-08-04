# ADR-0003: Colour ramps match waynestate/base-site stop for stop

- **Status:** Accepted
- **Date:** 2026-07-31
- **Deciders:** Adam Perkins (Enterprise Applications). Recorded retroactively from `91bb8b8` and `packages/tokens/src/primitive.color.json`.
- **Resolves:** n/a. Decided in implementation.

## Context

The first token layer used a generated scale. It put the brand green at
`green-700`, which is where a stock Tailwind palette puts a primary colour.

The official Wayne State scale, the one `waynestate/base-site` and wayne.edu
use, runs light to dark with the brand at `green-400`. Same names, different
colours. A C&IT developer and a marketing developer saying `green-400` to each
other would have meant two different greens, and nothing would have told either
of them.

## Decision

The ramps reproduce the official scale stop for stop. `green-400` is PMS 561c
`#0c5449` and `gold-400` is PMS 1225c `#ffcc33`. The brand sits at 400, not at
700, because that is the university's convention.

`neutral` is Tailwind zinc, matching base-site's `gray` values exactly. The name
differs only because `gray` collides with the CSS named colour.

Extension stops are allowed only on numbers the official scale does not define,
so nothing official is ever silently redefined, and each has to justify itself
in the token source. There are two.

**`green-25`, `#F2F7F6`.** The official ramp's lightest green is `#cedddb` at
stop 50, which is a mid-light tint rather than a near-white one. Brand text on
that tint measures 6.30:1, short of the 7:1 this system holds body copy to.
Selected rows, hovered navigation and callout backgrounds need a tint that still
clears AAA, and stop 50 cannot provide it.

**`gold-950`, `#634D00`.** The official gold bottoms out at `#a48111`, which is
3.67:1 on white and therefore cannot carry text. A warning message has to be
written in something, and without this stop `warning` would have to borrow
another hue and stop reading as gold.

## Consequences

- A stop name means the same thing across C&IT and marketing work.
- WayneUI cannot correct a stop it disagrees with. It takes the official value,
  and any accessibility problem in the official ramp has to be solved by adding
  a stop the official ramp does not define rather than by editing one it does.
- Revisit if base-site ever defines 25 or 950. At that point the two definitions
  collide and the collision has to be resolved deliberately.

## Alternatives considered

Keeping the generated scale, with the brand at 700, was rejected once the
collision was noticed. The names are the shared vocabulary, and a shared
vocabulary that resolves to different colours in two systems is worse than no
shared vocabulary at all.
