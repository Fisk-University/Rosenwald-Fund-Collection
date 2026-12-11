/**
 * Gives each slideshow block its own name for screen readers (RWCF-771).
 *
 * The ItemCarouselBlock module uses the Slick library, which names every
 * slideshow "carousel". With two on a page, screen reader users can't tell
 * them apart. This names each one after the section heading just before it,
 * for example "Rosenwald Schools slideshow". With no heading it uses
 * "Slideshow 1", "Slideshow 2". Nothing visible changes.
 *
 * Slick sets its name when it starts, and again if it restarts (for example
 * at a screen-size breakpoint), so this watches for that and puts the name back.
 */
(function () {
  'use strict';

  function headingBefore(el) {
    var headings = document.querySelectorAll('main h1, main h2, main h3');
    var found = null;
    for (var i = 0; i < headings.length; i++) {
      if (headings[i].compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) {
        found = headings[i];
      }
    }
    return found;
  }

  // "COLLECTION HIGHLIGHTS" reads better as "Collection Highlights".
  function tidy(text) {
    text = text.replace(/\s+/g, ' ').trim();
    if (text && text === text.toUpperCase()) {
      text = text.toLowerCase().replace(/(^|\s)\S/g, function (c) { return c.toUpperCase(); });
    }
    return text;
  }

  function nameSlideshows() {
    var blocks = document.querySelectorAll('.carousel-block');
    var used = {};
    for (var i = 0; i < blocks.length; i++) {
      var region = blocks[i].querySelector('.slick-initialized[role="region"]');
      if (!region) continue;
      var own = blocks[i].querySelector('h2');
      var heading = own || headingBefore(blocks[i]);
      var name = heading ? tidy(heading.textContent) + ' slideshow' : 'Slideshow ' + (i + 1);
      if (used[name]) name += ' ' + (i + 1);
      used[name] = true;
      region.setAttribute('data-slideshow-name', name);
      if (region.getAttribute('aria-label') !== name) region.setAttribute('aria-label', name);
    }
  }

  function start() {
    nameSlideshows();
    if (!window.MutationObserver) return;
    var blocks = document.querySelectorAll('.carousel-block');
    var observer = new MutationObserver(function (changes) {
      for (var i = 0; i < changes.length; i++) {
        var t = changes[i].target;
        var name = t.getAttribute && t.getAttribute('data-slideshow-name');
        // A class change matters only on the slideshow itself (Slick restarting), not on its slides.
        var restarted = changes[i].attributeName === 'class' && t.parentElement && t.parentElement.classList.contains('carousel-block');
        if (restarted || (name && t.getAttribute('aria-label') !== name)) {
          nameSlideshows();
          return;
        }
      }
    });
    for (var j = 0; j < blocks.length; j++) {
      observer.observe(blocks[j], { attributes: true, subtree: true, attributeFilter: ['aria-label', 'class'] });
    }
  }

  // Slick starts in a jQuery ready handler, so run after the page has loaded.
  if (document.readyState === 'complete') {
    start();
  } else {
    window.addEventListener('load', start);
  }
})();
