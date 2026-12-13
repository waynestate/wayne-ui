/**
 * ESLint 9 flat config.
 *
 * Deliberately small. The rules that matter most in this repository are enforced
 * by tests rather than by a linter: the token contrast gate, the markup contract
 * and the accessibility suite all catch things a style rule never would. What is
 * here covers the mistakes those gates cannot see.
 *
 * The accessibility plugin is the exception worth having. It catches a missing
 * label or an unlabelled control at author time, which is cheaper than finding
 * it in a Playwright run.
 */
import js from '@eslint/js'
import vue from 'eslint-plugin-vue'
import a11y from 'eslint-plugin-vuejs-accessibility'
import globals from 'globals'

export default [
  {
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      '**/vendor/**',
      '**/.vitepress/cache/**',
      '**/.vitepress/dist/**',
      '**/test-results/**',
      '**/playwright-report/**',
      // Laravel Vite writes its bundles here. Same reasoning as dist/: linting a
      // minified bundle reports on somebody else's code, transformed.
      '**/public/build/**',
      // Published out of packages/css/dist by `artisan wayne-ui:install`.
      '**/public/vendor/wayne-ui/**',
      // apps/site's deployment artefact: the built site plus the shape Citadel
      // serves it from. Same reasoning as dist/, which it is a copy of.
      'apps/site/citadel/**',
      // Copied verbatim from Squire's kit (kit/site/assets/); its bytes are
      // pinned by `php bin/agent-ready.php --check`. Linting it here would
      // report on Squire's code, so the findings belong upstream, not in a
      // forked copy.
      'apps/site/static/assets/agent-ready.js',
      // Staged into apps/site/public by scripts/copy-assets.mjs. The theme
      // module is packages/css's build output and the two templates are
      // apps/examples/static-html, both linted where they are authored.
      'apps/site/public/**',
      // Written by scripts/generate-*.mjs from the packages themselves.
      'apps/site/src/generated/**',
      'pnpm-lock.yaml',
    ],
  },

  js.configs.recommended,
  ...vue.configs['flat/recommended'],
  ...a11y.configs['flat/recommended'],

  {
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      // Unused arguments are often documentation in a callback signature, so
      // only flag them when they are not deliberately prefixed.
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrors: 'none' }],

      // Vue components here are configuration over markup, and several are
      // single-word by design (Icon, Card, Alert) because that is what the
      // Blade and static paths call them.
      'vue/multi-word-component-names': 'off',

      // The design system's whole point is that class names come from the CSS
      // package, so long class lists in templates are expected.
      'vue/max-attributes-per-line': 'off',
      'vue/singleline-html-element-content-newline': 'off',
      'vue/html-self-closing': 'off',
      'vue/attributes-order': 'off',

      /*
       * The label components bind `:for="id"` from a composable, which this
       * rule cannot resolve statically, so it reports every correctly labelled
       * field. The association is real in the rendered output and is verified
       * by axe in the component tests and again in the Playwright suite, which
       * look at the actual DOM rather than the template source.
       */
      'vuejs-accessibility/label-has-for': 'off',

      /*
       * Same limitation: <Input label="..."> is a WayneUI component that
       * renders its own <label for>, but the rule matches on the element name
       * and treats it as a bare control. Both rules reason about template
       * source; axe reasons about the rendered DOM, which is where the answer
       * actually is, and it runs over every component and every example page.
       */
      'vuejs-accessibility/form-control-has-label': 'off',

      /*
       * And again, for the same reason. Inertia's <Link> renders an <a>, but the
       * rule lowercases the tag and matches HTML's <link>, which genuinely does
       * not take ARIA. `aria-current` on a navigation link is correct and is
       * what drives the current-page styling throughout this system, so the rule
       * fires on exactly the markup it should approve of. axe checks the
       * rendered anchor on every example page in both themes.
       */
      'vuejs-accessibility/aria-unsupported-elements': 'off',
    },
  },

  {
    // Node scripts and build tooling.
    files: ['**/*.mjs', 'scripts/**/*.js', '**/build.mjs', '**/*.config.js'],
    languageOptions: { globals: globals.node },
  },

  {
    /*
     * Applications consuming the design system, rather than the design system.
     *
     * `form-control-has-label` matches on element name and cannot see through a
     * component boundary, so `<Input label="Course number" />` reads to it as a
     * bare `<input>` with nothing attached to it. WayneUI's Input, Textarea,
     * Select and Checkbox each render their own `<label for>` from a required
     * prop, and packages/vue/test/forms.test.js asserts that the label, the
     * hint, the error and the control are wired to one another for every one of
     * them. The Playwright suite then checks the rendered DOM.
     *
     * The rule stays on inside packages/vue, which is where the raw form
     * controls live and where it can see what it is judging.
     */
    files: ['apps/**/*.vue'],
    rules: { 'vuejs-accessibility/form-control-has-label': 'off' },
  },

  {
    // Tests get the test globals and are allowed to be repetitive.
    files: ['**/test/**', '**/tests/**', '**/*.spec.*', '**/*.test.*'],
    languageOptions: {
      globals: { ...globals.node, ...globals.browser },
    },
    rules: {
      'no-unused-expressions': 'off',
      // Fixtures are deliberately minimal and assert on markup, not usability.
      'vuejs-accessibility/form-control-has-label': 'off',
      'vue/one-component-per-file': 'off',
    },
  },
]
