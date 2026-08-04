<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use Inertia\Inertia;
use Inertia\Response;
use WSU\WayneUi\Facades\Breadcrumbs;

/**
 * The publicly reachable application template.
 *
 * Still an application. What changes is that anyone can reach it, so it carries
 * the official wayne.edu masthead and footer, and its own search collapses to an
 * icon because the masthead above already has a field that searches a different
 * thing.
 */
final class CourseCatalogController extends Controller
{
    private const COURSES = [
        ['course' => 'CSC 1100', 'title' => 'Problem Solving and Programming', 'credits' => 3, 'seats' => '31 of 60', 'status' => 'Open'],
        ['course' => 'CSC 2110', 'title' => 'Computer Science I', 'credits' => 4, 'seats' => '12 of 40', 'status' => 'Open'],
        ['course' => 'CSC 2200', 'title' => 'Computer Science II', 'credits' => 4, 'seats' => '0 of 35', 'status' => 'Closed'],
        ['course' => 'CSC 3100', 'title' => 'Data Structures', 'credits' => 4, 'seats' => '4 of 30', 'status' => 'Waitlist'],
    ];

    private const TOTAL = 34;

    private const PAGES = 3;

    public function index(): Response
    {
        Breadcrumbs::push('Catalog', route('catalog.index'))
            ->pushAsHeading('Computer Science')
            ->setTitle('Course Catalog')
            ->setSubheading('Winter 2027, '.self::TOTAL.' courses');

        // The query string, not a hardcoded 1: the pager below links to
        // ?page=N and expects this response to say which one it landed on. A
        // controller that always answers "page 1" is the reason a pager can
        // mark the wrong page current and can never advance past the second.
        $page = max(1, min(self::PAGES, request()->integer('page', 1)));

        return Inertia::render('Catalog', [
            'courses' => self::COURSES,
            'total' => self::TOTAL,
            'page' => $page,
            'pages' => self::PAGES,
        ]);
    }
}
