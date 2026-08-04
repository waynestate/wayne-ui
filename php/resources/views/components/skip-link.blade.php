{{--
    WCAG 2.4.1, Bypass Blocks.

    First thing in the tab order, invisible until focused. Rendered by the shell
    before anything else in <body>, because a skip link that comes after the
    navigation it exists to skip is decoration.
--}}
@props([
    'target' => 'main',
])

<a {{ $attributes->class('wsu-skip-link') }} href="#{{ ltrim($target, '#') }}">{{ $slot->isEmpty() ? 'Skip to main content' : $slot }}</a>
