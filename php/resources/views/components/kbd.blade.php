{{--
    A literal key or shortcut.

    `<kbd>` already carries the right semantics on its own, so this exists
    only to give it the key-cap look every consumer path shares.
--}}
<kbd {{ $attributes->class(['wsu-kbd']) }}>{{ $slot }}</kbd>
