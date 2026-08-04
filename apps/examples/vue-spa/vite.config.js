/**
 * A plain Vite + Vue application: no aliases into the workspace, no source
 * imports of the design system.
 *
 * The point of this example is to be exactly what a team would have: it depends
 * on `@waynestate/wayne-ui-vue` and `@waynestate/wayne-ui-css` as
 * packages and resolves them the way npm would. Aliasing them to `src/` would
 * make the example build things a consumer cannot, and the first person to hit
 * the difference would be someone whose own build failed.
 */
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
