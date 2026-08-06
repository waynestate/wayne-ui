<?php

declare(strict_types=1);

/**
 * WayneUI 2.0: publicly reachable application, in raw PHP.
 * =============================================================================
 *
 *     php -S localhost:8000 -t apps/examples/raw-php
 *     open http://localhost:8000/public.php
 *
 * A publicly accessible APPLICATION, not a marketing page. Both WayneUI
 * templates are application templates. The difference is only who can reach
 * them, and therefore how much university identity they carry:
 *
 *     internal   compact bar, shield only, full-bleed        (index.php)
 *     public     official wayne.edu masthead and footer      (this file)
 *
 * Everything else is the same. In particular both have application-level search,
 * because searching the app's own records is a requirement either way. The
 * wayne.edu search inside the official masthead is a different control with a
 * different job: it searches the university website, not this application. That
 * is why this template's own search rests as an icon and grows when reached for,
 * rather than sitting beside it as a second identical box.
 *
 * This page is apps/examples/static-html/public-app.html, generated instead of
 * typed.
 */

require_once __DIR__.'/../../../php/standalone/wayne-ui.php';

$route = '/browse';

echo wsu_shell_start([
    'template' => 'public',
    'app_name' => 'Course Catalog',
    'description' => 'A publicly accessible Wayne State application, using the official university header and footer.',

    'assets' => 'assets/wayne-ui',

    // The official masthead and footer are read from disk at render time, out of
    // the @waynestate/wsuheader and @waynestate/wsufooter build output. They are
    // never copied into a template. See wsu_official_fragment() for the nine
    // years of drift that rule is there to prevent. This says where that build
    // output lives; without it the resolver falls back to the document root and
    // then to the monorepo's own packages/css/dist.
    'dist_path' => __DIR__.'/assets/wayne-ui',

    'route' => $route,
    'home' => '/public.php',

    'search_label' => 'Search the course catalog',
    'search_placeholder' => 'Search courses and subjects',
    'search_action' => '#',
    'search_id' => 'catalog-search',
    'search_hint' => 'Searches this catalog, not wayne.edu. Press Command or Control plus K.',

    'nav' => [
        ['label' => 'Browse', 'url' => '/browse'],
        ['label' => 'Subjects', 'url' => '/subjects'],
        ['label' => 'Requirements', 'url' => '/requirements'],
    ],

    'sidebar_label' => 'Filters',
    'sidebar' => [
        ['heading' => 'College', 'items' => [
            ['label' => 'All colleges', 'url' => '/browse', 'icon' => 'book-open'],
            ['label' => 'Engineering', 'url' => '/browse/engineering', 'icon' => 'building-2'],
            ['label' => 'Liberal Arts', 'url' => '/browse/liberal-arts', 'icon' => 'graduation-cap'],
        ]],
        ['heading' => 'Term', 'items' => [
            ['label' => 'Winter 2027', 'url' => '/browse/winter-2027', 'icon' => 'calendar'],
            ['label' => 'Fall 2027', 'url' => '/browse/fall-2027', 'icon' => 'calendar'],
        ]],
    ],

    'breadcrumbs' => [
        ['label' => 'Catalog', 'url' => '/public.php'],
        ['label' => 'Computer Science'],
    ],
    'subheading' => 'Winter 2027 · 34 courses',

    'actions_html' => wsu_button(['variant' => 'outline', 'icon' => 'download', 'label' => 'Export']),
]);

?>

<?= wsu_carousel([
    ['id' => 'aid', 'label' => 'Apply for financial aid', 'content' => '<p class="wsu-prose"><strong>Apply for financial aid.</strong> The priority deadline for Fall 2027 is March 1.</p>'],
    ['id' => 'advising', 'label' => 'Extended advising hours', 'content' => '<p class="wsu-prose"><strong>Extended advising hours.</strong> Advising is open until 7 PM on Tuesdays this month.</p>'],
    ['id' => 'fair', 'label' => 'Career fair, February 3', 'content' => '<p class="wsu-prose"><strong>Career fair, February 3.</strong> Meet employers from more than 40 regional companies in the Student Center.</p>'],
], 'Campus highlights') ?>

