# Architecture decision records

Why WayneUI is the way it is. Each file records one decision, the situation
that forced it and what it cost, so that a year from now nobody has to
reconstruct the reasoning from a diff.

## Numbering

```
ADR-NNNN-short-slug.md
```

Four digits, zero padded, allocated in order and never reused. The number is
permanent, so a decision can be referred to by number in a commit message, a
code comment or a `DECISIONS.md` row and the reference stays valid.

A decided ADR is not rewritten when the decision changes. Write a new one and
set the old one's status to `Superseded by ADR-NNNN`. The record of what was
believed at the time is the point.

## Front matter

Every file opens with a heading and four fields:

```
# ADR-0007: Contrast minima are declared on the tokens themselves

- **Status:** Proposed | Accepted | Deprecated | Superseded by ADR-NNNN
- **Date:** YYYY-MM-DD
- **Deciders:** who decided, and how it was recorded
- **Resolves:** D-NNN from DECISIONS.md, or n/a
```

Then Context, Decision, Consequences, and Alternatives considered. Keep them
short. These record reasoning, not essays. Consequences should name what got
harder as plainly as what got easier.

## When to write one

Write an ADR when a choice constrains work that comes after it, when it will
otherwise be re-argued every few months, or when reversing it would cost real
effort. The color ramps matching base-site, how the theme is resolved and the
templates being the contract are all of that shape.

Do not write one for a bug fix, a rename, or a preference that nothing else
depends on. `CONVENTIONS.md` holds the rules people follow day to day; an ADR
holds the reasoning behind the ones that were arguable.

Record reasoning that exists. If the reasoning for part of a decision was never
written down anywhere, say that the decision stands without a recorded rationale
rather than inventing one that sounds plausible.

## Current records

| ADR | Decision |
| --- | --- |
| [0001](./ADR-0001-two-application-templates.md) | Two application templates, internal and publicly accessible |
| [0002](./ADR-0002-one-component-set-with-adapters.md) | One component set on semantic tokens, with daisyUI and shadcn-vue as adapters |
| [0003](./ADR-0003-color-ramps-match-base-site.md) | Color ramps match waynestate/base-site stop for stop |
| [0004](./ADR-0004-official-chrome-as-dependencies.md) | The official masthead and footer are npm dependencies, never copied |
| [0005](./ADR-0005-theme-follows-the-operating-system.md) | The theme follows the operating system, and falls back to light |
| [0006](./ADR-0006-static-templates-are-the-markup-contract.md) | The static templates are the markup contract |
| [0007](./ADR-0007-contrast-minima-declared-on-tokens.md) | Contrast minima are declared on the tokens themselves |
| [0008](./ADR-0008-bar-controls-36px.md) | Bar controls are 36px, which is AA rather than the AAA used elsewhere |
| [0009](./ADR-0009-hard-break-from-1x.md) | Hard break from 1.x, with no compatibility shim |
| [0010](./ADR-0010-docs-describe-the-launch-install-route.md) | The docs describe the launch install route, not the interim one |
| [0011](./ADR-0011-icon-sprite-fetched-and-injected-at-runtime.md) | The icon sprite is fetched and injected at runtime, not referenced directly |
| [0012](./ADR-0012-pages-style-their-own-blocks-never-wsu-classes.md) | A page may style its own blocks against the tokens, never a `wsu-` class |
| [0013](./ADR-0013-the-built-site-is-committed.md) | The built site is committed, because Citadel cannot build it |
| [0014](./ADR-0014-releases-go-out-from-a-public-github-mirror.md) | Releases go out from a public GitHub mirror, by OIDC |
| [0015](./ADR-0015-vendored-official-chrome-may-diverge.md) | The official chrome is vendored, and its two artifacts may diverge |
| [0016](./ADR-0016-the-front-page-is-a-stack-member-front-page.md) | The front page is a stack member's front page, and the old one is the overview |

The first nine were written after the fact, from the commit history and the
token and CSS sources. Anything decided from 0010 on gets its ADR at the time,
and 0010 is the first that did. 0011, 0012 and 0013 are also retroactive: all
three decisions were already load-bearing across every consumer path before any
of them was written down. 0013 in particular had been shaping the repository for
weeks, in the form of a committed build output nobody could explain from the
source alone.

Open questions that are not yet decisions live in
[../DECISIONS.md](../DECISIONS.md).
