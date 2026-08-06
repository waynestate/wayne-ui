<?php

declare(strict_types=1);

/**
 * WayneUI 2.0: internal application, in raw PHP.
 * =============================================================================
 *
 *     php -S localhost:8000 -t apps/examples/raw-php
 *
 * No Composer, no autoloader, no framework, no build step, and no network
 * request to anything outside this folder. One `require_once` is the whole
 * installation, and everything below is the kind of PHP that a C&IT application
 * written in 2009 is already made of.
 *
 * This page is apps/examples/static-html/index.html, generated instead of typed.
 * php/tests/StandaloneTest.php renders it and checks the result against
 * contract/markup-contract.json, so "the raw-PHP path emits the same markup as
 * the static path" is a fact the suite verifies rather than a claim this comment
 * makes.
 */

require_once __DIR__.'/../../../php/standalone/wayne-ui.php';

/*
|------------------------------------------------------------------------------
| The page
|------------------------------------------------------------------------------
|
| In a real application this is what the controller works out, or the top of the
| script, which is the same thing without the ceremony: who is signed in, which
| section they are looking at, and what the trail behind them is.
|
*/

$route = '/register';

echo wsu_shell_start([
    'app_name' => 'Course Registration',
    'description' => 'WayneUI 2.0 with no framework: one stylesheet, one module, plain PHP.',

    // Where the browser fetches the CSS, the sprite and the marks from. A
    // sub-directory deploy or a CDN changes this string and nothing else.
    'assets' => 'assets/wayne-ui',

    // Anything not on the production list gets the ribbon. Read this from your
    // own configuration; it is spelled out here so the example shows the strip.
    'env' => 'staging',

    'user' => 'ee6515',
    'route' => $route,

    'search_label' => 'Search courses and students',
    'search_placeholder' => 'Search courses, students, sections',
    'search_action' => '#',

    'nav' => [
        ['label' => 'Term', 'url' => '/register'],
        ['label' => 'Catalog', 'url' => '/catalog'],
        ['label' => 'Advising', 'url' => '/advising'],
    ],

    // Grouped: each heading names the list beneath it through aria-labelledby.
    'sidebar' => [
        ['heading' => 'Registration', 'items' => [
            ['label' => 'Select courses', 'url' => '/register', 'icon' => 'clipboard-list'],
            ['label' => 'My schedule', 'url' => '/schedule', 'icon' => 'calendar'],
            ['label' => 'Course catalog', 'url' => '/catalog', 'icon' => 'book-open'],
        ]],
        ['heading' => 'Records', 'items' => [
            ['label' => 'Degree progress', 'url' => '/progress', 'icon' => 'graduation-cap'],
            ['label' => 'Transcripts', 'url' => '/transcripts', 'icon' => 'file-text'],
        ]],
    ],

    // The last crumb becomes the <h1> and the document title, so the heading and
    // the trail cannot end up saying different things.
    'breadcrumbs' => [
        ['label' => 'Home', 'url' => '/'],
        ['label' => 'Registration', 'url' => '/register'],
        ['label' => 'Select courses'],
    ],
    'subheading' => 'Winter 2027 · registration closes 8 November',

    // RAW by name: `_html` options are not escaped, which is why they say so.
    'actions_html' => wsu_button(['variant' => 'outline', 'icon' => 'download', 'label' => 'Export'])
        .wsu_button(['variant' => 'primary', 'icon' => 'plus', 'label' => 'Add course']),
]);

?>

<?= wsu_text_rotate([
    '2 seats just opened in CSC 2110.',
    'Advising hours are extended through Friday.',
    'Financial aid disbursements begin January 15.',
], 'Announcements', ['interval' => 6000]) ?>

<!-- Stats. The grid is layout, so it belongs to the page, not to a component. -->
<div class="wsu-stack" style="display:grid;gap:var(--wsu-space-4);grid-template-columns:repeat(auto-fit,minmax(12rem,1fr));margin-block-end:var(--wsu-space-6)">
<?= wsu_stat('Credits enrolled', 12) ?>
<?= wsu_stat('Credits required', 15) ?>
<?= wsu_stat('Holds', 1) ?>
<?= wsu_stat('Waitlisted', 2) ?>
</div>

<?= wsu_progress('Credits enrolled toward the 15 required', 12, ['max' => 15]) ?>

<!-- Alerts. Each one carries an icon and a title, so the status survives
     without color (WCAG 1.4.1). -->
