(() => {
  'use strict';
  const root = document.documentElement;
  const prefix = 'ace-lc-';
  const dark = matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = dark ? 'dark' : 'light';
  try {
    const theme = localStorage.getItem(prefix + 'theme');
    if (theme === 'dark' || theme === 'light') root.dataset.theme = theme;
    if (localStorage.getItem(prefix + 'lang') === 'ru') root.lang = 'ru';
  } catch {}

  function save(key, value) {
    try { localStorage.setItem(prefix + key, value); } catch {}
  }

  const byId = id => document.getElementById(id);
  const t = (en, ru) => root.lang === 'ru' ? ru : en;
  const name = section => section.querySelector(`:scope > :is(h2,h3) > [lang="${root.lang}"]`).textContent;

  function element(tag, text) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    return node;
  }

  function link(section, text = name(section)) {
    const anchor = element('a', text);
    anchor.href = '#' + section.id;
    return anchor;
  }

  function icon(id) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const use = document.createElementNS(svg.namespaceURI, 'use');
    svg.setAttribute('aria-hidden', 'true');
    use.setAttribute('href', '#' + id);
    svg.append(use);
    return svg;
  }

  function label(control, text) {
    control.setAttribute('aria-label', text);
    control.title = text;
  }

  document.addEventListener('DOMContentLoaded', () => {
    const books = [...document.querySelectorAll('article')];
    const sections = [...document.querySelectorAll('article section')];
    const destinations = new Map([...books, ...sections].map(node => [node.id, node]));
    const home = byId('home');
    const reader = document.querySelector('.reader');
    const chapters = byId('chapters');
    const topics = byId('topics');
    const pager = byId('pager');
    const menu = byId('menu');
    const language = byId('language');
    const theme = byId('theme');
    const query = byId('query');
    const list = byId('list');
    const status = byId('status');
    const previews = document.querySelectorAll('figure img');
    const tools = byId('tools');
    let toolsScript;
    let toolsLanguage;
    const lightbox = byId('lightbox');
    const viewport = lightbox.querySelector('.shot-view');
    const zoom = byId('shot-zoom');
    const close = byId('shot-close');
    const photo = new Image();
    photo.decoding = 'async';
    viewport.append(photo);

    function toggleZoom(event) {
      const enlarge = zoom.getAttribute('aria-pressed') !== 'true';
      if (!photo.width || !photo.height) return;
      const x = (event.target === photo ? event.offsetX : viewport.scrollLeft + viewport.clientWidth / 2) / photo.width;
      const y = (event.target === photo ? event.offsetY : viewport.scrollTop + viewport.clientHeight / 2) / photo.height;
      zoom.setAttribute('aria-pressed', String(enlarge));
      viewport.scrollTo(x * photo.width - viewport.clientWidth / 2, y * photo.height - viewport.clientHeight / 2);
    }

    zoom.addEventListener('click', toggleZoom);
    photo.addEventListener('click', toggleZoom);
    close.addEventListener('click', () => lightbox.close());
    lightbox.addEventListener('click', event => {
      if (event.target === lightbox) lightbox.close();
    });
    const title = document.title;
    const indexes = new Map();
    const cards = new Map();
    let activeChapter;
    const plurals = new Intl.PluralRules('ru');
    const normalize = text => text.toLowerCase().replaceAll('ё', 'е').replaceAll('’', "'").replace(/\s+/g, ' ').trim();

    function searchIndex() {
      if (!indexes.has(root.lang)) {
        const skip = `[lang="${t('ru','en')}"], button, figure a, .results, .issues, #forms, [role="status"]`;
        const index = sections.map(section => {
          const parts = [name(section.parentElement)];
          const walker = document.createTreeWalker(section, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
            acceptNode(node) {
              if (node.nodeType === Node.TEXT_NODE) return NodeFilter.FILTER_ACCEPT;
              return node.matches(skip) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP;
            }
          });
          while (walker.nextNode()) parts.push(walker.currentNode.data);
          return { section, text: normalize(parts.join(' ')) };
        });
        indexes.set(root.lang, index);
      }
      return indexes.get(root.lang);
    }

    function directory() {
      const words = normalize(query.value).split(' ').filter(Boolean);
      const results = words.length ? searchIndex().filter(row => words.every(word => row.text.includes(word))).map(row => row.section) : books;
      const countText = words.length ? t('Results: ', 'Результатов: ') + results.length : '';
      if (status.textContent !== countText) status.textContent = countText;
      if (results.length === list.childElementCount && results.every((result, i) => cards.get(result) === list.children[i])) return;
      list.replaceChildren(...results.map(result => {
        if (cards.has(result)) return cards.get(result);
        const book = result.closest('article');
        const item = element('li');
        const entry = link(result, '');
        const summary = result === book ? book.querySelector(`p[lang="${root.lang}"]`).textContent : name(book);
        const heading = element('h3', name(result));
        if (result === book) {
          const count = book.querySelectorAll('section').length;
          const noun = t(count === 1 ? 'topic' : 'topics', {one: 'тема', few: 'темы', many: 'тем'}[plurals.select(count)]);
          heading.append(element('small', `${count} ${noun}`));
        }
        entry.append(heading, icon('arrow-up-right'), element('p', summary));
        item.append(entry);
        cards.set(result, item);
        return item;
      }));
    }

    function onMenuKey(event) {
      if (event.key === 'Escape') {
        setMenu(false);
        menu.focus();
      }
    }

    function onMenuFocus(event) {
      if (!event.target.closest('#menu, #chapters')) setMenu(false);
    }

    function setMenu(open) {
      if (menu.getAttribute('aria-expanded') === String(open)) return;
      menu.setAttribute('aria-expanded', String(open));
      menu.querySelector('use').setAttribute('href', open ? '#x' : '#menu-icon');
      if (open) {
        document.addEventListener('keydown', onMenuKey);
        document.addEventListener('focusin', onMenuFocus);
      } else {
        document.removeEventListener('keydown', onMenuKey);
        document.removeEventListener('focusin', onMenuFocus);
      }
    }

    function updateTheme() {
      const night = root.dataset.theme === 'dark';
      for (const image of previews) {
        const link = image.parentElement;
        const full = link.dataset[root.dataset.theme];
        if (!full || link.getAttribute('href') === full) continue;
        link.href = full;
        image.src = image.dataset[root.dataset.theme] || full;
      }
      theme.querySelector('use').setAttribute('href', night ? '#sun' : '#moon');
      label(theme, night ? t('Light theme', 'Светлая тема') : t('Dark theme', 'Тёмная тема'));
    }

    function translate() {
      cards.clear();
      activeChapter = undefined;
      for (const image of previews) image.alt = image.dataset[root.lang];
      label(close, t('Close image', 'Закрыть изображение'));
      label(zoom, t('2× zoom', 'Увеличение в 2 раза'));
      label(menu, t('Menu', 'Меню'));
      label(language, t('Switch to Russian', 'Переключить на английский'));
      updateTheme();
      query.placeholder = t('Search the guide', 'Поиск по главам');
      query.setAttribute('aria-label', query.placeholder);
      chapters.setAttribute('aria-label', t('Chapters', 'Главы'));
      topics.setAttribute('aria-label', t('In this chapter', 'В этой главе'));
      pager.setAttribute('aria-label', t('Chapter navigation', 'Переход между главами'));
      chapters.replaceChildren(...books.map(book => link(book)));
      document.querySelectorAll('pre button').forEach(button => label(button, t('Copy', 'Скопировать')));
    }

    function openPage(move = true) {
      if (lightbox.open) lightbox.close();
      const id = location.hash.slice(1);
      const target = destinations.get(id);
      const current = target?.closest('article');
      setMenu(false);
      if (current !== activeChapter || !current) renderChapter(current);
      topics.querySelector('[aria-current]')?.removeAttribute('aria-current');
      if (target && target !== current) topics.querySelector(`a[href="#${target.id}"]`).setAttribute('aria-current', 'location');
      if (!move) return;
      const destination = target || (id === 'contents' ? byId('contents') : byId('main'));
      destination.tabIndex = -1;
      destination.focus({preventScroll: true});
      destination.scrollIntoView({block: 'start'});
    }

    function renderChapter(current) {
      if (activeChapter === tools && current !== tools) tools.dispatchEvent(new Event('leave'));
      if (current === tools && toolsLanguage !== root.lang) {
        toolsLanguage = root.lang;
        if (toolsScript) tools.dispatchEvent(new Event('translate'));
      }
      if (current === tools && !toolsScript) {
        toolsScript = element('script');
        toolsScript.src = 'js/regex-tools.js';
        toolsScript.onerror = () => {
          toolsScript.remove();
          toolsScript = null;
          for (const status of tools.querySelectorAll('[role="status"]')) {
            status.textContent = t('Couldn’t load tools. Reopen this chapter to retry.', 'Не удалось загрузить инструменты. Откройте главу ещё раз.');
          }
        };
        document.head.append(toolsScript);
      }
      activeChapter = current;
      reader.hidden = !current;
      home.hidden = !!current;
      document.title = current ? name(current) + ' · ' + title : title;
      books.forEach((book, i) => {
        const hidden = book !== current;
        if (book.hidden !== hidden) book.hidden = hidden;
        const anchor = chapters.children[i];
        if (!hidden) anchor.setAttribute('aria-current', 'page');
        else if (anchor.hasAttribute('aria-current')) anchor.removeAttribute('aria-current');
      });
      if (current) {
        const i = books.indexOf(current);
        const previous = books[i - 1];
        const next = books[i + 1];
        const contents = () => link(byId('contents'), byId('index-link').querySelector(`[lang="${root.lang}"]`).textContent);
        const back = previous ? link(previous) : contents();
        const forward = next ? link(next) : contents();
        back.prepend(icon('arrow-left'));
        forward.append(icon('arrow-right'));
        pager.replaceChildren(back, forward);
        const heading = element('p', topics.getAttribute('aria-label'));
        heading.className = 'label';
        topics.replaceChildren(heading, ...Array.from(current.querySelectorAll('section'), section => link(section)));
      } else directory();
    }

    async function copyCode(button) {
      if (button.getAttribute('aria-disabled') === 'true') return;
      const code = button.previousElementSibling;
      try {
        await navigator.clipboard.writeText(code.textContent);
      } catch {
        getSelection()?.selectAllChildren(code);
        label(button, t('Selected for manual copying', 'Текст выделен для копирования'));
        return;
      }
      button.setAttribute('aria-disabled', 'true');
      button.replaceChildren(icon('check'));
      label(button, t('Copied', 'Скопировано'));
      setTimeout(() => {
        button.removeAttribute('aria-disabled');
        button.replaceChildren(icon('copy'));
        label(button, t('Copy', 'Скопировать'));
      }, 1500);
    }

    for (const pre of document.querySelectorAll('pre')) {
      const button = element('button');
      button.append(icon('copy'));
      pre.append(button);
    }

    language.addEventListener('click', () => {
      const top = document.querySelector('.bar').getBoundingClientRect().bottom;
      const visible = sections.find(section => !section.parentElement.hidden && section.getBoundingClientRect().bottom > top);
      const offset = visible?.getBoundingClientRect().top;
      root.lang = t('ru', 'en');
      save('lang', root.lang);
      translate();
      openPage(false);
      if (visible && offset < top) window.scrollBy(0, visible.getBoundingClientRect().top - offset);
    });
    theme.addEventListener('click', () => {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      save('theme', root.dataset.theme);
      updateTheme();
    });
    menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
    document.addEventListener('click', event => {
      if (menu.contains(event.target)) return;
      if (menu.getAttribute('aria-expanded') === 'true') setMenu(false);
      const copy = event.target.closest('pre button');
      if (copy) return copyCode(copy);
      const anchor = event.target.closest('a');
      if (!anchor) return;
      if (anchor.matches('figure a') && lightbox.showModal) {
        event.preventDefault();
        photo.alt = anchor.querySelector('img').alt;
        byId('shot-title').textContent = photo.alt;
        if (photo.src !== anchor.href) photo.src = anchor.href;
        zoom.setAttribute('aria-pressed', 'false');
        lightbox.showModal();
        viewport.scrollTo(0, 0);
        return;
      }
      if (anchor.classList.contains('skip')) {
        event.preventDefault();
        byId('main').focus();
        window.scrollTo(0, 0);
      } else if (anchor.hash === location.hash && anchor.hash) {
        event.preventDefault();
        openPage();
      }
    });
    query.addEventListener('input', directory);
    window.addEventListener('hashchange', () => openPage());
    translate();
    for (const node of [menu, topics, pager, language.parentElement, byId('contents')]) node.hidden = false;
    openPage(!!location.hash);
  }, { once: true });
})();
