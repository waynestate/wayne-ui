/**
 * Two routes, because WayneUI has two templates.
 *
 *   /         internal application  compact bar, shield only, full-bleed
 *   /catalog  publicly accessible   official masthead and footer, 1200px
 *
 * Both are *application* templates. The difference is who can reach them, and
 * therefore how much university identity they carry, not what they are for.
 */
import { nextTick } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'

import CourseRegistration from './pages/CourseRegistration.vue'
import CourseCatalog from './pages/CourseCatalog.vue'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'registration',
      component: CourseRegistration,
      meta: { title: 'Select courses | Course Registration' },
    },
    {
      path: '/catalog',
      name: 'catalog',
      component: CourseCatalog,
      meta: { title: 'Computer Science | Course Catalog' },
    },
  ],
  scrollBehavior: () => ({ top: 0 }),
})

/**
 * A client-side navigation is a page change that the browser does not know
 * about, and two things it normally does for free have to be done by hand.
 *
 * The title, because a screen reader announces it on load and a browser tab
 * shows it. A single-page application that never updates it leaves every route
 * called whatever the first one was.
 *
 * And focus. After a full page load focus is at the top of the document; after
 * a route change it is wherever the link was, which is usually inside chrome
 * that has just been replaced, so the next Tab lands somewhere arbitrary, and
 * a screen reader user is given no signal that anything happened. Moving it to
 * <main> puts them where a real navigation would have (2.4.3). AppShell's
 * <main> carries tabindex="-1" for exactly this.
 */
router.afterEach((to, from) => {
  if (to.meta.title) document.title = to.meta.title

  /**
   * Not on the first navigation.
   *
   * afterEach also fires for the initial route, when the browser has just done a
   * real page load and focus is already where it belongs, at the top of the
   * document. Moving it into <main> there does the opposite of the good it does
   * on a route change: it puts the skip link, the app bar and the whole of the
   * navigation behind the user before they have pressed anything, so the first
   * Tab lands on a breadcrumb and the bypass mechanism in 2.4.1 can never be
   * reached at all. `from` has no name on the initial navigation, which is how
   * vue-router distinguishes it.
   */
  if (!from.name) return

  nextTick(() => {
    const main = document.getElementById('main')
    // preventScroll: scrollBehavior above has already put the page at the top,
    // and focusing would otherwise scroll it a second time.
    main?.focus({ preventScroll: true })
  })
})
