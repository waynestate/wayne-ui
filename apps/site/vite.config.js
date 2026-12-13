/**
 * A multi-page build, not a single-page application.
 *
 * Every page is a real HTML document at a real path, so Apache serves it with
 * `DirectoryIndex` and nothing needs a history-mode rewrite. Citadel's vhost
 * (build-applications/vhost.conf) has no rewrite rules of its own, and a site
 * whose deep links only work because of a fallback is a site that 404s the
 * first time somebody copies a URL into a ticket.
 *
 * It also means each page is independently measurable. axe and Lighthouse
 * load a document rather than a shell that then paints, which is the same
 * thing a consumer's server-rendered Laravel page is.
 */
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

const page = (path) => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    /**
     * The component gallery imports one large generated JSON file: 50
     * gallery entries, each with three highlighted code samples. It compresses
     * to about 56 kB and only the gallery page loads it. Warning at the
     * default 500 kB would train everyone to ignore the warning, which is
     * worse than not having one.
     *
     * The entry count is not read from anywhere here; it is a comment, and a
     * comment cannot execute src/gallery/examples.mjs to count it. It is
     * `counts.components` in src/generated/gallery-summary.json, written by
     * scripts/generate-gallery.mjs on every `pnpm run generate`. Re-run that
     * and read the field if this number is ever in question.
     */
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      input: {
        home: page('./index.html'),
        overview: page('./overview/index.html'),
        components: page('./components/index.html'),
        templates: page('./templates/index.html'),
        tokens: page('./tokens/index.html'),
        accessibility: page('./accessibility/index.html'),
      },
    },
  },
  server: {
    port: 4180,
  },
})
