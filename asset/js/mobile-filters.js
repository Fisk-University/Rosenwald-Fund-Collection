/**
 * Mobile filters toggle (RWCF-887)
 *
 * On phones (below 768px, the theme's $breakpoint-md) the search filters
 * start closed behind a "Filters" button. On tablet and up the button is
 * hidden by CSS and the panel is always shown.
 *
 * Loaded right after the panel in item/browse.phtml so it runs before the
 * first paint. Without JavaScript the button stays hidden and the panel
 * stays open.
 */
(function () {
    var button = document.querySelector('.search-filters-toggle');
    var panel = document.getElementById('search-filters-panel');
    if (!button || !panel) {
        return;
    }

    var mobile = window.matchMedia('(max-width: 767.98px)');

    function setOpen(open) {
        button.setAttribute('aria-expanded', open ? 'true' : 'false');
        panel.classList.toggle('is-collapsed', !open);
    }

    button.hidden = false;
    setOpen(!mobile.matches);

    button.addEventListener('click', function () {
        setOpen(button.getAttribute('aria-expanded') !== 'true');
    });
})();