<?= wsu_text_rotate([
    '3 new sections were added this week.',
    'The add/drop deadline is February 19.',
    'Final exam schedules were posted today.',
], 'Catalog updates', ['interval' => 6000]) ?>

<!-- Results are announced as they change, so a screen reader user knows a
     search returned something without hunting for it. -->
<p class="wsu-field__hint" role="status" style="margin-block-end:var(--wsu-space-4)">
  Showing 4 of 34 courses
</p>

<?= wsu_status_dot('Registration open', ['variant' => 'success']) ?>

<?= wsu_loading('Fetching more courses…') ?>

<p><?= wsu_avatar('Pat Nguyen', ['size' => 'sm']) ?> Department advisor: Pat Nguyen</p>

<?php

$head = '<tr>'
    .'<th scope="col"><button class="wsu-table__sort" type="button">Course '
        .wsu_icon('arrow-up-down').'</button></th>'
    .'<th scope="col">Title</th>'
    .'<th scope="col">Credits</th>'
    .'<th scope="col">Seats</th>'
    .'<th scope="col">Status</th>'
    .'</tr>';

$courses = [
    ['CSC 1100', 'Problem Solving and Programming', 3, '31 of 60', 'Open', 'success'],
    ['CSC 2110', 'Computer Science I', 4, '12 of 40', 'Open', 'success'],
    ['CSC 2200', 'Computer Science II', 4, '0 of 35', 'Closed', 'danger'],
    ['CSC 3100', 'Data Structures', 4, '4 of 30', 'Waitlist', 'accent'],
];

// The caption, dash and all, is the one in
// apps/examples/static-html/. It is the canonical copy for this page.
echo wsu_table_start('Computer Science courses, Winter 2027', ['head_html' => $head]);

foreach ($courses as [$number, $title, $credits, $seats, $status, $variant]) {
    echo '      <tr>'
        .'<th scope="row">'.wsu_e($number).'</th>'
        .'<td>'.wsu_e($title).'</td>'
        .'<td>'.wsu_e($credits).'</td>'
        .'<td>'.wsu_e($seats).'</td>'
        .'<td>'.wsu_badge($status, ['variant' => $variant]).'</td>'
        ."</tr>\n";
}

echo wsu_table_end();

echo '<div style="margin-block-end:var(--wsu-space-6);max-inline-size:34rem">';
echo wsu_tabs([
    ['id' => 'schedule', 'label' => 'Schedule', 'content' => '<p class="wsu-prose">Monday and Wednesday, 10:30 to 11:45.</p>'],
    ['id' => 'prerequisites', 'label' => 'Prerequisites', 'content' => '<p class="wsu-prose">CSC 1100 with a grade of C or better.</p>'],
    ['id' => 'seats', 'label' => 'Seats', 'content' => '<p class="wsu-prose">12 of 40 seats remain.</p>'],
], ['js' => true, 'label' => 'Course details']);
echo '</div>';

echo wsu_divider();

echo '<div style="margin-block-end:var(--wsu-space-6)">';
echo wsu_countdown('2027-01-18T23:59:00-05:00', 'Late registration closes in', ['subject' => 'Late registration']);
echo '</div>';

echo '<h2 style="margin-block:var(--wsu-space-6) var(--wsu-space-4)">Key dates for this section</h2>';
echo '<div style="margin-block-end:var(--wsu-space-6)">';
echo wsu_timeline([
    ['time' => 'Jan 11', 'datetime' => '2027-01-11', 'title' => 'First day of class'],
    ['time' => 'Feb 19', 'datetime' => '2027-02-19', 'title' => 'Last day to withdraw with a W'],
    ['time' => 'Apr 26', 'datetime' => '2027-04-26', 'title' => 'Final exam'],
]);
echo '</div>';

