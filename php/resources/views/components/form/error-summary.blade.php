{{--
    The list of everything that failed validation, at the top of the form.

    WHY this exists as well as the per-field errors: after a failed submit the
    browser puts focus back at the top of the document. A sighted user sees a
    page of red; a screen reader user hears the page title and nothing else, and
    has to walk the entire form to discover which of twelve fields is wrong.

    So the summary is focusable (`tabindex="-1"`), theme.js's initErrorSummary()
    focuses it, and every entry links to the field it describes, which is both a
    shortcut and, for a long form, the difference between a fixable error and an
    abandoned one (WCAG 3.3.1).

    role="alert" is left off by default rather than added alongside that focus
    call: ErrorSummary.vue's own comment explains why, a live region and a newly
    focused element announce the same content twice. Vue keeps role="alert" for
    a resubmission that fails with the exact same errors, because a persisted
    node given focus a second time is not guaranteed to be re-announced. That
    case does not exist here: every arrival on this path is a full page load, so
    the element receiving focus is one the browser just parsed, never one
    already sitting in the DOM, and a freshly focused element is announced
    regardless of whether its text happens to match the previous failure.

    `autofocus="false"` is for the rare page that deliberately moves focus
    elsewhere: it renders role="alert" so the summary is still announced, and
    opts itself out of initErrorSummary() so the runtime does not also focus it,
    which combined with role="alert" is the exact defect this replaces.

    Reads the error bag itself, so a Blade form gets this by adding one tag.
--}}
@props([
    'errors' => null,
    'bag' => 'default',
    'title' => null,
    'id' => 'error-summary',
    'autofocus' => true,
])

@php
    // `errors` is a prop AND the variable the web middleware group shares into
    // every view. Blade's @props keeps an already-defined variable, so the
    // shared bag wins and passing one explicitly still overrides it.
    /** @var \Illuminate\Support\MessageBag|\Illuminate\Support\ViewErrorBag|null $wsuBag */
    $wsuBag = $errors;

    if ($wsuBag instanceof \Illuminate\Support\ViewErrorBag) {
        $wsuBag = $wsuBag->getBag($bag);
    }

    $wsuMessages = collect($wsuBag?->keys() ?? [])
        ->map(fn (string $key) => [
            'key' => $key,
            'id' => \WSU\WayneUi\Support\FieldState::idFor($key),
            'message' => $wsuBag->first($key),
        ])
        ->values();

    $wsuTitle = $title ?? trans_choice(
        'There is a problem with one answer.|There are problems with :count answers.',
        $wsuMessages->count(),
        ['count' => $wsuMessages->count()],
    );
@endphp

@if ($wsuMessages->isNotEmpty())
    @php
        // Applied automatically rather than left for the caller to remember:
        // role="alert" without this would still be focused by
        // initErrorSummary(), the exact double announcement being avoided.
        $wsuAttributes = $autofocus
            ? $attributes
            : $attributes->merge(['data-wsu-error-summary' => 'component']);
    @endphp
    <div {{ $wsuAttributes->class('wsu-error-summary') }}
         id="{{ $id }}"
         @if (! $autofocus) role="alert" @endif
         tabindex="-1">
        {{-- A heading, not a styled paragraph, so the summary appears in the
             document outline and a screen reader user can reach it by moving
             between headings, matching ErrorSummary.vue. --}}
        <h2>{{ $wsuTitle }}</h2>

        <ul class="wsu-error-summary__list">
            @foreach ($wsuMessages as $wsuMessage)
                {{-- Links to the field, not just names it. --}}
                <li><a href="#{{ $wsuMessage['id'] }}">{{ $wsuMessage['message'] }}</a></li>
            @endforeach
        </ul>
    </div>
@endif