<div class="wsu-stack" style="margin-block-end:var(--wsu-space-6)">
<?= wsu_alert([
    'variant' => 'warning',
    'title' => 'Advising hold',
    'body' => 'You must meet with an advisor before registering for more than 12 credits.',
]) ?>
<?= wsu_alert([
    'variant' => 'success',
    'title' => 'Tuition assessed',
    'body' => 'Your winter balance is available in Academica.',
]) ?>
</div>

<?php
/*
| The table.
|
| The sort control is authored here rather than by the table helper, because
| which columns sort is the page's decision. It is a real <button>, so Space and
| Enter both work and it announces as a control.
*/
$head = '<tr>'
    .'<th scope="col"><button class="wsu-table__sort" type="button">Course '
        .wsu_icon('arrow-up-down').'</button></th>'
    .'<th scope="col">Title</th>'
    .'<th scope="col">Credits</th>'
    .'<th scope="col">Seats</th>'
    .'<th scope="col">Status</th>'
    .'</tr>';

$courses = [
    ['CSC 2110', 'Computer Science I', 4, '12 of 40', 'Open', 'success'],
    ['MAT 2010', 'Calculus I', 4, '0 of 35', 'Closed', 'danger'],
    ['ENG 3050', 'Technical Communication', 3, '4 of 25', 'Waitlist', 'accent'],
    ['HIS 1300', 'The American Experience', 3, '22 of 60', 'Open', 'success'],
];

// The caption, dash and all, is the one in
// apps/examples/static-html/. It is the canonical copy for this page.
echo wsu_table_start('Available courses, Winter 2027', ['head_html' => $head]);

foreach ($courses as [$number, $title, $credits, $seats, $status, $variant]) {
    // wsu_e() on every value, every time. The data here is a literal array; in
    // your application it came from Banner, and Banner is not your friend.
    echo '      <tr>'
        .'<th scope="row">'.wsu_e($number).'</th>'
        .'<td>'.wsu_e($title).'</td>'
        .'<td>'.wsu_e($credits).'</td>'
        .'<td>'.wsu_e($seats).'</td>'
        .'<td>'.wsu_badge($status, ['variant' => $variant]).'</td>'
        ."</tr>\n";
}

echo wsu_table_end();

echo '<div style="margin-block-start:var(--wsu-space-8);max-inline-size:34rem">';
echo wsu_tabs([
    ['id' => 'schedule', 'label' => 'Schedule', 'content' => '<p class="wsu-prose">Monday and Wednesday, 10:30 to 11:45.</p>'],
    ['id' => 'prerequisites', 'label' => 'Prerequisites', 'content' => '<p class="wsu-prose">CSC 1100 with a grade of C or better.</p>'],
    ['id' => 'seats', 'label' => 'Seats', 'content' => '<p class="wsu-prose">12 of 40 seats remain.</p>'],
], ['js' => true, 'label' => 'Course details']);
echo '</div>';

echo '<div style="margin-block:var(--wsu-space-8) var(--wsu-space-4)">';
echo wsu_countdown('2027-11-08T23:59:00-05:00', 'Registration closes in', ['subject' => 'Registration']);
echo '</div>';

echo '<h2 style="margin-block:var(--wsu-space-8) var(--wsu-space-4)">Registration timeline</h2>';
echo wsu_timeline([
    ['time' => 'Oct 13', 'datetime' => '2026-10-13', 'title' => 'Priority registration opened'],
    ['time' => 'Jan 11', 'datetime' => '2027-01-11', 'title' => 'Winter term begins'],
    ['time' => 'Jan 25', 'datetime' => '2027-01-25', 'title' => 'Last day to add or drop without a grade'],
    ['time' => 'Nov 8', 'datetime' => '2027-11-08', 'title' => 'Registration closes'],
]);

echo '<p class="wsu-prose" style="margin-block-start:var(--wsu-space-4)">Subscribe to these dates in your own calendar app:</p>';
echo wsu_code_block('webcal://calendar.wayne.edu/registration/ee6515.ics', [
    'lang' => 'webcal',
    'label' => 'calendar subscription link',
]);

/*
| The subscription, shown the way each surface actually presents it, rather
| than only described in prose.
*/
echo '<h2 style="margin-block:var(--wsu-space-8) var(--wsu-space-4)">What subscribing looks like</h2>';

echo '<p class="wsu-prose" style="margin-block-end:var(--wsu-space-2)">Running the command:</p>';
echo wsu_terminal([
    ['prompt' => '$', 'text' => 'curl -O webcal://calendar.wayne.edu/registration/ee6515.ics'],
    ['prompt' => '>', 'text' => 'Downloading ee6515.ics...'],
    ['prompt' => '>', 'text' => 'Done.'],
], ['label' => 'Subscribing to the calendar feed']);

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

