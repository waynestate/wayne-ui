{{--
    Search within the application. Records, students, courses.

    This is NOT the wayne.edu site search that appears in the official masthead.
    They do different jobs, and on the public template both are on screen at
    once, which is exactly why the two variants below exist:

      inline      a permanent field. The internal template has no competing
                  search box, so the application's own search can simply be
                  there, where it is the control people reach for constantly.

      expandable  an icon that grows into a field when reached for. Used on the
                  public template, where the official masthead already carries a
                  wayne.edu field: two identical-looking boxes side by side that
                  search different things is a genuinely confusing thing to put
                  in front of someone. The growth animation is what tells you
                  the icon and the field are one control.

    The keyboard hint is aria-hidden and the shortcut is announced through the
    input's own description instead. A <kbd> read aloud is just loose letters.
--}}
@props([
    'variant' => 'inline',
    'id' => 'app-search',
    'label' => null,
    'placeholder' => null,
    'action' => null,
    'method' => null,
    'name' => null,
    'value' => null,
    'hotkey' => null,
    'hint' => null,
])

@php
    $wsuLabel = $label ?? (string) config('wayne-ui.search.label', 'Search this application');
    $wsuPlaceholder = $placeholder ?? (string) config('wayne-ui.search.placeholder', 'Search');
    $wsuAction = $action ?? config('wayne-ui.search.action');
    $wsuMethod = $method ?? (string) config('wayne-ui.search.method', 'get');
    $wsuName = $name ?? (string) config('wayne-ui.search.name', 'q');
    $wsuHotkey = $hotkey ?? (bool) config('wayne-ui.search.hotkey', true);

    // The description is only wired up when there is something to describe;
    // an aria-describedby pointing at an element that does not exist is worse
    // than none at all.
    $wsuHint = $hint ?? ($wsuHotkey ? 'Press Command or Control plus K to search' : null);
    $wsuHintId = $wsuHint === null ? null : $id.'-hint';
    $wsuExpandable = $variant === 'expandable';
@endphp

@unless ($wsuExpandable)
    <label class="wsu-sr-only" for="{{ $id }}">{{ $wsuLabel }}</label>
@endunless

<form {{ $attributes->class(['wsu-app-bar__search', 'wsu-app-bar__search--expandable' => $wsuExpandable]) }}
      role="search"
      @if (filled($wsuAction)) action="{{ $wsuAction }}" @endif
      method="{{ $wsuMethod }}"
      @if ($wsuExpandable) data-wsu-search-expand @endif>

    @if ($wsuExpandable)
        {{-- The trigger carries the accessible name while collapsed, so the
             control is reachable and announced before the field exists. --}}
        <button class="wsu-app-bar__search-trigger" type="button">
            <span class="wsu-sr-only">{{ $wsuLabel }}</span>
            <x-wsu::icon name="search" />
        </button>
        <label class="wsu-sr-only" for="{{ $id }}">{{ $wsuLabel }}</label>
    @else
        <x-wsu::icon name="search" />
    @endif

    <input class="wsu-app-bar__search-field"
           id="{{ $id }}"
           name="{{ $wsuName }}"
           type="search"
           value="{{ $value ?? request()->query($wsuName) }}"
           placeholder="{{ $wsuPlaceholder }}"
           @if ($wsuHintId) aria-describedby="{{ $wsuHintId }}" @endif
           @if ($wsuHotkey) data-wsu-search-hotkey @endif>

    @if ($wsuHintId)
        <span class="wsu-sr-only" id="{{ $wsuHintId }}">{{ $wsuHint }}</span>
    @endif

    @if ($wsuHotkey && ! $wsuExpandable)
        <kbd class="wsu-app-bar__search-hint" aria-hidden="true">&#8984;K</kbd>
    @endif
</form>
