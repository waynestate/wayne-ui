{{--
    The notification region. Mount one, near the end of the layout, and put
    <x-wsu::toast> instances inside it.

    A named landmark rather than an anonymous stack, so a screen reader user
    who hears a notification can navigate back to it, and so anyone who
    missed one can find the region at all. See toast.blade.php for what does
    and does not work yet on this path.
--}}
@props([
    'label' => 'Notifications',
])

<div {{ $attributes->merge(['class' => 'wsu-toasts']) }} role="region" aria-label="{{ $label }}">
    {{ $slot }}
</div>
