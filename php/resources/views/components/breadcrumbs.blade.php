{{--
    The breadcrumb trail.

    Reads the request-scoped Breadcrumbs service when no trail is passed, so a
    controller pushes crumbs and the layout says nothing about them.

    WHY the separator is an aria-hidden <svg> inside the <li>: 1.x rendered
    separators as literal text in the list, so a screen reader read "Home,
    slash, Registration, slash, Select courses". The list structure already
    conveys the hierarchy; the chevron is decoration and is marked as such.

    WHY aria-current sits on the last item and it is not a link: it points at the
    page you are already on. A link to here is a link that does nothing, and
    WCAG 2.4.8 is satisfied by marking position, not by offering a no-op.

    Rendering this component does not consume the trail. See the Breadcrumbs
    class for why that sentence needs saying.
--}}
@props([
    'crumbs' => null,
    'label' => 'Breadcrumb',
])

@php
    $wsuCrumbs = collect($crumbs ?? app(\WSU\WayneUi\Breadcrumbs::class)->all())
        ->map(fn ($crumb) => \WSU\WayneUi\Crumb::from($crumb))
        ->filter(fn (\WSU\WayneUi\Crumb $crumb) => $crumb->label !== '')
        ->values();
@endphp

@if ($wsuCrumbs->isNotEmpty())
    <nav {{ $attributes->merge(['class' => 'wsu-breadcrumbs', 'aria-label' => $label]) }}>
        <ol class="wsu-breadcrumbs__list">
            @foreach ($wsuCrumbs as $wsuCrumb)
                @php
                    // The one real URL this crumb points at, whether it was given
                    // as 'url' or as a 'route' name: see Crumb::href().
                    $wsuHref = $wsuCrumb->href();
                @endphp
                <li class="wsu-breadcrumbs__item">
                    {{-- No line break between the tag and the label: the current
                         crumb is not a flex container, so leading whitespace
                         inside it renders as a space and widens the underline. --}}
                    @if ($wsuHref === null || $wsuCrumb->current)
                        <span @if ($wsuCrumb->current) aria-current="page"@endif>@if ($wsuCrumb->icon)<x-wsu::icon :name="$wsuCrumb->icon" />@endif{{ $wsuCrumb->label }}</span>
                    @else
                        <a class="wsu-breadcrumbs__link" href="{{ $wsuHref }}">@if ($wsuCrumb->icon)<x-wsu::icon :name="$wsuCrumb->icon" />@endif{{ $wsuCrumb->label }}</a>
                    @endif

                    @unless ($loop->last)
                        <x-wsu::icon name="chevron-right" class="wsu-breadcrumbs__separator" />
                    @endunless
                </li>
            @endforeach
        </ol>
    </nav>
@endif
