{{--
    The publicly reachable application template, as Blade components.

    apps/examples/static-html/public-app.html rendered by <x-wsu::*>. One prop
    changes: template="public". That single switch selects the chrome, the
    stylesheet bundle and the favicon together, so the three cannot be set
    inconsistently:

      internal  compact bar, WSU shield, WayneUI's own footer
      public    official @waynestate masthead and footer, application bar between

    The masthead and footer are read at render time from the published
    @waynestate/wsuheader and @waynestate/wsufooter markup. They are never copied
    into a Blade file. 1.x pasted a 2017 snapshot of the header into a template
    and nobody noticed for nine years that the official component had renamed its
    wrapper.
--}}
@php
    $badge = ['Open' => 'success', 'Closed' => 'danger', 'Waitlist' => 'accent'];

    // 'current' is set explicitly per item rather than left to a route match,
    // because every filter link resolves to the same route (catalog.index)
    // with a different query string. A route-name match cannot tell "all
    // colleges" apart from "engineering"; only the request the controller
    // already parsed can.
    $wsuCollegeIcons = ['engineering' => 'building-2', 'liberal-arts' => 'graduation-cap'];

    $wsuCollegeItems = [
        ['label' => 'All colleges', 'url' => '/catalog', 'icon' => 'book-open', 'current' => $college === null],
    ];

    foreach ($colleges as $wsuSlug => $wsuLabel) {
        $wsuCollegeItems[] = [
            'label' => $wsuLabel,
            'url' => '/catalog?college='.$wsuSlug,
            'icon' => $wsuCollegeIcons[$wsuSlug] ?? 'book-open',
            'current' => $college === $wsuSlug,
        ];
    }

    $wsuTermItems = [];

    foreach ($terms as $wsuSlug => $wsuLabel) {
        $wsuTermItems[] = [
            'label' => $wsuLabel,
            'url' => '/catalog?term='.$wsuSlug,
            'icon' => 'calendar',
            'current' => $term === $wsuSlug,
        ];
    }
@endphp

