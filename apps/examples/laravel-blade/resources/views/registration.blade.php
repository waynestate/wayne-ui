{{--
    The internal application template, as Blade components.

    This is apps/examples/static-html/index.html rendered by <x-wsu::*> instead
    of written by hand. Read the two side by side: the class names, the ARIA and
    the data attributes are the same, which is what contract/markup-contract.json
    holds every consumer path to and what tests/Feature/MarkupContractTest.php
    checks on this page's real HTTP response.

    Nothing here mentions breadcrumbs, the <h1>, the <title>, the bar, the
    sidebar or the footer. The controller pushed a trail and config/wayne-ui.php
    named the navigation; the shell does the rest.
--}}
@php
    /** Status is a word first and a color second, never color alone (WCAG 1.4.1). */
    $badge = ['Open' => 'success', 'Closed' => 'danger', 'Waitlist' => 'accent'];
@endphp

<x-wsu::app-shell description="Course registration for Winter 2027.">

    <x-slot:head>
        {{--
            Page layout only, and only what the static template writes inline:
            the arrangement of this page's own blocks. Nothing here restyles a
            WayneUI component, because a page that does that has quietly forked
            the design system. It is written against the tokens so it moves with
            the rest of the system.
        --}}
        <style>
            .summary {
                display: grid;
                gap: var(--wsu-space-4);
                grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
                margin-block-end: var(--wsu-space-6);
            }
            .section { margin-block-start: var(--wsu-space-8); }
            .override { display: block; margin-block-start: var(--wsu-space-8); max-inline-size: 34rem; }
            .controls {
                display: flex;
                flex-wrap: wrap;
                gap: var(--wsu-space-2);
                align-items: center;
                margin-block-start: var(--wsu-space-4);
            }
        </style>
    </x-slot:head>

    <x-slot:actions>
        <x-wsu::button variant="outline" icon="download">Export</x-wsu::button>
        <x-wsu::button variant="primary" icon="plus">Add course</x-wsu::button>
    </x-slot:actions>

    <x-wsu::text-rotate label="Announcements" class="section" :items="[
        '2 seats just opened in CSC 2110.',
        'Advising hours are extended through Friday.',
        'Financial aid disbursements begin January 15.',
    ]" />

    <div class="summary">
        @foreach ($summary as $figure)
            <x-wsu::stat :label="$figure['label']" :value="$figure['value']" />
        @endforeach
    </div>

    <x-wsu::progress
        :value="$summary[0]['value']"
        :max="$summary[1]['value']"
        label="Credits enrolled toward the {{ $summary[1]['value'] }} required"
        style="margin-block-end:var(--wsu-space-6)" />

    <div class="wsu-stack section">
        @if (session('status'))
            <x-wsu::alert variant="success" title="Request submitted">
                <p>{{ session('status') }}</p>
            </x-wsu::alert>
        @endif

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
                    {{-- A sort control is a real control, so it is a real <button>.
                         Written here rather than by the table component: which
                         columns sort is the page's decision, not the chrome's. --}}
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

    <x-wsu::tabs class="override" :items="[
        ['id' => 'schedule', 'label' => 'Schedule'],
        ['id' => 'prerequisites', 'label' => 'Prerequisites'],
        ['id' => 'seats', 'label' => 'Seats'],
    ]" label="Course details" js>
        <x-slot:schedule><p class="wsu-prose">Monday and Wednesday, 10:30 to 11:45.</p></x-slot:schedule>
        <x-slot:prerequisites><p class="wsu-prose">CSC 1100 with a grade of C or better.</p></x-slot:prerequisites>
        <x-slot:seats><p class="wsu-prose">12 of 40 seats remain.</p></x-slot:seats>
    </x-wsu::tabs>

    <x-wsu::countdown class="section" target="2027-11-08T23:59:00-05:00" label="Registration closes in" subject="Registration" />

    <h2 class="section">Registration timeline</h2>
    <x-wsu::timeline :items="[
        ['time' => 'Oct 13', 'datetime' => '2026-10-13', 'title' => 'Priority registration opened'],
        ['time' => 'Jan 11', 'datetime' => '2027-01-11', 'title' => 'Winter term begins'],
        ['time' => 'Jan 25', 'datetime' => '2027-01-25', 'title' => 'Last day to add or drop without a grade'],
        ['time' => 'Nov 8', 'datetime' => '2027-11-08', 'title' => 'Registration closes'],
    ]" />

    <p class="wsu-prose section">Subscribe to these dates in your own calendar app:</p>
    <x-wsu::code-block class="section" lang="webcal" label="calendar subscription link"
        code="webcal://calendar.wayne.edu/registration/ee6515.ics" />

    <h2 class="section">What subscribing looks like</h2>
    <x-wsu::terminal class="section" label="Subscribing to the calendar feed" :lines="[
        ['prompt' => '$', 'text' => 'curl -O webcal://calendar.wayne.edu/registration/ee6515.ics'],
        ['prompt' => '>', 'text' => 'Downloading ee6515.ics...'],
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
    <x-wsu::browser class="section" url="reg.wayne.edu/schedule/share/9f2a1c">
        <div style="inline-size:100%;box-sizing:border-box;padding:var(--wsu-space-6) var(--wsu-space-4)">
            <p style="margin:0 0 var(--wsu-space-3);font-weight:var(--wsu-font-weight-bold);font-size:var(--wsu-font-size-lg)">Winter 2027 registration</p>
            <p class="wsu-prose" style="margin:0 0 var(--wsu-space-3)">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
            <p class="wsu-prose">Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.</p>
        </div>
    </x-wsu::browser>
    <x-wsu::phone class="section">
        <p class="wsu-prose" style="padding:var(--wsu-space-4)">Next class: CSC 2110 at 10:30</p>
    </x-wsu::phone>

    {{--
        A real form against a real route.

        POST /override validates and redirects back on failure. Every field
        below reads Laravel's error bag itself, so nothing here passes an error
        message, an id, an aria-describedby or an aria-invalid: submit it empty
        and the wiring appears. The summary at the top takes focus, because
        after a failed submit the browser puts the user back at the top of the
        document with no idea which of four fields is wrong (WCAG 3.3.1).
    --}}
    {{--
        novalidate on purpose.

        The fields still carry `required`, so assistive technology is told which
        answers are needed. What is turned off is the browser's own constraint
        bubble, which reports one field at a time, disappears on blur, is not
        reliably announced, and cannot be styled or given an error summary. The
        server validates either way, and this is what lets its answer be the one
        the user sees (WCAG 3.3.1, 3.3.3).
    --}}
    <form class="override" method="post" action="{{ route('registration.override') }}" novalidate>
        @csrf

        {{--
            Nothing here about focus, on purpose. The component renders with no
            role and the shared runtime's initErrorSummary() focuses the first
            summary it finds, which is the announcement: a newly focused element
            is read, and role="alert" on the same element would read it twice.
            This page used to pass a manual opt-out plus a native autofocus, an
            arrangement from before the runtime owned this, and keeping the
            opt-out after the component dropped the role left the summary
            silent: no role, and nothing focusing it either. The default is now
            the correct wiring, so the page states nothing.
        --}}
        <x-wsu::form.error-summary />

        <x-wsu::card title="Request an override">
            <x-wsu::form.input name="course" label="Course number" required value="MAT 2010" autocomplete="off" />

            {{--
                The demo error text below is what a fresh, never-submitted load
                shows, matching static HTML, raw PHP and vue-spa, all of which
                hardcode this same field invalid at rest. `error` wins over the
                real error bag (see FieldState::resolve), so it is only passed
                while the bag is empty: once a real POST /override fails, the
                bag is what decides, per-field, exactly as
                CourseRegistrationController::store()'s own comment describes.
            --}}
            <x-wsu::form.textarea
                name="reason"
                label="Reason"
                required
                :error="$errors->isEmpty() ? 'Tell us why you need this override.' : null" />

            <x-wsu::form.select name="term" label="Term" :options="$terms" value="winter-2027" />

            {{-- The contract's internal template carries a radio group, so this
                 page renders one too: the example is what the a11y suite and
                 the example's own contract test measure, and a component with
                 no live instance here is one those suites never see. --}}
            <x-wsu::form.radio name="contact-method" label="How should we follow up?" value="email" :options="[
                'email' => 'Email',
                'phone' => 'Phone call',
            ]" />

            <x-wsu::form.checkbox name="advisor" label="I have spoken with my advisor" />

            <x-slot:footer>
                <x-wsu::button variant="primary" type="submit">Submit request</x-wsu::button>
                <x-wsu::button variant="ghost" href="{{ route('registration.index') }}">Cancel</x-wsu::button>
            </x-slot:footer>
        </x-wsu::card>
    </form>

    <h2 class="section">Controls</h2>
    <div class="controls">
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

    <p class="wsu-prose section">
        Every element on this page comes from a Blade component in
        <code>waynestate/wayne-ui</code>, resolved from
        <code>php/</code> in this repository through a Composer path repository.
        Try tabbing through it, or narrowing the window to 320&nbsp;pixels.
    </p>

    <h2 class="section">Frequently asked questions</h2>
    <x-wsu::accordion :items="[
        ['id' => 'hold', 'summary' => 'Why do I have an advising hold?', 'open' => true],
        ['id' => 'closed', 'summary' => 'Can I register for a closed section?'],
    ]" class="section">
        <x-slot:hold><p class="wsu-prose">A hold is placed automatically once you register for more than 12 credits, so an advisor can confirm the load before it is billed.</p></x-slot:hold>
        <x-slot:closed><p class="wsu-prose">Only with an override from the department offering it. Use the form above to request one.</p></x-slot:closed>
    </x-wsu::accordion>

    <h2 class="section">Ask your advisor</h2>
    <x-wsu::chat label="Conversation with your advisor" class="section" :items="[
        ['from' => 'received', 'name' => 'Pat Nguyen', 'time' => '9:14 AM', 'datetime' => '2026-11-02T09:14', 'message' => 'Your advising hold clears once you are under 12 credits or I approve the overload. Which did you want to do?'],
        ['from' => 'sent', 'name' => 'You', 'time' => '9:20 AM', 'datetime' => '2026-11-02T09:20', 'message' => 'Please approve the overload, I need CSC 2110 this term.', 'status' => 'Delivered'],
    ]" />

    <x-wsu::divider class="section">Saved plans</x-wsu::divider>

    <x-wsu::empty-state icon="book-open" message="No saved course plans yet." class="section">
        <x-slot:action>
            <x-wsu::button variant="outline" size="sm">Create a plan</x-wsu::button>
        </x-slot:action>
    </x-wsu::empty-state>

    <h2 class="section">Notifications, loading and dialogs</h2>

    {{--
        The region is position: fixed, so it belongs empty here: a real toast
        inside it would float over whatever this page happens to scroll
        behind, which is exactly what a full-page contrast check caught the
        first time this markup existed anywhere. The toast below is a plain,
        in-flow swatch instead, not the region's real fixed position.
    --}}
    <x-wsu::toasts label="Notifications" />
    <x-wsu::toast variant="success" title="Saved" class="section">Your override request was submitted.</x-wsu::toast>

    <x-wsu::skeleton width="12rem" height="1rem" />

    <p class="section">
        <x-wsu::button variant="outline" id="demo-dialog-open">Drop a course</x-wsu::button>
    </p>
    <x-wsu::dialog id="demo-dialog" title="Drop this course?">
        <p class="wsu-prose">You will lose your seat in CSC 2110 and may not be able to re-enroll before the deadline.</p>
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
