{{--
    "There is nothing here yet."

    An empty region with no explanation is indistinguishable from a page that
    failed to load, so this always says something and usually offers the action
    that would fill it.

    role="status" so the message is announced when a filter or a search empties
    the list. Otherwise a screen reader user applies a filter, hears nothing,
    and has to go looking for the results that are not there.
--}}
@props([
    'icon' => null,
    'message' => null,
    'live' => true,
])

<div {{ $attributes->merge(array_filter(['class' => 'wsu-empty', 'role' => $live ? 'status' : null])) }}>
    @if (filled($icon))
        {{-- Display size, decorative, so still aria-hidden. The size is a class
             in components.css, never an inline style. All motion and styling
             belongs to the stylesheet so Blade and Vue emit identical markup. --}}
        <x-wsu::icon :name="$icon" class="wsu-icon--lg" />
    @endif

    @if (filled($message))
        <p>{{ $message }}</p>
    @endif

    {{ $slot }}

    @isset($action)
        {{ $action }}
    @endisset
</div>