echo '<p class="wsu-prose" style="margin-block-end:var(--wsu-space-2)">Sharing the schedule with an advisor, in a browser:</p>';
echo wsu_browser_start(['url' => 'reg.wayne.edu/schedule/share/9f2a1c']);
echo '<div style="inline-size:100%;box-sizing:border-box;padding:var(--wsu-space-6) var(--wsu-space-4)">';
echo '<p style="margin:0 0 var(--wsu-space-3);font-weight:var(--wsu-font-weight-bold);font-size:var(--wsu-font-size-lg)">Winter 2027 registration</p>';
echo '<p class="wsu-prose" style="margin:0 0 var(--wsu-space-3)">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>';
echo '<p class="wsu-prose">Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.</p>';
echo '</div>';
echo wsu_browser_end();

echo '<p class="wsu-prose" style="margin-block-end:var(--wsu-space-2)">And on a phone:</p>';
echo wsu_phone_start();
echo '<p class="wsu-prose" style="padding:var(--wsu-space-4)">Next class: CSC 2110 at 10:30</p>';
echo wsu_phone_end();

/*
| The form.
|
| Every accessible detail is derived from the options: the id from the name,
| aria-describedby from the error, aria-invalid from whether there is one.
| It is a real <form>, so Enter submits it, the fields are a group to
| assistive technology, and the submit button below actually submits
| something.
*/
echo '<div style="margin-block-start:var(--wsu-space-8);max-inline-size:34rem">';
echo '<form action="#" method="post">';

// No role="alert" here: focus is what reaches a screen reader user straight
// after a real failed submit, and combining it with role="alert" announces
// the same content twice; see wsu_error_summary()'s own doc comment and
// ErrorSummary.vue's, which reasons through the identical trade-off.
//
// data-wsu-error-summary="component" opts THIS instance out of
// initErrorSummary()'s auto-focus. A real page only renders this after a
// submission actually failed, and stealing focus then is the point; this page
// always shows it, so without the opt-out every visit would silently move
// focus off the top of the document.
echo wsu_error_summary(
    ['reason' => 'Tell us why you need this override.'],
    ['attrs' => ['data-wsu-error-summary' => 'component']],
);

echo wsu_card_start(['title' => 'Request an override']);

echo wsu_field([
    'name' => 'course',
    'label' => 'Course number',
    'required' => true,
    'value' => 'MAT 2010',
    'autocomplete' => 'off',
]);

echo wsu_field([
    'name' => 'reason',
    'type' => 'textarea',
    'label' => 'Reason',
    'required' => true,
    'error' => 'Tell us why you need this override.',
]);

echo wsu_field([
    'name' => 'term',
    'type' => 'select',
    'label' => 'Term',
    'value' => 'winter-2027',
    'options' => [
        'winter-2027' => 'Winter 2027',
        'spring-2027' => 'Spring/Summer 2027',
        'fall-2027' => 'Fall 2027',
    ],
]);

echo wsu_field([
    'name' => 'contact-method',
    'type' => 'radio',
    'label' => 'How should we follow up?',
    'value' => 'email',
    'options' => [
        'email' => 'Email',
        'phone' => 'Phone call',
    ],
]);

echo wsu_field([
    'name' => 'advisor',
    'type' => 'checkbox',
    'label' => 'I have spoken with my advisor',
]);

echo wsu_card_end([
    'footer_html' => wsu_button(['variant' => 'primary', 'type' => 'submit', 'label' => 'Submit request'])
        .wsu_button(['variant' => 'ghost', 'label' => 'Cancel']),
]);

echo "</form>\n";
echo "</div>\n";
?>

<h2 style="margin-block:var(--wsu-space-8) var(--wsu-space-4)">Controls</h2>
<div style="display:flex;flex-wrap:wrap;gap:var(--wsu-space-2);align-items:center">
<?= wsu_button(['variant' => 'primary', 'label' => 'Primary']) ?>
<?= wsu_button(['variant' => 'accent', 'label' => 'Accent']) ?>
<?= wsu_button(['variant' => 'outline', 'label' => 'Outline']) ?>
<?= wsu_button(['variant' => 'ghost', 'label' => 'Ghost']) ?>
<?= wsu_button(['variant' => 'danger', 'label' => 'Danger']) ?>
<?= wsu_button(['variant' => 'primary', 'label' => 'Disabled', 'disabled' => true]) ?>
<?= wsu_badge('Neutral', ['variant' => 'neutral']) ?>
<?= wsu_badge('Brand', ['variant' => 'brand']) ?>
<?= wsu_badge('Accent', ['variant' => 'accent']) ?>
<span>Press <?= wsu_kbd('Esc') ?> to close an open drawer or dialog</span>
<?= wsu_status_dot('Registration open', ['variant' => 'success']) ?>
<?= wsu_loading('Saving changes…') ?>
<?= wsu_avatar('Jane Rivera', ['size' => 'sm']) ?>
</div>

