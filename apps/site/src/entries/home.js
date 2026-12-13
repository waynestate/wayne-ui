import { mount } from './mount.js'
import Page from '../pages/Home.vue'
import '../front/front.css'

mount(Page)

/*
 * stack-env.js rewrites the cross-project links for ?env=dev|test|production.
 * This page is rendered by Vue, so its links do not exist until the mount above
 * has run: loading the script here, after it, is what lets it see them. (On the
 * static fronts it is a deferred script in the head; same file, same bytes.)
 */
const env = document.createElement('script')
env.src = '/assets/stack-env.js'
document.body.append(env)

/*
 * The agent-ready kit (a literal tag in index.html, so Squire's generator can see
 * it) binds its buttons when it first runs, which is before this mount replaces
 * the prerendered markup. Running it once more, now, binds the mounted DOM. It
 * only touches nodes inside the page, so the second run is harmless.
 */
const kit = document.createElement('script')
kit.src = '/assets/agent-ready.js'
document.body.append(kit)
