/**
 * Application entry.
 *
 * Three lines of WayneUI: the stylesheet, the plugin, and the sprite location.
 * Nothing else about this application knows it is a Wayne State application.
 */
import { createApp } from 'vue'
import WayneUI from '@waynestate/wayne-ui-vue'

import App from './App.vue'
import { router } from './router.js'
import './styles/app.css'

createApp(App)
  .use(router)
  /**
   * The plugin is here for the sprite more than for the components.
   *
   * The sprite lives at a different URL in every application: in /public here,
   * on a CDN elsewhere, fingerprinted by Vite in a third. So it is provided
   * once and every <Icon> reads it from there rather than hardcoding a guess.
   * The pages below still import the components they use, which is what a Vite
   * application should prefer: it tree-shakes, and the import says where the
   * component came from.
   */
  .use(WayneUI, { sprite: '/assets/wayne-ui/icons.svg' })
  .mount('#app')
