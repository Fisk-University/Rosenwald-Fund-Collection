// asset/js/analytics-events.js
//
// Google Analytics 4 events for the things GA does not count on its own.
// The layout loads this file only when the theme setting "Google Analytics
// measurement ID" holds an ID, so a site without Analytics sends nothing.
// No names, emails or typed search text are sent: only which link or
// filter was used.
//
// Events:
//   property_search  A two-dropdown property search form was submitted
//                    (the theme's location form or the UnitedSearch
//                    module's). One parameter per chosen value, named after
//                    the property's local name (rfc:state -> state,
//                    rfc:county -> county); value_1 / value_2 if none.
//   image_download   A link to an original image file was clicked
//                    (file_name, file_extension). PDFs and documents are
//                    already counted by GA's own file_download event.
//   map_link_click   The link in a map popup was clicked (place_name,
//                    link_text).
//   browse_all_click The "browse all" link of a Browse preview block was
//                    clicked (link_text, link_url).
//   Any other name   Any link or button with data-ga-event="name", for
//                    example a newsletter link added in a page's HTML:
//                    <a href="..." data-ga-event="newsletter_signup">.
//                    Sends link_text and link_url, plus any extra
//                    data-ga-param-* attributes as parameters.
(function () {
  'use strict';

  if (typeof window.gtag !== 'function') {
    return;
  }

  var IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'tif', 'tiff', 'webp', 'jp2', 'bmp'];

  function send(name, params) {
    try {
      window.gtag('event', name, params || {});
    } catch (e) {
      // Analytics must never break the page.
    }
  }

  function clean(text, max) {
    return (text || '').replace(/\s+/g, ' ').trim().slice(0, max || 100);
  }

  // GA parameter names: letters, digits and underscores, starting with a letter, 40 characters at most.
  function paramName(term, fallback) {
    var local = String(term || '').split(':').pop().toLowerCase().replace(/[^a-z0-9_]/g, '_');
    if (!/^[a-z]/.test(local)) {
      return fallback;
    }
    return local.slice(0, 40);
  }

  // Two-dropdown property search: the theme's own form and the UnitedSearch
  // module's. Each chosen value is in a property[n][text] field, paired with
  // the hidden property[n][property] input that says which property it
  // searches. Listened to after the form's own handlers, because the
  // UnitedSearch form copies the dropdown values into those fields on submit.
  var PROPERTY_SEARCH_FORMS = ['location-search-form', 'dual-property-search-form'];
  document.addEventListener('submit', function (event) {
    var form = event.target;
    if (!form || PROPERTY_SEARCH_FORMS.indexOf(form.id) === -1) {
      return;
    }
    var params = {};
    var fields = form.querySelectorAll('[name^="property["][name$="[text]"]');
    Array.prototype.forEach.call(fields, function (field, i) {
      var value = clean(field.value);
      if (!value || field.disabled) {
        return;
      }
      var index = (field.name.match(/^property\[(\d+)\]/) || [])[1];
      var termInput = index !== undefined ? form.querySelector('input[name="property[' + index + '][property]"]') : null;
      params[paramName(termInput && termInput.value, 'value_' + (i + 1))] = value;
    });
    if (Object.keys(params).length) {
      send('property_search', params);
    }
  });

  document.addEventListener('click', function (event) {
    var link = event.target && event.target.closest ? event.target.closest('a, button') : null;
    if (!link) {
      return;
    }
    var href = link.getAttribute('href') || '';

    // Anything marked by hand in page HTML.
    var custom = link.getAttribute('data-ga-event');
    if (custom && /^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(custom)) {
      var params = { link_text: clean(link.textContent), link_url: href.slice(0, 200) };
      Array.prototype.forEach.call(link.attributes, function (attr) {
        if (attr.name.indexOf('data-ga-param-') === 0) {
          params[paramName(attr.name.slice(14), 'param')] = clean(attr.value);
        }
      });
      send(custom, params);
      return;
    }

    // Original image files. Omeka stores originals under /original/,
    // whether on the server (/files/original/) or in S3.
    var path = href.split(/[?#]/)[0];
    if (/\/original\/[^/]+$/.test(path)) {
      var ext = (path.split('.').pop() || '').toLowerCase();
      if (IMAGE_EXTENSIONS.indexOf(ext) !== -1) {
        // Omeka puts the uploaded file name in the link's title; the stored name is a hash.
        var img = link.querySelector('img');
        send('image_download', {
          file_name: clean(link.getAttribute('title')) || clean(link.textContent) ||
            clean(img && img.getAttribute('alt')) || path.split('/').pop(),
          file_extension: ext
        });
      }
      return;
    }

    // Map popup link (built by map-popup.js).
    if (link.classList.contains('view-school-link')) {
      var popup = link.closest('.school-popup-info');
      var place = popup ? popup.querySelector('.school-name') : null;
      send('map_link_click', {
        place_name: clean(place && place.textContent),
        link_text: clean(link.textContent)
      });
      return;
    }

    // "Browse all" link of Omeka's Browse preview page block.
    if (link.parentElement && link.parentElement.classList.contains('preview-block') && link.closest('.block-browsePreview')) {
      send('browse_all_click', {
        link_text: clean(link.textContent),
        link_url: href.slice(0, 200)
      });
    }
  }, true);
})();