<x-wsu::app-shell
    template="public"
    sidebar-label="Filters"
    description="Browse Wayne State course offerings."
    :sidebar-items="[
        ['heading' => 'College', 'items' => $wsuCollegeItems],
        ['heading' => 'Term', 'items' => $wsuTermItems],
    ]">

    <x-slot:head>
        <style>
            .highlights { margin-block-end: var(--wsu-space-6); }
            .count { margin-block-end: var(--wsu-space-4); }
            .catalog-tabs { margin-block-end: var(--wsu-space-6); max-inline-size: 34rem; }
            .catalog-divider { margin-block: var(--wsu-space-6); }
            .section { margin-block-end: var(--wsu-space-6); }
            .pager { margin-block-start: var(--wsu-space-6); }
        </style>
    </x-slot:head>

    <x-slot:actions>
        <x-wsu::button variant="outline" icon="download">Export</x-wsu::button>
    </x-slot:actions>

    {{-- Public template only: a prospective or browsing student has no task
         open yet, which is what a promotional carousel is for. The internal
         registration page is somebody already in the middle of one, which has
         nothing for a carousel to say. --}}
    <x-wsu::carousel class="highlights" label="Campus highlights" :slides="[
        ['id' => 'aid', 'label' => 'Apply for financial aid'],
        ['id' => 'advising', 'label' => 'Extended advising hours'],
        ['id' => 'fair', 'label' => 'Career fair, February 3'],
    ]">
        <x-slot:aid><p class="wsu-prose"><strong>Apply for financial aid.</strong> The priority deadline for Fall 2027 is March 1.</p></x-slot:aid>
        <x-slot:advising><p class="wsu-prose"><strong>Extended advising hours.</strong> Advising is open until 7 PM on Tuesdays this month.</p></x-slot:advising>
        <x-slot:fair><p class="wsu-prose"><strong>Career fair, February 3.</strong> Meet employers from more than 40 regional companies in the Student Center.</p></x-slot:fair>
    </x-wsu::carousel>

    <x-wsu::text-rotate label="Catalog updates" class="count" :items="[
        '3 new sections were added this week.',
        'The add/drop deadline is February 19.',
        'Final exam schedules were posted today.',
    ]" />

    {{-- Announced as it changes, so a screen reader user knows a filter returned
         something without going to look for results that are not there. --}}
    <p class="wsu-field__hint count" role="status">
        Showing {{ count($courses) }} of {{ $total }} courses
    </p>

    <x-wsu::status-dot variant="success">Registration open</x-wsu::status-dot>

    <x-wsu::loading label="Fetching more courses…" />

    <p><x-wsu::avatar name="Pat Nguyen" size="sm" /> Department advisor: Pat Nguyen</p>

    {{-- The contract's public template carries a select between the advisor
         line and the table, so this page matches it: the example's own
         contract test compares this page's classes against that template. --}}
    <x-wsu::form.select name="term" label="Term" :options="collect($terms)->values()->all()" />

    <x-wsu::table :caption="($college !== null ? $colleges[$college].' courses' : 'All courses').', '.$terms[$term]">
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

        @foreach ($courses as $course)
            <tr>
                <th scope="row">{{ $course['course'] }}</th>
                <td>{{ $course['title'] }}</td>
                <td>{{ $course['credits'] }}</td>
                <td>{{ $course['seats'] }}</td>
                <td><x-wsu::badge :variant="$badge[$course['status']]">{{ $course['status'] }}</x-wsu::badge></td>
            </tr>
        @endforeach
    </x-wsu::table>

    <x-wsu::tabs class="catalog-tabs" :items="[
        ['id' => 'schedule', 'label' => 'Schedule'],
        ['id' => 'prerequisites', 'label' => 'Prerequisites'],
        ['id' => 'seats', 'label' => 'Seats'],
    ]" label="Course details" js>
        <x-slot:schedule><p class="wsu-prose">Monday and Wednesday, 10:30 to 11:45.</p></x-slot:schedule>
        <x-slot:prerequisites><p class="wsu-prose">CSC 1100 with a grade of C or better.</p></x-slot:prerequisites>
        <x-slot:seats><p class="wsu-prose">12 of 40 seats remain.</p></x-slot:seats>
    </x-wsu::tabs>

    <x-wsu::divider class="catalog-divider" />

    <x-wsu::countdown class="section" target="2027-01-18T23:59:00-05:00" label="Late registration closes in" subject="Late registration" />

    <h2 class="section">Key dates for this section</h2>
    <x-wsu::timeline class="section" :items="[
        ['time' => 'Jan 11', 'datetime' => '2027-01-11', 'title' => 'First day of class'],
        ['time' => 'Feb 19', 'datetime' => '2027-02-19', 'title' => 'Last day to withdraw with a W'],
        ['time' => 'Apr 26', 'datetime' => '2027-04-26', 'title' => 'Final exam'],
    ]" />

    <p class="wsu-prose section">Subscribe to these dates in your own calendar app:</p>
    <x-wsu::code-block class="section" lang="webcal" label="calendar subscription link"
        code="webcal://calendar.wayne.edu/sections/csc-2110-001.ics" />

    <h2 class="section">What subscribing looks like</h2>
    <x-wsu::terminal class="section" label="Subscribing to the section feed" :lines="[
        ['prompt' => '$', 'text' => 'curl -O webcal://calendar.wayne.edu/sections/csc-2110-001.ics'],
        ['prompt' => '>', 'text' => 'Downloading csc-2110-001.ics...'],
        ['prompt' => '>', 'text' => 'Done.'],
    ]" />
    <x-wsu::window class="section" title="Exam prep">
        <div style="inline-size:100%;box-sizing:border-box;padding:var(--wsu-space-6) var(--wsu-space-4)">
            <p style="margin:0 0 var(--wsu-space-3);font-weight:var(--wsu-font-weight-bold)">Before the exam</p>
            <div style="display:grid;gap:var(--wsu-space-1);margin-block-end:var(--wsu-space-3)">
                <x-wsu::form.checkbox name="task-1" label="Review lecture notes" checked />
                <x-wsu::form.checkbox name="task-2" label="Print the formula sheet" />
                <x-wsu::form.checkbox name="task-3" label="Confirm the room number" />
            </div>
            <x-wsu::form.input name="new-task" label="New task" placeholder="Add a task" />
            <x-wsu::button variant="primary" size="sm" style="margin-block-start:var(--wsu-space-2)">Add task</x-wsu::button>
        </div>
    </x-wsu::window>
    <x-wsu::browser class="section" url="catalog.wayne.edu/sections/csc-2110-001">
        <div style="inline-size:100%;box-sizing:border-box;padding:var(--wsu-space-6) var(--wsu-space-4)">
            <p style="margin:0 0 var(--wsu-space-3);font-weight:var(--wsu-font-weight-bold);font-size:var(--wsu-font-size-lg)">Winter 2027 registration</p>
            <p class="wsu-prose" style="margin:0 0 var(--wsu-space-3)">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
            <p class="wsu-prose">Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.</p>
        </div>
    </x-wsu::browser>
    <x-wsu::phone class="section">
        <p class="wsu-prose" style="padding:var(--wsu-space-4)">CSC 2110 meets next on Wednesday at 10:30.</p>
    </x-wsu::phone>

    <h2 class="section">Frequently asked questions</h2>
    <x-wsu::accordion :items="[
        ['id' => 'account', 'summary' => 'Do I need a Wayne State account to browse the catalog?', 'open' => true],
        ['id' => 'seats', 'summary' => 'How current are the seat counts?'],
    ]" class="section">
        <x-slot:account><p class="wsu-prose">No. Anyone can search and browse. Signing in is only required to register for a section.</p></x-slot:account>
        <x-slot:seats><p class="wsu-prose">They update from the registration system every few minutes, so a seat shown as open can fill before you submit.</p></x-slot:seats>
    </x-wsu::accordion>

    <x-wsu::pagination class="pager" label="Catalog pages" :paginator="$paginator" />

    {{--
        WayneUI's own university identity: the lightweight alternative to the
        official chrome this page uses above, shown here only so the markup
        contract has something to check Masthead and UniversityFooter's
        independent Vue and Blade implementations against.
    --}}
    <h2 class="section">WayneUI's own university identity</h2>
    <p class="wsu-prose section">An alternative to the official chrome above, for a page that wants the university lockup without the full official header and footer:</p>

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
