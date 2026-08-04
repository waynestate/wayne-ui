# WayneUI brand assets

A mark for the design system itself, distinct from the university identity.

| File | Use |
|---|---|
| `mark.svg` | The mark. Two colour, on any surface. |
| `mark-reverse.svg` | White frame, gold tab. For the green bar and dark surfaces. |
| `mark-mono.svg` | Single colour, takes `currentColor`. Print and forced-colors only. |
| `avatar.png` | 512px PNG32 for the GitLab project avatar, which rejects SVG. |
| `mark-16.png` | Favicon-size reference, for checking legibility after a change. |
| `brand-board.png` | The generated identity board: logo, wordmark, palette, type and usage. |

## What the mark is

A rounded frame holding a solid form, with a gold tab on the lower edge. It reads
as a container or a system rather than as an object, which is what a component
library is.

The gap between frame and centre is transparent rather than white, drawn with
`fill-rule="evenodd"`, so the mark sits on any surface without a knockout plate.

It is deliberately not a shield and not a W. Unit marks come from MarComm's
Digital Asset Management Library rather than being invented, so this sits beside
the university identity rather than imitating it.

## How it was made

Traced from the approved artwork with potrace rather than redrawn by hand, so
the curve tension and the proportions are the ones that were chosen rather than
my approximation of them. Two colour layers traced separately and recombined.

Two things to know if it is ever retraced. The source must carry a white border,
or the frame touches the canvas edge and the bottom of it is lost. And the gold
layer needs a tight colour match, around 16 percent; anything looser picks up
the anti-aliased pixels between green and white and draws a gold fringe right
around the mark.

## Why this one

It was chosen from twelve candidates on the strength of its 16px behaviour. Two
other shortlisted ideas were better at full size and collapsed into an
indistinct green shape as a favicon. Check `mark-16.png` after any change to the
proportions, because the frame thickness and the size of the gap are what carry
it at that size.

## The tab is always gold

It is the one element that does not change between variants. That rules out a
CSS mask for anything but the true single-colour case, because a mask carries
one colour and turns the tab white along with everything else. Use
`mark-reverse.svg` as an image on dark surfaces.

## Colours

PMS 561c `#0C5449` and PMS 1225c `#FFCC33`, from the Identity Style Guide. Type
in the lockups is Lato, which the guide names for unit lockups.

## Before this goes anywhere public

MarComm has not reviewed it. Nothing here imitates the shield or the wordmark,
which should make that conversation short, but it has not happened yet. Tracked
as D-005 in [DECISIONS.md](../DECISIONS.md).
