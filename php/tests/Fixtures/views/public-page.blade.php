{{--
    The publicly reachable application template, built out of Blade components.

    apps/examples/static-html/public-app.html expressed as components: the
    official @waynestate masthead and footer, the application's own bar beneath
    them, and the expanding search that exists because the masthead already
    carries a wayne.edu field.
--}}
@php
    \WSU\WayneUi\Facades\Breadcrumbs::push('Catalog', '#')
        ->pushAsHeading('Computer Science')
        ->setSubheading('Winter 2027 · 34 courses');
@endphp

<x-wsu::app-shell
    template="public"
    title="Course Catalog"
    description="A publicly accessible Wayne State application."
    :nav="[
        ['label' => 'Browse', 'url' => '#', 'current' => true],
        ['label' => 'Subjects', 'url' => '#'],
        ['label' => 'Requirements', 'url' => '#'],
    ]"
    sidebar-label="Filters"
    :sidebar-items="[
        ['heading' => 'College', 'items' => [
            ['label' => 'All colleges', 'url' => '#', 'icon' => 'book-open', 'current' => true],
            ['label' => 'Engineering', 'url' => '#', 'icon' => 'building-2'],
            ['label' => 'Liberal Arts', 'url' => '#', 'icon' => 'graduation-cap'],
        ]],
        ['heading' => 'Term', 'items' => [
            ['label' => 'Winter 2027', 'url' => '#', 'icon' => 'calendar'],
            ['label' => 'Fall 2027', 'url' => '#', 'icon' => 'calendar'],
        ]],
    ]">

    {{--
        A public page must be as distinguishable from live as an internal one,
        so it carries the ribbon by default, same as index.html. `when="true"`
        forces it on regardless of the environment this fixture happens to
        render under, the same override a style guide showing every state
        needs; see env-ribbon.blade.php's own comment.
    --}}
    <x-slot:ribbon>
        <x-wsu::env-ribbon :when="true" />
    </x-slot:ribbon>

    <x-slot:actions>
        <x-wsu::button variant="outline" icon="download">Export</x-wsu::button>
    </x-slot:actions>

    <x-wsu::carousel label="Campus highlights" :slides="[
        ['id' => 'aid', 'label' => 'Apply for financial aid'],
        ['id' => 'advising', 'label' => 'Extended advising hours'],
        ['id' => 'fair', 'label' => 'Career fair, February 3'],
    ]">
        <x-slot:aid><p class="wsu-prose"><strong>Apply for financial aid.</strong> The priority deadline for Fall 2027 is March 1.</p></x-slot:aid>
        <x-slot:advising><p class="wsu-prose"><strong>Extended advising hours.</strong> Advising is open until 7 PM on Tuesdays this month.</p></x-slot:advising>
        <x-slot:fair><p class="wsu-prose"><strong>Career fair, February 3.</strong> Meet employers from more than 40 regional companies in the Student Center.</p></x-slot:fair>
    </x-wsu::carousel>

    <x-wsu::text-rotate label="Catalog updates" :items="[
        '3 new sections were added this week.',
        'The add/drop deadline is February 19.',
        'Final exam schedules were posted today.',
    ]" />

    {{-- Results are announced as they change, so a screen reader user knows a
         search returned something without hunting for it. --}}
    <x-wsu::form.input name="q" label="Filter" hint="Showing 4 of 34 courses" />

    <x-wsu::status-dot variant="success">Registration open</x-wsu::status-dot>

    <x-wsu::loading label="Fetching more courses…" />

    <p><x-wsu::avatar name="Pat Nguyen" size="sm" /> Department advisor: Pat Nguyen</p>

    <x-wsu::form.select name="term" label="Term" :options="['Winter 2027', 'Fall 2027']" />

    <x-wsu::table caption="Computer Science courses, Winter 2027">
        <x-slot:head>
            <tr>
                <th scope="col">
                    <button class="wsu-table__sort" type="button">Course
                        <x-wsu::icon name="arrow-up-down" /></button>
                </th>
                <th scope="col">Title</th>
                <th scope="col">Credits</th>
                <th scope="col">Seats</th>
                <th scope="col">Status</th>
            </tr>
        </x-slot:head>

        <tr><th scope="row">CSC 1100</th><td>Problem Solving and Programming</td><td>3</td><td>31 of 60</td>
            <td><x-wsu::badge variant="success">Open</x-wsu::badge></td></tr>
        <tr><th scope="row">CSC 2200</th><td>Computer Science II</td><td>4</td><td>0 of 35</td>
            <td><x-wsu::badge variant="danger">Closed</x-wsu::badge></td></tr>
        <tr><th scope="row">CSC 3100</th><td>Data Structures</td><td>4</td><td>4 of 30</td>
            <td><x-wsu::badge variant="accent">Waitlist</x-wsu::badge></td></tr>
    </x-wsu::table>

    <x-wsu::tabs :items="[
        ['id' => 'schedule', 'label' => 'Schedule'],
        ['id' => 'prerequisites', 'label' => 'Prerequisites'],
        ['id' => 'seats', 'label' => 'Seats'],
    ]" label="Course details" js>
        <x-slot:schedule><p class="wsu-prose">Monday and Wednesday, 10:30 to 11:45.</p></x-slot:schedule>
        <x-slot:prerequisites><p class="wsu-prose">CSC 1100 with a grade of C or better.</p></x-slot:prerequisites>
        <x-slot:seats><p class="wsu-prose">12 of 40 seats remain.</p></x-slot:seats>
    </x-wsu::tabs>

    <x-wsu::divider />

    <x-wsu::countdown target="2027-01-18T23:59:00-05:00" label="Late registration closes in" subject="Late registration" />

    <h2>Key dates for this section</h2>
    <x-wsu::timeline :items="[
        ['time' => 'Jan 11', 'datetime' => '2027-01-11', 'title' => 'First day of class'],
        ['time' => 'Feb 19', 'datetime' => '2027-02-19', 'title' => 'Last day to withdraw with a W'],
        ['time' => 'Apr 26', 'datetime' => '2027-04-26', 'title' => 'Final exam'],
    ]" />

    <x-wsu::code-block lang="webcal" label="calendar subscription link"
        code="webcal://calendar.wayne.edu/sections/csc-2110-001.ics" />

    <h2>What subscribing looks like</h2>
    <x-wsu::terminal label="Subscribing to the section feed" :lines="[
        ['prompt' => '$', 'text' => 'curl -O webcal://calendar.wayne.edu/sections/csc-2110-001.ics'],
        ['prompt' => '>', 'text' => 'Downloading csc-2110-001.ics...'],
        ['prompt' => '>', 'text' => 'Done.'],
    ]" />
    <x-wsu::window title="Exam prep">
        <div style="inline-size:100%;box-sizing:border-box;padding:var(--wsu-space-6) var(--wsu-space-4)">
            <p style="margin:0 0 var(--wsu-space-3);font-weight:var(--wsu-font-weight-bold)">Before the exam</p>
            <div style="display:grid;gap:var(--wsu-space-1);margin-block-end:var(--wsu-space-3)">
                <x-wsu::form.checkbox name="task-1" label="Review lecture notes" checked />
                <x-wsu::form.checkbox name="task-2" label="Print the formula sheet" />
                <x-wsu::form.checkbox name="task-3" label="Confirm the room number" />
            </div>
            <x-wsu::form.input name="new-task" label="New task" placeholder="Add a task" />
            <x-wsu::button variant="primary" size="sm">Add task</x-wsu::button>
        </div>
    </x-wsu::window>
    <x-wsu::browser url="catalog.wayne.edu/sections/csc-2110-001">
        <div style="inline-size:100%;box-sizing:border-box;padding:var(--wsu-space-6) var(--wsu-space-4)">
            <p style="margin:0 0 var(--wsu-space-3);font-weight:var(--wsu-font-weight-bold);font-size:var(--wsu-font-size-lg)">Winter 2027 registration</p>
            <p class="wsu-prose" style="margin:0 0 var(--wsu-space-3)">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
            <p class="wsu-prose">Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.</p>
        </div>
    </x-wsu::browser>
    <x-wsu::phone>
        <p class="wsu-prose">CSC 2110 meets next on Wednesday at 10:30.</p>
    </x-wsu::phone>

    <h2>Frequently asked questions</h2>
    <x-wsu::accordion :items="[
        ['id' => 'account', 'summary' => 'Do I need a Wayne State account to browse the catalog?', 'open' => true],
        ['id' => 'seats', 'summary' => 'How current are the seat counts?'],
    ]">
        <x-slot:account><p class="wsu-prose">No. Anyone can search and browse. Signing in is only required to register for a section.</p></x-slot:account>
        <x-slot:seats><p class="wsu-prose">They update from the registration system every few minutes, so a seat shown as open can fill before you submit.</p></x-slot:seats>
    </x-wsu::accordion>

    <x-wsu::pagination label="Catalog pages" :links="[
        ['url' => '#', 'label' => '1', 'active' => true],
        ['url' => '#', 'label' => '2', 'active' => false],
        ['url' => '#', 'label' => '3', 'active' => false],
        ['url' => '#', 'label' => 'Next &raquo;', 'active' => false],
    ]" />

    {{--
        WayneUI's own university identity: the lightweight alternative to the
        official chrome this page uses above, shown here only so the markup
        contract has something to check Masthead and UniversityFooter's
        independent Vue and Blade implementations against.
    --}}
    <h2>WayneUI's own university identity</h2>
    <p class="wsu-prose">An alternative to the official chrome above, for a page that wants the university lockup without the full official header and footer:</p>

    <x-wsu::masthead variant="native" :links="[['label' => 'Login', 'href' => 'https://login.wayne.edu']]" />

    {{--
        Accessibility only, not the component's config-driven default legal
        row: the official footer above already carries "Privacy and
        University Policies" on this same page, and a second identical link
        is confusing to tab through rather than merely redundant.
    --}}
    <x-wsu::university-footer
        variant="native"
        :address="['5057 Woodward Avenue', 'Detroit, MI 48202']"
        :columns="[['heading' => 'About', 'links' => [
            ['label' => 'About Wayne State', 'href' => 'https://wayne.edu/about/'],
            ['label' => 'Academica', 'href' => 'https://academica.aws.wayne.edu/'],
        ]]]"
        :legal="[['label' => 'Accessibility', 'href' => 'https://wayne.edu/accessibility/']]" />
</x-wsu::app-shell>