<p style="margin-block-start:var(--wsu-space-8)" class="wsu-prose">
  Everything on this page is plain PHP against one stylesheet and one module.
  There is no Composer, no autoloader, no framework and no build step. The
  publicly reachable version of the same application is
  <a href="public.php">public.php</a>. Try tabbing through it, or narrowing the
  window to 320&nbsp;pixels.
</p>

<h2 style="margin-block:var(--wsu-space-8) var(--wsu-space-4)">Frequently asked questions</h2>
<?= wsu_accordion([
    [
        'summary' => 'Why do I have an advising hold?',
        'content' => '<p class="wsu-prose">A hold is placed automatically once you register for more than 12 credits, so an advisor can confirm the load before it is billed.</p>',
        'open' => true,
    ],
    [
        'summary' => 'Can I register for a closed section?',
        'content' => '<p class="wsu-prose">Only with an override from the department offering it. Use the form above to request one.</p>',
    ],
]) ?>

<h2 style="margin-block:var(--wsu-space-8) var(--wsu-space-4)">Ask your advisor</h2>
<?= wsu_chat([
    [
        'from' => 'received',
        'name' => 'Pat Nguyen',
        'time' => '9:14 AM',
        'datetime' => '2026-11-02T09:14',
        'message' => "Your advising hold clears once you're under 12 credits or I approve the overload. Which did you want to do?",
    ],
    [
        'from' => 'sent',
        'name' => 'You',
        'time' => '9:20 AM',
        'datetime' => '2026-11-02T09:20',
        'message' => 'Please approve the overload, I need CSC 2110 this term.',
        'status' => 'Delivered',
    ],
], 'Conversation with your advisor') ?>

<?= wsu_divider('Saved plans') ?>

<?= wsu_empty([
    'icon' => 'book-open',
    'message' => 'No saved course plans yet.',
    'action_html' => wsu_button(['variant' => 'outline', 'size' => 'sm', 'label' => 'Create a plan']),
]) ?>

<h2 style="margin-block:var(--wsu-space-8) var(--wsu-space-4)">Notifications, loading and dialogs</h2>

<?php
// The region is position: fixed, so it belongs empty here: a real toast
// inside it would float over whatever this page happens to scroll behind,
// which is exactly what a full-page contrast check caught the first time
// this markup existed anywhere. The toast below is a plain, in-flow swatch
// instead, not the region's real fixed position.
echo wsu_toasts_start(['label' => 'Notifications']);
echo wsu_toasts_end();

// role follows severity elsewhere in this component (alert for danger, status
// otherwise); this one is a success message, so status. The dismiss button is
// real and named, but nothing binds a click handler to it on this path yet,
// only Vue's own queue does that; see qa/parity/toast-skeleton.md.
echo wsu_toast([
    'variant' => 'success',
    'title' => 'Saved',
    'message' => 'Your override request was submitted.',
]);

echo wsu_skeleton(['width' => '12rem', 'height' => '1rem']);
?>

<p style="margin-block:var(--wsu-space-4) var(--wsu-space-2)">
<?= wsu_button(['variant' => 'outline', 'label' => 'Drop a course', 'attrs' => ['id' => 'demo-dialog-open']]) ?>
</p>
<?php
echo wsu_dialog_start(['id' => 'demo-dialog', 'title' => 'Drop this course?']);
echo '<p class="wsu-prose">You will lose your seat in CSC 2110 and may not be able to re-enroll before the deadline.</p>';
echo wsu_dialog_end([
    'footer_html' => wsu_button(['variant' => 'danger', 'label' => 'Drop course', 'attrs' => ['id' => 'demo-dialog-confirm']])
        .wsu_button(['variant' => 'ghost', 'label' => 'Cancel', 'attrs' => ['id' => 'demo-dialog-cancel']]),
]);
?>
<script>
  (function () {
    var dialog = document.getElementById('demo-dialog')
    document.getElementById('demo-dialog-open').addEventListener('click', function () { dialog.showModal() })
    document.getElementById('demo-dialog-cancel').addEventListener('click', function () { dialog.close() })
    document.getElementById('demo-dialog-confirm').addEventListener('click', function () { dialog.close() })
  })()
</script>

<?= wsu_shell_end() ?>
