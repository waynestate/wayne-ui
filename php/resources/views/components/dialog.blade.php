{{--
    A modal dialog, built on the native <dialog> element.

    WHY native and not a hand-rolled overlay: `showModal()` gives focus
    trapping, Escape to close, an inert backdrop, top-layer rendering and the
    correct role. All from the browser, all implemented the way screen readers
    and platform conventions already expect. WayneUI 1.x used Bootstrap 3's
    modal, which needed jQuery, moved focus to the dialog and then let Tab walk
    straight out of it into the page behind.

    aria-labelledby points at the visible heading rather than duplicating it in
    an aria-label, so the two cannot drift.
--}}
@props([
    'id',
    'title' => null,
    'dismissible' => true,
])

@php
    $wsuTitleId = $id.'-title';
@endphp

<dialog {{ $attributes->class('wsu-dialog') }}
        id="{{ $id }}"
        @if (filled($title)) aria-labelledby="{{ $wsuTitleId }}" @endif>
    {{-- A form with method="dialog" closes the dialog and returns its value with
         no JavaScript at all. --}}
    <form method="dialog">
        <div class="wsu-dialog__header">
            @if (filled($title))
                {{-- No class on the heading: Dialog.vue and both static
                     templates name it with an id alone. This carried
                     `wsu-dialog__title` until 2.0.5, which had no rule anywhere
                     in components.css, so it styled nothing and made two of the
                     four paths disagree with the other two for no benefit. --}}
                <h2 id="{{ $wsuTitleId }}">{{ $title }}</h2>
            @endif

            @if ($dismissible)
                <button class="wsu-btn wsu-btn--icon wsu-btn--ghost" type="submit" value="dismiss">
                    <span class="wsu-sr-only">Close dialog</span>
                    <x-wsu::icon name="x" />
                </button>
            @endif
        </div>
    </form>

    {{ $slot }}

    @isset($footer)
        <div class="wsu-dialog__footer">{{ $footer }}</div>
    @endisset
</dialog>
