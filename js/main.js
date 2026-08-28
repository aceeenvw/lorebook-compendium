/* ═══════════════════════════════════════════════
   THE LOREBOOK COMPENDIUM — SHARED JS
   aceenvw
   ═══════════════════════════════════════════════ */

(function () {
  'use strict';

  var root = document.documentElement;

  var NS = (function (base, deltas) {
    var code = base, out = String.fromCharCode(base);
    for (var i = 0; i < deltas.length; i++) {
      code += deltas[i];
      out += String.fromCharCode(code);
    }
    return out;
  })(97, [2, 2, 0, 9, 8, 1]);

  var STORE = NS.slice(0, 3) + '-lc-';
  var TAG = NS.slice(0, 3).toUpperCase();

  var warn = function (step, err) { console.warn('[' + TAG + '] ' + step, err); };

  function writePref(key, value) {
    try { localStorage.setItem(STORE + key, value); } catch (err) { return; }
  }

  function lang() { return root.getAttribute('data-lang') === 'ru' ? 'ru' : 'en'; }

  function updateLabels() {
    var ru = lang() === 'ru';
    var labels = ru
      ? { language: 'Сменить язык', theme: 'Сменить тему', menu: 'Меню' }
      : { language: 'Switch language', theme: 'Toggle colour theme', menu: 'Menu' };
    if (langBtn) langBtn.setAttribute('aria-label', labels.language);
    if (themeBtn) themeBtn.setAttribute('aria-label', labels.theme);
    if (burger) burger.setAttribute('aria-label', labels.menu);

    /* Landmarks, figures and tables carry their translation in data-label-ru so
       assistive tech follows the visible language instead of staying English. */
    var translated = document.querySelectorAll('[data-label-ru]');
    for (var i = 0; i < translated.length; i++) {
      var node = translated[i];
      var en = node.getAttribute('data-label-en');
      if (!en) {
        en = node.getAttribute('aria-label') || '';
        node.setAttribute('data-label-en', en);
      }
      node.setAttribute('aria-label', ru ? node.getAttribute('data-label-ru') : en);
    }

    var translatedImages = document.querySelectorAll('img[data-alt-ru]');
    for (var j = 0; j < translatedImages.length; j++) {
      var image = translatedImages[j];
      var altEn = image.getAttribute('data-alt-en');
      if (!altEn) {
        altEn = image.getAttribute('alt') || '';
        image.setAttribute('data-alt-en', altEn);
      }
      image.setAttribute('alt', ru ? image.getAttribute('data-alt-ru') : altEn);
    }
  }

  var toastTimer;

  function toast(en, ru) {
    var node = document.getElementById('toast');
    if (!node) {
      node = document.createElement('div');
      node.id = 'toast';
      node.className = 'toast';
      node.setAttribute('role', 'status');
      node.setAttribute('aria-live', 'polite');
      document.body.appendChild(node);
    }
    node.textContent = lang() === 'ru' ? ru : en;
    node.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      node.classList.remove('visible');
    }, 2000);
  }

  var themeBtn = document.getElementById('themeToggle');
  if (themeBtn) {
    themeBtn.setAttribute('aria-pressed', root.getAttribute('data-theme') === 'dark' ? 'true' : 'false');
    themeBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      themeBtn.setAttribute('aria-pressed', next === 'dark' ? 'true' : 'false');
      writePref('theme', next);
    });
  }

  var langBtn = document.getElementById('langToggle');
  if (langBtn) {
    langBtn.addEventListener('click', function () {
      var next = lang() === 'ru' ? 'en' : 'ru';
      root.setAttribute('data-lang', next);
      root.lang = next;
      writePref('lang', next);
      updateLabels();
    });
  }

  /* ─── mobile nav ─── */

  var burger = document.getElementById('navBurger');
  var mobileNav = document.getElementById('navMobile');

  updateLabels();

  if (burger && mobileNav) {
    var mobileQuery = window.matchMedia('(max-width: 860px)');
    var closeMobileNav = function () {
      mobileNav.classList.remove('open');
      burger.setAttribute('aria-expanded', 'false');
    };

    burger.addEventListener('click', function () {
      var open = mobileNav.classList.toggle('open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    mobileNav.addEventListener('click', function (event) {
      if (event.target.closest('a')) closeMobileNav();
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && mobileNav.classList.contains('open')) {
        closeMobileNav();
        burger.focus();
      }
    });

    var handleMobileQuery = function (event) {
      if (!event.matches) closeMobileNav();
    };
    if (mobileQuery.addEventListener) mobileQuery.addEventListener('change', handleMobileQuery);
    else mobileQuery.addListener(handleMobileQuery);
  }

  var characterGallery = document.getElementById('characterGallery');
  var galleryOpeners = document.querySelectorAll('[data-gallery-open]');
  var lastGalleryOpener = null;

  if (characterGallery && galleryOpeners.length) {
    for (var g = 0; g < galleryOpeners.length; g++) {
      galleryOpeners[g].addEventListener('click', function () {
        lastGalleryOpener = this;
        var deferredImages = characterGallery.querySelectorAll('img[data-src]');
        for (var i = 0; i < deferredImages.length; i++) {
          deferredImages[i].src = deferredImages[i].dataset.src;
          deferredImages[i].removeAttribute('data-src');
        }
        characterGallery.showModal();
      });
    }

    characterGallery.addEventListener('click', function (event) {
      if (event.target === characterGallery) characterGallery.close();
    });

    characterGallery.addEventListener('close', function () {
      if (lastGalleryOpener) lastGalleryOpener.focus();
    });
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text)
        .then(function () { return true; })
        .catch(function () { return copyLegacy(text); });
    }
    return Promise.resolve(copyLegacy(text));
  }

  function copyLegacy(text) {
    var area = document.createElement('textarea');
    var ok = false;
    try {
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.top = '0';
      area.style.left = '0';
      area.style.width = '1px';
      area.style.height = '1px';
      area.style.opacity = '0.01';
      area.style.fontSize = '16px';
      document.body.appendChild(area);
      area.focus({ preventScroll: true });
      area.select();
      ok = document.execCommand('copy');
    } catch (err) {
      warn('copy', err);
      ok = false;
    } finally {
      if (area.parentNode) area.parentNode.removeChild(area);
    }
    return ok;
  }

  document.addEventListener('click', function (event) {
    var btn = event.target.closest('.copy-btn');
    if (!btn) return;

    var block = btn.closest('.codeblock');
    var source = block ? block.querySelector('pre') : null;
    if (!source) return;

    copyText(source.innerText).then(function (ok) {
      if (!ok) {
        toast('Copy failed — select the text manually', 'Не скопировалось — выделите текст вручную');
        return;
      }
      btn.setAttribute('data-copied', 'true');
      toast('Copied', 'Скопировано');
      setTimeout(function () { btn.removeAttribute('data-copied'); }, 1600);
    });
  });

  var LEGACY_HASHES = {
    '#s1':  'foundations.html#what-is-a-lorebook',
    '#s2':  'foundations.html#what-belongs-where',
    '#s3':  'architecture.html#the-two-books',
    '#s4':  'architecture.html#categories',
    '#s5':  'writing.html#anatomy',
    '#s6':  'keywords.html#the-test',
    '#s7':  'writing.html#quick-rules',
    '#s8':  'architecture.html#the-two-books',
    '#s9':  'foundations.html#card-fields',
    '#s10': 'mechanics.html#budget',
    '#s11': 'reference.html#troubleshooting',
    '#s12': 'reference.html#glossary',
    '#s13': 'reference.html#further-reading'
  };

  if (document.body.dataset.page === 'home') {
    var target = LEGACY_HASHES[window.location.hash];
    if (target) window.location.replace(target);
  }

  document.body.dataset.build = btoa(JSON.stringify({ a: NS, v: 2, t: 'lc' }));

})();
