{{--
    A conversation, read in the order it happened.

    <ol> rather than a stack of divs, for the same reason the timeline is one:
    the sequence is the information (1.3.2). aria-live="polite" marks it as a
    region that grows; a transcript rendered once and never changed announces
    nothing extra because a live region only speaks up about changes made
    after it exists. It sits on the list itself rather than a wrapping
    role="log", because a non-list role on the <ol> would leave its <li>
    children with no list to belong to.

    Which side a bubble sits on is a visual convenience, not the only way to
    tell who is speaking: the name is always real text in the header, sent or
    received alike (1.4.1).
--}}
@props([
    'items' => [],
    'label' => 'Conversation',
])

<ol {{ $attributes->class(['wsu-chat']) }} aria-live="polite" aria-label="{{ $label }}">
    @foreach ($items as $item)
        @php $wsuSent = ($item['from'] ?? 'received') === 'sent'; @endphp
        <li class="wsu-chat__message @if ($wsuSent) wsu-chat__message--sent @endif">
            <span class="wsu-chat__avatar">
                <x-wsu::avatar :name="$item['name']" :src="$item['avatar'] ?? null" size="sm" />
            </span>
            <div class="wsu-chat__content">
                <div class="wsu-chat__header">
                    <span class="wsu-chat__name">{{ $item['name'] }}</span>
                    <time class="wsu-chat__time" datetime="{{ $item['datetime'] }}">{{ $item['time'] }}</time>
                </div>
                <p class="wsu-chat__bubble">{{ $item['message'] }}</p>
                @if (! empty($item['status']))
                    <span class="wsu-chat__status">{{ $item['status'] }}</span>
                @endif
            </div>
        </li>
    @endforeach
</ol>
