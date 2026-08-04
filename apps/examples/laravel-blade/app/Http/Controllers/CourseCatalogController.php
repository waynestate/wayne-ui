<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Illuminate\View\View;
use WSU\WayneUi\Facades\Breadcrumbs;

/**
 * The publicly reachable application template.
 *
 * Still an application, not a marketing page. What changes is that anyone can
 * reach it, so it carries the official wayne.edu masthead and footer instead of
 * the compact bar, and its own search collapses to an icon because the masthead
 * above already has a field that searches a different thing.
 */
final class CourseCatalogController extends Controller
{
    /**
     * Every course in the fixture, tagged with the two facets the sidebar
     * filters on. Thirty-two rows so a filter and the pager both have
     * something real to do: "College" alone takes the count from thirty-two
     * to twenty or twelve, and twenty at eight a page is still three pages,
     * which is the smallest number that tells "1" and "current" apart from
     * "last".
     */
    private const COURSES = [
        // Engineering, Winter 2027.
        ['course' => 'CSC 1100', 'title' => 'Problem Solving and Programming', 'credits' => 3, 'seats' => '31 of 60', 'status' => 'Open', 'college' => 'engineering', 'term' => 'winter-2027'],
        ['course' => 'CSC 2110', 'title' => 'Computer Science I', 'credits' => 4, 'seats' => '12 of 40', 'status' => 'Open', 'college' => 'engineering', 'term' => 'winter-2027'],
        ['course' => 'CSC 2200', 'title' => 'Computer Science II', 'credits' => 4, 'seats' => '0 of 35', 'status' => 'Closed', 'college' => 'engineering', 'term' => 'winter-2027'],
        ['course' => 'CSC 3100', 'title' => 'Data Structures', 'credits' => 4, 'seats' => '4 of 30', 'status' => 'Waitlist', 'college' => 'engineering', 'term' => 'winter-2027'],
        ['course' => 'CSC 3300', 'title' => 'Database Systems', 'credits' => 3, 'seats' => '18 of 30', 'status' => 'Open', 'college' => 'engineering', 'term' => 'winter-2027'],
        ['course' => 'CSC 4200', 'title' => 'Software Engineering', 'credits' => 3, 'seats' => '22 of 25', 'status' => 'Open', 'college' => 'engineering', 'term' => 'winter-2027'],
        ['course' => 'ECE 2100', 'title' => 'Circuits I', 'credits' => 4, 'seats' => '9 of 40', 'status' => 'Open', 'college' => 'engineering', 'term' => 'winter-2027'],
        ['course' => 'ECE 3200', 'title' => 'Digital Logic Design', 'credits' => 3, 'seats' => '0 of 30', 'status' => 'Closed', 'college' => 'engineering', 'term' => 'winter-2027'],
        ['course' => 'ME 2400', 'title' => 'Thermodynamics', 'credits' => 3, 'seats' => '14 of 35', 'status' => 'Open', 'college' => 'engineering', 'term' => 'winter-2027'],
        ['course' => 'CE 2300', 'title' => 'Statics', 'credits' => 3, 'seats' => '6 of 30', 'status' => 'Waitlist', 'college' => 'engineering', 'term' => 'winter-2027'],

        // Liberal Arts, Winter 2027.
        ['course' => 'ENG 1020', 'title' => 'College Writing', 'credits' => 3, 'seats' => '40 of 45', 'status' => 'Open', 'college' => 'liberal-arts', 'term' => 'winter-2027'],
        ['course' => 'ENG 3050', 'title' => 'Technical Communication', 'credits' => 3, 'seats' => '4 of 25', 'status' => 'Waitlist', 'college' => 'liberal-arts', 'term' => 'winter-2027'],
        ['course' => 'HIS 1300', 'title' => 'The American Experience', 'credits' => 3, 'seats' => '22 of 60', 'status' => 'Open', 'college' => 'liberal-arts', 'term' => 'winter-2027'],
        ['course' => 'HIS 2100', 'title' => 'Modern Europe', 'credits' => 3, 'seats' => '15 of 35', 'status' => 'Open', 'college' => 'liberal-arts', 'term' => 'winter-2027'],
        ['course' => 'PSY 1010', 'title' => 'Introduction to Psychology', 'credits' => 3, 'seats' => '55 of 60', 'status' => 'Open', 'college' => 'liberal-arts', 'term' => 'winter-2027'],
        ['course' => 'PSY 3400', 'title' => 'Cognitive Psychology', 'credits' => 3, 'seats' => '0 of 30', 'status' => 'Closed', 'college' => 'liberal-arts', 'term' => 'winter-2027'],
        ['course' => 'PHI 1200', 'title' => 'Ethics', 'credits' => 3, 'seats' => '20 of 35', 'status' => 'Open', 'college' => 'liberal-arts', 'term' => 'winter-2027'],
        ['course' => 'SOC 2000', 'title' => 'Social Problems', 'credits' => 3, 'seats' => '10 of 30', 'status' => 'Open', 'college' => 'liberal-arts', 'term' => 'winter-2027'],
        ['course' => 'ART 1100', 'title' => 'Drawing I', 'credits' => 3, 'seats' => '12 of 18', 'status' => 'Open', 'college' => 'liberal-arts', 'term' => 'winter-2027'],
        ['course' => 'MUS 1200', 'title' => 'Music Theory I', 'credits' => 3, 'seats' => '5 of 20', 'status' => 'Waitlist', 'college' => 'liberal-arts', 'term' => 'winter-2027'],

        // Engineering, Fall 2027.
        ['course' => 'CSC 1100', 'title' => 'Problem Solving and Programming', 'credits' => 3, 'seats' => '0 of 60', 'status' => 'Closed', 'college' => 'engineering', 'term' => 'fall-2027'],
        ['course' => 'CSC 2110', 'title' => 'Computer Science I', 'credits' => 4, 'seats' => '40 of 40', 'status' => 'Closed', 'college' => 'engineering', 'term' => 'fall-2027'],
        ['course' => 'CSC 5100', 'title' => 'Operating Systems', 'credits' => 3, 'seats' => '8 of 25', 'status' => 'Open', 'college' => 'engineering', 'term' => 'fall-2027'],
        ['course' => 'ECE 2100', 'title' => 'Circuits I', 'credits' => 4, 'seats' => '30 of 40', 'status' => 'Open', 'college' => 'engineering', 'term' => 'fall-2027'],
        ['course' => 'ME 2400', 'title' => 'Thermodynamics', 'credits' => 3, 'seats' => '33 of 35', 'status' => 'Open', 'college' => 'engineering', 'term' => 'fall-2027'],
        ['course' => 'CE 3300', 'title' => 'Structural Analysis', 'credits' => 3, 'seats' => '6 of 25', 'status' => 'Waitlist', 'college' => 'engineering', 'term' => 'fall-2027'],

        // Liberal Arts, Fall 2027.
        ['course' => 'ENG 1020', 'title' => 'College Writing', 'credits' => 3, 'seats' => '45 of 45', 'status' => 'Closed', 'college' => 'liberal-arts', 'term' => 'fall-2027'],
        ['course' => 'HIS 1300', 'title' => 'The American Experience', 'credits' => 3, 'seats' => '12 of 60', 'status' => 'Open', 'college' => 'liberal-arts', 'term' => 'fall-2027'],
        ['course' => 'PSY 1010', 'title' => 'Introduction to Psychology', 'credits' => 3, 'seats' => '58 of 60', 'status' => 'Open', 'college' => 'liberal-arts', 'term' => 'fall-2027'],
        ['course' => 'PHI 1200', 'title' => 'Ethics', 'credits' => 3, 'seats' => '5 of 35', 'status' => 'Open', 'college' => 'liberal-arts', 'term' => 'fall-2027'],
        ['course' => 'SOC 3100', 'title' => 'Urban Sociology', 'credits' => 3, 'seats' => '9 of 30', 'status' => 'Open', 'college' => 'liberal-arts', 'term' => 'fall-2027'],
        ['course' => 'ART 2100', 'title' => 'Painting I', 'credits' => 3, 'seats' => '4 of 18', 'status' => 'Waitlist', 'college' => 'liberal-arts', 'term' => 'fall-2027'],
    ];

