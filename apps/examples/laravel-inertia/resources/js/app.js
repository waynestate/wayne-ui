/**
 * Application entry.
 *
 * One line of WayneUI: the plugin, with the sprite location. Nothing else in
 * the bundle knows this is a Wayne State application. The stylesheet is linked
 * from the root view rather than imported here, see vite.config.js.
 */
import { createApp, h, nextTick } from 'vue'
import { createInertiaApp, router } from '@inertiajs/vue3'
import WayneUI from '@waynestate/wayne-ui-vue'

createInertiaApp({
  resolve: (name) => {
    const pages = import.meta.glob('./Pages/**/*.vue', { eager: true })
    return pages[`./Pages/${name}.vue`]
  },

  setup({ el, App, props, plugin }) {
    createApp({ render: () => h(App, props) })
      .use(plugin)
      /**
       * The plugin is here for the sprite more than for the components.
       *
       * The sprite lives at a different URL in every application: published into
       * public/vendor/wayne-ui here, on a CDN elsewhere, fingerprinted by Vite
       * in a third. It is provided once and every <Icon> reads it from there
       * rather than hardcoding a guess. The pages still import the components
       * they use, which is what a Vite application should prefer: it tree-shakes,
       * and the import says where the component came from.
       */
      .use(WayneUI, { sprite: '/vendor/wayne-ui/icons.svg' })
      .mount(el)
  },
})

/**
 * The title. A browser tab shows it and a screen reader announces it on load.
 * It comes from the same shared prop the server computed from the breadcrumb
 * trail, so the Blade path and this one cannot disagree about what a page is
 * called.
 */
router.on('navigate', (event) => {
  const title = event.detail.page.props?.wayneUi?.app?.title
  if (title) document.title = title
})

/**
 * Focus, the other thing a client-side navigation does not do for free.
 *
 * After a full page load focus is at the top of the document; after an
 * Inertia visit it is wherever the link was, inside chrome that has just been
 * replaced, so the next Tab lands somewhere arbitrary and a screen reader user
 * gets no signal that anything happened. Moving it to <main> puts them where a
 * real navigation would have (WCAG 2.4.3). AppShell puts tabindex="-1" on
 * <main> for exactly this.
 *
 * `finish`, not `navigate`. Inertia skips `navigate` whenever a visit lands
 * back on the exact URL it started from, on the theory that nothing about the
 * history stack changed. A drawer link pointing at the page already open is
 * exactly that case, and the drawer has just closed out from under the link
 * the user pressed, the same as removing any other control mid-interaction.
 * `finish` fires for every visit regardless of where it lands, which is what
 * catches the one `navigate` was built to skip. GET only, and never a
 * prefetch: a form post is an action, not a navigation, and the page it
 * returns to already knows better than <main> does where focus belongs, an
 * error summary or a success message rather than the top of the page.
 */
router.on('finish', (event) => {
  const visit = event.detail.visit
  if (visit.method !== 'get' || visit.prefetch) return

  nextTick(() => {
    // preventScroll because Inertia has already restored the scroll position,
    // and focusing would otherwise move the page a second time.
    document.getElementById('main')?.focus({ preventScroll: true })
  })
})
