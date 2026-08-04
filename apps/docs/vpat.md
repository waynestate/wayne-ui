---
title: Conformance report
description: An ACR skeleton in VPAT 2.5 form, covering WCAG 2.2 Level A and AA, with WayneUI's own answers filled in.
outline: [2, 3]
---

# Conformance report

Procurement, legal and the university's accessibility office all ask for the same
document: an Accessibility Conformance Report, usually produced on the ITI VPAT
template. This page is that report for WayneUI itself, and a skeleton for the
one your application needs.

An ACR for WayneUI does not discharge the obligation for an application built
with it. WayneUI can guarantee that a button is 44px and that a colour pair
measures 7:1. It cannot know whether your error messages tell someone what to do,
whether your reading order makes sense, or whether you put a video on the page.

## Filling this in for your application

1. Copy this page into your repository as `ACCESSIBILITY.md` or an ACR document.
2. Replace the product information block.
3. Go through every row. Where WayneUI says "Supports", check that your usage
   does not undo it. Where a row is marked as depending on the application, that
   is the work.
4. Record the date, the tools and the assistive technology you actually used.
5. Review it at every release. An ACR that is two years old is a liability rather
   than an asset.

## Conformance vocabulary

The four terms come from the VPAT template and are not interchangeable.

| Term | Means |
| --- | --- |
| Supports | The functionality meets the criterion without any known defects |
| Partially Supports | Some functionality does not meet the criterion |
| Does Not Support | The majority of the functionality does not meet the criterion |
| Not Applicable | The criterion is not relevant to the product |

"Not Applicable" is not a way to avoid a row. It means the product genuinely
contains nothing the criterion applies to, and the remark has to say so.

## Product information

| Field | Value |
| --- | --- |
| Name | WayneUI |
| Version | 2.0.0 |
| Description | Design system for Wayne State University applications: design tokens, a stylesheet, Vue 3 components, Blade components and framework-free PHP helpers |
| Report date | Complete at release |
| Contact | Wayne State University, C&IT Enterprise Applications, [adammpkins@wayne.edu](mailto:adammpkins@wayne.edu) |
| Evaluation methods | Automated testing with axe-core 4.10 and Lighthouse on every commit. Contrast measured against declarations held on the design tokens. Manual keyboard and screen reader testing against Safari with VoiceOver, Chrome with NVDA and Firefox with NVDA |
| Standards | WCAG 2.2 Level A and Level AA. Section 508 as revised, which incorporates WCAG 2.0 Level AA |

## Table 1: WCAG 2.2 Level A

| Criterion | Level | Conformance | Remarks |
| --- | --- | --- | --- |
| 1.1.1 Non-text Content | A | Supports | Decorative icons carry `aria-hidden`. An icon that carries meaning on its own takes `role="img"` and a `<title>`. Icon-only buttons throw at render time in Blade if given no label. Images in your content are your responsibility |
| 1.2.1 Audio-only and Video-only (Prerecorded) | A | Not Applicable | The system ships no media |
| 1.2.2 Captions (Prerecorded) | A | Not Applicable | The system ships no media |
| 1.2.3 Audio Description or Media Alternative | A | Not Applicable | The system ships no media |
| 1.3.1 Info and Relationships | A | Supports | Semantic elements throughout. Tables use `scope` and a `<caption>`. Radio sets use `fieldset` and `legend`. Card and page headings are real heading elements |
| 1.3.2 Meaningful Sequence | A | Supports | DOM order is reading order. No component reverses visual order in CSS. The stat component puts its label before its value in both |
| 1.3.3 Sensory Characteristics | A | Supports | No instruction in the system refers to shape, position or colour alone |
| 1.4.1 Use of Color | A | Supports | The current nav item carries a weight change as well as a fill. Alerts and badges carry an icon and text. The environment ribbon says which environment it is |
| 1.4.2 Audio Control | A | Not Applicable | Nothing auto-plays |
| 2.1.1 Keyboard | A | Supports | Every control is a native element or has full key handling. Scrollable table regions carry `tabindex="0"` |
| 2.1.2 No Keyboard Trap | A | Supports | The drawer and the dialog trap focus only while open and release it on Escape |
| 2.1.4 Character Key Shortcuts | A | Supports | The only shortcut is Command or Control plus K, which uses a modifier |
| 2.2.1 Timing Adjustable | A | Supports | The only timed element is the toast, and its timer pauses on hover and on focus. Session timeouts are the application's responsibility |
| 2.2.2 Pause, Stop, Hide | A | Supports | The skeleton shimmer is the only animation that repeats, and `prefers-reduced-motion` stops it |
| 2.3.1 Three Flashes or Below Threshold | A | Supports | Nothing flashes |
| 2.4.1 Bypass Blocks | A | Supports | A skip link is the first element in the body and its target carries `tabindex="-1"` |
| 2.4.2 Page Titled | A | Supports | The shell derives the document title from the breadcrumb trail. Applications that write their own titles are responsible for them |
| 2.4.3 Focus Order | A | Supports | Closed drawers carry `hidden`. Inactive tab panels carry `hidden`. Nothing invisible is focusable |
| 2.4.4 Link Purpose (In Context) | A | Supports | Pagination arrows carry `aria-label`. Link text in your content is your responsibility |
| 2.5.1 Pointer Gestures | A | Supports | No component requires a path-based or multipoint gesture |
| 2.5.2 Pointer Cancellation | A | Supports | Every control acts on the up event |
| 2.5.3 Label in Name | A | Supports | Visible text is the start of the accessible name in every component that has both |
| 2.5.4 Motion Actuation | A | Not Applicable | Nothing responds to device motion |
| 3.1.1 Language of Page | A | Supports | The shell sets `lang` on `<html>` |
| 3.2.1 On Focus | A | Supports | Nothing changes context on focus |
| 3.2.2 On Input | A | Supports | No component submits or navigates on change |
| 3.2.6 Consistent Help | A | Supports | The footer link set, including the Help Desk, is identical on every page of an application that uses the shell |
| 3.3.1 Error Identification | A | Supports | Errors are text with an icon, wired with `aria-describedby`, and `aria-invalid` is set. Never the red border alone |
| 3.3.2 Labels or Instructions | A | Supports | Every form component renders a real `<label>`. Required fields say "(required)" in the label text |
| 3.3.7 Redundant Entry | A | Supports | No component asks for the same information twice. Multi-step flows are the application's responsibility |
| 4.1.2 Name, Role, Value | A | Supports | Native elements throughout. Tabs, dialogs and the drawer carry the roles, states and properties their patterns require |

