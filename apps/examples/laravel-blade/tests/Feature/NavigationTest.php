<?php

declare(strict_types=1);

namespace Tests\Feature;

use Tests\TestCase;

/**
 * The bar, the drawer and the breadcrumb trail on the internal template.
 *
 * The defect this guards against: a link that changes the URL and leaves
 * aria-current pointing at wherever it pointed before, which announces one
 * page as current while the address bar says another.
 */
final class NavigationTest extends TestCase
{
    /**
     * Every `.wsu-sidebar__link`, keyed by its visible label, with its href
     * and whether it carries aria-current="page".
     *
     * @return array<string, array{href: string, current: bool}>
     */
    private function sidebarLinks(string $html): array
    {
        preg_match_all(
            '/<a class="wsu-sidebar__link"\s+href="([^"]*)"\s*(aria-current="page")?\s*>(.*?)<\/a>/s',
            $html,
            $matches,
            PREG_SET_ORDER
        );

        $links = [];

        foreach ($matches as $match) {
            $label = trim(strip_tags($match[3]));
            $links[$label] = ['href' => $match[1], 'current' => $match[2] !== ''];
        }

        return $links;
    }

    /* --------------------------------------------------------- dead links */

    public function test_no_bar_or_drawer_link_points_at_a_hash_fragment(): void
    {
        $html = $this->get('/')->assertOk()->getContent();

        preg_match_all(
            '/class="wsu-(?:app-bar__item|sidebar__link)"\s+href="([^"]*)"/s',
            $html,
            $matches
        );

        $this->assertNotSame([], $matches[1], 'No nav or sidebar links were found to check.');

        foreach ($matches[1] as $href) {
            $this->assertStringNotContainsString(
                '/#',
                $href,
                "A link to {$href} points at a fragment this page has no id for."
            );
        }
    }

    public function test_advising_schedule_progress_and_transcripts_resolve_to_a_real_destination(): void
    {
        $links = $this->sidebarLinks($this->get('/')->assertOk()->getContent());

        foreach (['My schedule', 'Degree progress', 'Transcripts'] as $label) {
            $this->assertArrayHasKey($label, $links, "\"{$label}\" was not found in the drawer.");
            $this->assertStringStartsWith(
                'https://',
                $links[$label]['href'],
                "\"{$label}\" should resolve to a real address, not a fragment on this page."
            );
        }
    }

    public function test_links_that_leave_the_application_are_never_marked_current(): void
    {
        $links = $this->sidebarLinks($this->get('/')->assertOk()->getContent());

        foreach (['Advising', 'My schedule', 'Degree progress', 'Transcripts'] as $label) {
            $this->assertFalse(
                $links[$label]['current'],
                "\"{$label}\" is marked current, but it leaves this application; it can never be the page being viewed."
            );
        }

        // Meanwhile the page actually being viewed is the one that says so.
        $this->assertTrue($links['Select courses']['current']);
    }

    /* --------------------------------------------------------- breadcrumb */

    public function test_no_two_breadcrumb_links_share_a_url(): void
    {
        $html = $this->get('/')->assertOk()->getContent();

        preg_match_all('/<a class="wsu-breadcrumbs__link" href="([^"]+)"/', $html, $matches);

        $this->assertSame(
            array_values(array_unique($matches[1])),
            $matches[1],
            'Two breadcrumb links point at the same URL: '.implode(', ', $matches[1])
        );
    }
}
