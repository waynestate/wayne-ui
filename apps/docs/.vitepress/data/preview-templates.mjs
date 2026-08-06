/**
 * Which documentation previews are rendered from the real components, and the
 * authored template for each.
 *
 * This is the migration edge of the previews port. A slug listed
 * here has its preview produced by apps/site/scripts/generate-doc-previews.mjs:
 * the template below is compiled and server-rendered against the real
 * @waynestate/wayne-ui-vue build, and the resulting HTML lands in
 * generated-previews.mjs, which components.mjs imports. A slug not listed here
 * still uses its hand-written preview string, unchanged.
 *
 * `from: 'gallery'` reuses the authored Vue sample the site gallery already
 * maintains for the same component, so there is exactly one authored
 * demonstration rather than two. An explicit `template` exists for components
 * whose gallery sample is runtime-driven and server-renders empty: Toast's
 * gallery sample is a button that calls pushToast() into an empty region,
 * which is the right demonstration for a live page and a blank one for a
 * static preview, so the preview authors a populated region instead, using the
 * real Toast component rather than hand-written markup.
 *
 * Wrapper elements and style attributes here are presentation for the preview
 * frame, the same allowance the hand-written previews always had. The
 * component markup inside them is the compiler's output, never typed.
 */
export const PREVIEW_TEMPLATES = {
  button: { from: 'gallery' },
  alert: { from: 'gallery' },
  toast: {
    template: `<div class="wsu-toasts" role="region" aria-label="Notifications" style="position:static;max-inline-size:26rem">
  <Toast variant="success" title="Course added" message="CSC 2110 is on your schedule." />
</div>`,
  },
}
