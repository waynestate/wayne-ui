/**
 * One mount for every page.
 *
 * The site is a multi-page build, so each document has its own entry and its
 * own Vue app. There is no router, because every page here is a real file at a
 * real path that Apache serves with DirectoryIndex. A deep link that only
 * works because of a history-mode fallback is one that 404s the first time
 * somebody pastes it into a ticket.
 */
import { createApp } from 'vue'
import WayneUI from '@waynestate/wayne-ui-vue'

import '../styles/site.css'

export function mount(page) {
  createApp(page)
    /**
     * The plugin is here for the sprite location more than for the components.
     * Every page imports the components it uses by name, which is what a Vite
     * application should prefer, but <Icon> has to be told once where the
     * sprite lives rather than guessing.
     */
    .use(WayneUI, { sprite: '/assets/wayne-ui/icons.svg' })
    .mount('#app')
}