echo '<p class="wsu-prose" style="margin-block-end:var(--wsu-space-4)">Subscribe to these dates in your own calendar app:</p>';
echo '<div style="margin-block-end:var(--wsu-space-6);max-inline-size:34rem">';
echo wsu_code_block('webcal://calendar.wayne.edu/sections/csc-2110-001.ics', [
    'lang' => 'webcal',
    'label' => 'calendar subscription link',
]);
echo '</div>';

/*
| The subscription, shown the way each surface actually presents it, rather
| than only described in prose.
*/
echo '<h2 style="margin-block:var(--wsu-space-6) var(--wsu-space-4)">What subscribing looks like</h2>';

echo '<p class="wsu-prose" style="margin-block-end:var(--wsu-space-2)">Running the command:</p>';
echo wsu_terminal([
    ['prompt' => '$', 'text' => 'curl -O webcal://calendar.wayne.edu/sections/csc-2110-001.ics'],
    ['prompt' => '>', 'text' => 'Downloading csc-2110-001.ics...'],
    ['prompt' => '>', 'text' => 'Done.'],
], ['label' => 'Subscribing to the section feed']);

echo '<p class="wsu-prose" style="margin-block-end:var(--wsu-space-2)">A window frame around a small application:</p>';
echo wsu_window_start(['title' => 'Exam prep']);
echo '<div style="inline-size:100%;box-sizing:border-box;padding:var(--wsu-space-6) var(--wsu-space-4)">';
echo '<p style="margin:0 0 var(--wsu-space-3);font-weight:var(--wsu-font-weight-bold)">Before the exam</p>';
echo '<div style="display:grid;gap:var(--wsu-space-1);margin-block-end:var(--wsu-space-3)">';
echo wsu_field(['name' => 'task-1', 'type' => 'checkbox', 'label' => 'Review lecture notes', 'checked' => true]);
echo wsu_field(['name' => 'task-2', 'type' => 'checkbox', 'label' => 'Print the formula sheet']);
echo wsu_field(['name' => 'task-3', 'type' => 'checkbox', 'label' => 'Confirm the room number']);
echo '</div>';
echo wsu_field(['name' => 'new-task', 'label' => 'New task', 'placeholder' => 'Add a task']);
echo wsu_button(['variant' => 'primary', 'size' => 'sm', 'label' => 'Add task']);
echo '</div>';
echo wsu_window_end();

echo '<p class="wsu-prose" style="margin-block-end:var(--wsu-space-2)">Sharing the section with a classmate, in a browser:</p>';
echo wsu_browser_start(['url' => 'catalog.wayne.edu/sections/csc-2110-001']);
echo '<div style="inline-size:100%;box-sizing:border-box;padding:var(--wsu-space-6) var(--wsu-space-4)">';
echo '<p style="margin:0 0 var(--wsu-space-3);font-weight:var(--wsu-font-weight-bold);font-size:var(--wsu-font-size-lg)">Winter 2027 registration</p>';
echo '<p class="wsu-prose" style="margin:0 0 var(--wsu-space-3)">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>';
echo '<p class="wsu-prose">Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.</p>';
echo '</div>';
echo wsu_browser_end();

echo '<p class="wsu-prose" style="margin-block-end:var(--wsu-space-2)">And on a phone:</p>';
echo wsu_phone_start();
echo '<p class="wsu-prose" style="padding:var(--wsu-space-4)">CSC 2110 meets next on Wednesday at 10:30.</p>';
echo wsu_phone_end();

echo '<h2 style="margin-block:var(--wsu-space-6) var(--wsu-space-4)">Frequently asked questions</h2>';
echo '<div style="margin-block-end:var(--wsu-space-6)">';
echo wsu_accordion([
    [
        'summary' => 'Do I need a Wayne State account to browse the catalog?',
        'content' => '<p class="wsu-prose">No. Anyone can search and browse. Signing in is only required to register for a section.</p>',
        'open' => true,
    ],
    [
        'summary' => 'How current are the seat counts?',
        'content' => '<p class="wsu-prose">They update from the registration system every few minutes, so a seat shown as open can fill before you submit.</p>',
    ],
]);
echo '</div>';

