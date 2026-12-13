<?php

/**
 * Inertia configuration for this example.
 *
 * Only the page lookup is pinned here. The provider merges the package
 * defaults underneath this file, so every key not named below keeps its
 * default.
 *
 * Why this file exists: the pages live in resources/js/pages, lowercase, the
 * same directory app.ts globs and the README names. Inertia's default finder
 * looks in resources/js/Pages instead. On Windows both spellings resolve to
 * the same folder, so the assertInertia component checks pass there; on Linux
 * they do not, and every test that calls ->component() fails with "Inertia
 * page component file does not exist". Naming the real directory once keeps
 * both filesystems honest, and it stays correct when the package retires its
 * testing.* keys in favour of the root ones, as its own config promises.
 */

return [

    'page_paths' => [

        resource_path('js/pages'),

    ],

    'testing' => [

        'ensure_pages_exist' => true,

        'page_paths' => [

            resource_path('js/pages'),

        ],

        'page_extensions' => [

            'js',
            'jsx',
            'svelte',
            'ts',
            'tsx',
            'vue',

        ],

    ],

];
