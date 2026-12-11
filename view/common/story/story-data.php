<?php
/**
 * Shared lookups for the "Story" and "Stories list" page templates (RWCF-754, RWCF-761).
 *
 * Story order comes from the site navigation: the pages listed under the page that uses
 * the "Stories list" template are the stories, in menu order. Reordering the menu
 * renumbers the stories and changes each "Next" link; no code change is needed.
 *
 * Each story's lead-in and byline are entered once, in the story page's "Page metadata"
 * block (BlockPlus): Summary is the lead-in, Credits is the byline. The lead image is the
 * first item in the story's "Story: lead image" media block, so it is chosen once and
 * reused on the Stories list.
 */

if (!function_exists('rwcfStoriesIndex')) {
    /**
     * The stories list page and its stories, in menu order.
     *
     * @return array{index: ?\Omeka\Api\Representation\SitePageRepresentation, stories: \Omeka\Api\Representation\SitePageRepresentation[]}
     */
    function rwcfStoriesIndex($view, $site): array
    {
        $result = ['index' => null, 'stories' => []];
        $pageIds = [];
        $find = function (array $links) use (&$find, &$pageIds, $view, &$result) {
            foreach ($links as $link) {
                if (($link['type'] ?? '') === 'page' && !empty($link['data']['id'])) {
                    $page = rwcfReadPage($view, (int) $link['data']['id']);
                    if ($page && $page->layoutDataValue('template_name') === 'stories') {
                        $result['index'] = $page;
                        foreach ($link['links'] ?? [] as $child) {
                            if (($child['type'] ?? '') === 'page' && !empty($child['data']['id'])) {
                                $pageIds[] = (int) $child['data']['id'];
                            }
                        }
                        return true;
                    }
                }
                if (!empty($link['links']) && $find($link['links'])) {
                    return true;
                }
            }
            return false;
        };
        $find($site->navigation());
        foreach ($pageIds as $id) {
            $page = rwcfReadPage($view, $id);
            if ($page && $page->isPublic() !== false) {
                $result['stories'][] = $page;
            }
        }
        return $result;
    }

    /** A site page by ID, or null if it is gone or hidden from this visitor. */
    function rwcfReadPage($view, int $id)
    {
        try {
            return $view->api()->read('site_pages', $id)->getContent();
        } catch (\Exception $e) {
            return null;
        }
    }

    /** One value from a page's "Page metadata" block (summary, credits), or ''. */
    function rwcfStoryMeta($page, string $key): string
    {
        foreach ($page->blocks() as $block) {
            if ($block->layout() === 'pageMetadata') {
                return trim((string) $block->dataValue($key, ''));
            }
        }
        return '';
    }

    /** The story's lead image: the first media of its "Story: lead image" block, or null. */
    function rwcfStoryLeadMedia($page)
    {
        foreach ($page->blocks() as $block) {
            if ($block->layout() === 'media' && $block->layoutDataValue('template_name') === 'story-lead-image') {
                foreach ($block->attachments() as $attachment) {
                    $item = $attachment->item();
                    if ($item) {
                        return $attachment->media() ?: $item->primaryMedia();
                    }
                }
            }
        }
        return null;
    }
}
