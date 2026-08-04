<?php

declare(strict_types=1);

namespace Tests\Feature;

use Tests\TestCase;

/**
 * The catalog's pager and its sidebar filters, against real requests.
 *
 * The defect this guards against: the page changed the URL and reloaded on
 * every click, which reads as working, while the controller ignored the
 * request and always rendered page one of every course unfiltered. Nothing
 * here should pass by asserting the page merely responds; every assertion
 * compares two different requests and requires the response to differ.
 */
final class CourseCatalogTest extends TestCase
{
    /** @return list<string> */
    private function rows(string $html): array
    {
        preg_match_all('/<th scope="row">([^<]+)<\/th>/', $html, $matches);

        return $matches[1];
    }

    /**
     * The "College" group in the sidebar, on its own.
     *
     * The drawer also carries a copy of the bar's own nav (Term, Catalog,
     * Advising), which repeats href="/catalog" on its own "Catalog" link for
     * an unrelated reason: that one tracks the route, not the college filter.
     * Scoping to the labelled group is what tells the two apart.
     */
    private function collegeFilterGroup(string $html): string
    {
        preg_match('/aria-labelledby="nav-college"(.*?)<\/ul>/s', $html, $matches);

        return $matches[1] ?? '';
    }

    /* ----------------------------------------------------------- paging */

    public function test_paging_changes_which_rows_render(): void
    {
        $pageOne = $this->rows($this->get('/catalog')->assertOk()->getContent());
        $pageTwo = $this->rows($this->get('/catalog?page=2')->assertOk()->getContent());
        $pageThree = $this->rows($this->get('/catalog?page=3')->assertOk()->getContent());

        $this->assertNotSame([], $pageOne);
        $this->assertNotSame([], $pageTwo);
        $this->assertNotSame([], $pageThree);

        $this->assertNotSame($pageOne, $pageTwo, 'Page 2 rendered the same rows as page 1.');
        $this->assertNotSame($pageTwo, $pageThree, 'Page 3 rendered the same rows as page 2.');
        $this->assertNotSame($pageOne, $pageThree, 'Page 3 rendered the same rows as page 1.');
    }

    public function test_the_pager_marks_the_page_the_request_asked_for_not_page_one(): void
    {
        preg_match(
            '/<a class="wsu-pagination__link"[^>]*aria-current="page"[^>]*aria-label="([^"]+)"/s',
            $this->get('/catalog')->assertOk()->getContent(),
            $onPageOne
        );
        preg_match(
            '/<a class="wsu-pagination__link"[^>]*aria-current="page"[^>]*aria-label="([^"]+)"/s',
            $this->get('/catalog?page=2')->assertOk()->getContent(),
            $onPageTwo
        );

        $this->assertSame('Page 1', $onPageOne[1] ?? null);
        $this->assertSame('Page 2', $onPageTwo[1] ?? null, 'aria-current still points at page 1 while viewing ?page=2.');
    }

    public function test_a_page_number_past_the_last_page_clamps_instead_of_rendering_nothing(): void
    {
        $html = $this->get('/catalog?college=engineering&page=99')->assertOk()->getContent();

        $this->assertNotSame([], $this->rows($html));
    }

    /* ---------------------------------------------------------- filtering */

    public function test_the_college_filter_changes_which_rows_render(): void
    {
        // Page 1 of "all colleges" happens to be entirely Engineering rows,
        // because that is how the fixture is ordered, so it is compared here
        // against Liberal Arts rather than against Engineering: the
        // meaningful, ordering-proof claims are that the two filters produce
        // different rows from one another, and that neither leaks the other
        // college's courses.
        $all = $this->rows($this->get('/catalog')->assertOk()->getContent());
        $engineering = $this->rows($this->get('/catalog?college=engineering')->assertOk()->getContent());
        $liberalArts = $this->rows($this->get('/catalog?college=liberal-arts')->assertOk()->getContent());

        $this->assertNotSame($all, $liberalArts);
        $this->assertNotSame($engineering, $liberalArts);

        // Liberal Arts courses never show up under the Engineering filter
        // and vice versa.
        $this->assertNotContains('ENG 1020', $engineering);
        $this->assertContains('ENG 1020', $liberalArts);
        $this->assertNotContains('CSC 1100', $liberalArts);
        $this->assertContains('CSC 1100', $engineering);
    }

    public function test_the_term_filter_changes_which_rows_render(): void
    {
        $winter = $this->rows($this->get('/catalog')->assertOk()->getContent());
        $fall = $this->rows($this->get('/catalog?term=fall-2027')->assertOk()->getContent());

        $this->assertNotSame($winter, $fall);
    }

    public function test_an_unrecognised_college_is_treated_as_no_filter_rather_than_an_empty_table(): void
    {
        $all = $this->get('/catalog')->assertOk()->getContent();
        $bogus = $this->get('/catalog?college=underwater-basket-weaving')->assertOk()->getContent();

        $this->assertSame($this->rows($all), $this->rows($bogus));
    }

    /* -------------------------------------------------- aria-current */

    public function test_the_sidebar_college_filter_current_tracks_the_request(): void
    {
        $all = $this->collegeFilterGroup($this->get('/catalog')->assertOk()->getContent());
        $engineering = $this->collegeFilterGroup($this->get('/catalog?college=engineering')->assertOk()->getContent());

        $this->assertMatchesRegularExpression(
            '/href="\/catalog"\s*aria-current="page"/',
            $all,
            '"All colleges" should be current when no college is selected.'
        );
        $this->assertDoesNotMatchRegularExpression(
            '/href="\/catalog"\s*aria-current="page"/',
            $engineering,
            '"All colleges" is still marked current while a college is selected.'
        );
        $this->assertMatchesRegularExpression(
            '/href="\/catalog\?college=engineering"\s*aria-current="page"/',
            $engineering,
            '"Engineering" should be current once it is selected.'
        );
    }

    /* --------------------------------------------------------- the count */

    public function test_the_status_line_reports_the_filtered_total_not_a_constant(): void
    {
        $all = $this->get('/catalog')->assertOk()->getContent();
        $engineering = $this->get('/catalog?college=engineering')->assertOk()->getContent();

        preg_match('/Showing (\d+) of (\d+) courses/', $all, $allCount);
        preg_match('/Showing (\d+) of (\d+) courses/', $engineering, $engineeringCount);

        $this->assertNotSame([], $allCount);
        $this->assertNotSame([], $engineeringCount);
        $this->assertNotSame($allCount[2], $engineeringCount[2], 'The total shown did not change when the filter did.');
        $this->assertSame((string) count($this->rows($engineering)), $engineeringCount[1], 'The shown count does not match the rows actually rendered.');
    }

    /* ------------------------------------------------------------ heading */

    public function test_the_heading_describes_the_selected_college(): void
    {
        $all = $this->get('/catalog')->assertOk()->getContent();
        $engineering = $this->get('/catalog?college=engineering')->assertOk()->getContent();

        $this->assertMatchesRegularExpression('/<h1[^>]*>All colleges/', $all);
        $this->assertMatchesRegularExpression('/<h1[^>]*>Engineering/', $engineering);
    }
}
