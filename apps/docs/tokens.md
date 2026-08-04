---
title: Tokens
description: Every WayneUI design token, its value, and the measured contrast of every declared colour pairing.
outline: [2, 3]
---

# Tokens

Nothing on this page is typed by hand. Every name, every value and every contrast
figure is read out of `packages/tokens/dist/tokens.json` when the site builds,
and the ratios are measured by the same module the token test suite uses. A token
added to the source appears here. A value changed in the source changes here. A
pairing that stops meeting its declared minimum fails this build before it can be
published.

<TokenSummary />

## How the layers work

```
primitive    color.green.400        #0c5449         the ramp
semantic     semantic.light.brand   {color.green.400}   what it is for
component    --wsu-brand                            what components may use
```

Components reference the semantic layer only. Reaching past it to a ramp value is
how a system stops being themeable: the value is right in light, wrong in dark,
and invisible to the contrast gate because no semantic token declares it. The CSS
build fails on `var(--wsu-green-400)` inside a component or the chrome.

The ramps match `waynestate/base-site` stop for stop, so `green-400` means the
same thing to a C&IT developer as it does to a marketing developer. Extension
stops are allowed only on numbers base-site does not define, and each has to
justify itself in the token source.

## Contrast

Every colour pairing the system relies on is declared on the tokens themselves,
with the minimum it has to meet and, often, why. The test suite reads those
declarations back, so adding a colour without one is caught by a coverage test
rather than discovered later.

The minima are not all the same. Body text is held to 7:1, which is WCAG AAA
rather than the 4.5:1 AA floor, because the WSU palette reaches it. Helper text
and captions are held to 4.5:1. Borders and focus rings are held to 3:1, which is
the non-text requirement in 1.4.11.

### Light

<ContrastTable theme="light" />

### Dark

<ContrastTable theme="dark" />

::: info The gold
PMS 1225c sits at 1.5:1 against white, so it is never a text colour on a light
surface and never the foreground of a control. The foreground on gold is always
ink. That is declared on the token, which is why a component cannot quietly get
it wrong.
:::

## Colour

<TokenTable group="color" />

<TokenTable group="semantic-light" />

<TokenTable group="semantic-dark" />

## Layout

<TokenTable group="space" />

<TokenTable group="radius" />

<TokenTable group="size" />

<TokenTable group="breakpoint" />

<TokenTable group="z" />

## Type, depth and motion

<TokenTable group="font" />

<TokenTable group="shadow" />

<TokenTable group="duration" />

## Consuming them

```bash
pnpm add @waynestate/wayne-ui-tokens
```

```js
import tokens from '@waynestate/wayne-ui-tokens'
import { contrastRatio, WCAG } from '@waynestate/wayne-ui-tokens/contrast'
```

```css
@import "@waynestate/wayne-ui-tokens/css";
```

```scss
@use "@waynestate/wayne-ui-tokens/scss";
```

`@waynestate/wayne-ui-tokens/json` is the manifest this page is built from,
including the contrast declarations. If you are writing a colour check of your
own, use the exported `contrastRatio` rather than reimplementing the maths: the
token tests, the component tests, this site and your application then all compute
it the same way instead of each being slightly wrong in a different direction.

You almost never need the tokens package directly. `wayne-ui.css` already
contains the whole token layer, unlayered, so `var(--wsu-brand)` works in any
stylesheet loaded after it.
