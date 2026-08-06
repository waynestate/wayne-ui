/**
 * WayneUI Vue build.
 *
 * A library build, not an application build. Vue is external — bundling the
 * framework into a component library gives the consumer two copies of Vue and a
 * runtime that fails in ways that are very hard to explain.
 *
 * The output is deliberately style-free. Every class this package emits is
 * defined in @waynestate/wayne-ui-css, which is what makes the Vue, Blade,
 * raw-PHP and static-HTML paths render identically. A component that shipped its
 * own CSS would be the one path that drifted.
 */
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import dts from 'vite-plugin-dts'

/**
 * Strip the <style> blocks from the official Wayne State SFCs.
 *
 * @waynestate/wsuheader and @waynestate/wsufooter ship `<style scoped lang="scss">`.
 * We want their markup — it is the university's, not ours to rewrite — but not
 * their stylesheets, for two reasons:
 *
 *   1. packages/css already vendors header.css and footer.css verbatim into
 *      wayne-ui-official.css. Taking them a second time here would ship the same
 *      rules twice, from two release trains that can drift apart.
 *   2. `scoped` compiles to a [data-v-*] attribute selector. Left in place, the
 *      official chrome would only be styled when it came from *our* component,
 *      and the identical markup in the Blade and static paths would go unstyled.
 *      Stripping the block also stops Vue generating the scope id at all, so the
 *      rendered markup matches public-app.html attribute for attribute.
 *
 * Removing them also means neither this package nor its consumers need a Sass
 * toolchain to compile someone else's stylesheet.
 */
function stripVendorStyles() {
  return {
    name: 'wsu:strip-vendor-styles',
    enforce: 'pre',
    transform(code, id) {
      if (!id.includes('@waynestate/') || !id.endsWith('.vue')) return null
      return { code: code.replace(/<style[\s\S]*?<\/style>/g, ''), map: null }
    },
  }
}

export default defineConfig(({ command }) => ({
  plugins: [
    stripVendorStyles(),
    vue(),
    /**
     * Declaration emit, for the `vue-ts` consumer whose stock `vue-tsc -b`
     * otherwise fails on this package with no `.d.ts` at all (TS7016).
     *
     * Gated to `command === 'build'` for the same reason `define` below is:
     * `vitest` never wants this, and running a TypeScript program over every
     * source file on each test run would slow it down for no reader of the
     * test output.
     *
     * Source is plain JS and .vue, not TypeScript, so this is inference
     * rather than a type-checked build: each component's `props: { type:,
     * default: }` shape gives @vue/language-core real prop names and rough
     * types (a validator-only prop collapses to `string`), and emits carry no
     * payload type at all. That is a deliberately incomplete first pass: the
     * goal is a green `vue-tsc -b` for a consumer, not a fully typed library,
     * and tightening it later cannot break a consumer that already builds.
     *
     * `vite-plugin-dts` bundles its own `@vue/language-core`, so it needs no
     * separate `vue-tsc` install and does not run this package's own template
     * type-checking, which the untyped `.vue` files here would fail.
     */
    command === 'build' &&
      dts({
        tsconfigPath: fileURLToPath(new URL('./tsconfig.json', import.meta.url)),
        entryRoot: 'src',
        outDir: 'dist',
        include: ['src/**/*.js', 'src/**/*.vue'],
        // No test file lives under src today, but excluded on principle: a
        // declaration file generated from a spec would be a very odd thing to
        // publish.
        exclude: ['src/**/*.test.js'],
        // Rewrites `import('vue').DefineComponent` to a static `import`. Left
        // as a dynamic type import, every one of the 35 component
        // declarations would carry its own inline `import(...)`, which is
        // legal but far harder for a consumer to read in their editor.
        staticImport: true,
        // vue-tsc's default `Button.vue.d.ts` is unambiguous; renaming it to
        // `Button.d.ts` risks a collision with a same-named composable and
        // buys nothing a consumer needs.
        cleanVueFileName: false,
      }),
  ].filter(Boolean),

  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },

  /**
   * Told apart from the standalone `@waynestate/wayne-ui-css` build only for
   * `vite build`, never for `vitest`. `command` is `'build'` for the former
   * and `'serve'` for the latter, and the sprite tests in `test/` import
   * `@waynestate/wayne-ui-css/theme` directly to exercise the behavior every
   * consumer path shares; they must keep seeing it unflagged. See theme.js's
   * own comment on BUNDLED_FOR_VUE for what this controls.
   */
  define: {
    __WSU_VUE_BUNDLE__: command === 'build' ? 'true' : 'false',
  },

  build: {
    lib: {
      entry: fileURLToPath(new URL('./src/index.js', import.meta.url)),
      name: 'WayneUI',
      fileName: (format) => (format === 'es' ? 'wayne-ui-vue.js' : 'wayne-ui-vue.umd.cjs'),
      formats: ['es', 'umd'],
    },
    rollupOptions: {
      external: ['vue'],
      output: {
        globals: { vue: 'Vue' },
        // The package has both named exports and a default (the plugin). Without
        // this, a UMD consumer would have to reach for `WayneUI.default` to
        // `app.use()` it, which nobody expects.
        exports: 'named',
      },
    },
    // Readable output matters more than a few kilobytes for a package that
    // teams will step through in a debugger while integrating it.
    minify: false,
    sourcemap: true,
  },

  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./test/setup.js'],
    include: ['test/**/*.test.js'],
    // jsdom has no layout engine, so the CSS is inert in tests anyway. Skipping
    // it keeps the vendored SCSS out of the test pipeline entirely.
    css: false,
  },
}))