/*
| Pagination.
|
| The current page is marked with aria-current rather than a class, and the
| icon-only "next" carries a real accessible name. A chevron announces as
| nothing at all. The numbered links carry a real name too: "1", "2", "3"
| read aloud in a row is not a useful thing to hear, "Page 1" is.
*/
echo '<div style="margin-block-start:var(--wsu-space-6)">';

echo wsu_pagination([
    ['label' => '1', 'url' => '?page=1', 'current' => true, 'aria_label' => 'Page 1'],
    ['label' => '2', 'url' => '?page=2', 'aria_label' => 'Page 2'],
    ['label' => '3', 'url' => '?page=3', 'aria_label' => 'Page 3'],
    ['url' => '?page=2', 'icon' => 'chevron-right', 'aria_label' => 'Next page'],
], ['label' => 'Catalog pages']);

echo "</div>\n";

/*
| WayneUI's own university identity: the lightweight alternative to the
| official wayne.edu chrome this page uses above.
|
| This markup is written out by hand, and as of 2.0.5 it no longer has to be.
| wsu_masthead(['variant' => 'native']) and wsu_university_footer(['variant' =>
| 'native']) now produce it, which is what the raw PHP guide teaches, and this
| page is the one place still doing it the old way.
|
| Left as it is for one release on purpose. These forty lines are what the
| markup contract compares the standalone path against, so replacing them with
| a function call the same week that function was added would mean the contract
| checked the function against itself rather than against an independent
| implementation. Swapping it over is worth doing next release, once the
| variant has a release behind it.
*/
echo '<h2 style="margin-block:var(--wsu-space-6) var(--wsu-space-4)">WayneUI\'s own university identity</h2>';
echo '<p class="wsu-prose" style="margin-block-end:var(--wsu-space-4)">An alternative to the official chrome above, for a page that wants the university lockup without the full official header and footer:</p>';

echo '<div class="wsu-masthead" role="region" aria-label="University">'
    .'<div class="wsu-masthead__inner">'
    .'<a class="wsu-masthead__wordmark" href="https://wayne.edu/">'
    .'<img src="assets/wayne-ui/marks/wsu-wordmark-reverse.svg" alt="Wayne State University" width="605" height="65">'
    .'</a>'
    .'<div class="wsu-masthead__utility">'
    .'<a class="wsu-masthead__link" href="https://login.wayne.edu">Login</a>'
    .'</div>'
    .'</div>'
    ."</div>\n";

echo '<footer class="wsu-university-footer">'
    .'<div class="wsu-university-footer__inner">'
    .'<div class="wsu-university-footer__top">'
    .'<div>'
    .'<a class="wsu-university-footer__mark" href="https://wayne.edu/">'
    .'<img src="assets/wayne-ui/marks/wsu-wordmark-reverse.svg" alt="Wayne State University" width="605" height="65">'
    .'</a>'
    .'<address class="wsu-university-footer__address">5057 Woodward Avenue<br>Detroit, MI 48202</address>'
    .'</div>'
    .'<div>'
    .'<p class="wsu-university-footer__heading" id="uf-about">About</p>'
    .'<ul class="wsu-university-footer__list" aria-labelledby="uf-about">'
    .'<li><a href="https://wayne.edu/about/">About Wayne State</a></li>'
    .'<li><a href="https://academica.aws.wayne.edu/">Academica</a></li>'
    .'</ul>'
    .'</div>'
    .'</div>'
    .'<div class="wsu-university-footer__bottom">'
    // Accessibility only, not the full default legal row: the official
    // footer below already carries "Privacy and University Policies" on
    // this same page, and a second identical link right before it is
    // confusing to tab through rather than merely redundant.
    .'<ul class="wsu-university-footer__legal">'
    .'<li><a href="https://wayne.edu/accessibility/">Accessibility</a></li>'
    .'</ul>'
    .'<p class="wsu-university-footer__copyright">&copy; 2026 Wayne State University</p>'
    .'</div>'
    .'</div>'
    ."</footer>\n";

echo wsu_shell_end();
