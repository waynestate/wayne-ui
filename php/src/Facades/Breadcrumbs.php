<?php

declare(strict_types=1);

namespace WSU\WayneUi\Facades;

use Illuminate\Contracts\Support\Htmlable;
use Illuminate\Support\Facades\Facade;
use WSU\WayneUi\Breadcrumbs as BreadcrumbsService;
use WSU\WayneUi\Crumb;

/**
 * Facade for the request-scoped breadcrumb service.
 *
 * WHY a facade over a class of statics
 * ---------------------------------------------------------------------------
 * The call site is identical, `Breadcrumbs::push('Registration')`, so nothing
 * is lost in ergonomics, which is the only thing 1.x's statics had going for
 * them. What is gained is that the state lives on a container binding rather
 * than on the class: it is per-request, it is swappable, and
 * `Breadcrumbs::swap(...)` / `Breadcrumbs::spy()` work in tests. A static
 * property offers none of that, and cannot be made to.
 *
 * @method static BreadcrumbsService push(string $label, ?string $url = null, ?string $icon = null)
 * @method static BreadcrumbsService add(Crumb $crumb)
 * @method static BreadcrumbsService pushAsHeading(string $label, ?string $url = null, ?string $icon = null)
 * @method static Crumb|null pop()
 * @method static BreadcrumbsService clear()
 * @method static list<Crumb> all()
 * @method static list<Crumb> raw()
 * @method static Crumb|null last()
 * @method static bool isEmpty()
 * @method static bool isNotEmpty()
 * @method static int count()
 * @method static array toArray()
 * @method static BreadcrumbsService setTitle(?string $title)
 * @method static BreadcrumbsService setSubtitle(?string $subtitle)
 * @method static string getTitleBase()
 * @method static string|null getSubtitle()
 * @method static string getTitle()
 * @method static BreadcrumbsService setHeading(?string $heading)
 * @method static BreadcrumbsService setSubheading(?string $subheading)
 * @method static string|null getHeading()
 * @method static string|null getSubheading()
 * @method static string appName()
 * @method static Htmlable render()
 *
 * @see BreadcrumbsService
 */
class Breadcrumbs extends Facade
{
    protected static function getFacadeAccessor(): string
    {
        return BreadcrumbsService::class;
    }
}
