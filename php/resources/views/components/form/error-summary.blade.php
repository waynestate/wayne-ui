{{--
    The list of everything that failed validation, at the top of the form.

    WHY this exists as well as the per-field errors: after a failed submit the
    browser puts focus back at the top of the document. A sighted user sees a
    page of red; a screen reader user hears the page title and nothing else, and
    has to walk the entire form to discover which of twelve fields is wrong.

    So the summary is focusable (`tabindex="-1"`) and the controller focuses it,
    role="alert" announces it without waiting to be found, and every entry links
    to the field it describes, which is both a shortcut and, for a long form,
    the difference between a fixable error and an abandoned one (WCAG 3.3.1).

    Reads the error bag itself, so a Blade form gets this by adding one tag.
--}}
@props([
    'errors' => null,
    'bag' => 'default',
    'title' => null,
    'id' => 'error-summary',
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
    <div {{ $attributes->class('wsu-error-summary') }}
         id="{{ $id }}"
         role="alert"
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
