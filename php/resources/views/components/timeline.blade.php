{{--
    A sequence of dated events, read as one history.

    <ol> because the order is the information: reordering these entries
    changes what happened when (1.3.2). The marker is a plain generated dot,
    always aria-hidden, because the date and title beside it already carry
    everything it would otherwise stand in for. Not the same job as
    <x-wsu::steps>: a timeline is a record of what already happened, a step is
    a position in a process still under way, so the two never share a marker
    class (finding 83).
--}}
@props([
    'items' => [],
])

<ol {{ $attributes->class(['wsu-timeline']) }}>
    @foreach ($items as $item)
        <li class="wsu-timeline__item">
            <span class="wsu-timeline__marker" aria-hidden="true"></span>
            <time class="wsu-timeline__time" datetime="{{ $item['datetime'] }}">{{ $item['time'] }}</time>
            <p class="wsu-timeline__title">{{ $item['title'] }}</p>
        </li>
    @endforeach
</ol>
