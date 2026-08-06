/**
 * Laravel + Inertia + Vue.
 *
 * `@waynestate/wayne-ui-vue` is resolved as a package, the way npm would resolve
 * it, rather than aliased into the workspace. Aliasing would let this example
 * build things a consumer cannot, and the first person to hit the difference
 * would be someone whose own build failed.
 *
 * JavaScript only. The stylesheet is the prebuilt bundle that
 * `vendor:publish --tag=wayne-ui-assets` copies into public/vendor/wayne-ui,
 * linked from the root view. It is left out of the bundler on purpose: the
 * stylesheet references the icon marks and the six Lato files by relative URL,
 * and those resolve against the published directory they were built to sit in.
 * Pulling it through Vite moves the CSS to /build/assets/ and makes every one of
 * those URLs the bundler's problem to rewrite.
 */
import { defineConfig } from 'vite'
import laravel from 'laravel-vite-plugin'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [
    laravel({
      input: ['resources/js/app.ts'],
      refresh: true,
    }),
    vue(),
  ],
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['tests/js/**/*.test.js'],
    setupFiles: ['./tests/js/setup.js'],
    // jsdom has no layout engine, so the stylesheet is inert in tests. Skipping
    // it keeps the vendored fonts and the official chrome's SCSS out of the test
    // pipeline entirely.
    css: false,
  },
})
