<?php

declare(strict_types=1);

/**
 * WayneUI, as an application configures it.
 *
 * This is `php artisan vendor:publish --tag=wayne-ui-config` reduced to the keys
 * this application actually changes. Every key the package ships has a working
 * default and the service provider merges them at register time, so anything
 * left out below still works. The merge is one level deep, which is why the
 * arrays here are written out in full rather than as partial overrides.
 */
return [

    // The default chrome. `/catalog` passes template="public" on the shell
    // itself, because which chrome a page carries is a property of the page.
    'template' => env('WAYNE_UI_TEMPLATE', 'internal'),

    // Falls back to config('app.name'), which .env sets to "Course Registration".
    'app_name' => null,

    'title_separator' => ' | ',

    'home' => '/',

    /*
    | The bar's navigation.
    |
    | 'route' is what decides the current item, never a hand-maintained 'active'
    | flag. It takes a route name or a wildcard pattern, so a section with six
    | routes is one entry rather than six conditionals. The rendered attribute is
    | aria-current="page", which the stylesheet keys off, so the highlighted item
    | and the announced item are the same fact.
    |
    | Advising, the student's own schedule, degree progress and transcripts are
    | not part of this demo: it only implements Registration and the Catalog. In
    | production those live in Academica, Wayne State's student portal, the same
    | system the "Tuition assessed" alert on the registration page already points
    | people at. Linking there is a real destination rather than an anchor to an
    | id this page does not have, and it can never be mistaken for the current
    | page: it is a different origin, so Nav::current() never matches it and
    | aria-current is never set on it.
    */
    'nav' => [
        ['label' => 'Term', 'url' => '/', 'route' => 'registration.*'],
        ['label' => 'Catalog', 'url' => '/catalog', 'route' => 'catalog.*'],
        ['label' => 'Advising', 'url' => 'https://academica.wayne.edu/'],
    ],

    'sidebar' => [
        'enabled' => true,
        'label' => 'Sections',
        'items' => [
            [
                'heading' => 'Registration',
                'items' => [
                    ['label' => 'Select courses', 'url' => '/', 'route' => 'registration.*', 'icon' => 'clipboard-list'],
                    ['label' => 'My schedule', 'url' => 'https://academica.wayne.edu/', 'icon' => 'calendar'],
                    ['label' => 'Course catalog', 'url' => '/catalog', 'route' => 'catalog.*', 'icon' => 'book-open'],
                ],
            ],
            [
                'heading' => 'Records',
                'items' => [
                    ['label' => 'Degree progress', 'url' => 'https://academica.wayne.edu/', 'icon' => 'graduation-cap'],
                    ['label' => 'Transcripts', 'url' => 'https://academica.wayne.edu/', 'icon' => 'file-text'],
                ],
            ],
        ],
    ],

    /*
    | Search within this application: courses, students, sections. Not the
    | wayne.edu site search that the official masthead carries on /catalog.
    */
    'search' => [
        'enabled' => true,
        'action' => null,
        'method' => 'get',
        'name' => 'q',
        'label' => 'Search courses and students',
        'placeholder' => 'Search courses, students, sections',
        'hotkey' => true,
    ],

    /*
    | The AccessID is shown in preference to the full name, because it is the
    | identifier people cross-reference between Banner, Academica and here.
    */
    'user' => [
        'enabled' => true,
        'attributes' => ['accessid', 'access_id', 'username', 'email', 'name'],
    ],

    /*
    | The ribbon says which environment this is in words. 1.x said it by turning
    | the whole bar maroon, which is information by colour alone: someone who
    | cannot tell the two greens apart has no way to know whether the student
    | record on screen is real.
    */
    'environment' => [
        'ribbon' => true,
        'production' => ['production', 'prod', 'live'],
        'label' => ':environment. Data here is not real',
        'labels' => [
            'local' => 'Local development. Data here is not real',
            'testing' => 'Testing. Data here is not real',
            'staging' => 'Staging. Data here is not real',
        ],
    ],

];