4.1.1 Parsing was removed from WCAG in version 2.2 and is not reported.

## Table 2: WCAG 2.2 Level AA

| Criterion | Level | Conformance | Remarks |
| --- | --- | --- | --- |
| 1.2.4 Captions (Live) | AA | Not Applicable | The system ships no media |
| 1.2.5 Audio Description (Prerecorded) | AA | Not Applicable | The system ships no media |
| 1.3.4 Orientation | AA | Supports | Nothing is locked to an orientation |
| 1.3.5 Identify Input Purpose | AA | Partially Supports | The components pass `autocomplete` through and deliberately do not default it, because there is no token that would be right more often than wrong. Setting the correct token on fields that collect information about the user is the application's responsibility |
| 1.4.3 Contrast (Minimum) | AA | Supports | Every pairing is declared on the token and measured on every commit, in both themes. Body text is held to 7:1, which exceeds this criterion. Figures are published on the Tokens page |
| 1.4.4 Resize Text | AA | Supports | No component sets a viewport that disables zoom. Tested at 200% and 400% |
| 1.4.5 Images of Text | AA | Supports | The only images of text are the university wordmark and the Warrior Strong lockup, which are logotypes |
| 1.4.10 Reflow | AA | Supports | Tested at 320px. The page body does not scroll horizontally. Tables scroll inside their own region, which the criterion allows |
| 1.4.11 Non-text Contrast | AA | Supports | Control borders and the focus ring are declared at 3:1 minimum and measured |
| 1.4.12 Text Spacing | AA | Supports | Tested with the full override applied |
| 1.4.13 Content on Hover or Focus | AA | Supports | The expanding search is dismissible with Escape and stays open while hovered |
| 2.4.5 Multiple Ways | AA | Supports | The system provides navigation, breadcrumbs and application search. Which of them an application enables is its own decision |
| 2.4.6 Headings and Labels | AA | Supports | One `h1` per page, from the page header. Card headings take a level rather than assuming one |
| 2.4.7 Focus Visible | AA | Supports | A single 3px ring with a 2px offset, applied on `:focus-visible` everywhere including the official chrome |
| 2.4.11 Focus Not Obscured (Minimum) | AA | Supports | The app bar is not sticky over content in a way that covers a focused control. The drawer is modal |
| 2.5.7 Dragging Movements | AA | Not Applicable | No component requires dragging |
| 2.5.8 Target Size (Minimum) | AA | Supports | 44px from `--wsu-size-tap-min`, which exceeds the 24px this criterion requires. Dense table controls use 36px, which also exceeds it |
| 3.1.2 Language of Parts | AA | Supports | The system emits no text in a second language. Content in another language is the application's responsibility |
| 3.2.3 Consistent Navigation | AA | Supports | The bar, sidebar and footer are rendered by the shell in the same order on every page |
| 3.2.4 Consistent Identification | AA | Supports | The same component with the same purpose is used throughout |
| 3.3.3 Error Suggestion | AA | Partially Supports | The error summary and the field error render whatever message they are given. Whether that message suggests a correction is the application's responsibility |
| 3.3.4 Error Prevention (Legal, Financial, Data) | AA | Not Applicable | The system provides a dialog component for confirmation. Whether a destructive action is confirmed is the application's decision |
| 3.3.8 Accessible Authentication (Minimum) | AA | Not Applicable | The system performs no authentication. Applications using AccessID inherit its behaviour |
| 4.1.3 Status Messages | AA | Supports | Alerts, toasts, the empty state and the environment ribbon all use `role="status"`, or `role="alert"` where the message is urgent |

## Table 3: Level AAA criteria met

Reported because they are met, not because Level AAA conformance is claimed.

| Criterion | Level | Conformance | Remarks |
| --- | --- | --- | --- |
| 1.4.6 Contrast (Enhanced) | AAA | Supports | Body text, muted text, brand text and every status pairing are declared at 7:1 and measured. Helper text and captions are declared at 4.5:1 and are Partially Supports for this criterion |
| 2.4.13 Focus Appearance | AAA | Supports | The ring is 3px with a 2px offset and is declared at 3:1 against both the control and its own offset |
| 2.5.5 Target Size (Enhanced) | AAA | Supports | 44px from `--wsu-size-tap-min` |

## Legal and procurement

Section 508 as revised incorporates WCAG 2.0 Level AA by reference. Everything in
Tables 1 and 2 above that is Level A or AA in WCAG 2.0 is also a Section 508
requirement, and WayneUI meets it. EN 301 549 references WCAG 2.1 Level AA and
is likewise covered.

The criteria added in WCAG 2.1 and 2.2 are reported here because Wayne State
targets 2.2, not because a current regulation requires them.
