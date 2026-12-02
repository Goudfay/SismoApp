/*
 * SismoApp — French / English interface.
 * The app is written in French; in English mode every visible text node and
 * attribute (title, placeholder, aria-label, alt, optgroup label) is translated
 * with the phrase dictionary in i18n-en.js. Longest phrases match first, whole
 * words only. Originals are kept so switching back to French is exact.
 * Dynamic content is handled by a MutationObserver; canvas charts and the
 * printable note call I18N.t() / I18N.html() directly.
 */
(function (root) {
  'use strict';

  var ATTRS = ['title', 'placeholder', 'aria-label', 'alt', 'label'];
  var lang = 'fr';
  var re = null, map = null;
  var observer = null, busy = false;

  function build() {
    var dict = root.SISMO_I18N_EN || {};
    var keys = Object.keys(dict).filter(function (k) { return k.length; });
    keys.sort(function (a, b) { return b.length - a.length; });
    map = dict;
    var isWord = /[\p{L}\p{N}]/u;
    var parts = keys.map(function (k) {
      var e = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      // whole words only: a phrase that starts / ends with a letter or digit
      // must not be glued to another letter or digit
      if (isWord.test(k.charAt(0))) e = '(?<![\\p{L}\\p{N}])' + e;
      if (isWord.test(k.charAt(k.length - 1))) e = e + '(?![\\p{L}\\p{N}])';
      return e;
    });
    re = parts.length ? new RegExp(parts.join('|'), 'gu') : null;
  }

  /** Translate one plain string (no-op in French). */
  function t(s) {
    if (lang !== 'en' || s == null || s === '') return s;
    if (!re) build();
    if (!re) return s;
    return String(s)
      .replace(re, function (m) { return map[m] != null ? map[m] : m; })
      // French decimals left in fixed text (0,8 V ; 2,5η ; 0,0077) → 0.8 ; 3-digit groups are
      // left alone because "2,040" is already an English thousands separator
      .replace(/(\d),(\d{1,2}|\d{4,})(?!\d)/g, '$1.$2');
  }

  /** Translate the text parts of an HTML string (tags and attributes values untouched, except title/alt). */
  function html(h) {
    if (lang !== 'en' || !h) return h;
    return String(h).replace(/(<style[\s\S]*?<\/style>)|(<[^>]+>)|([^<]+)/g, function (m, style, tag, text) {
      if (style) return style;
      if (tag) return tag.replace(/\b(title|alt)="([^"]*)"/g, function (a, n, v) { return n + '="' + t(v) + '"'; });
      // the report escapes text (&#39; &amp; …): decode, translate, re-encode
      var plain = text.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
      return t(plain).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    });
  }

  var SKIP = 'script,style,textarea,.notranslate';

  function doText(n) {
    var p = n.parentElement;
    if (!p || p.closest(SKIP)) return;
    var v = n.nodeValue;
    if (lang === 'en') {
      if (n.__en !== undefined && v === n.__en) return; // already ours
      n.__fr = v;
      var e = t(v);
      n.__en = e;
      if (e !== v) n.nodeValue = e;
    } else if (n.__fr !== undefined) {
      if (v === n.__en && v !== n.__fr) n.nodeValue = n.__fr;
      delete n.__fr; delete n.__en;
    }
  }

  function doAttrs(el) {
    if (el.closest && el.closest(SKIP)) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i];
      if (!el.hasAttribute || !el.hasAttribute(a)) continue;
      if (a === 'label' && el.tagName !== 'OPTGROUP') continue;
      var key = 'data-fr-' + a, v = el.getAttribute(a);
      if (lang === 'en') {
        var mine = el.getAttribute('data-en-' + a);
        if (mine !== null && mine === v) continue;
        el.setAttribute(key, v);
        var e = t(v);
        el.setAttribute('data-en-' + a, e);
        if (e !== v) el.setAttribute(a, e);
      } else if (el.hasAttribute(key)) {
        if (v === el.getAttribute('data-en-' + a)) el.setAttribute(a, el.getAttribute(key));
        el.removeAttribute(key); el.removeAttribute('data-en-' + a);
      }
    }
  }

  function walk(rootEl) {
    if (!rootEl) return;
    if (rootEl.nodeType === 3) { doText(rootEl); return; }
    if (rootEl.nodeType !== 1) return;
    doAttrs(rootEl);
    var tw = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    var n;
    while ((n = tw.nextNode())) {
      if (n.nodeType === 3) doText(n); else doAttrs(n);
    }
  }

  function observe() {
    if (observer) return;
    observer = new MutationObserver(function (muts) {
      if (busy) return;
      busy = true;
      try {
        muts.forEach(function (m) {
          if (m.type === 'characterData') doText(m.target);
          else if (m.type === 'attributes') doAttrs(m.target);
          else m.addedNodes.forEach(function (n) { walk(n); });
        });
      } finally { busy = false; }
    });
    observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  function setLang(l) {
    lang = l === 'en' ? 'en' : 'fr';
    document.documentElement.lang = lang;
    busy = true;
    try { walk(document.body); } finally { busy = false; }
    document.title = lang === 'en' ? 'SismoApp — seismic design (RPA / EC8)' : 'SismoApp — RPA 99 v2003';
    observe();
  }

  root.I18N = {
    t: t,
    html: html,
    set: setLang,
    get lang() { return lang; },
    locale: function () { return lang === 'en' ? 'en-GB' : 'fr-FR'; }
  };
})(window);
