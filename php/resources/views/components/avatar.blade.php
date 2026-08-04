{{--
    A person, as a photo or as initials.

    Always named, never decorative: an avatar identifies someone, so `name`
    is required either way. A photo carries the name in its alt; initials
    carry it in aria-label on the avatar itself, because two capital letters
    read aloud as two letters are not the name they stand for.
--}}
@props([
    'name' => null,
    'src' => null,
    'size' => 'md',
])

@php
    if (! filled($name)) {
        throw new InvalidArgumentException(
            'A <x-wsu::avatar> must be given a `name`, or it identifies nobody (WCAG 1.1.1).'
        );
    }

    $wsuInitials = collect(preg_split('/\s+/', trim($name)))
        ->filter()
        ->take(2)
        ->map(fn (string $word) => mb_strtoupper(mb_substr($word, 0, 1)))
        ->implode('');

    $wsuClasses = [
        'wsu-avatar',
        'wsu-avatar--sm' => $size === 'sm',
        'wsu-avatar--lg' => $size === 'lg',
    ];
@endphp

<span {{ $attributes->class($wsuClasses) }} @unless (filled($src)) role="img" aria-label="{{ $name }}" @endunless>
    @if (filled($src))
        <img class="wsu-avatar__image" src="{{ $src }}" alt="{{ $name }}">
    @else
        {{ $wsuInitials }}
    @endif
</span>