    /** Slug to label, in the order the sidebar lists them. */
    private const COLLEGES = [
        'engineering' => 'Engineering',
        'liberal-arts' => 'Liberal Arts',
    ];

    /** Slug to label, in the order the sidebar lists them. */
    private const TERMS = [
        'winter-2027' => 'Winter 2027',
        'fall-2027' => 'Fall 2027',
    ];

    private const PER_PAGE = 8;

    public function index(Request $request): View
    {
        // An unrecognised value is not an error, it is treated as "no filter":
        // a bookmarked or hand-edited URL should show something rather than an
        // empty table.
        $college = $request->string('college')->value();
        $college = array_key_exists($college, self::COLLEGES) ? $college : null;

        $term = $request->string('term')->value();
        $term = array_key_exists($term, self::TERMS) ? $term : 'winter-2027';

        $courses = collect(self::COURSES)
            ->where('term', $term)
            ->when($college !== null, fn (Collection $courses) => $courses->where('college', $college))
            ->values();

        $total = $courses->count();
        $perPage = self::PER_PAGE;
        $lastPage = max((int) ceil($total / $perPage), 1);
        $page = max(1, min($request->integer('page', 1), $lastPage));

        $paginator = new LengthAwarePaginator(
            $courses->forPage($page, $perPage)->values(),
            $total,
            $perPage,
            $page,
            ['path' => $request->url(), 'query' => $request->query()]
        );

        $heading = $college !== null ? self::COLLEGES[$college] : 'All colleges';

        Breadcrumbs::push('Catalog', route('catalog.index'))
            ->pushAsHeading($heading)
            ->setTitle('Course Catalog')
            ->setSubheading(self::TERMS[$term].', '.$total.' courses');

        return view('catalog', [
            'courses' => $paginator->items(),
            'total' => $total,
            'paginator' => $paginator,
            'college' => $college,
            'term' => $term,
            'colleges' => self::COLLEGES,
            'terms' => self::TERMS,
        ]);
    }
}
