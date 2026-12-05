// asset/js/analytics-events.js
//
// Analytics events set by each site in the theme setting "Analytics events".
//
// The layout turns that setting into a JSON list (#analytics-events-config),
// and loads this file only when the list has rules and a Google Analytics or
// Tag Manager ID is set. Each rule names an event, a CSS selector, and
// optional extra parameters:
//
//   event_name: CSS selector | param_name=.selector | ...
//
// Clicking a link or button that matches (or anything inside one) sends the
// event with:
//   link_text       The link's text, or its title, image alt or aria-label.
//   link_url        The link's address.
//   file_name       For links to a file: the link's title, or the file's name.
//   file_extension  For links to a file: jpg, pdf, and so on.
// Submitting a form that matches sends the event with one parameter per
// chosen search value (property[n][text] fields from dropdowns, never typed
// text), named after the property's local name, for example state and county.
// Each param_name=.selector adds the text of the nearest element matching
// .selector, looking outward from the clicked link or submitted form.
//
// The first rule that matches wins. Events go to Google Analytics through
// gtag when it is on the page, and otherwise to Tag Manager's dataLayer as
// { event: event_name, ...parameters }.
(function () {
  'use strict';

  var config = document.getElementById('analytics-events-config');
  var rules;
  try {
    rules = JSON.parse(config ? config.textContent : '[]');
  } catch (e) {
    return;
  }
  if (!Array.isArray(rules)) {
    return;
  }

  function validSelector(selector) {
    try {
      document.querySelector(selector);
      return true;
    } catch (e) {
      return false;
    }
  }

  // Drop rules and parameters whose selectors the browser can't read.
  rules = rules.filter(function (rule) {
    if (!rule || typeof rule.event !== 'string' || !validSelector(rule.selector)) {
      return false;
    }
    var params = {};
    Object.keys(rule.params || {}).forEach(function (name) {
      if (validSelector(rule.params[name])) {
        params[name] = rule.params[name];
      }
    });
    rule.params = params;
    return true;
  });
  if (!rules.length) {
    return;
  }

  function send(name, params) {
    try {
      if (typeof window.gtag === 'function') {
        window.gtag('event', name, params);
      } else if (window.dataLayer && typeof window.dataLayer.push === 'function') {
        var data = { event: name };
        Object.keys(params).forEach(function (key) {
          data[key] = params[key];
        });
        window.dataLayer.push(data);
      }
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

  // Text of the nearest element matching selector, looking outward from el.
  function nearestText(el, selector) {
    for (var node = el; node && node.nodeType === 1; node = node.parentElement) {
      var hit = node.matches(selector) ? node : node.querySelector(selector);
      if (hit) {
        return clean(hit.textContent);
      }
    }
    return '';
  }

  function addRuleParams(params, el, rule) {
    Object.keys(rule.params).forEach(function (name) {
      var text = nearestText(el, rule.params[name]);
      if (text) {
        params[name] = text;
      }
    });
    return params;
  }

  var PAGE_EXTENSIONS = ['htm', 'html', 'php', 'asp', 'aspx'];

  function clickParams(el) {
    var link = el.closest('a, button') || el;
    var img = link.querySelector('img');
    var href = link.getAttribute('href') || '';
    var params = {
      link_text: clean(link.textContent) || clean(link.getAttribute('title')) ||
        clean(img && img.getAttribute('alt')) || clean(link.getAttribute('aria-label'))
    };
    if (href) {
      params.link_url = href.slice(0, 200);
      var file = href.split(/[?#]/)[0].match(/\/([^/]+)\.([A-Za-z0-9]{1,5})$/);
      if (file && PAGE_EXTENSIONS.indexOf(file[2].toLowerCase()) === -1) {
        // Omeka puts the uploaded file name in the link's title; the stored name is a hash.
        params.file_name = clean(link.getAttribute('title')) || clean(file[1] + '.' + file[2]);
        params.file_extension = file[2].toLowerCase();
      }
    }
    return params;
  }

  // Chosen search values: property[n][text] fields that are dropdowns, or
  // hidden fields a script filled from dropdowns. Typed text is never sent.
  function formParams(form) {
    var params = {};
    var fields = form.querySelectorAll('[name^="property["][name$="[text]"]');
    Array.prototype.forEach.call(fields, function (field, i) {
      var chosen = field.tagName === 'SELECT' || (field.tagName === 'INPUT' && field.type === 'hidden');
      var value = clean(field.value);
      if (!chosen || !value || field.disabled) {
        return;
      }
      var index = (field.name.match(/^property\[(\d+)\]/) || [])[1];
      var termInput = index !== undefined ? form.querySelector('input[name="property[' + index + '][property]"]') : null;
      params[paramName(termInput && termInput.value, 'value_' + (i + 1))] = value;
    });
    return params;
  }

  // Clicks: listened to early, so a link that leaves the page still counts.
  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!target || !target.closest) {
      return;
    }
    for (var i = 0; i < rules.length; i++) {
      var el = target.closest(rules[i].selector);
      if (el && el.tagName !== 'FORM') {
        send(rules[i].event, addRuleParams(clickParams(el), el, rules[i]));
        return;
      }
    }
  }, true);

  // Forms: listened to after the form's own handlers, because some (like the
  // UnitedSearch dual-property form) copy dropdown values into fields on submit.
  document.addEventListener('submit', function (event) {
    var form = event.target;
    if (!form || !form.matches) {
      return;
    }
    for (var i = 0; i < rules.length; i++) {
      if (form.matches(rules[i].selector)) {
        send(rules[i].event, addRuleParams(formParams(form), form, rules[i]));
        return;
      }
    }
  });
})();
