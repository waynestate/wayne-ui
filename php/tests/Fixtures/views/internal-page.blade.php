{{--
    The internal application template, built out of Blade components.

    This is apps/examples/static-html/index.html expressed as components. The
    contract test renders it and checks the result against
    contract/markup-contract.json, so "the Blade path emits the same markup as
    the static path" is a fact the suite verifies rather than a claim the README
    makes.
--}}
@php
    // A controller's work, done here so the fixture is a complete page: the
    // trail drives the breadcrumbs, the <h1> and the document title.
    \WSU\WayneUi\Facades\Breadcrumbs::push('Home', '#')
        ->push('Registration', '#')
        ->pushAsHeading('Select courses')
        ->setSubheading('Winter 2027 · registration closes 8 November');
@endphp

<x-wsu::app-shell
    title="Course Registration"
    description="WayneUI 2.0 Blade components."
    :nav="[
        ['label' => 'Term', 'url' => '#', 'current' => true],
        ['label' => 'Catalog', 'url' => '#'],
        ['label' => 'Advising', 'url' => '#'],
    ]"
    :sidebar-items="[
        ['heading' => 'Registration', 'items' => [
            ['label' => 'Select courses', 'url' => '#', 'icon' => 'clipboard-list', 'current' => true],
            ['label' => 'My schedule', 'url' => '#', 'icon' => 'calendar'],
            ['label' => 'Course catalog', 'url' => '#', 'icon' => 'book-open'],
        ]],
        ['heading' => 'Records', 'items' => [
            ['label' => 'Degree progress', 'url' => '#', 'icon' => 'graduation-cap'],
            ['label' => 'Transcripts', 'url' => '#', 'icon' => 'file-text'],
        ]],
    ]"
    user="ee6515">

    <x-slot:actions>
        <x-wsu::button variant="outline" icon="download">Export</x-wsu::button>
        <x-wsu::button variant="primary" icon="plus">Add course</x-wsu::button>
    </x-slot:actions>

    <x-wsu::text-rotate label="Announcements" :items="[
        '2 seats just opened in CSC 2110.',
        'Advising hours are extended through Friday.',
        'Financial aid disbursements begin January 15.',
    ]" />

    {{-- Stats. The grid is layout, so it is the page's business, not a component's. --}}
    <div class="wsu-stack">
        <x-wsu::stat label="Credits enrolled" value="12" />
        <x-wsu::stat label="Credits required" value="15" />
        <x-wsu::stat label="Holds" value="1" />
        <x-wsu::stat label="Waitlisted" value="2" />
    </div>

    <x-wsu::progress :value="12" :max="15" label="Credits enrolled toward the 15 required" />

    <div class="wsu-stack">
        <x-wsu::alert variant="warning" title="Advising hold">
            <p>You must meet with an advisor before registering for more than 12 credits.</p>
        </x-wsu::alert>
        <x-wsu::alert variant="success" title="Tuition assessed">
            <p>Your winter balance is available in Academica.</p>
        </x-wsu::alert>
    </div>

    <x-wsu::table caption="Available courses, Winter 2027">
        <x-slot:head>
            <tr>
                <th scope="col">
                    {{-- A sort control is a real control, so it is a real button.
                         Authored here rather than by the table component: which
                         columns sort is the page's decision. --}}
                    <button class="wsu-table__sort" type="button">Course
                        <x-wsu::icon name="arrow-up-down" /></button>
                </th>
                <th scope="col">Title</th>
                <th scope="col">Credits</th>
                <th scope="col">Seats</th>
                <th scope="col">Status</th>
            </tr>
        </x-slot:head>

        <tr>
            <th scope="row">CSC 2110</th><td>Computer Science I</td><td>4</td><td>12 of 40</td>
            <td><x-wsu::badge variant="success">Open</x-wsu::badge></td>
        </tr>
        <tr>
            <th scope="row">MAT 2010</th><td>Calculus I</td><td>4</td><td>0 of 35</td>
            <td><x-wsu::badge variant="danger">Closed</x-wsu::badge></td>
        </tr>
        <tr>
            <th scope="row">ENG 3050</th><td>Technical Communication</td><td>3</td><td>4 of 25</td>
            <td><x-wsu::badge variant="accent">Waitlist</x-wsu::badge></td>
        </tr>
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

    <x-wsu::countdown target="2027-11-08T23:59:00-05:00" label="Registration closes in" subject="Registration" />

    <h2>Registration timeline</h2>
    <x-wsu::timeline :items="[
        ['time' => 'Oct 13', 'datetime' => '2026-10-13', 'title' => 'Priority registration opened'],
        ['time' => 'Jan 11', 'datetime' => '2027-01-11', 'title' => 'Winter term begins'],
        ['time' => 'Jan 25', 'datetime' => '2027-01-25', 'title' => 'Last day to add or drop without a grade'],
        ['time' => 'Nov 8', 'datetime' => '2027-11-08', 'title' => 'Registration closes'],
    ]" />

    <x-wsu::code-block lang="webcal" label="calendar subscription link"
        code="webcal://calendar.wayne.edu/registration/ee6515.ics" />

    <h2>What subscribing looks like</h2>
    <x-wsu::terminal label="Subscribing to the calendar feed" :lines="[
        ['prompt' => '$', 'text' => 'curl -O webcal://calendar.wayne.edu/registration/ee6515.ics'],
        ['prompt' => '>', 'text' => 'Downloading ee6515.ics...'],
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
    <x-wsu::browser url="reg.wayne.edu/schedule/share/9f2a1c">
        <div style="inline-size:100%;box-sizing:border-box;padding:var(--wsu-space-6) var(--wsu-space-4)">
            <p style="margin:0 0 var(--wsu-space-3);font-weight:var(--wsu-font-weight-bold);font-size:var(--wsu-font-size-lg)">Winter 2027 registration</p>
            <p class="wsu-prose" style="margin:0 0 var(--wsu-space-3)">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
            <p class="wsu-prose">Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.</p>
        </div>
    </x-wsu::browser>
    <x-wsu::phone>
        <p class="wsu-prose">Next class: CSC 2110 at 10:30</p>
    </x-wsu::phone>

    {{--
        Passed explicitly rather than relying on the shared error bag, since
        this fixture never actually posts. A real Blade form gets this by
        adding the tag with no props at all; see the component's own comment.

        data-wsu-error-summary="component" opts this instance out of
        theme.js's auto-focus, appropriate here only because this fixture
        always renders it rather than only after a real failed submission.
    --}}
    <x-wsu::form.error-summary
        :errors="new \Illuminate\Support\MessageBag(['reason' => 'Tell us why you need this override.'])"
        data-wsu-error-summary="component" />

    {{--
        A real <form>, aria-labelledby pointing at the card's own title: the
        same pattern apps/examples/static-html/index.html documents, the form
        landmark and the card title are the same fact rather than two names
        for the same thing.
    --}}
    <x-wsu::card title="Request an override" title-id="override-title">
        <form aria-labelledby="override-title">
            <x-wsu::form.input name="course" label="Course number" required value="MAT 2010" />

            <x-wsu::form.textarea
                name="reason"
                label="Reason"
                required
                error="Tell us why you need this override." />

            <x-wsu::form.select name="term" label="Term" :options="[
                'winter-2027' => 'Winter 2027',
                'spring-2027' => 'Spring/Summer 2027',
                'fall-2027' => 'Fall 2027',
            ]" />

            <x-wsu::form.radio name="contact-method" label="How should we follow up?" value="email" :options="[
                'email' => 'Email',
                'phone' => 'Phone call',
            ]" />

            <x-wsu::form.checkbox name="advisor" label="I have spoken with my advisor" />
        </form>

        <x-slot:footer>
            <x-wsu::button variant="primary" type="submit">Submit request</x-wsu::button>
            <x-wsu::button variant="ghost">Cancel</x-wsu::button>
        </x-slot:footer>
    </x-wsu::card>

    <h2>Controls</h2>
    <div class="wsu-stack">
        <x-wsu::button variant="primary">Primary</x-wsu::button>
        <x-wsu::button variant="accent">Accent</x-wsu::button>
        <x-wsu::button variant="outline">Outline</x-wsu::button>
        <x-wsu::button variant="ghost">Ghost</x-wsu::button>
        <x-wsu::button variant="danger">Danger</x-wsu::button>
        <x-wsu::button variant="primary" disabled>Disabled</x-wsu::button>
        <x-wsu::badge variant="neutral">Neutral</x-wsu::badge>
        <x-wsu::badge variant="brand">Brand</x-wsu::badge>
        <x-wsu::badge variant="accent">Accent</x-wsu::badge>
        <span>Press <x-wsu::kbd>Esc</x-wsu::kbd> to close an open drawer or dialog</span>
        <x-wsu::status-dot variant="success">Registration open</x-wsu::status-dot>
        <x-wsu::loading label="Saving changes…" />
        <x-wsu::avatar name="Jane Rivera" size="sm" />
    </div>

    <p class="wsu-prose">
        Everything on this page is Blade against one stylesheet and one module.
    </p>

    <h2>Frequently asked questions</h2>
    <x-wsu::accordion :items="[
        ['id' => 'hold', 'summary' => 'Why do I have an advising hold?', 'open' => true],
        ['id' => 'closed', 'summary' => 'Can I register for a closed section?'],
    ]">
        <x-slot:hold><p class="wsu-prose">A hold is placed automatically once you register for more than 12 credits, so an advisor can confirm the load before it is billed.</p></x-slot:hold>
        <x-slot:closed><p class="wsu-prose">Only with an override from the department offering it. Use the form above to request one.</p></x-slot:closed>
    </x-wsu::accordion>

    <h2>Ask your advisor</h2>
    <x-wsu::chat label="Conversation with your advisor" :items="[
        ['from' => 'received', 'name' => 'Pat Nguyen', 'time' => '9:14 AM', 'datetime' => '2026-11-02T09:14', 'message' => 'Which did you want to do?'],
        ['from' => 'sent', 'name' => 'You', 'time' => '9:20 AM', 'datetime' => '2026-11-02T09:20', 'message' => 'Approve the overload, please.', 'status' => 'Delivered'],
    ]" />

    <x-wsu::divider>Saved plans</x-wsu::divider>

    <x-wsu::empty-state icon="book-open" message="No saved course plans yet.">
        <x-wsu::button variant="outline" size="sm">Create a plan</x-wsu::button>
    </x-wsu::empty-state>

    <h2>Notifications, loading and dialogs</h2>

    {{--
        The region is position: fixed, so it belongs empty here: a real toast
        inside it would float over whatever this page happens to scroll
        behind, which is exactly what a full-page contrast check caught the
        first time this markup existed anywhere. The toast below is a plain,
        in-flow swatch instead, not the region's real fixed position.
    --}}
    <x-wsu::toasts label="Notifications" />
    <x-wsu::toast variant="success" title="Saved">Your override request was submitted.</x-wsu::toast>

    <x-wsu::skeleton width="12rem" height="1rem" />

    <p>
        <x-wsu::button variant="outline" id="demo-dialog-open">Drop a course</x-wsu::button>
    </p>
    <x-wsu::dialog id="demo-dialog" title="Drop this course?">
        <p>You will lose your seat in CSC 2110 and may not be able to re-enroll before the deadline.</p>
        <x-slot:footer>
            <x-wsu::button variant="danger" id="demo-dialog-confirm">Drop course</x-wsu::button>
            <x-wsu::button variant="ghost" id="demo-dialog-cancel">Cancel</x-wsu::button>
        </x-slot:footer>
    </x-wsu::dialog>
    <script>
        (function () {
            var dialog = document.getElementById('demo-dialog')
            document.getElementById('demo-dialog-open').addEventListener('click', function () { dialog.showModal() })
            document.getElementById('demo-dialog-cancel').addEventListener('click', function () { dialog.close() })
            document.getElementById('demo-dialog-confirm').addEventListener('click', function () { dialog.close() })
        })()
    </script>
</x-wsu::app-shell>
