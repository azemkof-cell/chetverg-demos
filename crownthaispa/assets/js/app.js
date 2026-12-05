/* ============================================================================
   Шаблон сайта — логика.
   Чистый ES5+/ES2017, без сборщика и внешних зависимостей.
   Весь контент берётся из assets/js/data.js (window.SITE_DATA).
   Разметка index.html содержит только «скелет» секций — списки, карточки,
   контакты и подписи рисует этот скрипт.
   ========================================================================== */
(function () {
  'use strict';

  var D = window.SITE_DATA || {};
  var C = D.company || {};
  /* Поддержка WebP: превью в два-три раза легче jpg при том же виде.
     Проверяем один раз через canvas — если браузер не умеет webp,
     остаёмся на .jpg (в данных лежит поле webp только для существующих файлов). */
  var WEBP_OK = (function () {
    try {
      var c = document.createElement('canvas');
      c.width = 1; c.height = 1;
      return c.toDataURL('image/webp').indexOf('data:image/webp') === 0;
    } catch (e) { return false; }
  })();
  function pickSrc(src, webp) {
    return (WEBP_OK && webp) ? webp : src;
  }
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  };

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  /* Неразрывный пробел перед знаком валюты: иначе «1 600–12 800 ₽»
     переносится и «₽» уезжает на отдельную строку. */
  function nb(s) {
    return String(s == null ? '' : s).replace(/ ([₽$€])/g, '\u00A0$1');
  }
  function setText(sel, text) {
    var n = typeof sel === 'string' ? $(sel) : sel;
    if (n) n.textContent = text == null ? '' : String(text);
  }
  function setHtml(sel, html) {
    var n = typeof sel === 'string' ? $(sel) : sel;
    if (n) n.innerHTML = html;
  }
  function digits(v) { return String(v == null ? '' : v).replace(/\D/g, ''); }

  /* ==========================================================================
     БЛОК 1 — ТЕМА, SEO, БАЗОВЫЕ МЕТАДАННЫЕ
     ====================================================================== */
  var THEME_COLORS = {
    'graphite-red': '#f7f6f4',
    'ink-gold': '#0d1424',
    'sand-green': '#f6f1e6',
    'paper-blue': '#eef1f7',
    'deep-violet': '#14112a',
    'warm-terracotta': '#fbf4ec'
  };

  function applyThemeAndSeo() {
    var theme = D.theme || 'graphite-red';
    document.documentElement.setAttribute('data-theme', theme);

    var seo = D.seo || {};
    var title = seo.title || (C.name || '') + ' — ' + (C.tagline || '');
    document.title = title;

    setMeta('name', 'description', seo.description || '');
    setMeta('name', 'keywords', seo.keywords || '');
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', seo.description || '');
    setMeta('property', 'og:site_name', C.name || '');
    setMeta('property', 'og:image', seo.ogImage || '');
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', seo.description || '');
    setMeta('name', 'twitter:image', seo.ogImage || '');

    var tc = $('meta[name="theme-color"]');
    if (tc) tc.setAttribute('content', THEME_COLORS[theme] || '#f7f6f4');
  }
  function setMeta(attr, key, value) {
    var m = document.querySelector('meta[' + attr + '="' + key + '"]');
    if (!m) {
      m = document.createElement('meta');
      m.setAttribute(attr, key);
      document.head.appendChild(m);
    }
    m.setAttribute('content', value);
  }

  /* ==========================================================================
     БЛОК 2 — ИНЛАЙН-ИКОНКИ (24×24, stroke=currentColor)
     ====================================================================== */
  var ICONS = {
    shield:  '<path d="M12 2.6 4.6 5.6v5.9c0 4.4 3.1 8.5 7.4 10 4.3-1.5 7.4-5.6 7.4-10V5.6L12 2.6Z"/><path d="m9 11.9 2.2 2.2 4.3-4.4"/>',
    shield2: '<path d="M12 2.6 4.6 5.6v5.9c0 4.4 3.1 8.5 7.4 10 4.3-1.5 7.4-5.6 7.4-10V5.6L12 2.6Z"/><path d="M12 8.4v6.4M8.8 11.6h6.4"/>',
    tooth:   '<path d="M7.2 3.4c-2 0-3.2 1.6-3.2 3.8 0 2.1.6 3.4 1.1 5.3.4 1.5.6 3.2.9 4.9.3 1.4.9 2.2 1.9 2.2 1.1 0 1.6-1 1.9-2.5.3-1.7.5-3.5 1.3-3.5s1 1.8 1.3 3.5c.3 1.5.8 2.5 1.9 2.5 1 0 1.6-.8 1.9-2.2.3-1.7.5-3.4.9-4.9.5-1.9 1.1-3.2 1.1-5.3 0-2.2-1.2-3.8-3.2-3.8-1.4 0-2.5.9-3.4.9s-2-.9-3.4-.9Z"/>',
    clock:   '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.4V12l3.1 2.1"/>',
    price:   '<path d="M12.6 3v18"/><path d="M16.4 6.6c-.8-1-2.2-1.6-3.9-1.6-2.4 0-4 1.2-4 3 0 4.2 8.2 1.9 8.2 6.1 0 1.9-1.7 3.3-4.2 3.3-1.9 0-3.4-.7-4.3-1.8"/>',
    team:    '<circle cx="9.2" cy="8.2" r="3.3"/><path d="M3.6 19.6c.6-3.4 2.8-5.3 5.6-5.3s5 1.9 5.6 5.3"/><path d="M15.8 5.3a3.3 3.3 0 0 1 0 5.8"/><path d="M17.4 14.6c2 .8 3.2 2.5 3.6 5"/>',
    star:    '<path d="m12 3.6 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.8l5.9-.8L12 3.6Z"/>',
    check:   '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    phone:   '<path d="M6.2 3.8h3l1.6 4-2 1.4a12.6 12.6 0 0 0 6 6l1.4-2 4 1.6v3a2 2 0 0 1-2.2 2A17.4 17.4 0 0 1 4.2 6a2 2 0 0 1 2-2.2Z"/>',
    mail:    '<rect x="3" y="5.4" width="18" height="13.2" rx="2.4"/><path d="m3.8 6.8 8.2 6 8.2-6"/>',
    pin:     '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/>',
    time:    '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.4V12l3.1 2.1"/>',
    telegram:'<path d="m21 4.5-3 15-5.2-3.9-2.6 2.6-.3-4.4 9.2-8.1-11 8 .3 4.3"/><path d="m9.9 13.9 8.2 5.4"/>',
    whatsapp:'<path d="M4.2 20.2 5.4 16A8 8 0 1 1 8.6 19l-4.4 1.2Z"/><path d="M9.2 8.6c.3 1.2 1 2.3 2 3.2 1 .9 2 1.5 3 1.7l1-1.3 2 .9-.4 1.5c-1.9.6-4-.3-5.8-2-1.7-1.7-2.6-3.7-2.2-5.6l1.5-.5.9 2-1.6.9"/>',
    max:     '<path d="M12 3.5c4.7 0 8.5 3.8 8.5 8.5 0 4.7-3.8 8.5-8.5 8.5-1.3 0-2.6-.3-3.7-.8l-3.9.9.9-3.7a8.4 8.4 0 0 1-.8-3.9c0-4.7 3.8-8.5 8.5-8.5Z"/><path d="M8.6 9.4c.9 0 1.3.6 1.3 1.5v.4c0 .9-.4 1.5-1.3 1.5s-1.3-.6-1.3-1.5v-.4c0-.9.4-1.5 1.3-1.5Z"/><path d="M16.1 9.4c.9 0 1.3.6 1.3 1.5v.4c0 .9-.4 1.5-1.3 1.5s-1.3-.6-1.3-1.5v-.4c0-.9.4-1.5 1.3-1.5Z"/>'
  };
  function icon(name, cls) {
    var body = ICONS[name] || ICONS.star;
    return '<svg class="' + (cls || 'ico') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }
  function iconFilled(name, cls) {
    var body = ICONS[name] || ICONS.star;
    return '<svg class="' + (cls || 'ico') + '" viewBox="0 0 24 24" fill="currentColor" stroke="none" ' +
      'aria-hidden="true">' + body + '</svg>';
  }

  /* ==========================================================================
     БЛОК 3 — ШАПКА И НАВИГАЦИЯ
     ====================================================================== */
  var NAV = Array.isArray(D.nav) ? D.nav : [];
  var SECTIONS = D.sections || {};

  function renderHeader() {
    /* Логотип: если в данных есть файл — ставим картинку, иначе текст + знак. */
    var logo = $('.logo');
    /* logoMode задаёт сборка по самому файлу логотипа:
       'poster' — прислали не логотип, а вертикальный постер (визитка/баннер):
                  в шапке 40 px он превращается в нечитаемую полоску, поэтому
                  оставляем знак студии и название текстом;
       'dark'   — тёмная картинка: на тёмной шапке нужен светлый кант;
       'mark'   — вместо файла клиента рисуется наша метка (корона): у клиента
                  логотип приходит фотографией, и в шапке 40 px она нечитаема.
                  Режим задаётся файлом (logoMode) или контентом (design.logoMode). */
    var designed = C.logoMode === 'mark' || (D.design && D.design.logoMode === 'mark');
    if (logo && C.logo && !designed && C.logoMode !== 'poster') {
      var mark = $('.logo__mark', logo);
      var markHost = $('.logo__markBox', logo) || logo;
      if (mark) {
        var img = document.createElement('img');
        img.className = 'logo__img';
        img.setAttribute('src', C.logo);
        img.setAttribute('alt', (C.name || '') + ' — ' + (C.tagline || ''));
        img.setAttribute('height', '40');
        markHost.replaceChild(img, mark);
      }
      if (C.logoMode === 'dark') logo.classList.add('logo--chip');
    }
    if (logo && designed) logo.classList.add('logo--mark');
    /* Название: короткое последнее слово (короче 7 знаков и не «ООО/ИП»)
       уходит в фирменную плашку — «Crown Thai» + плашка «SPA». */
    var logoText = $('#logo-text');
    var logoTag = $('#logo-tag');
    var companyName = String(C.name || '').trim();
    var nameParts = companyName.split(/\s+/);
    var nameLast = nameParts.length > 1 ? nameParts[nameParts.length - 1] : '';
    var LEGAL = { 'ООО': 1, 'ИП': 1, 'ОАО': 1, 'ЗАО': 1, 'ПАО': 1, 'АО': 1, 'НП': 1 };
    if (logoText) logoText.textContent = companyName;
    if (logoTag && logoText) {
      if (nameParts.length >= 2 && nameParts.length <= 3 && nameLast && nameLast.length <= 5 && !LEGAL[nameLast.toUpperCase()]) {
        logoText.textContent = nameParts.slice(0, -1).join(' ');
        logoTag.textContent = nameLast;
        logoTag.hidden = false;
      } else {
        logoTag.hidden = true;
      }
    }

    var tel = 'tel:' + (C.phoneRaw || '');
    $$('[data-phone]').forEach(function (n) {
      n.setAttribute('href', tel);
      n.textContent = C.phone || '';
    });
    $$('[data-worktime]').forEach(function (n) { n.textContent = C.workTime || ''; });
    $$('[data-city]').forEach(function (n) { n.textContent = C.city || ''; });

    var navHtml = NAV.map(function (item) {
      return '<a href="#' + esc(item.id) + '" data-nav="' + esc(item.id) + '">' + esc(item.label) + '</a>';
    }).join('');

    setHtml('#nav', navHtml);
    setHtml('#mobile-nav', navHtml);

    /* Кнопка «Заявка» в шапке и в мобильном меню ведёт к форме */
    $$('[data-cta-request]').forEach(function (n) {
      n.setAttribute('href', '#form-request');
    });
  }

  /* Название в шапке не должно обрезаться многоточием: клиент видит
     «Эс…» вместо «Эстер» — это выглядит как ошибка. Порядок действий:
     1) ужимаем кегль (до 11 px);
     2) если не хватило — убираем картинку логотипа, название важнее;
     3) если и это не хватило — разрешаем перенос на две строки.
     Многоточие остаётся только для совсем длинных названий. */
  function fitBrandText() {
    var txt = $('#logo-text');
    var logo = $('.logo');
    var inner = $('.header__inner');
    if (!txt || !logo || !inner) return;

    var base = parseFloat(getComputedStyle(txt).fontSize) || 15;
    var min = 12;
    var img = $('.logo__img', logo);
    /* Ширина самой метки тоже идёт в расчёт: когда логотип клиента заменён
       нарисованной меткой, картинки в шапке нет, и без этого места название
       сжималось до многоточия. */
    var markEl = $('.logo__mark', logo);
    var markW = markEl ? markEl.getBoundingClientRect().width : 0;
    var tag = $('.logo__tag', logo);
    /* Плашка с последним словом названия тоже занимает место в шапке —
       без неё в расчёте текст вылезал и обрезался многоточием. */
    var tagW = tag && !tag.hidden ? tag.getBoundingClientRect().width : 0;
    var logoGap = parseFloat(getComputedStyle(logo).gap) || 0;
    var innerStyle = getComputedStyle(inner);
    var innerGap = parseFloat(innerStyle.columnGap || innerStyle.gap) || 0;

    function available() {
      var others = 0;
      var kids = inner.children;
      for (var i = 0; i < kids.length; i++) {
        if (kids[i] === logo) continue;
        var w = kids[i].getBoundingClientRect().width;
        if (w > 0) others += w;
      }
      var imgW = img ? img.getBoundingClientRect().width : 0;
      var pad = (parseFloat(innerStyle.paddingLeft) || 0) + (parseFloat(innerStyle.paddingRight) || 0);
      var gaps = logoGap * (1 + (tagW ? 1 : 0));
      return inner.clientWidth - pad - others - innerGap * 2 - imgW - markW - gaps - tagW - 2;
    }

    function shrink(avail, from) {
      var size = from;
      var guard = 0;
      while (size > min && txt.scrollWidth > avail && guard < 30) {
        size = Math.round((size - 0.5) * 10) / 10;
        txt.style.fontSize = size + 'px';
        guard++;
      }
      return size;
    }

    /* сбрасываем предыдущий результат */
    logo.classList.remove('logo--wrap');
    txt.style.fontSize = base + 'px';
    if (img) img.style.display = '';

    var avail = available();
    if (avail < 30) return;

    /* сперва отдаём место картинке: название важнее, а логотип всё равно
       остаётся в подвале и в галерее. */
    if (txt.scrollWidth > avail && img) {
      img.style.display = 'none';
      avail = available();
    }
    /* затем ужимаем кегль — но не ниже 12 px */
    if (txt.scrollWidth > avail) {
      shrink(avail, base);
    }
    /* не влезает даже так — разрешаем две строки */
    if (txt.scrollWidth > avail) {
      logo.classList.add('logo--wrap');
      txt.style.fontSize = '13px';
    }
  }

  /* ==========================================================================
     БЛОК 4 — HERO
     ====================================================================== */
  function messengerLinks() {
    var m = C.messengers || {};
    var out = [];
    if (m.telegram) out.push({ key: 'telegram', label: 'Telegram', url: 'https://t.me/' + m.telegram, icon: 'telegram' });
    if (m.whatsapp) {
      out.push({
        key: 'whatsapp',
        label: 'WhatsApp',
        url: 'https://wa.me/' + digits(m.whatsapp) + '?text=' + encodeURIComponent('Здравствуйте! Хочу записаться на приём.'),
        icon: 'whatsapp'
      });
    }
    if (m.max) out.push({ key: 'max', label: 'MAX', url: 'https://max.ru/' + m.max, icon: 'max' });
    return out;
  }

  function renderHero() {
    var hero = D.hero || {};
    setText('#hero-title', hero.title || '');
    setText('#hero-accent', hero.titleAccent || '');
    setText('#hero-lead', hero.lead || '');
    setText('#hero-note', hero.imageNote || '');

    var badge = $('#hero-badge');
    if (badge) {
      badge.textContent = D.badge || '';
      badge.hidden = !D.badge;
    }

    var primary = $('#hero-primary');
    if (primary) {
      primary.textContent = hero.primaryCta || 'Оставить заявку';
      primary.setAttribute('href', hero.primaryCtaUrl || '#form-request');
    }

    var secondary = $('#hero-secondary');
    if (secondary) {
      var href = hero.secondaryCtaUrl;
      if (!href) {
        var wa = messengerLinks().filter(function (m) { return m.key === 'whatsapp'; })[0];
        href = wa ? wa.url : 'tel:' + (C.phoneRaw || '');
      }
      secondary.textContent = hero.secondaryCta || 'Позвонить';
      secondary.setAttribute('href', href);
      if (href.indexOf('http') === 0) {
        secondary.setAttribute('target', '_blank');
        secondary.setAttribute('rel', 'noopener noreferrer');
      }
    }

    var img = $('#hero-img');
    if (img) {
      /* Путь главного фото уже подставлен в HTML при сборке — чтобы браузер
         начал грузить его сразу, без заглушки и без ожидания скрипта.
         Подменяем только если это всё ещё заглушка (или webp не поддержан). */
      var cur = img.getAttribute('src') || '';
      if (!cur || cur.indexOf('hero.svg') >= 0) {
        img.setAttribute('src', pickSrc(hero.image || 'assets/img/hero.svg', hero.webp));
      } else if (!WEBP_OK && /\.webp$/i.test(cur) && hero.image) {
        img.setAttribute('src', hero.image);
      }
      img.setAttribute('alt', hero.imageNote || (C.name || ''));
      /* Точка кадра для главного фото: у вертикальных снимков кадр 5:4
         срезает верх и низ, и вывеска может потерять верхнюю часть.
         Поле hero.objectPosition в content\<slug>.json двигает кадр. */
      if (hero.objectPosition) img.style.objectPosition = hero.objectPosition;
    }

    var stats = $('#hero-stats');
    if (stats) {
      stats.innerHTML = '';
      (D.stats || []).forEach(function (s) {
        var n = el('div', 'hero__fact');
        var val = String(s.value == null ? '' : s.value);
        n.innerHTML = '<b>' + esc(val) + '</b><span>' + esc(s.label) + '</span>';
        /* длинное слово («Сертификаты») не влезало в ячейку полосы фактов и
           обрезалось по краю. Нечисловые значения печатаем мельче. */
        if (val.length > 6) { n.classList.add('hero__fact--text'); }
        stats.appendChild(n);
      });
    }
  }

  /* Акцентная фраза заголовка не должна разрываться между строками:
     иначе в конце строки висел союз («и», «без», «с», «под») — на первом
     экране это читалось как недоделка (замерено: 14 из 21 сайта).
     Если фраза не влезает в колонку целиком — уменьшаем кегль заголовка
     (но не ниже 40 px), иначе возвращаем обычный перенос.

     Ширину для сравнения берём у самого заголовка, а не у колонки: у
     заголовка есть собственный max-width в ch, и при nowrap фраза
     вылезала из него за правый край (замерено на teplozel: 669 px фразы
     при 526 px заголовка). */
  function keepAccentWhole() {
    var em = $('#hero-accent');
    var h1 = $('.hero__title');
    if (!em || !h1) return;
    h1.style.fontSize = '';
    em.style.whiteSpace = '';
    h1.classList.remove('is-balanced');
    if (!(em.textContent || '').trim()) return;
    /* ширина, в которую фраза должна вписаться: сначала сам заголовок,
       если он по какой-то причине нулевой — колонка */
    var avail = h1.clientWidth;
    if (!avail) {
      var col = h1.parentElement;
      avail = col ? col.clientWidth : h1.getBoundingClientRect().width;
    }
    avail -= 2;
    if (avail <= 0) return;
    var base = parseFloat(window.getComputedStyle(h1).fontSize) || 48;
    em.style.whiteSpace = 'nowrap';
    /* У <em> (строчный элемент) scrollWidth всегда 0 — меряем по геометрии. */
    var w = em.getBoundingClientRect().width;
    if (w <= avail) return;
    var size = base;
    /* Ширину сравниваем с ЗАГОЛОВКОМ, и пересчитываем её на каждом шаге:
       у заголовка max-width задан в ch, а ch зависит от кегля. Если ширину
       не пересчитывать, получается ловушка: уменьшаем кегль — сужается и
       заголовок, и фраза (замерено 02.12 на grumgrumych: фраза 860 px при
       заголовке 842 px, а цикл считал, что места хватает, и останавливался).
       Кегль помогает только там, где ширина задана в пикселях; если не
       помогает — разрешаем перенос по словам (см. ниже). */
    while (size > 40) {
      size -= 1;
      h1.style.fontSize = size + 'px';
      avail = h1.clientWidth - 2;
      w = em.getBoundingClientRect().width;
      if (w <= avail) return;
    }
    /* даже минимальный кегль не помогает — фраза длинная (или ширина
       заголовка задана в ch и уезжает вместе с кеглем). Разрешаем перенос
       по словам и балансируем строки, чтобы не осталось висящего слова. */
    h1.style.fontSize = '';
    em.style.whiteSpace = '';
    h1.classList.add('is-balanced');
    /* Длинное слово целиком не влезает в строку и переносом по словам не
       лечится («и видеопродакшн» на 360 px — 364 px при ширине 358).
       Разрешаем перенос внутри слова: сначала по правилам языка
       (hyphens:auto, а в документе lang="ru"), при нехватке — разрыв. */
    em.style.hyphens = 'auto';
    em.style.overflowWrap = 'break-word';
  }

  /* ==========================================================================
     БЛОК 5 — ЗАГОЛОВКИ СЕКЦИЙ (единый подход)
     ====================================================================== */
  function renderSectionHeads() {
    Object.keys(SECTIONS).forEach(function (key) {
      var cfg = SECTIONS[key];
      var head = $('#sec-' + key);
      if (!head || !cfg) return;
      var eyebrow = head.querySelector('[data-eyebrow]');
      var title = head.querySelector('[data-title]');
      var lead = head.querySelector('[data-lead]');
      if (eyebrow) eyebrow.textContent = cfg.eyebrow || '';
      if (title) title.textContent = cfg.title || '';
      if (lead) lead.textContent = cfg.lead || '';
    });
  }

  /* ------------------------------- CTA ------------------------------------ */
  function renderCta() {
    var cta = D.cta || {};
    var cfg = SECTIONS.cta || {};
    setText('#cta-eyebrow', cfg.eyebrow || '');
    setText('#cta-title', cta.title || '');
    setText('#cta-text', cta.text || '');
    setText('#cta-time', C.workTime || '');
    setText('#cta-phone', C.phone || '');
    setText('#cta-address', [C.city, C.address].filter(Boolean).join(', '));
    setText('#form-title', cfg.title || '');
    setText('#form-note', cta.text || '');
    setText('#form-footnote', cta.note || '');
    var consent = $('#consent-text');
    if (consent) {
      consent.innerHTML = 'Я согласен(на) на обработку персональных данных и принимаю ' +
        '<a href="privacy.html">политику конфиденциальности</a>';
    }
  }

  /* ==========================================================================
     БЛОК 6 — ПРЕИМУЩЕСТВА
     ====================================================================== */
  function renderAdvantages() {
    var box = $('#advantages-grid');
    if (!box) return;
    box.innerHTML = '';
    (D.advantages || []).forEach(function (a) {
      var card = el('article', 'adv');
      card.setAttribute('data-reveal', '');
      card.innerHTML =
        '<span class="adv__icon">' + icon(a.icon) + '</span>' +
        '<h3 class="adv__title">' + esc(a.title) + '</h3>' +
        '<p class="adv__text">' + esc(a.text) + '</p>';
      box.appendChild(card);
    });
  }

  /* ==========================================================================
     БЛОК 7 — УСЛУГИ (группировка по категориям, раскрытие)
     ====================================================================== */
  function renderServices() {
    var box = $('#services-list');
    if (!box) return;
    box.innerHTML = '';
    var groups = D.services || [];
    if (!groups.length) { box.appendChild(el('p', 'muted', 'Скоро здесь появится каталог услуг.')); return; }

    /* Авторский чертёж: услуги показываем ведомостью объёмов, а не карточками —
       так выглядит настоящий документ с позициями, ставками и сроками. */
    if (IS_DRAFTING) { renderServicesWom(box, groups); return; }

    groups.forEach(function (g, gi) {
      var items = g.items || [];
      var det = el('details', 'svc-group');
      det.setAttribute('open', 'open');
      det.setAttribute('data-reveal', '');

      var sum = el('summary', 'svc-group__head');
      sum.innerHTML =
        '<span class="svc-group__n">' + String(gi + 1).padStart(2, '0') + '</span>' +
        '<span class="svc-group__title">' + esc(g.group) + '</span>' +
        '<span class="svc-group__c">' + items.length + ' ' + plural(items.length, 'услуга', 'услуги', 'услуг') + '</span>';

      var grid = el('div', 'svc-subgrid');
      items.forEach(function (it, ii) {
        var card = el('article', 'svc');
        /* «По запросу» в каждой карточке — двенадцать одинаковых слов подряд.
           Если у услуги есть срок/единица («по зоне», «курсом»), показываем
           только их; если нет — пишем «уточняется» мелким. */
        var priceTxt = it.price ? String(it.price) : '';
        var isAsk = /по\s*запросу/i.test(priceTxt);
        var showPrice = !!(priceTxt && !isAsk);
        var showAsk = isAsk && !it.term;
        card.innerHTML =
          '<span class="svc__n">' + String(gi + 1) + '.' + (ii + 1) + '</span>' +
          '<h3 class="svc__title">' + esc(it.name) + '</h3>' +
          '<p class="svc__text">' + esc(it.text) + '</p>' +
          '<div class="svc__meta">' +
            (showPrice ? '<span class="svc__price">' + esc(nb(it.price)) + '</span>' : '') +
            (it.term ? '<span class="svc__time">' + esc(it.term) + '</span>' : '') +
            (showAsk ? '<span class="svc__price svc__price--ask">уточняется</span>' : '') +
          '</div>';
        grid.appendChild(card);
      });

      det.appendChild(sum);
      det.appendChild(grid);
      box.appendChild(det);
    });
  }
  function plural(n, one, few, many) {
    var n10 = n % 10, n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return one;
    if (n10 >= 2 && n10 <= 4 && (n100 < 10 || n100 >= 20)) return few;
    return many;
  }

  /* Ведомость объёмов — авторский чертёж: позиции с номерами, ставками и сроками */
  function renderServicesWom(box, groups) {
    var html = '';
    groups.forEach(function (g, gi) {
      var items = g.items || [];
      html += '<div class="womGroup">' +
        '<div class="womGroup__head"><span class="womGroup__n">' + String(gi + 1).padStart(2, '0') + '</span>' +
        '<b>' + esc(g.group) + '</b>' +
        '<span class="womGroup__c">' + items.length + ' ' + plural(items.length, 'позиция', 'позиции', 'позиций') + '</span>' +
        '</div><table class="wom"><tbody>';
      items.forEach(function (it, ii) {
        html += '<tr>' +
          '<td class="wom__n">' + String(gi + 1) + '.' + (ii + 1) + '</td>' +
          '<td class="wom__name"><b>' + esc(it.name) + '</b><span>' + esc(it.text) + '</span></td>' +
          '<td class="wom__rate">' + (it.price ? esc(nb(it.price)) : '—') + '</td>' +
          '<td class="wom__vol">' + (it.term ? esc(it.term) : '—') + '</td>' +
          '</tr>';
      });
      html += '</tbody></table></div>';
    });
    box.innerHTML = html;
  }

  /* ==========================================================================
     БЛОК 8 — ТАРИФЫ
     ====================================================================== */
  function renderPricing() {
    var box = $('#pricing-grid');
    if (!box) return;
    box.innerHTML = '';
    /* Цена «по запросу» — не выдумываем цифры, но даём человеку способ
       посчитать ориентир самому: если на сайте есть интерактив, ведём к нему. */
    var hasPlay = !!(D.play && D.play.type);
    var playLabel = '';
    if (hasPlay) {
      var t = String(D.play.type);
      playLabel = (t === 'calculator') ? 'Посчитать стоимость'
        : (t === 'checklist') ? 'Проверить готовность'
        : (t === 'matcher') ? 'Подобрать вариант'
        : (t === 'quiz') ? 'Подобрать услугу'
        : (t === 'preview') ? 'Примерьте вариант'
        : 'Попробовать';
    }
    var priceList = D.pricing || [];
    /* Если настоящих цен нет (всё «по запросу»), блок не показывает три
       одинаковых «по запросу», а работает как «что входит в программу»:
       состав процедур вместо пустых цен (замерено 04.12 на crownthaispa). */
    var anyReal = priceList.some(function (p) {
      return p.price && !/по\s*запросу/i.test(String(p.price));
    });
    priceList.forEach(function (p) {
      var card = el('article', 'price' + (p.featured ? ' price--featured' : ''));
      card.setAttribute('data-reveal', '');
      if (p.featured) {
        var flag = el('span', 'price__flag', 'Популярный');
        card.appendChild(flag);
      }
      var byRequest = !p.price || /по запросу/i.test(String(p.price));
      card.innerHTML +=
        '<h3 class="price__name">' + esc(p.name) + '</h3>' +
        (anyReal ? '<div class="price__value">' + esc(nb(p.price)) + '</div>' : '') +
        '<p class="price__unit">' + esc(anyReal ? nb(p.unit || '') : 'Что входит') + '</p>' +
        '<ul class="price__list">' +
          (p.features || []).map(function (f) {
            return '<li>' + icon('check', 'price__check') + '<span>' + esc(f) + '</span></li>';
          }).join('') +
        '</ul>' +
        '<a class="btn btn--block' + (p.featured ? '' : ' btn--ghost') + '" href="#form-request">Записаться</a>' +
        (byRequest && hasPlay ? '<a class="price__calc" href="#play">' + esc(playLabel) + '</a>' : '');
      box.appendChild(card);
    });
  }

  /* ==========================================================================
     БЛОК 9 — ШАГИ «КАК МЫ РАБОТАЕМ»
     ====================================================================== */
  function renderSteps() {
    var box = $('#steps-list');
    if (!box) return;
    box.innerHTML = '';
    (D.steps || []).forEach(function (s, i) {
      var item = el('article', 'step');
      item.setAttribute('data-reveal', '');
      item.innerHTML =
        '<span class="step__n">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<h3 class="step__title">' + esc(s.title) + '</h3>' +
        '<p class="step__text">' + esc(s.text) + '</p>';
      box.appendChild(item);
    });
  }

  /* ==========================================================================
     БЛОК 10 — ГАЛЕРЕЯ + ЛАЙТБОКС
     ====================================================================== */
  var gallery = [];
  function fileName(p) {
    return String(p || '').split('/').pop().split('?')[0].toLowerCase();
  }
  function renderGallery() {
    var box = $('#gallery-grid');
    if (!box) return;
    box.innerHTML = '';
    gallery = Array.isArray(D.gallery) ? D.gallery : [];
    /* Фото первого экрана не дублируем в галерее: иначе клиент видит одну
       и ту же картинку дважды подряд. В галерее остаются остальные снимки.
       Если после этого остаётся меньше трёх кадров (например, у клиента
       всего три фото) — оставляем как было, пустая галерея хуже повтора. */
    var heroFile = fileName((D.hero || {}).image);
    if (heroFile && gallery.length > 3) {
      var rest = gallery.filter(function (g) { return fileName(g.src) !== heroFile; });
      if (rest.length >= 3) { gallery = rest; }
    }
    gallery.forEach(function (g, i) {
      var fig = el('button', 'shot');
      fig.type = 'button';
      fig.setAttribute('data-reveal', '');
      fig.setAttribute('aria-label', g.alt || ('Фото ' + (i + 1)));
      fig.innerHTML =
        '<span class="shot__img">' +
          '<img src="' + esc(pickSrc(g.src, g.webp)) + '" alt="' + esc(g.alt || '') + '" loading="lazy" decoding="async">' +
        '</span>' +
        '<span class="shot__cap">' + esc(g.alt || '') + '</span>';
      fig.addEventListener('click', function () { openLightbox(i); });
      box.appendChild(fig);
    });
    fitGalleryLastRow();
  }

  /* Последний ряд галереи без «дыры». Когда кадров на один меньше, чем
     колонок, последний кадр занимает освободившиеся колонки — иначе ряд
     выглядит как дыра в сетке (замерено 04.12 на crownthaispa: 8 кадров
     в три колонки давали 3+3+2 и пустую ячейку справа). */
  function fitGalleryLastRow() {
    var box = document.getElementById('gallery-grid');
    if (!box) { return; }
    var shots = box.querySelectorAll('.shot');
    if (!shots.length) { return; }
    var cols = getComputedStyle(box).gridTemplateColumns.split(' ').filter(Boolean).length;
    if (cols < 2) { return; }
    var last = shots[shots.length - 1];
    last.style.gridColumn = '';
    var rest = shots.length % cols;
    if (shots.length <= cols) { return; }
    if (rest === 1) { last.style.gridColumn = 'span ' + cols; }
    else if (rest === 2 && cols > 2) { last.style.gridColumn = 'span ' + (cols - 1); }
  }

  var lb = { index: 0 };
  function openLightbox(i) {
    if (!gallery.length) return;
    lb.index = (i + gallery.length) % gallery.length;
    var g = gallery[lb.index];
    var img = $('#lb-img');
    var cap = $('#lb-cap');
    var count = $('#lb-count');
    if (img) { img.setAttribute('src', g.src); img.setAttribute('alt', g.alt || ''); }
    if (cap) cap.textContent = g.alt || '';
    if (count) count.textContent = (lb.index + 1) + ' / ' + gallery.length;
    var box = $('#lightbox');
    if (box) {
      box.classList.add('is-open');
      box.setAttribute('aria-hidden', 'false');
      document.body.classList.add('is-locked');
      var close = $('#lb-close');
      if (close) close.focus();
    }
  }
  function closeLightbox() {
    var box = $('#lightbox');
    if (!box) return;
    box.classList.remove('is-open');
    box.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-locked');
  }
  function stepLightbox(d) {
    if (!gallery.length) return;
    openLightbox(lb.index + d);
  }

  /* ==========================================================================
     БЛОК 11 — ОТЗЫВЫ
     ====================================================================== */
  function renderReviews() {
    var box = $('#reviews-grid');
    if (!box) return;
    box.innerHTML = '';
    var list = D.reviews || [];
    list.forEach(function (r) {
      var card = el('article', 'review');
      card.setAttribute('data-reveal', '');
      var stars = '';
      for (var i = 0; i < 5; i++) {
        stars += '<span class="review__star' + (i < (r.rating || 0) ? ' is-on' : '') + '">' +
          iconFilled('star', 'ico') + '</span>';
      }
      card.innerHTML =
        '<div class="review__stars" role="img" aria-label="Оценка ' + (r.rating || 0) + ' из 5">' + stars + '</div>' +
        '<p class="review__text">' + esc(r.text) + '</p>' +
        '<div class="review__who"><b>' + esc(r.name) + '</b><span>' + esc(r.date || '') + '</span></div>';
      box.appendChild(card);
    });

    var avg = $('#reviews-avg');
    if (avg && list.length) {
      var sum = list.reduce(function (acc, r) { return acc + (r.rating || 0); }, 0);
      avg.textContent = (sum / list.length).toFixed(1).replace('.', ',');
    }
    var cnt = $('#reviews-count');
    if (cnt) cnt.textContent = list.length;
  }

  /* ==========================================================================
     БЛОК 12 — FAQ
     ====================================================================== */
  function renderFaq() {
    var box = $('#faq-list');
    if (!box) return;
    box.innerHTML = '';
    (D.faq || []).forEach(function (f) {
      var det = el('details', 'faq');
      det.setAttribute('data-reveal', '');
      det.innerHTML =
        '<summary class="faq__q">' + esc(f.q) + '<span class="faq__mark" aria-hidden="true"></span></summary>' +
        '<div class="faq__a"><p>' + esc(f.a) + '</p></div>';
      box.appendChild(det);
    });
  }

  /* ==========================================================================
     БЛОК 13 — КОНТАКТЫ И КАРТА
     ====================================================================== */
  function renderContacts() {
    var list = $('#contact-list');
    if (list) {
      var rows = [
        { icon: 'pin',  label: 'Адрес', value: esc(C.address || ''), sub: esc(C.city || '') },
        { icon: 'phone', label: 'Телефон', value: esc(C.phone || ''), href: 'tel:' + (C.phoneRaw || '') },
        { icon: 'mail', label: 'Почта', value: esc(C.email || ''), href: 'mailto:' + (C.email || '') },
        { icon: 'time', label: 'Режим работы', value: esc(C.workTime || '') }
      ];
      list.innerHTML = rows.map(function (r) {
        var inner = '<span class="contact-row__label">' + icon(r.icon) + esc(r.label) + '</span>' +
          (r.href ? '<a class="contact-row__value" href="' + esc(r.href) + '">' + r.value + '</a>'
                  : '<span class="contact-row__value">' + r.value + '</span>') +
          (r.sub ? '<span class="contact-row__sub">' + r.sub + '</span>' : '');
        return '<div class="contact-row">' + inner + '</div>';
      }).join('');
    }

    var map = $('#map');
    var m = C.map || {};
    if (map && m.lat != null && m.lon != null) {
      var src = 'https://yandex.ru/map-widget/v1/?ll=' + encodeURIComponent(m.lon) + '%2C' +
        encodeURIComponent(m.lat) + '&z=' + encodeURIComponent(m.zoom || 15) +
        '&mode=search&text=' + encodeURIComponent((C.city || '') + ', ' + (C.address || ''));
      map.setAttribute('src', src);
    }

    var ms = $('#messengers');
    if (ms) {
      ms.innerHTML = messengerLinks().map(function (m2) {
        return '<a class="messenger messenger--' + m2.key + '" href="' + esc(m2.url) + '" target="_blank" rel="noopener noreferrer">' +
          icon(m2.icon, 'ico') + '<span>' + esc(m2.label) + '</span></a>';
      }).join('');
    }

    var soc = $('#socials');
    if (soc) {
      soc.innerHTML = (C.socials || []).map(function (s) {
        return '<a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.label) + '</a>';
      }).join('');
    }
  }

  /* ==========================================================================
     БЛОК 14 — ФОРМА ЗАЯВКИ (Telegram)
     ====================================================================== */
  function maskPhone(input) {
    function format() {
      var d = input.value.replace(/\D/g, '');
      if (d.indexOf('8') === 0) d = '7' + d.slice(1);
      if (d.indexOf('7') !== 0) d = '7' + d;
      d = d.slice(0, 11);
      var out = '+7';
      if (d.length > 1) out += ' (' + d.slice(1, 4);
      if (d.length >= 5) out += ') ' + d.slice(4, 7);
      if (d.length >= 8) out += '-' + d.slice(7, 9);
      if (d.length >= 10) out += '-' + d.slice(9, 11);
      input.value = out;
    }
    input.addEventListener('input', format);
    input.addEventListener('focus', function () { if (!input.value) input.value = '+7 ('; });
    input.addEventListener('blur', function () {
      if (input.value.replace(/\D/g, '').length < 2) input.value = '';
    });
  }

  function validPhone(v) { return v.replace(/\D/g, '').length === 11; }

  function setError(input, on) {
    var f = input.closest ? input.closest('.field') : null;
    if (f) f.classList.toggle('has-error', !!on);
  }

  function validateForm(form) {
    var ok = true;
    $$('input[required], textarea[required]', form).forEach(function (input) {
      var val = (input.value || '').trim();
      var good = val.length > 0;
      if (good && input.type === 'tel') good = validPhone(val);
      if (good && input.type === 'text') good = val.length >= 2;
      if (!good) ok = false;
      setError(input, !good);
    });

    var consent = form.querySelector('input[type="checkbox"][required]');
    if (consent) {
      var cOk = consent.checked;
      var wrap = consent.closest('.check');
      if (wrap) wrap.classList.toggle('has-error', !cOk);
      if (!cOk) ok = false;
    }
    return ok;
  }

  function telegramText(form) {
    var name = (form.elements.name && form.elements.name.value || '').trim();
    var phone = (form.elements.phone && form.elements.phone.value || '').trim();
    var comment = (form.elements.comment && form.elements.comment.value || '').trim();
    var lines = [
      'Новая заявка с сайта «' + (C.name || '') + '»',
      'Имя: ' + (name || '—'),
      'Телефон: ' + (phone || '—')
    ];
    if (comment) lines.push('Комментарий: ' + comment);
    lines.push('Страница: ' + window.location.href);
    return lines.join('\n');
  }

  function phoneFallbackHtml() {
    /* В демо-версии заявку обрабатывает студия «Четверг» — об этом прямо
       написано в плашке демо и в подвале. Поэтому в запасном сообщении
       (автоотправка недоступна) показываем телефон студии, а не телефона
       клиента: лид звонит сам себе — это тупик и потеря заявки. */
    var ph = '', raw = '';
    var st = D.studio || {};
    if (D.demo && D.demo.isDemo && st.phone) {
      ph = st.phone;
      raw = st.phoneRaw || String(st.phone).replace(/[^\d+]/g, '');
    } else {
      ph = C.phone || '';
      raw = C.phoneRaw || '';
    }
    if (!ph) { return 'Автоотправка сейчас недоступна. Попробуйте позже.'; }
    return 'Автоотправка сейчас недоступна. Позвоните нам: <a href="tel:' + esc(raw) + '">' +
      esc(ph) + '</a>';
  }

  function submitForm(form) {
    var trap = form.querySelector('input[name="website"]');
    if (trap && trap.value) return;

    var card = form.closest('.form-card');
    var success = card ? card.querySelector('[data-success]') : null;
    var btn = form.querySelector('button[type="submit"]');
    var token = (D.telegramBotToken || '').trim();
    var chatId = (D.telegramChatId || '').trim();

    function fail(message) {
      if (success) {
        success.classList.remove('is-ok');
        success.innerHTML = message;
        success.classList.add('is-visible');
      }
      if (btn) { btn.disabled = false; btn.textContent = 'Отправить заявку'; }
      showToast('Не удалось отправить заявку', 'error');
    }

    if (!token || !chatId) {
      /* Токен не задан — не падаем, а показываем просьбу позвонить. */
      if (success) {
        success.classList.remove('is-ok');
        success.innerHTML = phoneFallbackHtml();
        success.classList.add('is-visible');
      }
      if (card) card.classList.add('is-sent');
      showToast('Позвоните нам — примем заявку по телефону', 'warn');
      form.reset();
      return;
    }

    if (btn) { btn.disabled = true; btn.textContent = 'Отправляем…'; }

    fetch('https://api.telegram.org/bot' + encodeURIComponent(token) + '/sendMessage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: telegramText(form) })
    })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function () {
        if (success) {
          success.classList.add('is-ok');
          success.innerHTML = 'Заявка отправлена. Мы свяжемся с вами в течение 15 минут в рабочее время.';
          success.classList.add('is-visible');
        }
        if (card) card.classList.add('is-sent');
        form.reset();
        showToast('Заявка отправлена', 'ok');
      })
      .catch(function () {
        fail(phoneFallbackHtml());
      })
      .then(function () {
        if (btn) { btn.disabled = false; btn.textContent = 'Отправить заявку'; }
      });
  }

  function initForm() {
    var form = $('#request-form');
    if (!form) return;

    $$('input[type="tel"]', form).forEach(maskPhone);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validateForm(form)) {
        showToast('Проверьте заполненные поля', 'error');
        return;
      }
      submitForm(form);
    });
    form.addEventListener('input', function (e) {
      var t = e.target;
      if (!t) return;
      if (t.type === 'checkbox') {
        var wrap = t.closest('.check');
        if (wrap) wrap.classList.remove('has-error');
      }
      if (t.closest && t.closest('.field')) setError(t, false);
    });
  }

  /* ==========================================================================
     БЛОК 15 — ТОСТ
     ====================================================================== */
  var toastTimer = null;
  function showToast(message, kind) {
    var t = $('#toast');
    if (!t) return;
    t.textContent = message;
    t.className = 'toast is-visible' + (kind ? ' toast--' + kind : '');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      t.classList.remove('is-visible');
    }, 4200);
  }

  /* ==========================================================================
     БЛОК 16 — БУРГЕР-МЕНЮ, ПРОКРУТКА, АКТИВНЫЙ ПУНКТ, ПОЯВЛЕНИЕ БЛОКОВ
     ====================================================================== */
  function initMenu() {
    var burger = $('#burger');
    var menu = $('#mobile-menu');
    if (!burger || !menu) return;

    function setOpen(open) {
      burger.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      menu.classList.toggle('is-open', open);
      menu.setAttribute('aria-hidden', open ? 'false' : 'true');
      document.body.classList.toggle('is-locked', open);
    }

    burger.addEventListener('click', function () {
      setOpen(!menu.classList.contains('is-open'));
    });
    $$('a', menu).forEach(function (a) {
      a.addEventListener('click', function () { setOpen(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) setOpen(false);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 900 && menu.classList.contains('is-open')) setOpen(false);
    });
  }

  function initScroll() {
    var header = $('#header');
    var progress = $('#scroll-progress');

    function onScroll() {
      var top = window.pageYOffset || document.documentElement.scrollTop;
      if (header) header.classList.toggle('is-stuck', top > 12);

      if (progress) {
        var h = document.documentElement.scrollHeight - window.innerHeight;
        var p = h > 0 ? Math.min(100, Math.max(0, (top / h) * 100)) : 0;
        progress.style.width = p + '%';
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function initActiveNav() {
    var links = $$('[data-nav]');
    if (!links.length || !('IntersectionObserver' in window)) return;

    var map = {};
    var sections = [];
    links.forEach(function (l) {
      var id = l.getAttribute('data-nav');
      map[id] = map[id] || [];
      map[id].push(l);
    });
    Object.keys(map).forEach(function (id) {
      var s = document.getElementById(id);
      if (s) sections.push(s);
    });
    if (!sections.length) return;

    var visible = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        visible[entry.target.id] = entry.isIntersecting;
      });
      var active = null;
      sections.forEach(function (s) { if (visible[s.id]) active = s.id; });
      if (!active) return;
      links.forEach(function (l) {
        l.classList.toggle('is-active', l.getAttribute('data-nav') === active);
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    sections.forEach(function (s) { io.observe(s); });
  }

  function initReveal() {
    var nodes = $$('[data-reveal]');
    if (!nodes.length) return;
    function show(n) { n.classList.add('is-in'); }
    if (!('IntersectionObserver' in window)) {
      nodes.forEach(show);
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          show(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    nodes.forEach(function (n) { io.observe(n); });

    /* СТРАХОВКА. IntersectionObserver не всегда замечает блок, который
       «перескочил» зону наблюдения между кадрами: при прыжке по якорю
       (клик по пункту меню) или по кнопке «Отзывы» часть галереи оставалась
       с opacity: 0 — клиент видел пустые плитки.
       Поэтому на каждом скролле сами сверяем геометрию: всё, что уже
       выше нижней границы окна (включая пройденное выше), проявляем. */
    var pending = nodes.slice();
    /* Развёртка по таймеру, а не по requestAnimationFrame. rAF не вызывается
       в headless-Chrome и в фоновых вкладках — там карточки оставались
       с opacity: 0, и полностраничные снимки показывали пустые блоки
       (замерено 04.12 на crownthaispa: блок отзывов — пустота в 900 px). */
    var timer = null;
    function sweep() {
      var h = window.innerHeight || document.documentElement.clientHeight;
      pending = pending.filter(function (n) {
        if (n.getBoundingClientRect().top < h) { show(n); return false; }
        return true;
      });
      if (!pending.length) {
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onScroll);
      }
    }
    function onScroll() {
      if (timer) return;
      timer = setTimeout(function () { timer = null; sweep(); }, 120);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    sweep();
  }

  function initLightbox() {
    var close = $('#lb-close');
    var prev = $('#lb-prev');
    var next = $('#lb-next');
    var box = $('#lightbox');
    if (close) close.addEventListener('click', closeLightbox);
    if (prev) prev.addEventListener('click', function () { stepLightbox(-1); });
    if (next) next.addEventListener('click', function () { stepLightbox(1); });
    if (box) {
      box.addEventListener('click', function (e) {
        if (e.target === box) closeLightbox();
      });
    }
    document.addEventListener('keydown', function (e) {
      if (!box || !box.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') stepLightbox(-1);
      if (e.key === 'ArrowRight') stepLightbox(1);
    });
  }

  /* ==========================================================================
     БЛОК 17 — ГОД В ПОДВАЛЕ
     ====================================================================== */
  function renderFooter() {
    var year = $('#year');
    if (year) year.textContent = new Date().getFullYear();

    var company = $('#footer-company');
    if (company) company.textContent = C.legalName || C.name || '';

    var tagline = $('#footer-tagline');
    if (tagline) tagline.textContent = C.tagline || '';

    // логотип компании в подвале (иначе остаётся заглушка)
    var flogo = document.querySelector('.footer__logo');
    if (flogo && C.logo) {
      flogo.setAttribute('src', C.logo);
      flogo.setAttribute('alt', C.name || '');
      flogo.setAttribute('width', '150');
      flogo.removeAttribute('height');
    }

    var email = $('#footer-email');
    if (email) {
      email.setAttribute('href', 'mailto:' + (C.email || ''));
      email.textContent = C.email || '';
    }
    var address = $('#footer-address');
    if (address) address.textContent = [C.city, C.address].filter(Boolean).join(', ');

    var nav = $('#footer-nav');
    if (nav) {
      nav.innerHTML = NAV.map(function (item) {
        return '<a href="#' + esc(item.id) + '">' + esc(item.label) + '</a>';
      }).join('') +
      '<a href="#form-request">Оставить заявку</a>' +
      '<a href="privacy.html">Политика конфиденциальности</a>';
    }

    var legal = $('#legal-line');
    if (legal) {
      var l = D.legal || {};
      var parts = [];
      if (l.inn) parts.push('ИНН ' + esc(l.inn));
      if (l.ogrn) parts.push('ОГРН ' + esc(l.ogrn));
      if (parts.length) legal.innerHTML = parts.join(' · ');
    }
    var offer = $('#offer-link');
    if (offer) offer.setAttribute('href', 'privacy.html');

    renderDemoMarks();
  }

  /* ======================================================================
     БЛОК 18 — ЮРИДИЧЕСКАЯ МАРКИРОВКА ДЕМО-ВЕРСИИ
     Пометка «Демо-версия» + сведения о рекламодателе (ст. 18.1 38-ФЗ).
     ====================================================================== */
  function renderDemoMarks() {
    var S = D.studio || {};
    var DM = D.demo || {};
    if (!S.name && !DM.clientName) return;

    var entity = [S.legalName, S.inn ? ('ИНН ' + S.inn) : '', S.ogrn ? ('ОГРНИП ' + S.ogrn) : '']
      .filter(Boolean).join(', ');
    var contact = [S.phone, S.site].filter(Boolean).join(' · ');

    var bar = $('#demo-bar');
    if (bar) {
      var txt = $('#demo-bar-text');
      bar.hidden = false;
      function paintDemoBar() {
        if (!txt) { return; }
        var name = DM.clientName || C.name || '';
        /* Полный текст маркировки на узком экране не влезал в одну строку и
           обрезался многоточием («подготовлено ст…») — выглядело небрежно.
           Перебираем варианты от полного к короткому и берём тот, который
           реально помещается. Плашка «ДЕМО-ВЕРСИЯ» стоит рядом, а полные
           реквизиты студии есть в подвале. */
        var variants = [
          'Это демо-версия сайта «' + name +
            '», подготовлена студией «Четверг». Не является официальным сайтом компании.',
          'Неофициальный сайт компании.',
          'Неофициальный сайт.'
        ];
        for (var i = 0; i < variants.length; i++) {
          txt.textContent = variants[i];
          if (txt.scrollWidth <= txt.clientWidth + 2) { break; }
        }
      }
      paintDemoBar();
      window.addEventListener('resize', paintDemoBar);
      /* после загрузки шрифта ширина текста меняется — пересчитываем */
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(paintDemoBar).catch(function () { });
      }
    }

    var block = $('#footer-legal');
    if (block) {
      var mark = $('#ad-mark');
      if (mark) mark.textContent = DM.adMark || 'Реклама';
      var ent = $('#ad-entity');
      if (ent) ent.textContent = entity;
      var note = $('#ad-note');
      if (note) {
        note.textContent = (DM.note || '') +
          (contact ? (' Рекламодатель: ' + contact + '.') : '') +
          ' Заявки обрабатывает студия «Четверг».';
      }
      var erid = $('#ad-erid');
      if (erid) {
        erid.textContent = DM.erid ? ('Идентификатор рекламы (erid): ' + DM.erid) : '';
        erid.hidden = !DM.erid;
      }
      block.hidden = false;
    }

    // в подвале не выдаём демо за сайт компании
    var comp = $('#footer-company');
    if (comp && DM.clientName) comp.textContent = (C.legalName || C.name || '') + ' — демо-версия';
  }

  /* ==========================================================================
     БЛОК 18 — РАЗНЫЕ КОМПОНОВКИ САЙТА
     Один и тот же каркас, но порядок и набор секций разные: сайт выглядит
     не «ещё одним из шаблона», а под конкретный бизнес.
     ====================================================================== */
  var LAYOUTS = {
    'service': {
      order: ['hero', 'advantages', 'services', 'lesson', 'play', 'pricing', 'how', 'gallery', 'reviews', 'faq', 'form-request', 'contacts'],
      hide: []
    },
    'price-first': {
      order: ['hero', 'advantages', 'pricing', 'services', 'lesson', 'play', 'gallery', 'reviews', 'how', 'faq', 'form-request', 'contacts'],
      hide: []
    },
    /* 03.12.2026: порядок секций у 'visual' разведён с 'gallery-first' — раньше
       у них был ОДИН И ТОТ ЖЕ список, и десять сайтов выглядели как близнецы
       (метрика уникальности показывала группу из 10). Теперь после галереи
       у 'visual' идут плюсы, а блока «как мы работаем» нет вовсе. */
    'visual': {
      order: ['hero', 'gallery', 'advantages', 'services', 'lesson', 'play', 'reviews', 'pricing', 'faq', 'form-request', 'contacts'],
      hide: ['how']
    },
    'compact': {
      order: ['hero', 'advantages', 'services', 'lesson', 'play', 'reviews', 'pricing', 'contacts', 'form-request', 'faq'],
      hide: ['gallery', 'how']
    },
    'story': {
      order: ['hero', 'how', 'gallery', 'services', 'lesson', 'play', 'pricing', 'reviews', 'faq', 'form-request', 'contacts'],
      hide: ['advantages']
    },
    /* --- три компоновки добавлены 01.12.2026 ради уникальности --- */
    'gallery-first': {
      order: ['hero', 'gallery', 'services', 'lesson', 'play', 'reviews', 'advantages', 'pricing', 'how', 'faq', 'form-request', 'contacts'],
      hide: []
    },
    'reviews-first': {
      order: ['hero', 'reviews', 'services', 'lesson', 'play', 'pricing', 'gallery', 'advantages', 'how', 'faq', 'form-request', 'contacts'],
      hide: []
    },
    'contact-first': {
      order: ['hero', 'advantages', 'contacts', 'services', 'lesson', 'play', 'pricing', 'gallery', 'reviews', 'how', 'faq', 'form-request'],
      hide: []
    },
    /* --- шесть компоновок добавлены 03.12.2026: тело страницы тоже должно
       отличаться, а не только первый экран. Разный порядок секций + разный
       набор: у одного сайта сразу цены, у другого — отзывы, у третьего —
       карта и адрес. Ничего не выдумывается: секции те же, что в шаблоне. --- */
    'price-table': {
      order: ['hero', 'pricing', 'services', 'advantages', 'reviews', 'faq', 'form-request', 'contacts'],
      hide: ['how', 'lesson']
    },
    'steps-first': {
      order: ['hero', 'how', 'advantages', 'services', 'pricing', 'gallery', 'reviews', 'form-request', 'contacts'],
      hide: []
    },
    'proof-first': {
      order: ['hero', 'reviews', 'advantages', 'gallery', 'services', 'pricing', 'faq', 'form-request', 'contacts'],
      hide: []
    },
    'map-first': {
      order: ['hero', 'contacts', 'advantages', 'services', 'pricing', 'reviews', 'form-request'],
      hide: ['faq', 'lesson']
    },
    'diary': {
      order: ['hero', 'gallery', 'how', 'services', 'pricing', 'reviews', 'faq', 'form-request', 'contacts'],
      hide: []
    },
    'faq-forward': {
      order: ['hero', 'faq', 'services', 'pricing', 'advantages', 'reviews', 'form-request', 'contacts'],
      hide: ['gallery', 'how']
    }
  };

  function pickLayout() {
    /* Компоновку задаёт config\design-map.json (design.layout) — один файл
       на все проекты; если там её нет, берём из контента, и только потом
       разбрасываем детерминированно по названию. */
    var want = String((DESIGN && DESIGN.layout) || '').toLowerCase();
    if (want && LAYOUTS[want]) { return want; }
    want = String(D.layout || '').toLowerCase();
    if (want && LAYOUTS[want]) { return want; }
    /* компоновка не задана — разбрасываем проекты детерминированно по названию,
       чтобы соседние по времени проекты не выглядели одинаково */
    var name = (C.name || C.legalName || 'studio').toString();
    var h = 0;
    for (var i = 0; i < name.length; i++) { h = (h * 31 + name.charCodeAt(i)) % 9973; }
    var keys = ['service', 'price-first', 'visual', 'compact', 'story',
                'gallery-first', 'reviews-first', 'contact-first',
                'price-table', 'steps-first', 'proof-first', 'map-first',
                'diary', 'faq-forward'];
    return keys[h % keys.length];
  }

  function applyLayout() {
    var layout = pickLayout();
    var cfg = LAYOUTS[layout];
    document.documentElement.setAttribute('data-layout', layout);
    var main = document.getElementById('main');
    if (!main || !cfg) { return; }

    var ids = ['hero', 'advantages', 'services', 'pricing', 'how', 'gallery', 'reviews', 'faq', 'form-request', 'contacts', 'play', 'lesson'];
    /* Авторский чертёж: секция «Смета» встаёт сразу после услуг — она и есть
       стержень комплекта, дальше идут цены, график и объекты. */
    if (IS_DRAFTING) { ids.push('estimate'); }
    if (IS_PLAN) { ids.push('plan'); }
    var els = {};
    ids.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) { els[id] = el; }
    });

    /* СВОЙ НАБОР И ПОРЯДОК БЛОКОВ (03.12.2026). Если карта дизайна задала
       design.blocks — страница собирается по нему: у каждого проекта свой
       состав и свой порядок блоков, а не общий шаблон. Блоки, которых в
       списке нет, убираем; «Живая доска» (play) и блок листа (lesson) не
       трогаем — они живут по своим правилам. Под авторским чертежом порядком
       рулит контент (design.sheets), там блоки не переставляем. */
    if (BLOCKS && !IS_SHEET) {
      var KEEP = { play: 1, lesson: 1, estimate: 1, plan: 1 };
      cfg = { order: BLOCKS.slice(), hide: [] };
      ids.forEach(function (id) {
        if (!KEEP[id] && cfg.order.indexOf(id) < 0) { cfg.hide.push(id); }
      });
    }

    (cfg.hide || []).forEach(function (id) {
      var el = els[id];
      if (el) { el.hidden = true; el.setAttribute('data-layout-hidden', '1'); }
    });

    /* Секция play приходит в разметке скрытой: play.js включает её позже.
       Поэтому её место в компоновке считаем по наличию в DOM, а не по hidden —
       иначе она осталась бы в исходной позиции, то есть ВЫШЕ первого экрана,
       а остальные секции уехали бы под неё. */
    function isOnPage(id, el) {
      if (id === 'play') { return !el.getAttribute('data-layout-hidden'); }
      return !el.hidden;
    }

    /* переставляем секции в нужном порядке */
    var order = cfg.order.slice();
    if (IS_SHEET) {
      /* Под авторским чертежом и планом уборки страница читается как комплект
         листов: порядок задаёт сам контент (design.sheets), а не общая
         компоновка. Иначе штампы «Лист NN» расходятся с оглавлением. */
      if (IS_DRAFTING && order.indexOf('estimate') < 0) {
        var at = order.indexOf('services');
        if (at < 0) { at = order.indexOf('pricing') - 1; }
        order.splice(at + 1, 0, 'estimate');
      }
      if (IS_PLAN && order.indexOf('plan') < 0) {
        var atp = order.indexOf('services');
        if (atp < 0) { atp = order.indexOf('pricing') - 1; }
        order.splice(atp + 1, 0, 'plan');
      }
      var authored = (DESIGN.sheets || []).map(function (s) { return s.id; });
      var tail = order.filter(function (id) { return authored.indexOf(id) < 0; });
      order = authored.concat(tail);
    }
    order.forEach(function (id) {
      var el = els[id];
      if (el && isOnPage(id, el)) { main.appendChild(el); }
    });

    /* секции, не попавшие в список компоновки, уводим в конец —
       иначе они остались бы в начале страницы */
    var used = {};
    order.forEach(function (id) { used[id] = true; });
    ids.forEach(function (id) {
      var el = els[id];
      if (el && isOnPage(id, el) && !used[id]) { main.appendChild(el); }
    });

    /* пункты меню и подвала на скрытые секции убираем */
    var links = document.querySelectorAll('a[href^="#"]');
    for (var i = 0; i < links.length; i++) {
      var href = links[i].getAttribute('href');
      if (!href || href === '#') { continue; }
      var target = null;
      try { target = document.querySelector(href); } catch (e) { target = null; }
      if (target && target.getAttribute && target.getAttribute('data-layout-hidden')) {
        links[i].setAttribute('data-layout-hidden', '1');
      }
    }
  }

  /* ==========================================================================
     БЛОК 17 — ЛИПКАЯ ПАНЕЛЬ ДЕЙСТВИЙ (телефон)
     На длинной странице кнопка «Оставить заявку» из шапки давно не под рукой:
     человек доскроллил до галереи, а заявка — наверху. Панель держит главное
     действие под пальцем.
     Правила: показывается только на узких экранах, только после первого экрана,
     прячется, когда форма заявки и так в кадре, и когда открыто меню.
     ====================================================================== */
  function initStickyCta() {
    var bar = el('div', 'sticky-cta');
    bar.setAttribute('aria-hidden', 'true');

    var request = el('a', 'sticky-cta__btn sticky-cta__btn--primary');
    request.href = '#form-request';
    request.textContent = 'Оставить заявку';

    var wa = messengerLinks().filter(function (m) { return m.key === 'whatsapp'; })[0];
    var secondary = el('a', 'sticky-cta__btn sticky-cta__btn--ghost');
    if (wa) {
      secondary.href = wa.url;
      secondary.textContent = 'WhatsApp';
      secondary.target = '_blank';
      secondary.rel = 'noopener noreferrer';
    } else {
      secondary.href = 'tel:' + (C.phoneRaw || '');
      secondary.textContent = 'Позвонить';
    }

    bar.appendChild(request);
    bar.appendChild(secondary);
    document.body.appendChild(bar);

    var hero = $('#hero');
    var form = $('#form-request');
    var pastHero = false;
    var formOnScreen = false;

    function update() {
      var narrow = window.innerWidth <= 768;
      var locked = document.body.classList.contains('is-locked');
      var show = narrow && pastHero && !formOnScreen && !locked;
      bar.classList.toggle('is-visible', show);
    }

    function onScroll() {
      var top = window.pageYOffset || document.documentElement.scrollTop;
      var limit = hero ? Math.max(240, hero.offsetTop + hero.offsetHeight - 140) : 420;
      pastHero = top > limit;
      update();
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', function () {
      document.body.classList.toggle('has-sticky-cta', window.innerWidth <= 768);
      onScroll();
    });
    document.body.classList.toggle('has-sticky-cta', window.innerWidth <= 768);

    if (form && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) { formOnScreen = entry.isIntersecting; });
        update();
      }, { rootMargin: '0px 0px -55% 0px', threshold: 0 });
      io.observe(form);
    }

    onScroll();
  }

  /* ==========================================================================
     ВЫСОТА ФИКСИРОВАННОЙ ШАПКИ
     Шапка прибита к верху, а её высота меняется: на демо-сайтах сверху
     лежит юридическая полоса «Демо-версия», на финальных — нет. Раньше
     отступы под шапку были зашиты числами, и на демо заголовок первого
     экрана уезжал под неё. Теперь измеряем высоту и отдаём её в CSS
     через переменную --chrome-h (hero, мобильное меню, якоря).
     ====================================================================== */
  function initChromeHeight() {
    var header = $('#header');
    var root = document.documentElement;
    function set() {
      if (!header) { return; }
      var h = Math.round(header.getBoundingClientRect().height);
      if (h > 0) { root.style.setProperty('--chrome-h', h + 'px'); }
    }
    set();
    window.addEventListener('resize', set);
    window.addEventListener('orientationchange', set);
    /* полоса «Демо-версия» может показаться или скрыться — следим за шапкой */
    if (window.ResizeObserver) {
      try { new ResizeObserver(set).observe(header); } catch (e) { }
    }
  }

  /* ==========================================================================
     ШАПКА НЕ ДОЛЖНА ОБРЕЗАТЬСЯ
     --------------------------------------------------------------------------
     В шаблоне html{overflow-x:hidden}, поэтому шапка шире окна не даёт
     прокрутку: кнопка «Оставить заявку» просто уезжает за правый край
     (замер на 63 демо: обрезание до 154 px у 8 сайтов). CSS-правила для
     узких десктопов (1460/1400 px) ужимают меню, но названия компаний и
     пункты меню у клиентов разные, поэтому дополнительно проверяем по
     факту, сколько места нужно шапке:
       1. если меню помещается — ничего не трогаем;
       2. если нет — убираем последние пункты меню (в бургере они остаются);
       3. если и так не помещается — прячем меню целиком под бургер.
     ====================================================================== */
  function initHeaderFit() {
    var header = $('#header');
    var inner = $('.header__inner', header);
    var root = document.documentElement;
    if (!header || !inner) return;

    function measure() {
      /* Естественная ширина содержимого: логотип + меню + блок с телефоном
         и кнопкой. У сжатого блока scrollWidth больше offsetWidth — это и
         есть его настоящая ширина. */
      var kids = inner.children;
      var total = 0;
      var shown = 0;
      for (var i = 0; i < kids.length; i++) {
        var el = kids[i];
        var w = Math.max(el.offsetWidth, el.scrollWidth);
        if (w === 0) continue;
        total += w;
        shown++;
      }
      var st = window.getComputedStyle(inner);
      var gap = parseFloat(st.columnGap || st.gap) || 0;
      total += gap * Math.max(0, shown - 1);
      total += (parseFloat(st.paddingLeft) || 0) + (parseFloat(st.paddingRight) || 0);
      return Math.ceil(total);
    }

    function available() {
      var st = window.getComputedStyle(inner);
      return Math.floor(inner.clientWidth - (parseFloat(st.paddingLeft) || 0) - (parseFloat(st.paddingRight) || 0));
    }

    function links() { return $$('#nav a'); }

    function clearHidden() {
      var ls = links();
      for (var i = 0; i < ls.length; i++) { ls[i].classList.remove('is-hidden'); }
    }

    function set() {
      var ls = links();
      clearHidden();
      root.classList.remove('nav-collapsed');
      root.classList.remove('nav-trimmed');
      if (window.innerWidth <= 1100) return;          /* на узких экранах меню и так в бургере */
      if (measure() <= available()) return;           /* всё помещается — не трогаем */

      /* Не помещается: убираем пункты меню с конца, оставляя основные.
         Как только часть пунктов убрана — показываем бургер, чтобы
         убранные разделы остались доступны (в бургере есть всё меню). */
      var min = Math.min(4, ls.length);
      for (var i = ls.length - 1; i >= min; i--) {
        ls[i].classList.add('is-hidden');
        root.classList.add('nav-trimmed');
        if (measure() <= available()) return;
      }
      /* Даже так не влезло — прячем меню целиком. */
      clearHidden();
      root.classList.remove('nav-trimmed');
      root.classList.add('nav-collapsed');
    }

    set();
    window.addEventListener('resize', set);
    window.addEventListener('orientationchange', set);
    /* Шрифты подгружаются позже — после них ширина меню меняется. */
    if (document.fonts && document.fonts.ready) {
      try { document.fonts.ready.then(set); } catch (e) { }
    }
    if (window.ResizeObserver) {
      try { new ResizeObserver(set).observe(inner); } catch (e) { }
    }
  }

  /* ==========================================================================
     СТАРТ
     ====================================================================== */
  /* ==========================================================================
     БЛОК 19 — ЖИВАЯ ДОСКА
     Не «ещё одна секция с картинками», а демонстрация: график функции рисуется
     на canvas по мере решения, шаги раскрываются по одному, коэффициенты
     меняются ползунками — и всё пересчитывается на лету.
     Появляется только там, где в контенте есть поле lesson.
     Шаги считаются из настоящих коэффициентов, поэтому текст не может
     разойтись с графиком.
     ====================================================================== */

  function lessonFmt(v, digits) {
    var n = Number(v);
    if (!isFinite(n)) { return '—'; }
    var d = (digits == null) ? 2 : digits;
    var s = Math.abs(n).toFixed(d);
    if (d > 0) { s = s.replace(/0+$/, '').replace(/\.$/, ''); }
    s = s.replace('.', ',');
    return (n < 0 ? '−' : '') + s;
  }
  function lessonEquation(a, b, c) {
    var s = 'y = ';
    if (a === 1) { s += 'x²'; } else if (a === -1) { s += '−x²'; } else { s += lessonFmt(a, 0) + '·x²'; }
    if (b !== 0) {
      s += (b >= 0 ? ' + ' : ' − ') + (Math.abs(b) === 1 ? 'x' : lessonFmt(Math.abs(b), 0) + 'x');
    }
    if (c !== 0) { s += (c >= 0 ? ' + ' : ' − ') + lessonFmt(Math.abs(c), 0); }
    return s;
  }
  function lessonSteps(a, b, c) {
    var Dd = b * b - 4 * a * c;
    var x0 = -b / (2 * a);
    var y0 = a * x0 * x0 + b * x0 + c;
    var steps = [];
    steps.push({ t: 'Дано', v: lessonEquation(a, b, c) });
    steps.push({
      t: 'Дискриминант',
      v: 'D = ' + lessonFmt(b * b, 0) + ' − 4·' + lessonFmt(a, 0) + '·(' + lessonFmt(c, 0) + ') = ' +
        lessonFmt(Dd, 0) + ' ' + (Dd > 0 ? '> 0 — два корня' : (Dd === 0 ? '= 0 — один корень' : '< 0 — действительных корней нет'))
    });
    if (Dd > 0) {
      var s = Math.sqrt(Dd);
      steps.push({
        t: 'Корни',
        v: 'x₁ = (' + lessonFmt(-b, 0) + ' − √' + lessonFmt(Dd, 0) + ') / ' + lessonFmt(2 * a, 0) + ' = ' +
          lessonFmt((-b - s) / (2 * a), 2) + ';   x₂ = (' + lessonFmt(-b, 0) + ' + √' + lessonFmt(Dd, 0) + ') / ' +
          lessonFmt(2 * a, 0) + ' = ' + lessonFmt((-b + s) / (2 * a), 2)
      });
    } else if (Dd === 0) {
      steps.push({
        t: 'Корень',
        v: 'x = (' + lessonFmt(-b, 0) + ' + 0) / ' + lessonFmt(2 * a, 0) + ' = ' + lessonFmt(-b / (2 * a), 2)
      });
    } else {
      steps.push({ t: 'Корни', v: 'Корней нет — парабола не пересекает ось x' });
    }
    steps.push({ t: 'Вершина', v: 'x₀ = −b / 2a = ' + lessonFmt(x0, 2) + ',   y₀ = ' + lessonFmt(y0, 2) });
    var res;
    if (Dd > 0) {
      res = 'корни ' + lessonFmt((-b - Math.sqrt(Dd)) / (2 * a), 2) + ' и ' + lessonFmt((-b + Math.sqrt(Dd)) / (2 * a), 2);
    } else if (Dd === 0) {
      res = 'корень ' + lessonFmt(-b / (2 * a), 2);
    } else {
      res = 'действительных корней нет';
    }
    steps.push({ t: 'Ответ', v: res + '; значение в вершине ' + lessonFmt(y0, 2) });
    return steps;
  }

  function renderLesson() {
    var L = D.lesson;
    if (!L || !L.tasks || !L.tasks.length) { return; }
    var sec = el('section', 'section section--lesson');
    sec.id = 'lesson';
    var wrap = el('div', 'wrap');
    var head = el('div', 'section__head');
    head.innerHTML =
      '<div><p class="eyebrow">' + esc(L.eyebrow || '') + '</p>' +
      '<h2 class="h-lg">' + esc(L.title || '') + '</h2></div>' +
      '<div class="section__head__lead"><p class="lead">' + esc(L.lead || '') + '</p></div>';
    wrap.appendChild(head);

    var board = el('div', 'lesson__board');
    board.innerHTML =
      '<div class="lesson__stage">' +
      '<canvas class="lesson__canvas" id="lessonCanvas" role="img" aria-label="График параболы"></canvas>' +
      '<div class="lesson__eq" id="lessonEq"></div>' +
      '</div>' +
      '<div class="lesson__panel">' +
      '<div class="lesson__meta"><span id="lessonCounter" class="lesson__counter"></span>' +
      '<span class="lesson__hint">' + esc(L.hint || 'Ползунки меняют коэффициенты — пересчёт мгновенный') + '</span></div>' +
      '<ol class="lesson__steps" id="lessonSteps"></ol>' +
      '<div class="lesson__ctrl">' +
      '<label class="lesson__slider"><span class="lesson__sliderName">' + esc(L.bLabel || 'b') +
      ' <b id="lessonBVal"></b></span><input type="range" id="lessonB" min="' + (L.bMin == null ? -9 : L.bMin) +
      '" max="' + (L.bMax == null ? 9 : L.bMax) + '" step="1" aria-label="' + esc(L.bLabel || 'b') + '"></label>' +
      '<label class="lesson__slider"><span class="lesson__sliderName">' + esc(L.cLabel || 'c') +
      ' <b id="lessonCVal"></b></span><input type="range" id="lessonC" min="' + (L.cMin == null ? -12 : L.cMin) +
      '" max="' + (L.cMax == null ? 12 : L.cMax) + '" step="1" aria-label="' + esc(L.cLabel || 'c') + '"></label>' +
      '<div class="lesson__btns">' +
      '<button type="button" class="lesson__btn" id="lessonNew">' + esc(L.newTask || 'Новый пример') + '</button>' +
      '<button type="button" class="lesson__btn lesson__btn--go" id="lessonPlay">' + esc(L.play || 'Показать решение') + '</button>' +
      '</div>' +
      '</div>' +
      '</div>';
    wrap.appendChild(board);
    sec.appendChild(wrap);
    var main = document.getElementById('main');
    if (main) { main.appendChild(sec); }
  }

  function initLesson() {
    var sec = document.getElementById('lesson');
    if (!sec) { return; }
    var L = D.lesson || {};
    var tasks = L.tasks || [];
    var cv = $('#lessonCanvas', sec);
    if (!cv || !tasks.length) { return; }
    var ctx = cv.getContext('2d');
    var stepsBox = $('#lessonSteps', sec);
    var eqBox = $('#lessonEq', sec);
    var bIn = $('#lessonB', sec), cIn = $('#lessonC', sec);
    var bVal = $('#lessonBVal', sec), cVal = $('#lessonCVal', sec);
    var btnNew = $('#lessonNew', sec), btnPlay = $('#lessonPlay', sec);
    var counter = $('#lessonCounter', sec);

    var st = {
      i: 0, a: 1, b: 0, c: 0, prog: 0, playing: true, shown: 0,
      steps: [], dirty: true, visible: false, last: 0, raf: 0
    };

    function fillSteps() {
      st.steps = lessonSteps(st.a, st.b, st.c);
      stepsBox.innerHTML = '';
      st.steps.forEach(function (s) {
        var li = el('li', 'lesson__step');
        li.innerHTML = '<b>' + esc(s.t) + '</b><span>' + esc(s.v) + '</span>';
        stepsBox.appendChild(li);
      });
    }
    function paint() {
      var lis = stepsBox.children;
      for (var i = 0; i < lis.length; i++) {
        if (i < st.shown) { lis[i].classList.add('is-on'); } else { lis[i].classList.remove('is-on'); }
      }
      if (eqBox) { eqBox.textContent = lessonEquation(st.a, st.b, st.c); }
      if (counter) { counter.textContent = 'Пример ' + (st.i + 1) + ' из ' + tasks.length; }
      if (bVal) { bVal.textContent = lessonFmt(st.b, 0); }
      if (cVal) { cVal.textContent = lessonFmt(st.c, 0); }
      if (cv) {
        var Dd = st.b * st.b - 4 * st.a * st.c;
        var roots = Dd > 0 ? lessonFmt((-st.b - Math.sqrt(Dd)) / (2 * st.a), 2) + ' и ' + lessonFmt((-st.b + Math.sqrt(Dd)) / (2 * st.a), 2)
          : (Dd === 0 ? lessonFmt(-st.b / (2 * st.a), 2) : 'нет действительных корней');
        cv.setAttribute('aria-label', 'График функции ' + lessonEquation(st.a, st.b, st.c) + '. Корни: ' + roots);
      }
    }
    function setTask(i, animate) {
      st.i = (i + tasks.length) % tasks.length;
      var t = tasks[st.i];
      st.a = t.a || 1; st.b = t.b || 0; st.c = t.c || 0;
      if (bIn) { bIn.value = st.b; }
      if (cIn) { cIn.value = st.c; }
      fillSteps();
      st.shown = animate ? 0 : st.steps.length;
      st.prog = animate ? 0 : 1;
      st.playing = !!animate;
      updatePlayBtn();
      paint();
      st.dirty = true;
    }
    function updatePlayBtn() {
      if (!btnPlay) { return; }
      btnPlay.textContent = st.playing ? (L.pause || 'Пауза') : (L.play || 'Показать решение');
    }
function draw() {
      var rect = cv.getBoundingClientRect();
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var w = Math.max(220, Math.round(rect.width));
      var h = Math.max(150, Math.round(rect.height));
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
        cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      var a = st.a, b = st.b, c = st.c;
      var Dd = b * b - 4 * a * c;
      var x0 = -b / (2 * a), y0 = a * x0 * x0 + b * x0 + c;
      var xs = [0, x0], ys = [0, y0];
      if (Dd >= 0) { var s = Math.sqrt(Dd); xs.push((-b - s) / (2 * a)); xs.push((-b + s) / (2 * a)); }
      var xMin = Math.min.apply(null, xs), xMax = Math.max.apply(null, xs);
      var yMin = Math.min.apply(null, ys), yMax = Math.max.apply(null, ys);
      xMin = Math.min(xMin, -2) - 1; xMax = Math.max(xMax, 2) + 1;
      yMin = Math.min(yMin, 0) - 1.5; yMax = Math.max(yMax, 0) + 1.5;
      var sc = Math.min(w / (xMax - xMin), h / (yMax - yMin)) * 0.94;
      var cx = (xMin + xMax) / 2, cy = (yMin + yMax) / 2;
      function px(x) { return w / 2 + (x - cx) * sc; }
      function py(y) { return h / 2 - (y - cy) * sc; }

      /* сетка мелом */
      ctx.strokeStyle = 'rgba(255,255,255,.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (var gx = Math.ceil(xMin); gx <= xMax; gx++) { var X = px(gx); ctx.moveTo(X, 0); ctx.lineTo(X, h); }
      for (var gy = Math.ceil(yMin); gy <= yMax; gy++) { var Y = py(gy); ctx.moveTo(0, Y); ctx.lineTo(w, Y); }
      ctx.stroke();

      /* оси */
      ctx.strokeStyle = 'rgba(255,255,255,.45)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      var Y0 = py(0);
      if (Y0 > -20 && Y0 < h + 20) { ctx.moveTo(0, Y0); ctx.lineTo(w, Y0); }
      var X0 = px(0);
      if (X0 > -20 && X0 < w + 20) { ctx.moveTo(X0, 0); ctx.lineTo(X0, h); }
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.6)';
      ctx.font = '600 12px Manrope, system-ui, sans-serif';
      if (Y0 > -20 && Y0 < h + 20) { ctx.fillText('x', w - 12, Y0 - 6); }
      if (X0 > -20 && X0 < w + 20) { ctx.fillText('y', X0 + 6, 14); }

      /* парабола — рисуется по мере решения */
      ctx.save();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.shadowColor = 'rgba(255,209,102,.35)';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      var N = 200, xFrom = xMin, xTo = xMin + (xMax - xMin) * st.prog;
      for (var i = 0; i <= N; i++) {
        var xx = xFrom + (xTo - xFrom) * (i / N);
        var yy = a * xx * xx + b * xx + c;
        var X2 = px(xx), Y2 = py(yy);
        if (i === 0) { ctx.moveTo(X2, Y2); } else { ctx.lineTo(X2, Y2); }
      }
      ctx.stroke();
      ctx.restore();

      /* вершина и корни — когда график дорисован */
      if (st.prog > 0.995) {
        ctx.save();
        ctx.fillStyle = '#7ee0c0';
        ctx.beginPath(); ctx.arc(px(x0), py(y0), 4.5, 0, 6.2832); ctx.fill();
        ctx.font = '600 12px Manrope, system-ui, sans-serif';
        var roots = Dd > 0 ? [(-b - Math.sqrt(Dd)) / (2 * a), (-b + Math.sqrt(Dd)) / (2 * a)]
          : (Dd === 0 ? [-b / (2 * a)] : []);
        roots.forEach(function (r) {
          ctx.strokeStyle = '#7ee0c0'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(px(r), py(0), 5.5, 0, 6.2832); ctx.stroke();
          ctx.fillStyle = 'rgba(126,224,192,.95)';
          ctx.fillText(lessonFmt(r, 2), px(r) + 9, py(0) - 9);
        });
        ctx.restore();
      }
    }
    function tick(ts) {
      if (!st.last) { st.last = ts; }
      var dt = (ts - st.last) / 1000; st.last = ts;
      /* Пока секцию не видели, проверяем её положение каждый кадр: переход по
         якорю пролистывает мимо доски, и IntersectionObserver молчит — тогда
         человек вернётся наверх и увидит пустой список шагов. Поэтому ловим
         и «секция ушла вверх» — в этом случае показываем решение целиком. */
      if (!st.visible) {
        var r = sec.getBoundingClientRect();
        var vh = window.innerHeight || 800;
        if (r.top < vh && r.bottom > 0) {
          st.visible = true;
        } else if (r.bottom <= 0) {
          st.visible = true;
          st.playing = false;
          st.prog = 1;
          st.shown = st.steps.length;
          paint();
        }
        st.dirty = true;
      }
      if (st.visible && st.playing && st.prog < 1) {
        st.prog = Math.min(1, st.prog + dt / 1.9);
        var want = Math.min(st.steps.length, Math.ceil(st.prog * st.steps.length));
        if (want !== st.shown) { st.shown = want; paint(); }
        st.dirty = true;
      }
      if (st.dirty) { draw(); st.dirty = false; }
      st.raf = requestAnimationFrame(tick);
    }

    if (bIn) {
      bIn.addEventListener('input', function () {
        st.b = parseInt(bIn.value, 10);
        fillSteps(); st.shown = st.steps.length; st.prog = 1; st.playing = false;
        updatePlayBtn(); paint(); st.dirty = true;
      });
    }
    if (cIn) {
      cIn.addEventListener('input', function () {
        st.c = parseInt(cIn.value, 10);
        fillSteps(); st.shown = st.steps.length; st.prog = 1; st.playing = false;
        updatePlayBtn(); paint(); st.dirty = true;
      });
    }
    if (btnNew) {
      btnNew.addEventListener('click', function () { setTask(st.i + 1, true); });
    }
    if (btnPlay) {
      btnPlay.addEventListener('click', function () {
        if (st.playing) { st.playing = false; }
        else {
          if (st.prog >= 1) { st.prog = 0; st.shown = 0; paint(); }
          st.playing = true;
        }
        updatePlayBtn(); st.dirty = true;
      });
    }
    window.addEventListener('resize', function () { st.dirty = true; });

    /* рисуем, когда секция доскроллена до экрана: иначе график «исчерпается»,
       пока человек ещё в шапке */
    if (window.IntersectionObserver) {
      try {
        new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (e.isIntersecting) { st.visible = true; st.dirty = true; }
          });
        }, { threshold: 0.25 }).observe(sec);
      } catch (e) { st.visible = true; }
    } else { st.visible = true; }

    setTask(0, true);
    st.raf = requestAnimationFrame(tick);
  }

  /* ==========================================================================
     БЛОК 20 — АВТОРСКИЙ ЧЕРТЁЖ (skin: drafting)
     Не «ещё одна тема», а отдельный арт-дирекшн для проекта: страницы сайта
     читаются как комплект чертежей, а в центре — настоящий расчёт: план
     помещений рисуется по сети, ведомость объёмов считается из тех же
     координат, график работ собирается из сроков прайса.
     Ничего не выдумано: ставки и сроки берутся из content\<slug>.json.
     ====================================================================== */
  var DESIGN = D.design || {};
  var IS_DRAFTING = DESIGN.skin === 'drafting';
  var IS_PLAN = DESIGN.skin === 'cleaning';
  var IS_SHEET = IS_DRAFTING || IS_PLAN;
  /* Механика первого экрана. Задаётся сборкой из config\design-map.json
     (design.mechanic): 'route' — маршрут работ (по умолчанию), 'contact' —
     контактный лист из фотографий клиента. Пустое значение = route. */
  var MECHANIC = String(DESIGN.mechanic || '');
  /* Архетипы первого экрана (обновлено 01.12.2026 после обучения).
     'contact' — старое имя архетипа works, оставлено для совместимости.
     works     — подборка работ клиента;
     route     — маршрут работ (этапы процесса);
     photo     — фото во всю ширину, текст поверх;
     split     — асимметрия: фото слева, текст справа;
     checklist — текст + список «что входит»;
     type      — крупная типографика без фото + лента услуг.
     Два особых скина (deloremonta, moisha) заданы design.skin и не трогаются. */
  if (MECHANIC === 'contact') { MECHANIC = 'works'; }
  /* Четыре архетипа добавлены 03.12.2026: ценовая витрина (price), доверие
     (proof), лента работ (diary) и зона выезда (zone). Смысл: первый экран
     перестал быть «шаблонным» — теперь он отвечает на главный вопрос клиента
     именно этой ниши (цена? доверие? работы? где вы?).
     Данные для всех четырёх берутся из контента: pricing, advantages, gallery,
     company — ничего не выдумывается. */
  var MECHANICS = ['works', 'route', 'photo', 'split', 'checklist', 'type',
                   'price', 'proof', 'diary', 'zone',
                   'catalog', 'quote', 'numbers', 'schedule', 'mosaic', 'stack'];
  if (MECHANICS.indexOf(MECHANIC) < 0) { MECHANIC = 'route'; }

  /* НОВЫЕ ОСИ (03.12.2026) — «у каждого сайта свой почерк», а не один шаблон
     с вариантами. Приходят из config\design-map.json (design.*):
       grid     — система сетки страницы: classic | magazine | bands | bento |
                  narrow | split. Это ритм всей страницы, а не порядок блоков;
       imgStyle — подача фотографий: plain | framed | arch | tilt | duotone;
       hue      — собственный оттенок акцента сайта (градусы сдвига от цвета
                  темы): у 63 проектов свои оттенки, а не 6 общих;
       blocks   — СВОЙ набор и порядок блоков страницы для этого проекта
                  (hero, advantages, services, pricing, how, gallery, reviews,
                  faq, form-request, contacts). */
  var GRID = String(DESIGN.grid || 'classic');
  var IMGSTYLE = String(DESIGN.imgStyle || 'plain');
  var SITE_HUE = Number(DESIGN.hue || 0);
  var BLOCKS = (Array.isArray(DESIGN.blocks) && DESIGN.blocks.length)
    ? DESIGN.blocks.map(function (x) { return String(x); }) : null;

  /* ЛИЧНОСТЬ САЙТА — независимые от механики оси разнообразия.
     Задаётся в config\design-map.json (design.shape / design.display /
     design.texture / design.motion) и подставляется сборкой. */
  var SHAPE = String(DESIGN.shape || 'soft');
  var DISPLAY = String(DESIGN.display || 'unbounded');
  var DISPLAY_WEIGHT = String(DESIGN.displayWeight || 'heavy');
  var TEXTURE = String(DESIGN.texture || 'none');
  var MOTION = String(DESIGN.motion || 'full');

  /* СТИЛЬ САЙТА (04.12.2026) — новая ось разнообразия. Взята из словаря
     referest.ru: ретро, брутализм, флэт, монохром, крупная типографика,
     градиент. Стиль меняет ГЕОМЕТРИЮ, поверхности и типографику — тот
     самый «почерк», который отличает штучную работу от шаблона с вариантами.
     Приходит из config\design-map.json (design.style), ставится атрибутом
     data-style на <html>, читает его CSS (style.css, блок 28). */
  var STYLES = ['soft', 'mono', 'brutal', 'retro', 'gradient', 'flat', 'bold'];
  var STYLE = String(DESIGN.style || 'soft').toLowerCase();
  if (STYLES.indexOf(STYLE) < 0) { STYLE = 'soft'; }
  /* Вариативность внутри семейства route: 'diagram' — авторский чертёж
     маршрута на canvas (по умолчанию), 'steps' — крупные шаги процесса
     без чертежа. Обе формы показывают одни и те же этапы из контента. */
  var ROUTE_STYLE = String(DESIGN.routeStyle || 'diagram');
  if (ROUTE_STYLE !== 'steps') { ROUTE_STYLE = 'diagram'; }
  var EST = DESIGN.estimate || {};
  var PL = DESIGN.plan || {};

  /* палитра чертежа */
  var DP = {
    sheet:   '#0b1016',
    grid:    'rgba(126,163,196,0.10)',
    gridBig: 'rgba(126,163,196,0.18)',
    wall:    '#dbe6f2',
    wallIn:  '#9fb3c8',
    room:    'rgba(126,163,196,0.05)',
    text:    '#9fb3c8',
    textDim: '#6d8098',
    orange:  '#ff7a45',
    cyan:    '#7fd1e8',
    green:   '#4fd1a5',
    yellow:  '#ffd166',
    dimLine: 'rgba(159,179,200,0.55)'
  };

  /* Палитра для бумаги: тот же чертёж, но тёмные линии по белому листу.
     В комплекте листов печатная версия — не «скриншот тёмного сайта»,
     а документ: поэтому перед печатью чертёж перерисовывается. */
  var DP_PRINT = {
    sheet:   '#ffffff',
    grid:    'rgba(0,0,0,0.13)',
    gridBig: 'rgba(0,0,0,0.22)',
    wall:    '#242424',
    wallIn:  '#5c5c5c',
    room:    '#f7f7f7',
    text:    '#1a1a1a',
    textDim: '#4c4c4c',
    orange:  '#b8431a',
    cyan:    '#2a6ea8',
    green:   '#0f6e4e',
    yellow:  '#8c6408',
    dimLine: 'rgba(0,0,0,0.45)'
  };
  /* штриховка зон: на экране светлее, на бумаге плотнее */
  var ZP_DARK = {
    all: 'rgba(255,122,69,0.16)', wet: 'rgba(79,209,165,0.30)',
    demo: 'rgba(255,209,102,0.26)', walls: 'rgba(127,209,232,0.16)',
    ceiling: 'rgba(195,166,255,0.45)'
  };
  var ZP_PRINT = {
    all: 'rgba(184,67,26,0.22)', wet: 'rgba(15,110,78,0.34)',
    demo: 'rgba(140,100,8,0.28)', walls: 'rgba(25,85,120,0.20)',
    ceiling: 'rgba(85,55,135,0.32)'
  };

  function applySkin() {
    if (IS_SHEET) { document.body.classList.add('is-sheet'); }
    if (IS_DRAFTING) {
      document.body.classList.add('is-drafting');
      document.documentElement.setAttribute('data-design', 'drafting');
    } else if (IS_PLAN) {
      document.body.classList.add('is-cleaning');
      document.documentElement.setAttribute('data-design', 'cleaning');
    }
  }

  /* --- числа по-русски ---------------------------------------------------- */
  function draftNum(v, d) {
    var n = Number(v);
    if (!isFinite(n)) { return '—'; }
    var digits = (d == null) ? 0 : d;
    var s = n.toFixed(digits);
    if (digits > 0) { s = s.replace(/0+$/, '').replace(/\.$/, ''); }
    s = s.replace('.', ',');
    var p = s.split(',');
    p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return p.join(',');
  }
  function draftMoney(v) { return draftNum(v) + ' ₽'; }
  function draftArea(v) { return draftNum(v, 1) + ' м²'; }
  /* «от 21 дня», «7–14 дней» → максимальное число дней */
  function draftDays(term) {
    var m = String(term == null ? '' : term).match(/\d+/g);
    if (!m) { return 0; }
    var max = 0;
    for (var i = 0; i < m.length; i++) {
      var v = parseInt(m[i], 10);
      if (v > max) { max = v; }
    }
    return max;
  }

  /* --- сетка помещений ----------------------------------------------------
     Плоская застройка «нарезкой»: прямоугольник делится пропорционально
     долям комнат, каждый раз — по длинной стороне. Получается набор
     прямоугольных помещений, как в настоящем плане. Одновременно
     считаются внутренние стены (отрезы) — из них потом получается
     площадь стен: S = длина стен × высота потолков. */
  function draftSlice(rect, rooms, cuts) {
    if (!rooms.length) { return []; }
    if (rooms.length === 1) { return [{ room: rooms[0], r: rect }]; }
    var total = 0;
    rooms.forEach(function (r) { total += r.share; });
    var acc = 0, i = 0;
    for (i = 0; i < rooms.length - 1; i++) {
      acc += rooms[i].share;
      if (acc >= total / 2) { break; }
    }
    /* деление обязано оставить в обеих половинах хотя бы по одной комнате:
       если сумма долей не набрала половину, i уходит на последнюю комнату,
       вторая половина выходит пустой и рекурсия не заканчивается */
    if (i > rooms.length - 2) { i = rooms.length - 2; }
    var a = rooms.slice(0, i + 1), b = rooms.slice(i + 1);
    var sa = 0;
    a.forEach(function (r) { sa += r.share; });
    var frac = total ? sa / total : 0.5;
    var res = [];
    if (rect.w >= rect.h) {
      var cut = rect.x + rect.w * frac;
      cuts.push({ x1: cut, y1: rect.y, x2: cut, y2: rect.y + rect.h, len: rect.h });
      res = res.concat(draftSlice({ x: rect.x, y: rect.y, w: cut - rect.x, h: rect.h }, a, cuts));
      res = res.concat(draftSlice({ x: cut, y: rect.y, w: rect.x + rect.w - cut, h: rect.h }, b, cuts));
    } else {
      var cutY = rect.y + rect.h * frac;
      cuts.push({ x1: rect.x, y1: cutY, x2: rect.x + rect.w, y2: cutY, len: rect.w });
      res = res.concat(draftSlice({ x: rect.x, y: rect.y, w: rect.w, h: cutY - rect.y }, a, cuts));
      res = res.concat(draftSlice({ x: rect.x, y: cutY, w: rect.w, h: rect.y + rect.h - cutY }, b, cuts));
    }
    return res;
  }
  function draftPlan(area) {
    var rooms = EST.rooms || [];
    if (!rooms.length) { return null; }
    var W = Math.sqrt(1.36 * area), H = area / W;   /* пропорция плана ~1:1.36 */
    var cuts = [];
    var list = draftSlice({ x: 0, y: 0, w: W, h: H }, rooms, cuts);
    var wallLen = 2 * (W + H);
    cuts.forEach(function (c) { wallLen += c.len; });
    var areaById = {};
    list.forEach(function (it) { areaById[it.room.id] = it.r.w * it.r.h; });
    var wet = 0, demo = 0;
    (EST.wetRooms || []).forEach(function (id) { wet += areaById[id] || 0; });
    (EST.demoRooms || []).forEach(function (id) { demo += areaById[id] || 0; });
    return {
      w: W, h: H, list: list, cuts: cuts,
      wallArea: wallLen * (EST.height || 2.7),
      wetArea: wet, demoArea: demo
    };
  }
  function draftZoneArea(plan, zone, area) {
    switch (zone) {
      case 'walls':   return plan.wallArea;
      case 'wet':     return plan.wetArea;
      case 'demo':    return plan.demoArea;
      case 'ceiling': return area;
      default:        return area;
    }
  }
  function draftZoneName(zone) {
    switch (zone) {
      case 'walls':   return 'стены, S = P × ' + draftNum(EST.height || 2.7, 1) + ' м';
      case 'wet':     return 'кухня и санузел';
      case 'demo':    return 'кухня, санузел, прихожая';
      case 'ceiling': return 'потолок';
      default:        return 'весь объект';
    }
  }

  /* --- разметка секции «Смета» -------------------------------------------- */
  function renderEstimate() {
    if (!IS_DRAFTING || !EST.modes || !EST.modes.length) { return; }
    var sec = el('section', 'section section--estimate');
    sec.id = 'estimate';
    var wrap = el('div', 'wrap');
    var head = el('div', 'section__head');
    head.innerHTML =
      '<div><p class="eyebrow">' + esc(EST.eyebrow || '') + '</p>' +
      '<h2 class="h-lg">' + esc(EST.title || '') + '</h2></div>' +
      '<div class="section__head__lead"><p class="lead">' + esc(EST.lead || '') + '</p></div>';
    wrap.appendChild(head);

    var box = el('div', 'est');
    box.innerHTML =
      '<div class="est__sheet">' +
        '<div class="est__bar"><span class="est__barTag" id="estBarTag">Смета</span>' +
        '<span class="est__barState" id="estState">Эскиз</span></div>' +
        '<div class="est__canvasWrap">' +
        '<canvas class="est__canvas" id="estCanvas" role="img" aria-label="План объекта с зонами работ"></canvas></div>' +
        '<div class="est__legend" id="estLegend"></div>' +
      '</div>' +
      '<div class="est__panel">' +
        '<div class="est__ctrl">' +
          '<div class="est__block"><span class="est__label">Вид ремонта</span>' +
            '<div class="est__chips" id="estModes"></div></div>' +
          '<div class="est__block">' +
            '<label class="est__areaHead" for="estArea"><span class="est__label">Площадь объекта</span>' +
            '<b id="estAreaVal">—</b></label>' +
            '<input type="range" class="est__range" id="estArea" aria-label="Площадь объекта в м²">' +
            '<div class="est__scale"><span>—</span><span>—</span></div>' +
          '</div>' +
          '<div class="est__block"><span class="est__label">Состав работ</span>' +
            '<div class="est__works" id="estWorks"></div></div>' +
        '</div>' +
        '<div class="est__out">' +
          '<div class="est__sum"><span class="est__label">Смета по ведомости</span><b id="estTotal">—</b></div>' +
          '<div class="est__term"><span class="est__label">Срок работ</span><b id="estDays">—</b></div>' +
        '</div>' +
        '<div class="est__womWrap"><table class="wom">' +
          '<thead><tr><th>№</th><th>Работа</th><th>Объём</th><th>Ставка</th><th>Сумма</th></tr></thead>' +
          '<tbody id="estWom"></tbody></table></div>' +
        '<div class="est__ganttWrap"><span class="est__label">График работ</span>' +
          '<div id="estGantt"></div></div>' +
        '<p class="est__note">' + esc(EST.note || '') + '</p>' +
        '<a class="btn btn--block" href="#form-request">Заказать замер</a>' +
        '<button type="button" class="est__printBtn" id="estPrint">Печать комплекта</button>' +
      '</div>';
    wrap.appendChild(box);
    sec.appendChild(wrap);
    var main = document.getElementById('main');
    if (main) { main.appendChild(sec); }
  }

  /* --- порядок листов по фактической странице ------------------------------- */
  /* Номер листа считается по тому порядку, в каком секции идут на странице,
     а не по порядку в design.sheets: компоновка переставляет секции, и номера
     в оглавлении, в штампах и на самой странице должны совпадать. */
  function draftSheetOrder() {
    var sheets = (DESIGN && DESIGN.sheets) || [];
    var main = document.getElementById('main');
    var pos = {};
    if (main) {
      var secs = main.querySelectorAll('section');
      for (var i = 0; i < secs.length; i++) {
        var s = secs[i];
        if (!s.id) { continue; }
        if (s.hidden || s.getAttribute('data-layout-hidden') === '1') { continue; }
        pos[s.id] = i;
      }
    }
    var on = sheets.filter(function (sh) { return pos[sh.id] !== undefined; });
    on.sort(function (a, b) { return pos[a.id] - pos[b.id]; });
    return on;
  }

  /* --- оглавление комплекта (в шапку обложки) ---------------------------- */
  function renderDraftIndex() {
    if (!IS_SHEET) { return; }
    var sheets = draftSheetOrder();
    var host = document.querySelector('#hero .wrap');
    if (!sheets.length || !host) { return; }
    var idx = DESIGN.index || {};
    var box = el('div', 'sheetIndex');
    box.innerHTML =
      '<div class="sheetIndex__head">' +
        '<span class="est__label">' + esc(idx.eyebrow || '') + '</span>' +
        '<h2 class="h-md">' + esc(idx.title || '') + '</h2>' +
        '<p class="lead">' + esc(idx.lead || '') + '</p>' +
      '</div>' +
      '<ol class="sheetIndex__list">' + sheets.map(function (s, i) {
        return '<li class="sheetIndex__item"><a href="#' + esc(s.id) + '">' +
          '<span class="sheetIndex__n">' + String(i + 1).padStart(2, '0') + '</span>' +
          '<span class="sheetIndex__name">' + esc(s.name) + '</span>' +
          '<span class="sheetIndex__note">' + esc(s.note || '') + '</span>' +
          '</a></li>';
      }).join('') + '</ol>';
    host.appendChild(box);
  }

  /* --- штамп листа на каждой секции --------------------------------------- */
  function renderSheetTags() {
    if (!IS_SHEET) { return; }
    var sheets = draftSheetOrder();
    sheets.forEach(function (sh, i) {
      var sec = document.getElementById(sh.id);
      if (!sec) { return; }
      var host = sec.querySelector('.section__head > div') ||
        sec.querySelector('.hero__copy') ||
        sec.querySelector('.cta-aside');
      if (!host) { return; }
      var tag = el('span', 'sheet__tag', 'Лист ' + String(i + 1).padStart(2, '0') + ' · ' + sh.name);
      host.insertBefore(tag, host.firstChild);
      /* на листе самой сметы номер листа дублируется в шапке чертежа */
      if (sh.id === 'estimate') {
        var barTag = document.getElementById('estBarTag');
        if (barTag) { barTag.textContent = 'Смета · лист ' + String(i + 1).padStart(2, '0'); }
      }
    });
  }

  /* ==========================================================================
     БЛОК 21 — ЖИВАЯ СМЕТА: чертёж, ведомость, график
     Чертёж — не картинка: комнаты нарезаны по долям площади, зоны работ
     подсвечены штриховкой, объёмы для ведомости берутся из тех же
     координат, срок собирается из сроков прайса.
     ====================================================================== */
  var ZONE_COLOR = {
    all:     '#ff7a45',
    wet:     '#4fd1a5',
    demo:    '#ffd166',
    walls:   '#7fd1e8',
    ceiling: '#c3a6ff'
  };
  var ZONE_LEGEND = {
    all:     'черновая отделка — весь объект',
    wet:     'плитка — кухня и санузел',
    demo:    'демонтаж — кухня, санузел, прихожая',
    walls:   'штукатурка и покраска — стены',
    ceiling: 'потолки — весь потолок'
  };

  function initEstimate() {
    var sec = document.getElementById('estimate');
    if (!sec) { return; }
    var cv = $('#estCanvas', sec);
    var modesBox = $('#estModes', sec);
    var worksBox = $('#estWorks', sec);
    var areaIn = $('#estArea', sec);
    var areaVal = $('#estAreaVal', sec);
    var totalEl = $('#estTotal', sec);
    var daysEl = $('#estDays', sec);
    var womBox = $('#estWom', sec);
    var ganttBox = $('#estGantt', sec);
    var legendBox = $('#estLegend', sec);
    var stateEl = $('#estState', sec);
    if (!cv || !modesBox) { return; }
    var ctx = cv.getContext('2d');

    var modes = EST.modes || [];
    var works = EST.works || [];
    var st = {
      area: EST.start || 54,
      mode: modes[0] ? modes[0].id : '',
      picked: {},
      plan: null,
      appear: 0,
      total: 0, totalShown: 0,
      focusZone: '',
      printMode: false,
      visible: false,
      dirty: true,
      raf: 0, last: 0
    };
    st.picked.tile = true;   /* плитка по умолчанию: на плане сразу видна зона */

    function mode() {
      for (var i = 0; i < modes.length; i++) { if (modes[i].id === st.mode) { return modes[i]; } }
      return modes[0] || {};
    }
    function included() {
      var map = {};
      (mode().includes || []).forEach(function (id) { map[id] = true; });
      return map;
    }
    function activeZones() {
      var inc = included();
      var on = {};
      works.forEach(function (w) {
        if (inc[w.id] || st.picked[w.id]) { on[w.zone] = true; }
      });
      return Object.keys(on);
    }

    /* --- расчёт ------------------------------------------------------------ */
    function calc() {
      var plan = draftPlan(st.area);
      var m = mode();
      var inc = included();
      var rows = [];
      /* ставки может не быть вовсе (нет прайса) — тогда показываем «по смете», а не ноль */
      var hasBase = Number(m.rate) > 0;
      var total = hasBase ? m.rate * st.area : 0;
      rows.push({
        name: 'Базовый ремонт — ' + m.name,
        vol: draftNum(st.area, 0) + ' м²',
        zone: 'весь объект',
        zoneId: 'all',
        rate: hasBase ? (draftNum(m.rate, 0) + ' ₽/м²') : 'по смете',
        sum: hasBase ? total : null,
        included: false
      });
      var workDays = 0, segs = [];
      works.forEach(function (w) {
        var isInc = !!inc[w.id];
        if (!isInc && !st.picked[w.id]) { return; }
        var qty = draftZoneArea(plan, w.zone, st.area);
        var hasRate = Number(w.rate) > 0;
        var sum = hasRate ? qty * w.rate : 0;
        var days = draftDays(w.term);
        if (!isInc) {
          if (hasBase && sum) { total += sum; }
          workDays += days;
          segs.push({ name: w.name, days: days, zone: w.zone });
        }
        rows.push({
          name: w.name,
          vol: draftNum(qty, 1) + ' м²',
          zone: draftZoneName(w.zone),
          zoneId: w.zone,
          rate: hasRate ? (draftNum(w.rate, 0) + ' ₽/м²') : 'по смете',
          sum: isInc ? null : (hasRate ? sum : null),
          included: isInc
        });
      });
      var baseDays = draftDays(m.term);
      return {
        plan: plan, rows: rows, total: hasBase ? total : null,
        days: Math.max(baseDays, workDays),
        baseDays: baseDays, workDays: workDays, segs: segs
      };
    }

    /* --- ведомость, график, легенда ---------------------------------------- */
    function renderDom(c) {
      if (womBox) {
        womBox.innerHTML = c.rows.map(function (r, i) {
          var cls = [];
          if (r.included) { cls.push('is-inc'); }
          if (st.focusZone && r.zoneId === st.focusZone) { cls.push('is-focus'); }
          return '<tr' + (cls.length ? ' class="' + cls.join(' ') + '"' : '') +
            ' data-zone="' + esc(r.zoneId || '') + '">' +
            '<td class="wom__n">' + String(i + 1).padStart(2, '0') + '</td>' +
            '<td class="wom__name"><b>' + esc(r.name) + '</b><span>' + esc(r.zone) + '</span></td>' +
            '<td class="wom__vol">' + esc(r.vol) + '</td>' +
            '<td class="wom__rate">' + esc(r.rate) + '</td>' +
            '<td class="wom__sum">' + (r.included ? '<i>входит в базу</i>' : (r.sum == null ? 'по смете' : esc(draftMoney(r.sum)))) + '</td>' +
            '</tr>';
        }).join('');
      }
      if (ganttBox) {
        var segs = c.segs;
        var maxDays = Math.max(c.days, 1);
        var html = '<div class="gantt">';
        segs.forEach(function (s) {
          var w = Math.max(6, (s.days / maxDays) * 100);
          html += '<div class="gantt__row"><span class="gantt__name">' + esc(s.name) + '</span>' +
            '<span class="gantt__bar"><i style="width:' + w.toFixed(1) + '%;background:' +
            (ZONE_COLOR[s.zone] || DP.cyan) + '"></i></span>' +
            '<span class="gantt__d">' + (s.days ? s.days + ' дн.' : 'после замера') + '</span></div>';
        });
        if (!segs.length) {
          html += '<div class="gantt__row"><span class="gantt__name">' + esc(mode().name) + '</span>' +
            '<span class="gantt__bar"><i style="width:100%;background:' + DP.cyan + '"></i></span>' +
            '<span class="gantt__d">' + (c.baseDays ? c.baseDays + ' дн.' : 'после замера') + '</span></div>';
        }
        html += '</div>';
        html += '<p class="gantt__note">' + (c.days
          ? ('Базовый вид ремонта — ' + esc(mode().term) +
            (c.workDays > c.baseDays ? '; работы по составу — ' + c.workDays + ' дней' : '') + '.')
          : 'Срок считаем после замера объекта и согласования состава работ.') + '</p>';
        ganttBox.innerHTML = html;
      }
      if (legendBox) {
        legendBox.innerHTML = activeZones().map(function (z) {
          return '<button type="button" class="est__leg' + (st.focusZone === z ? ' is-on' : '') +
            '" data-zone="' + esc(z) + '" aria-pressed="' + (st.focusZone === z ? 'true' : 'false') + '">' +
            '<i style="background:' + (ZONE_COLOR[z] || DP.cyan) + '"></i>' +
            esc(ZONE_LEGEND[z] || z) + '</button>';
        }).join('');
      }
      if (stateEl) {
        stateEl.textContent = st.focusZone
          ? ('Зона: ' + (ZONE_LEGEND[st.focusZone] || st.focusZone))
          : 'Эскиз';
      }
      if (daysEl) {
        daysEl.textContent = c.days
          ? (c.days + ' ' + plural(c.days, 'день', 'дня', 'дней'))
          : 'срок — после замера';
      }
      if (areaVal) { areaVal.textContent = draftNum(st.area, 0) + ' м²'; }
      if (cv) {
        cv.setAttribute('aria-label', 'План объекта ' + draftNum(st.area, 0) + ' м²: ' +
          (draftPlan(st.area) ? draftPlan(st.area).list.map(function (it) {
            return it.room.name + ' ' + draftNum(it.r.w * it.r.h, 1) + ' м²';
          }).join(', ') : '') +
          '. Смета ' + (c.total == null ? 'по смете' : draftMoney(c.total)) + ', срок ' +
          (c.days ? (c.days + ' ' + plural(c.days, 'день', 'дня', 'дней')) : 'после замера') + '.');
      }
    }

    /* --- чертёж ------------------------------------------------------------ */
    function paint() {
      /* палитра зависит от того, на экран это или на бумагу */
      var P = st.printMode ? DP_PRINT : DP;
      var ZP = st.printMode ? ZP_PRINT : ZP_DARK;
      var r = cv.getBoundingClientRect();
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var W = Math.max(240, Math.round(r.width));
      var H = Math.max(170, Math.round(r.height));
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      var plan = st.plan;
      if (!plan) { return; }

      var padL = 30, padR = 14, padT = 14, padB = 28;
      var availW = W - padL - padR, availH = H - padT - padB;
      var sc = Math.min(availW / plan.w, availH / plan.h);
      var ox = padL + (availW - plan.w * sc) / 2;
      var oy = padT + (availH - plan.h * sc) / 2;
      function X(m) { return ox + m * sc; }
      function Y(m) { return oy + m * sc; }

      /* сетка листа — рисуется целиком, она «подложка» */
      ctx.lineWidth = 1;
      ctx.strokeStyle = P.grid;
      ctx.beginPath();
      for (var gx = 0; gx <= plan.w + 0.001; gx += 0.5) { ctx.moveTo(X(gx), Y(0)); ctx.lineTo(X(gx), Y(plan.h)); }
      for (var gy = 0; gy <= plan.h + 0.001; gy += 0.5) { ctx.moveTo(X(0), Y(gy)); ctx.lineTo(X(plan.w), Y(gy)); }
      ctx.stroke();

      /* план проявляется слева направо, как на плоттере */
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W * st.appear, H);
      ctx.clip();

      var zones = activeZones();

      /* заливка помещений */
      plan.list.forEach(function (it) {
        ctx.fillStyle = P.room;
        ctx.fillRect(X(it.r.x), Y(it.r.y), it.r.w * sc, it.r.h * sc);
      });

      function hatch(x, y, w, h, color, spacing, vertical) {
        ctx.save();
        ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
        ctx.strokeStyle = color; ctx.lineWidth = 1;
        ctx.beginPath();
        var i;
        if (vertical) {
          for (i = -h; i < w + h; i += spacing) { ctx.moveTo(x + i, y); ctx.lineTo(x + i - h, y + h); }
        } else {
          for (i = -w; i < h + w; i += spacing) { ctx.moveTo(x, y + i); ctx.lineTo(x + w, y + i + w); }
        }
        ctx.stroke();
        ctx.restore();
      }
      function tileGrid(x, y, w, h, color, size) {
        ctx.save();
        ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
        ctx.strokeStyle = color; ctx.lineWidth = 1;
        ctx.beginPath();
        var i;
        for (i = 0; i <= w + 0.001; i += size) { ctx.moveTo(x + i, y); ctx.lineTo(x + i, y + h); }
        for (i = 0; i <= h + 0.001; i += size) { ctx.moveTo(x, y + i); ctx.lineTo(x + w, y + i); }
        ctx.stroke();
        ctx.restore();
      }

      /* зоны работ: когда выбрана зона, остальные приглушаются —
         так видно, к какой строке ведомости относится штриховка */
      function zoneAlpha(z) {
        if (!st.focusZone) { return 1; }
        return z === st.focusZone ? 1 : 0.22;
      }
      if (zones.indexOf('all') >= 0) {
        ctx.save(); ctx.globalAlpha = zoneAlpha('all');
        hatch(X(0), Y(0), plan.w * sc, plan.h * sc, ZP.all, 9, true);
        ctx.restore();
      }
      if (zones.indexOf('wet') >= 0) {
        ctx.save(); ctx.globalAlpha = zoneAlpha('wet');
        plan.list.forEach(function (it) {
          if ((EST.wetRooms || []).indexOf(it.room.id) < 0) { return; }
          tileGrid(X(it.r.x), Y(it.r.y), it.r.w * sc, it.r.h * sc, ZP.wet, Math.max(7, sc * 0.35));
        });
        ctx.restore();
      }
      if (zones.indexOf('demo') >= 0) {
        ctx.save(); ctx.globalAlpha = zoneAlpha('demo');
        plan.list.forEach(function (it) {
          if ((EST.demoRooms || []).indexOf(it.room.id) < 0) { return; }
          hatch(X(it.r.x), Y(it.r.y), it.r.w * sc, it.r.h * sc, ZP.demo, 8, false);
        });
        ctx.restore();
      }
      if (zones.indexOf('walls') >= 0) {
        ctx.save(); ctx.globalAlpha = zoneAlpha('walls');
        ctx.strokeStyle = ZP.walls;
        /* толщина не должна расти с масштабом: иначе на большом холсте
           контуры комнат превращаются в широкие полосы */
        ctx.lineWidth = Math.max(1.5, Math.min(4, 0.12 * sc));
        plan.list.forEach(function (it) {
          ctx.strokeRect(X(it.r.x), Y(it.r.y), it.r.w * sc, it.r.h * sc);
        });
        ctx.restore();
      }
      if (zones.indexOf('ceiling') >= 0) {
        ctx.save(); ctx.globalAlpha = zoneAlpha('ceiling');
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = ZP.ceiling;
        ctx.lineWidth = 1;
        ctx.strokeRect(X(0) + 3, Y(0) + 3, plan.w * sc - 6, plan.h * sc - 6);
        ctx.restore();
      }

      /* стены */
      ctx.strokeStyle = P.wall;
      ctx.lineWidth = 2.4;
      ctx.strokeRect(X(0), Y(0), plan.w * sc, plan.h * sc);
      ctx.strokeStyle = P.wallIn;
      ctx.lineWidth = 1.5;
      plan.cuts.forEach(function (c) {
        ctx.beginPath();
        ctx.moveTo(X(c.x1), Y(c.y1));
        ctx.lineTo(X(c.x2), Y(c.y2));
        ctx.stroke();
      });

      /* подписи помещений */
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      plan.list.forEach(function (it) {
        var w = it.r.w * sc, h = it.r.h * sc;
        if (w < 44 || h < 30) { return; }
        var a = it.r.w * it.r.h;
        var cx = X(it.r.x + it.r.w / 2), cy = Y(it.r.y + it.r.h / 2);
        ctx.fillStyle = P.text;
        ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        ctx.fillText(it.room.name, cx, cy - 7);
        ctx.fillStyle = P.textDim;
        ctx.font = '500 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        ctx.fillText(draftNum(a, 1) + ' м²', cx, cy + 7);
      });

      /* размерные линии */
      ctx.strokeStyle = P.dimLine;
      ctx.fillStyle = P.textDim;
      ctx.lineWidth = 1;
      var yb = Y(plan.h) + 15, xb = X(0), xb2 = X(plan.w);
      ctx.beginPath();
      ctx.moveTo(xb, yb); ctx.lineTo(xb2, yb);
      ctx.moveTo(xb, yb - 4); ctx.lineTo(xb, yb + 4);
      ctx.moveTo(xb2, yb - 4); ctx.lineTo(xb2, yb + 4);
      ctx.stroke();
      ctx.font = '500 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(draftNum(plan.w, 1) + ' м', (xb + xb2) / 2, yb - 7);

      var xl = X(0) - 14, yt = Y(0), yb2 = Y(plan.h);
      ctx.beginPath();
      ctx.moveTo(xl, yt); ctx.lineTo(xl, yb2);
      ctx.moveTo(xl - 4, yt); ctx.lineTo(xl + 4, yt);
      ctx.moveTo(xl - 4, yb2); ctx.lineTo(xl + 4, yb2);
      ctx.stroke();
      ctx.fillText(draftNum(plan.h, 1) + ' м', xl + 16, (yt + yb2) / 2);

      /* масштабная линейка */
      var sbY = Y(plan.h) + 22, sbX = X(0);
      ctx.strokeStyle = P.dimLine;
      ctx.beginPath();
      ctx.moveTo(sbX, sbY); ctx.lineTo(sbX + sc, sbY);
      ctx.moveTo(sbX, sbY - 3); ctx.lineTo(sbX, sbY + 3);
      ctx.moveTo(sbX + sc, sbY - 3); ctx.lineTo(sbX + sc, sbY + 3);
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillText('1 м', sbX + sc + 6, sbY + 1);

      ctx.restore();
    }

    /* --- пересчёт ---------------------------------------------------------- */
    function recalc(redraw) {
      var c = calc();
      st.plan = c.plan;
      st.total = c.total == null ? 0 : c.total;
      st.noTotal = (c.total == null);
      renderDom(c);
      if (redraw) { st.appear = 0; st.dirty = true; }
    }

    /* --- элементы управления ------------------------------------------------ */
    function renderModes() {
      modesBox.innerHTML = modes.map(function (m) {
        return '<button type="button" class="est__chip' + (m.id === st.mode ? ' is-on' : '') +
          '" data-mode="' + esc(m.id) + '" aria-pressed="' + (m.id === st.mode ? 'true' : 'false') + '">' +
          '<b>' + esc(m.name) + '</b><i>' +
          esc(Number(m.rate) > 0 ? (draftNum(m.rate, 0) + ' ₽/м²') : 'по смете') + '</i>' +
          (m.term ? ('<u>' + esc(m.term) + '</u>') : '') + '</button>';
      }).join('');
    }
    function renderWorks() {
      var inc = included();
      worksBox.innerHTML = works.map(function (w) {
        var isInc = !!inc[w.id];
        var on = isInc || !!st.picked[w.id];
        return '<label class="work' + (isInc ? ' is-inc' : '') + '" for="w-' + esc(w.id) + '">' +
          '<input type="checkbox" id="w-' + esc(w.id) + '" data-work="' + esc(w.id) + '"' +
          (on ? ' checked' : '') + (isInc ? ' disabled' : '') + '>' +
          '<span class="work__box" aria-hidden="true"></span>' +
          '<span class="work__body"><b>' + esc(w.name) + '</b>' +
          '<i>' + esc(Number(w.rate) > 0 ? (draftNum(w.rate, 0) + ' ₽/м²') : 'по смете') +
          (w.term ? (' · ' + esc(w.term)) : '') +
          (isInc ? ' · входит в «' + esc(mode().name) + '»' : '') + '</i></span>' +
          '</label>';
      }).join('');
    }

    if (areaIn) {
      areaIn.min = EST.min != null ? EST.min : 20;
      areaIn.max = EST.max != null ? EST.max : 160;
      areaIn.step = EST.step != null ? EST.step : 1;
      areaIn.value = st.area;
      var scale = areaIn.parentNode.querySelector('.est__scale');
      if (scale) {
        scale.innerHTML = '<span>' + draftNum(areaIn.min, 0) + ' м²</span><span>' +
          draftNum(areaIn.max, 0) + ' м²</span>';
      }
      areaIn.addEventListener('input', function () {
        st.area = parseInt(areaIn.value, 10) || st.area;
        recalc(true);
      });
    }
    modesBox.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.est__chip') : null;
      if (!btn) { return; }
      st.mode = btn.getAttribute('data-mode');
      renderModes();
      renderWorks();
      recalc(true);
    });
    worksBox.addEventListener('change', function (e) {
      var inp = e.target;
      if (!inp || !inp.getAttribute) { return; }
      var id = inp.getAttribute('data-work');
      if (!id) { return; }
      st.picked[id] = !!inp.checked;
      recalc(true);
    });

    /* Связь ведомости с чертежом: легенда и строки ведомости подсвечивают зону.
       В ведомости зона названа словами («стены, S = P × 2,7 м»), на чертеже это
       конкретная заштрихованная область — и то и другое теперь одно и то же. */
    if (legendBox) {
      legendBox.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('.est__leg') : null;
        if (!b) { return; }
        var z = b.getAttribute('data-zone');
        st.focusZone = (st.focusZone === z) ? '' : z;
        recalc(false);
        st.dirty = true;
      });
    }
    if (womBox) {
      womBox.addEventListener('mouseover', function (e) {
        var tr = e.target.closest ? e.target.closest('tr[data-zone]') : null;
        if (!tr) { return; }
        var z = tr.getAttribute('data-zone');
        if (z && z !== st.focusZone) { st.focusZone = z; st.dirty = true; }
      });
      womBox.addEventListener('mouseleave', function () {
        if (st.focusZone) { st.focusZone = ''; st.dirty = true; }
      });
    }

    renderModes();
    renderWorks();
    recalc(false);
    st.totalShown = st.total;

    /* --- анимация ----------------------------------------------------------- */
    function tick(ts) {
      if (!st.last) { st.last = ts; }
      var dt = (ts - st.last) / 1000; st.last = ts;
      /* Счёт итога ведём всегда, а не только когда секция в кадре: иначе при
         быстром пересчёте (сменили вид ремонта, тронули ползунок) человек
         видел бы старую сумму — число счёта просто не догонял бы. */
      if (st.noTotal) {
        if (totalEl && totalEl.textContent !== 'по смете') {
          totalEl.textContent = 'по смете';
          st.dirty = true;
        }
      } else {
        var diff = st.total - st.totalShown;
        if (Math.abs(diff) > 0.5) {
          st.totalShown += diff * Math.min(1, dt * 8);
          if (totalEl) { totalEl.textContent = draftMoney(st.totalShown); }
          st.dirty = true;
        } else if (st.totalShown !== st.total) {
          st.totalShown = st.total;
          if (totalEl) { totalEl.textContent = draftMoney(st.total); }
          st.dirty = true;
        }
      }
      if (st.visible && st.appear < 1) { st.appear = Math.min(1, st.appear + dt / 0.85); st.dirty = true; }
      if (st.dirty) { paint(); st.dirty = false; }
      st.raf = requestAnimationFrame(tick);
    }
    if (totalEl) { totalEl.textContent = st.noTotal ? 'по смете' : draftMoney(st.total); }

    if (window.IntersectionObserver) {
      try {
        new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (e.isIntersecting) { st.visible = true; st.dirty = true; }
          });
        }, { threshold: 0.15 }).observe(sec);
      } catch (e) { st.visible = true; }
    } else { st.visible = true; }
    window.addEventListener('resize', function () { st.dirty = true; });

    st.raf = requestAnimationFrame(tick);

    /* Печать комплекта: перед печатью чертёж перерисовывается под бумагу
       (тёмные линии по белому листу), после — возвращается экранный вид. */
    try {
      window.addEventListener('beforeprint', function () {
        st.printMode = true; st.dirty = true; paint();
      });
      window.addEventListener('afterprint', function () {
        st.printMode = false; st.dirty = true; paint();
      });
    } catch (e) { }
    var printBtn = document.getElementById('estPrint');
    if (printBtn) {
      printBtn.addEventListener('click', function () {
        try { window.print(); } catch (e) { }
      });
    }
  }

/* ==========================================================================
   БЛОК 23 — ПЛАН УБОРКИ (skin: cleaning)
   Другая механика для другой отрасли: не «смета по прайсу за м²», а план
   помещения с зонами уборки, составом работ в базе и поштучными работами.
   На плане видно маршрут бригады: зоны пронумерованы по порядку работ
   (сверху вниз). Все цены и сроки — из прайса проекта.
   ====================================================================== */
  var CPL = {
    paper: '#f4f1ea',
    ink: '#1d242a',
    muted: '#6a7480',
    line: '#d8d1c2',
    grid: 'rgba(29,36,42,0.07)',
    room: '#ffffff',
    wall: '#2a3239',
    wallIn: '#8a939b',
    text: '#1d242a',
    textDim: '#6a7480',
    accent: '#0f8f86'
  };
  var CZONE = {
    ceiling: '#7c5cbf',
    walls:   '#3f7fbf',
    wet:     '#0f8f86',
    kitchen: '#c9722c',
    floor:   '#b08948',
    glass:   '#4aa3c7'
  };
  var CZONE_LEGEND = {
    ceiling: 'потолки и верхние зоны',
    walls:   'стены и детали',
    wet:     'санузел',
    kitchen: 'кухня и техника',
    floor:   'полы',
    glass:   'окна и стёкла'
  };
  /* порядок работ бригады: сверху вниз */
  var CSTAGE = ['ceiling', 'walls', 'wet', 'kitchen', 'floor', 'glass'];

  function planNum(v, d) { return draftNum(v, d); }
  function planMoney(v) { return draftNum(v) + ' ₽'; }

  /* условная планировка: комнаты нарезаны по долям, как на чертеже */
  function planPlan() {
    var rooms = PL.rooms || [];
    if (!rooms.length) { return null; }
    var W = 8.6, H = 6.4;
    var cuts = [];
    var list = draftSlice({ x: 0, y: 0, w: W, h: H }, rooms, cuts);
    return { w: W, h: H, list: list, cuts: cuts };
  }
  function planRoomById(plan, id) {
    var hit = null;
    plan.list.forEach(function (it) { if (it.room.id === id) { hit = it; } });
    return hit;
  }

  function planStages(included) {
    var out = [];
    CSTAGE.forEach(function (z) { if (included.indexOf(z) >= 0) { out.push(z); } });
    return out;
  }

  function planHoursText(h) {
    if (h >= 8) { return 'от 1 дня'; }
    return h + ' ' + plural(h, 'час', 'часа', 'часов');
  }

  /* --- разметка секции ---------------------------------------------------- */
  function renderPlan() {
    if (!IS_PLAN || !PL.modes || !PL.modes.length) { return; }
    var sec = el('section', 'section section--plan');
    sec.id = 'plan';
    var wrap = el('div', 'wrap');
    var head = el('div', 'section__head');
    head.innerHTML =
      '<div><p class="eyebrow">' + esc(PL.eyebrow || '') + '</p>' +
      '<h2 class="h-lg">' + esc(PL.title || '') + '</h2></div>' +
      '<div class="section__head__lead"><p class="lead">' + esc(PL.lead || '') + '</p></div>';
    wrap.appendChild(head);

    var box = el('div', 'pln');
    box.innerHTML =
      '<div class="pln__sheet">' +
        '<div class="pln__bar"><span class="pln__barTag" id="plnBarTag">План уборки</span>' +
        '<span class="pln__barState" id="plnState">Черновик</span></div>' +
        '<div class="pln__canvasWrap">' +
        '<canvas class="pln__canvas" id="plnCanvas" role="img" aria-label="План помещения с зонами уборки"></canvas></div>' +
        '<div class="pln__legend" id="plnLegend"></div>' +
      '</div>' +
      '<div class="pln__panel">' +
        '<div class="pln__ctrl">' +
          '<div class="pln__block"><span class="pln__label">Вид уборки</span>' +
            '<div class="pln__chips" id="plnModes"></div></div>' +
          '<div class="pln__block"><span class="pln__label">Объём работ</span>' +
            '<div class="pln__counters" id="plnCounters"></div></div>' +
          '<div class="pln__block"><span class="pln__label">Дополнительные работы</span>' +
            '<div class="pln__works" id="plnWorks"></div></div>' +
        '</div>' +
        '<div class="pln__out">' +
          '<div class="pln__sum"><span class="pln__label">Стоимость по прайсу</span><b id="plnTotal">—</b></div>' +
          '<div class="pln__term"><span class="pln__label">Время работы</span><b id="plnHours">—</b></div>' +
        '</div>' +
        '<div class="pln__womWrap"><table class="wom">' +
          '<thead><tr><th>№</th><th>Работа</th><th>Объём</th><th>Ставка</th><th>Сумма</th></tr></thead>' +
          '<tbody id="plnWom"></tbody></table></div>' +
        '<div class="pln__routeWrap"><span class="pln__label">Маршрут бригады</span>' +
          '<div id="plnRoute"></div></div>' +
        '<p class="pln__note">' + esc(PL.note || '') + '</p>' +
        '<a class="btn btn--block" href="#form-request">Заказать уборку</a>' +
      '</div>';
    wrap.appendChild(box);
    sec.appendChild(wrap);
    var main = document.getElementById('main');
    if (main) { main.appendChild(sec); }
  }

  /* --- расчёт и отрисовка -------------------------------------------------- */
  function initPlan() {
    var sec = document.getElementById('plan');
    if (!sec) { return; }
    var cv = $('#plnCanvas', sec);
    var modesBox = $('#plnModes', sec);
    var countersBox = $('#plnCounters', sec);
    var worksBox = $('#plnWorks', sec);
    var legendBox = $('#plnLegend', sec);
    var womBox = $('#plnWom', sec);
    var routeBox = $('#plnRoute', sec);
    var totalEl = $('#plnTotal', sec);
    var hoursEl = $('#plnHours', sec);
    var stateEl = $('#plnState', sec);
    if (!cv || !modesBox) { return; }
    var ctx = cv.getContext('2d');

    var modes = PL.modes || [];
    var works = PL.works || [];
    var counters = PL.counters || [];
    var st = {
      mode: modes[0] ? modes[0].id : '',
      counts: {},
      picked: {},
      focusZone: '',
      visible: false,
      dirty: true,
      raf: 0, last: 0
    };
    counters.forEach(function (c) { st.counts[c.id] = 0; });

    function mode() {
      for (var i = 0; i < modes.length; i++) { if (modes[i].id === st.mode) { return modes[i]; } }
      return modes[0] || {};
    }
    function included() { return mode().includes || []; }
    function activeZones() {
      var inc = included();
      return planStages(inc);
    }
    function counterFor(workId) {
      for (var i = 0; i < counters.length; i++) { if (counters[i].work === workId) { return counters[i]; } }
      return null;
    }

    /* --- расчёт ------------------------------------------------------------ */
    function calc() {
      var m = mode();
      var rows = [];
      /* цена бывает числом (за объект) или текстом-ставкой («от 200 ₽/м²» из прайса клиента) */
      var hasPrice = Number(m.price) > 0;
      var mRate = m.rateText || (hasPrice ? ('от ' + planMoney(m.price)) : 'по запросу');
      var total = hasPrice ? m.price : 0;
      var hours = m.hours || 0;
      rows.push({
        name: m.name, zone: m.note || '', zoneId: '',
        vol: hasPrice ? 'за объект' : (m.unit || 'по площади'),
        rate: mRate, sum: hasPrice ? m.price : null, included: true
      });
      works.forEach(function (w) {
        if (!st.picked[w.id]) { return; }
        var c = counterFor(w.id);
        var n = c ? (st.counts[c.id] || 0) : 0;
        if (n <= 0) { return; }
        var hasRate = Number(w.rate) > 0;
        var sum = hasRate ? w.rate * n : 0;
        if (hasPrice && hasRate) { total += sum; }
        hours += (w.hours || 0);
        rows.push({
          name: w.name, zone: w.note || '', zoneId: w.zone || '',
          vol: n + ' ' + (c ? c.unit : ''),
          rate: hasRate ? (planMoney(w.rate) + '/' + (c ? c.unit : '')) : 'по запросу',
          sum: hasRate ? sum : null, included: false
        });
      });
      return { rows: rows, total: hasPrice ? total : null, hours: hours, stages: activeZones() };
    }

    /* --- ведомость, маршрут, легенда ---------------------------------------- */
    function renderDom(c) {
      if (womBox) {
        womBox.innerHTML = c.rows.map(function (r, i) {
          var cls = [];
          if (r.included) { cls.push('is-inc'); }
          if (st.focusZone && r.zoneId === st.focusZone) { cls.push('is-focus'); }
          return '<tr' + (cls.length ? ' class="' + cls.join(' ') + '"' : '') +
            ' data-zone="' + esc(r.zoneId || '') + '">' +
            '<td class="wom__n">' + String(i + 1).padStart(2, '0') + '</td>' +
            '<td class="wom__name"><b>' + esc(r.name) + '</b><span>' + esc(r.zone) + '</span></td>' +
            '<td class="wom__vol">' + esc(r.vol) + '</td>' +
            '<td class="wom__rate">' + esc(r.rate) + '</td>' +
            '<td class="wom__sum">' + (r.included ? '<i>входит в стоимость</i>' : (r.sum == null ? 'по запросу' : esc(planMoney(r.sum)))) + '</td>' +
            '</tr>';
        }).join('');
      }
      if (routeBox) {
        routeBox.innerHTML = '<ol class="pln__route">' + c.stages.map(function (z, i) {
          return '<li class="pln__routeItem' + (st.focusZone === z ? ' is-focus' : '') + '" data-zone="' + esc(z) + '">' +
            '<span class="pln__routeN">' + (i + 1) + '</span>' +
            '<span class="pln__routeName">' + esc(CZONE_LEGEND[z] || z) + '</span></li>';
        }).join('') + '</ol>';
      }
      if (legendBox) {
        legendBox.innerHTML = activeZones().map(function (z) {
          return '<button type="button" class="pln__leg' + (st.focusZone === z ? ' is-on' : '') +
            '" data-zone="' + esc(z) + '" aria-pressed="' + (st.focusZone === z ? 'true' : 'false') + '">' +
            '<i style="background:' + CZONE[z] + '"></i>' + esc(CZONE_LEGEND[z] || z) + '</button>';
        }).join('');
      }
      if (stateEl) {
        stateEl.textContent = st.focusZone
          ? ('Зона: ' + (CZONE_LEGEND[st.focusZone] || st.focusZone))
          : 'Черновик';
      }
      if (hoursEl) { hoursEl.textContent = c.hours ? planHoursText(c.hours) : 'срок — после осмотра'; }
      if (totalEl) { totalEl.textContent = c.total == null ? (mode().rateText || 'по запросу') : planMoney(c.total); }
      if (cv) {
        cv.setAttribute('aria-label', 'План помещения. ' + (mode().name || '') + '. ' +
          'Состав: ' + c.stages.map(function (z) { return CZONE_LEGEND[z]; }).join(', ') +
          '. Стоимость ' + (c.total == null ? (mode().rateText || 'по запросу') : planMoney(c.total)) +
          ', время ' + (c.hours ? planHoursText(c.hours) : 'срок — после осмотра') + '.');
      }
    }

    /* --- чертёж ------------------------------------------------------------ */
    function paint() {
      var r = cv.getBoundingClientRect();
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var W = Math.max(240, Math.round(r.width));
      var H = Math.max(170, Math.round(r.height));
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      var plan = planPlan();
      if (!plan) { return; }
      var padL = 26, padR = 14, padT = 26, padB = 26;
      var availW = W - padL - padR, availH = H - padT - padB;
      var sc = Math.min(availW / plan.w, availH / plan.h);
      var ox = padL + (availW - plan.w * sc) / 2;
      var oy = padT + (availH - plan.h * sc) / 2;
      function X(m) { return ox + m * sc; }
      function Y(m) { return oy + m * sc; }

      var zones = activeZones();
      var stages = planStages(zones);
      function zoneAlpha(z) {
        if (!st.focusZone) { return 1; }
        /* фокус не на этапе маршрута (например, на строке ведомости) —
           приглушать нечего, план остаётся читаемым целиком */
        if (CSTAGE.indexOf(st.focusZone) < 0) { return 1; }
        return z === st.focusZone ? 1 : 0.25;
      }

      /* бумага и сетка */
      ctx.fillStyle = CPL.paper;
      ctx.fillRect(0, 0, W, H);
      ctx.lineWidth = 1;
      ctx.strokeStyle = CPL.grid;
      ctx.beginPath();
      for (var gx = 0; gx <= plan.w + 0.001; gx += 0.5) { ctx.moveTo(X(gx), Y(0)); ctx.lineTo(X(gx), Y(plan.h)); }
      for (var gy = 0; gy <= plan.h + 0.001; gy += 0.5) { ctx.moveTo(X(0), Y(gy)); ctx.lineTo(X(plan.w), Y(gy)); }
      ctx.stroke();

      function hatch(x, y, w, h, color, spacing, vertical) {
        ctx.save();
        ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
        ctx.strokeStyle = color; ctx.lineWidth = 1;
        ctx.beginPath();
        var i;
        if (vertical) {
          for (i = -h; i < w + h; i += spacing) { ctx.moveTo(x + i, y); ctx.lineTo(x + i - h, y + h); }
        } else {
          for (i = -w; i < h + w; i += spacing) { ctx.moveTo(x, y + i); ctx.lineTo(x + w, y + i + w); }
        }
        ctx.stroke();
        ctx.restore();
      }
      function tileGrid(x, y, w, h, color, size) {
        ctx.save();
        ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
        ctx.strokeStyle = color; ctx.lineWidth = 1;
        ctx.beginPath();
        var i;
        for (i = 0; i <= w + 0.001; i += size) { ctx.moveTo(x + i, y); ctx.lineTo(x + i, y + h); }
        for (i = 0; i <= h + 0.001; i += size) { ctx.moveTo(x, y + i); ctx.lineTo(x + w, y + i); }
        ctx.stroke();
        ctx.restore();
      }

      /* полы — сплошная заливка комнат */
      ctx.save(); ctx.globalAlpha = zoneAlpha('floor');
      plan.list.forEach(function (it) {
        ctx.fillStyle = CPL.room;
        ctx.fillRect(X(it.r.x), Y(it.r.y), it.r.w * sc, it.r.h * sc);
        hatch(X(it.r.x), Y(it.r.y), it.r.w * sc, it.r.h * sc, 'rgba(176,137,72,0.30)', 10, false);
      });
      ctx.restore();

      /* санузел и кухня — свои зоны по комнатам */
      var bath = planRoomById(plan, 'bath');
      if (bath && zones.indexOf('wet') >= 0) {
        ctx.save(); ctx.globalAlpha = zoneAlpha('wet');
        tileGrid(X(bath.r.x), Y(bath.r.y), bath.r.w * sc, bath.r.h * sc, 'rgba(15,143,134,0.45)', Math.max(7, sc * 0.3));
        ctx.restore();
      }
      var kitchen = planRoomById(plan, 'kitchen');
      if (kitchen && zones.indexOf('kitchen') >= 0) {
        ctx.save(); ctx.globalAlpha = zoneAlpha('kitchen');
        hatch(X(kitchen.r.x), Y(kitchen.r.y), kitchen.r.w * sc, kitchen.r.h * sc, 'rgba(201,114,44,0.34)', 9, true);
        ctx.restore();
      }

      /* стены — контуры комнат */
      if (zones.indexOf('walls') >= 0) {
        ctx.save(); ctx.globalAlpha = zoneAlpha('walls');
        ctx.strokeStyle = 'rgba(63,127,191,0.55)';
        ctx.lineWidth = Math.max(1.5, Math.min(4, 0.1 * sc));
        plan.list.forEach(function (it) {
          ctx.strokeRect(X(it.r.x), Y(it.r.y), it.r.w * sc, it.r.h * sc);
        });
        ctx.restore();
      }

      /* потолки — пунктир по периметру */
      if (zones.indexOf('ceiling') >= 0) {
        ctx.save(); ctx.globalAlpha = zoneAlpha('ceiling');
        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = 'rgba(124,92,191,0.65)';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(X(0) + 4, Y(0) + 4, plan.w * sc - 8, plan.h * sc - 8);
        ctx.restore();
      }

      /* окна — деления на внешнем контуре, по счётчику */
      var winCount = st.counts['windows'] || 0;
      if (zones.indexOf('glass') >= 0 && winCount > 0) {
        ctx.save(); ctx.globalAlpha = zoneAlpha('glass');
        ctx.strokeStyle = CZONE.glass;
        ctx.lineWidth = 3;
        var per = Math.max(1, Math.ceil(winCount / 4));
        for (var wi = 0; wi < winCount; wi++) {
          var side = wi % 4;
          var t = (Math.floor(wi / 4) + 1) / (per + 1);
          var x1, y1, x2, y2;
          if (side === 0) { x1 = X(plan.w * t); y1 = Y(0); x2 = x1; y2 = Y(0) + 14; }
          else if (side === 1) { x1 = X(plan.w); y1 = Y(plan.h * t); x2 = X(plan.w) - 14; y2 = y1; }
          else if (side === 2) { x1 = X(plan.w * (1 - t)); y1 = Y(plan.h); x2 = x1; y2 = Y(plan.h) - 14; }
          else { x1 = X(0); y1 = Y(plan.h * (1 - t)); x2 = X(0) + 14; y2 = y1; }
          ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        }
        ctx.restore();
      }

      /* стены-перегородки */
      ctx.strokeStyle = CPL.wall;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(X(0), Y(0), plan.w * sc, plan.h * sc);
      ctx.strokeStyle = CPL.wallIn;
      ctx.lineWidth = 1.4;
      plan.cuts.forEach(function (c) {
        ctx.beginPath();
        ctx.moveTo(X(c.x1), Y(c.y1));
        ctx.lineTo(X(c.x2), Y(c.y2));
        ctx.stroke();
      });

      /* номера этапов — в углу комнаты, подпись остаётся в центре:
         иначе номер накрывает название комнаты */
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      stages.forEach(function (z, i) {
        var px = null, py = null;
        if (z === 'wet' && bath) { px = X(bath.r.x) + 13; py = Y(bath.r.y) + 13; }
        else if (z === 'kitchen' && kitchen) { px = X(kitchen.r.x) + 13; py = Y(kitchen.r.y) + 13; }
        else if (z === 'ceiling') { px = X(0) + 13; py = Y(0) - 13; }
        else if (z === 'walls') { px = X(plan.w) - 13; py = Y(0) - 13; }
        else if (z === 'glass') { px = X(plan.w) - 13; py = Y(plan.h) + 13; }
        if (px === null) { return; }
        ctx.save();
        ctx.fillStyle = CPL.paper;
        ctx.beginPath(); ctx.arc(px, py, 9, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = CZONE[z] || CPL.accent;
        ctx.lineWidth = 1.4; ctx.stroke();
        ctx.fillStyle = CPL.ink;
        ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        ctx.fillText(String(i + 1), px, py + 0.5);
        ctx.restore();
      });

      /* подписи комнат */
      plan.list.forEach(function (it) {
        var w = it.r.w * sc, h = it.r.h * sc;
        if (w < 40 || h < 26) { return; }
        var cx = X(it.r.x + it.r.w / 2), cy = Y(it.r.y + it.r.h / 2);
        ctx.fillStyle = CPL.text;
        ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        ctx.fillText(it.room.name, cx, cy);
      });

      /* размерные линии */
      ctx.strokeStyle = 'rgba(29,36,42,0.45)';
      ctx.fillStyle = CPL.textDim;
      ctx.lineWidth = 1;
      var yb = Y(plan.h) + 14, xb = X(0), xb2 = X(plan.w);
      ctx.beginPath();
      ctx.moveTo(xb, yb); ctx.lineTo(xb2, yb);
      ctx.moveTo(xb, yb - 4); ctx.lineTo(xb, yb + 4);
      ctx.moveTo(xb2, yb - 4); ctx.lineTo(xb2, yb + 4);
      ctx.stroke();
      ctx.font = '500 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('условная планировка', (xb + xb2) / 2, yb - 6);
    }

    /* --- элементы управления ------------------------------------------------ */
    function renderModes() {
      modesBox.innerHTML = modes.map(function (m) {
        return '<button type="button" class="pln__chip' + (m.id === st.mode ? ' is-on' : '') +
          '" data-mode="' + esc(m.id) + '" aria-pressed="' + (m.id === st.mode ? 'true' : 'false') + '">' +
          '<b>' + esc(m.name) + '</b><i>' +
          esc(Number(m.price) > 0 ? ('от ' + planMoney(m.price)) : (m.rateText || 'по запросу')) + '</i>' +
          (m.term ? ('<u>' + esc(m.term) + '</u>') : '') + '</button>';
      }).join('');
    }
    function renderCounters() {
      countersBox.innerHTML = counters.map(function (c) {
        var n = st.counts[c.id] || 0;
        return '<div class="pln__counter" data-counter="' + esc(c.id) + '">' +
          '<button type="button" class="pln__cbtn" data-step="-1" aria-label="Меньше: ' + esc(c.label) + '">−</button>' +
          '<span class="pln__cval"><b>' + n + '</b> ' + esc(c.unit) + '</span>' +
          '<button type="button" class="pln__cbtn" data-step="1" aria-label="Больше: ' + esc(c.label) + '">+</button>' +
          '<span class="pln__clabel">' + esc(c.label) + '</span></div>';
      }).join('');
    }
    function renderWorks() {
      worksBox.innerHTML = works.map(function (w) {
        var c = counterFor(w.id);
        var n = c ? (st.counts[c.id] || 0) : 0;
        var on = !!st.picked[w.id] && n > 0;
        return '<label class="pln__work' + (on ? ' is-on' : '') + '" for="pw-' + esc(w.id) + '">' +
          '<input type="checkbox" id="pw-' + esc(w.id) + '" data-work="' + esc(w.id) + '"' + (on ? ' checked' : '') + '>' +
          '<span class="pln__wbox" aria-hidden="true"></span>' +
          '<span class="pln__wbody"><b>' + esc(w.name) + '</b>' +
          '<i>' + esc(Number(w.rate) > 0 ? (planMoney(w.rate) + '/' + (c ? c.unit : '')) : 'по запросу') +
          (w.term ? (' · ' + esc(w.term)) : '') + '</i>' +
          '<u>' + esc(w.note || '') + '</u></span></label>';
      }).join('');
    }
    function recalc(redraw) {
      var c = calc();
      renderDom(c);
      if (redraw) { st.dirty = true; }
    }

    countersBox.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.pln__cbtn') : null;
      if (!b) { return; }
      var box = b.closest('.pln__counter');
      if (!box) { return; }
      var id = box.getAttribute('data-counter');
      var c = null;
      counters.forEach(function (x) { if (x.id === id) { c = x; } });
      if (!c) { return; }
      var step = parseInt(b.getAttribute('data-step'), 10) || 0;
      var n = (st.counts[id] || 0) + step;
      if (n < 0) { n = 0; }
      if (n > c.max) { n = c.max; }
      st.counts[id] = n;
      renderCounters();
      renderWorks();
      recalc(true);
    });
    modesBox.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.pln__chip') : null;
      if (!b) { return; }
      st.mode = b.getAttribute('data-mode');
      renderModes();
      renderWorks();
      recalc(true);
    });
    worksBox.addEventListener('change', function (e) {
      var inp = e.target;
      if (!inp || !inp.getAttribute) { return; }
      var id = inp.getAttribute('data-work');
      if (!id) { return; }
      st.picked[id] = !!inp.checked;
      renderWorks();
      recalc(true);
    });

    /* подсветка зоны: легенда, ведомость, маршрут */
    function setFocus(z) {
      st.focusZone = (st.focusZone === z) ? '' : (z || '');
      recalc(false);
      st.dirty = true;
    }
    if (legendBox) {
      legendBox.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('.pln__leg') : null;
        if (!b) { return; }
        setFocus(b.getAttribute('data-zone'));
      });
    }
    if (routeBox) {
      routeBox.addEventListener('mouseover', function (e) {
        var li = e.target.closest ? e.target.closest('.pln__routeItem') : null;
        if (!li) { return; }
        var z = li.getAttribute('data-zone');
        if (z && z !== st.focusZone) { st.focusZone = z; st.dirty = true; }
      });
      routeBox.addEventListener('mouseleave', function () {
        if (st.focusZone) { st.focusZone = ''; st.dirty = true; }
      });
    }
    if (womBox) {
      womBox.addEventListener('mouseover', function (e) {
        var tr = e.target.closest ? e.target.closest('tr[data-zone]') : null;
        if (!tr) { return; }
        var z = tr.getAttribute('data-zone');
        if (z && z !== st.focusZone) { st.focusZone = z; st.dirty = true; }
      });
      womBox.addEventListener('mouseleave', function () {
        if (st.focusZone) { st.focusZone = ''; st.dirty = true; }
      });
    }

    renderModes();
    renderCounters();
    renderWorks();
    recalc(false);

    function tick(ts) {
      if (!st.last) { st.last = ts; }
      var dt = (ts - st.last) / 1000; st.last = ts;
      if (st.dirty) { paint(); st.dirty = false; }
      st.raf = requestAnimationFrame(tick);
    }
    if (window.IntersectionObserver) {
      try {
        new IntersectionObserver(function (entries) {
          entries.forEach(function (e) { if (e.isIntersecting) { st.visible = true; st.dirty = true; } });
        }, { threshold: 0.15 }).observe(sec);
      } catch (e) { st.visible = true; }
    }
    window.addEventListener('resize', function () { st.dirty = true; });
    st.raf = requestAnimationFrame(tick);
  }

  /* ==========================================================================
     БЛОК 24 — ОБЛОЖКА-ЛИСТ (cover sheet)
     Первый экран перестаёт быть «лендингом со штампом» и становится листом
     инженерной документации: чертёж объекта в правой колонке, размерная линия
     с настоящими цифрами прайса под заголовком, контактный лист фотографий
     и титульный блок внизу листа. Включается флагом design.cover в контенте.
     Все числа — из прайса и контента проекта, ничего не выдумано.
     ====================================================================== */
  var COVER = DESIGN.cover || null;
  var COVER_MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

  /* Обложка (чертёж маршрута работ + полоса фотографий) — НЕ для всех.
     03.12.2026: её носили все 63 проекта подряд, и именно это делало сайты
     «однотипными»: у всех был одинаковый первый экран — рамка с чертежом и
     лентой снимков. Теперь решение per-project: карта дизайна пишет
     design.cover = true только тем, кому чертёж действительно помогает
     (процессные ниши), остальным — false, и первый экран собирает архетип.
     Явное false важнее отсутствия поля: в контенте у всех стоит cover: true. */
  function coverOn() {
    if (DESIGN.cover === false) { return false; }
    return !!COVER && COVER !== false;
  }

  /* план объекта для чертежа: у ремонта — разрез по комнатам, у клининга — сетка */
/* маршрут работ блок-схемой — для обычных скинов, где нет плана объекта.
   Этапы настоящие: из шагов работы в контенте проекта. */
function coverRoute() {
  var steps = (D.steps || []).filter(function (s) { return s && s.title; });
  if (!steps.length) { return null; }
  return {
    kind: 'route',
    title: 'МАРШРУТ РАБОТ',
    nodes: steps.map(function (s, i) {
return { n: i + 1, title: String(s.title), text: String(s.text || ' ') };
    })
  };
}

function coverPlan() {
  try {
    if (IS_DRAFTING) { return draftPlan(EST.start || 54); }
    if (IS_PLAN) { return planPlan(); }
  } catch (e) { return null; }
  return coverRoute();
}

  /* размерная линия: только цифры из прайса и контента */
  function coverDims() {
    var out = [];
    if (IS_DRAFTING && EST.modes && EST.modes.length) {
      var rates = EST.modes.map(function (m) { return Number(m.rate) || 0; })
        .filter(function (v) { return v > 0; });
      if (rates.length) {
        var lo = Math.min.apply(null, rates), hi = Math.max.apply(null, rates);
        out.push({ k: 'Ставка', v: (lo === hi ? draftNum(lo) : draftNum(lo) + '–' + draftNum(hi)) + ' ₽/м²' });
        if (EST.min && EST.max) {
          out.push({ k: 'Площадь', v: draftNum(EST.min) + '–' + draftNum(EST.max) + ' м²' });
        }
      } else {
        /* прайса нет — честная формулировка вместо выдуманной ставки */
        out.push({ k: 'Смета', v: 'после замера' });
      }
      var fast = null;
      EST.modes.forEach(function (m) {
        var d = draftDays(m.term);
        if (d && (!fast || d < fast.d)) { fast = { d: d, term: m.term }; }
      });
      if (fast) { out.push({ k: 'Срок', v: fast.term }); }
      out.push({ k: 'Состав', v: (EST.works || []).length + ' ' + plural((EST.works || []).length, 'вид работы', 'вида работ', 'видов работ') });
    } else if (IS_PLAN && PL.modes && PL.modes.length) {
      var ps = PL.modes.map(function (m) { return Number(m.price) || 0; })
        .filter(function (v) { return v > 0; });
      if (ps.length) {
        out.push({ k: 'Стоимость', v: 'от ' + planMoney(Math.min.apply(null, ps)) });
      } else if (PL.coverPrice) {
        out.push({ k: 'Стоимость', v: PL.coverPrice });
      }
      var term = [];
      PL.modes.forEach(function (m) {
        var t = m.term || '';
        if (t && term.indexOf(t) < 0) { term.push(t); }
      });
      if (term.length) { out.push({ k: 'Срок', v: term.slice(0, 2).join(' / ') }); }
      out.push({ k: 'Видов уборки', v: String(PL.modes.length) });
out.push({ k: 'Помещений', v: String((PL.rooms || []).length) });
} else {
  /* обычные скины: цифры из лида и контента, ничего не выдумываем */
  var stepsN = (D.steps || []).length;
  var worksN = 0;
  (D.services || []).forEach(function (s) { worksN += (s.items || []).length; });
  var photosN = (D.gallery || []).length;
  var revsN = null, rateN = null, cardPhotosN = null;
  (D.stats || []).forEach(function (s) {
    var lb = String(s.label || '').toLowerCase();
    if (revsN === null && lb.indexOf('отзыв') >= 0) { revsN = s.value; }
    if (rateN === null && lb.indexOf('рейтинг') >= 0) { rateN = s.value; }
    /* Реальное число фото в карточке на Яндекс.Картах. Плишка «Фото» без
       уточнения читалась как «у клиента 9 фотографий» — на самом деле это
       размер подборки на сайте. Показываем число из карточки: честно и
       работает на клиента. */
    if (cardPhotosN === null && lb.indexOf('фото') >= 0 && lb.indexOf('карточ') >= 0) { cardPhotosN = s.value; }
  });
  if (stepsN) { out.push({ k: 'Этапов', v: String(stepsN) }); }
  if (worksN) { out.push({ k: 'Услуг', v: String(worksN) }); }
  if (revsN) { out.push({ k: 'Отзывов', v: String(revsN) }); }
  if (cardPhotosN) { out.push({ k: 'Фото в карточке', v: String(cardPhotosN) }); }
  else if (photosN) { out.push({ k: 'Кадров', v: String(photosN) }); }
}
return out;
}

  /* титульный блок: поля из данных компании и страницы */
  function coverStamp() {
    var comp = C || {};
    var hero = D.hero || {};
    var n = document.querySelectorAll('.sheetIndex__item').length;
    var work = (hero.title || '') + (hero.titleAccent ? ' · ' + hero.titleAccent : '');
    return [
      { k: 'Объект', v: comp.name || '' },
      { k: 'Город', v: comp.city || '' },
      { k: 'Стадия', v: 'Демоверсия' },
      { k: 'Вид работ', v: work },
      { k: n ? 'Листов' : 'Лист', v: n ? String(n) : '01' },
      { k: 'Формат', v: 'А4' }
    ];
  }

  /* три кадра для контактного листа: главное фото + два из галереи */
  function coverShots() {
    var hero = D.hero || {};
    var out = [];
    if (hero.image) {
      out.push({ src: hero.image, cap: hero.imageNote || '' });
    }
    (D.gallery || []).forEach(function (g) {
      if (out.length < 3 && g.src) { out.push({ src: g.src, cap: g.alt || '' }); }
    });
    return out.slice(0, 3);
  }

  /* --- крупные шаги процесса (телефон) ------------------------------------ */
  /* На узком экране чертёж обложки превращался в нечитаемую полосу: подписи
     этапов меньше 7 px. Для процессных ниш (route) на телефоне показываем
     те же шаги крупным списком — читается и не теряется смысл. */
  function renderCoverSteps() {
    var steps = Array.isArray(D.steps) ? D.steps : [];
    if (!steps.length) { return null; }
    var wrap = el('div', 'cover__steps');
    var head = el('div', 'cover__stepsHead');
    head.textContent = 'КАК ИДЁТ РАБОТА';
    wrap.appendChild(head);
    var list = el('ol', 'cover__stepsList');
    steps.slice(0, 5).forEach(function (s, i) {
      var li = el('li');
      li.innerHTML = '<i>' + ('0' + (i + 1)) + '</i><div class="cover__stepText">' +
        '<b>' + esc(s.title || '') + '</b>' +
        (s.text ? '<span>' + esc(s.text) + '</span>' : '') + '</div>';
      list.appendChild(li);
    });
    wrap.appendChild(list);
    return wrap;
  }

  /* --- разметка обложки ---------------------------------------------------- */
  function renderCover() {
    if (!coverOn()) { return; }
    /* Новые архетипы (photo, split, checklist, type) — не «лист инженерной
       документации»: им не нужны ни чертёж, ни размерная линия, ни титульный
       блок. Их первый экран собирает CSS (style.css, блок 26). */
    if (!IS_SHEET && (MECHANIC === 'photo' || MECHANIC === 'split' ||
                      MECHANIC === 'checklist' || MECHANIC === 'type')) {
      return;
    }
    var hero = document.getElementById('hero');
    if (!hero || hero.classList.contains('hero--cover')) { return; }
    hero.classList.add('hero--cover');

    /* размерная линия под заголовком */
    var dims = coverDims();
    var h1 = hero.querySelector('.hero__title');
    if (h1 && dims.length) {
      var dim = el('div', 'cover__dims');
      dim.innerHTML = dims.map(function (d) {
        return '<span class="cover__dim"><i>' + esc(d.k) + '</i><b>' + esc(d.v) + '</b></span>';
      }).join('');
      h1.parentNode.insertBefore(dim, h1.nextSibling);
    }

    /* чертёж + контактный лист — в правую колонку, большое фото уходит вниз */
    var visual = hero.querySelector('.hero__visual');
    if (visual) {
      var box = el('div', 'cover__visual');
      if (MECHANIC === 'works') {
        /* «Контактный лист»: вместо чертежа — крупные кадры работ клиента.
           Там, где бизнес продают глазами (типография, мебель, фото, СПА,
           детский центр), фотография в правой колонке убедительнее схемы.
           Данные — те же, что и в галерее, ничего не выдумано. */
        var sheet = renderContact();
        if (sheet) {
          box.appendChild(sheet);
          visual.parentNode.insertBefore(box, visual);
          visual.classList.add('is-coverHidden');
          initStamp(hero);
          return;
        }
      }
      /* Вариант маршрута «шагами»: вместо чертежа — крупные этапы процесса.
         Те же формулировки, что в блоке «Как идёт работа», ничего не выдумано. */
      if (!IS_SHEET && MECHANIC === 'route' && ROUTE_STYLE === 'steps') {
        var routeSteps = renderCoverSteps();
        if (routeSteps) {
          box.appendChild(routeSteps);
          visual.parentNode.insertBefore(box, visual);
          visual.classList.add('is-coverHidden');
          initStamp(hero);
          return;
        }
      }
      /* Телефон + процессная ниша: вместо мелкого чертежа — крупные шаги.
         Особые скины (deloremonta — чертёж плана, moisha — план уборки)
         не трогаем: там чертёж и есть сам продукт. */
      if (!IS_SHEET && window.innerWidth < 720) {
        var stepsBlock = renderCoverSteps();
        if (stepsBlock) {
          box.appendChild(stepsBlock);
          visual.parentNode.insertBefore(box, visual);
          visual.classList.add('is-coverHidden');
          initStamp(hero);
          return;
        }
      }
      var frame = el('div', 'cover__canvasWrap');
      var cv = document.createElement('canvas');
      cv.className = 'cover__canvas';
      cv.id = 'coverCanvas';
      cv.setAttribute('aria-hidden', 'true');
      frame.appendChild(cv);
      box.appendChild(frame);

      var shots = coverShots();
      if (shots.length) {
        var strip = el('div', 'cover__strip');
        shots.forEach(function (s, i) {
          var cell = el('figure', 'cover__shot');
          cell.innerHTML = '<img src="' + esc(s.src) + '" alt="' + esc(s.cap) + '" loading="lazy" decoding="async">' +
            '<figcaption><i>' + ('0' + (i + 1)) + '</i>' + esc(s.cap) + '</figcaption>';
          strip.appendChild(cell);
        });
        box.appendChild(strip);
      }
      visual.parentNode.insertBefore(box, visual);
      visual.classList.add('is-coverHidden');
    }

    /* титульный блок внизу листа */
    var wrap = hero.querySelector('.wrap');
    if (wrap) {
      var stamp = el('div', 'cover__stamp');
      stamp.innerHTML = coverStamp().map(function (r) {
        return '<div class="cover__cell"><i>' + esc(r.k) + '</i><b>' + esc(r.v) + '</b></div>';
      }).join('');
      wrap.appendChild(stamp);
    }

    initCover();
  }

  /* --- контактный лист: крупные кадры работ клиента ----------------------- */
  function renderContact() {
    var gal = Array.isArray(D.gallery) ? D.gallery : [];
    if (!gal.length) { return null; }
    /* фото первого экрана не дублируем в сетке — иначе клиент видит одну и ту же
       картинку дважды подряд; в галерее остаются остальные снимки. */
    var heroFile = fileName((D.hero || {}).image);
    if (heroFile && gal.length > 3) {
      var rest = gal.filter(function (g) { return fileName(g.src) !== heroFile; });
      if (rest.length >= 3) { gal = rest; }
    }
    var shots = gal.slice(0, 4);
    if (shots.length < 3) { return null; }

    var wrap = el('div', 'contact');
    var head = el('div', 'contact__head');
    head.innerHTML = '<span class="contact__tag">НАШИ РАБОТЫ</span>' +
      '<span class="contact__n">' + gal.length + ' ' + plural(gal.length, 'кадр', 'кадра', 'кадров') + ' в подборке</span>';
    wrap.appendChild(head);

    var grid = el('div', 'contact__grid');
    shots.forEach(function (g, i) {
      var cell = el('figure', 'contact__cell');
      var cap = trimCap(g.alt || g.note || '');
      cell.innerHTML = '<img src="' + esc(g.src) + '" alt="' + esc(g.alt || g.note || '') + '" loading="lazy" decoding="async">' +
        '<figcaption><i>' + ('0' + (i + 1)) + '</i>' + esc(cap) + '</figcaption>';
      grid.appendChild(cell);
    });
    wrap.appendChild(grid);

    var foot = el('div', 'contact__foot');
    foot.textContent = 'Снимки — из карточки компании на Яндекс.Картах';
    wrap.appendChild(foot);
    return wrap;
  }

  /* Подпись к кадру: режем по словам, чтобы в ячейке не висел обрывок
     фразы. Многоточие честнее, чем молча обрезанная строка. */
  function trimCap(s, max) {
    s = String(s || '').replace(/\s+/g, ' ').trim();
    if (s.length <= max) { return s; }
    var cut = s.slice(0, max);
    var sp = cut.lastIndexOf(' ');
    if (sp > max * 0.6) { cut = cut.slice(0, sp); }
    return cut + '…';
  }

  /* титульный блок листа (вынесен, чтобы работал и для контактного листа) */
  function initStamp(hero) {
    var wrap = hero.querySelector('.wrap');
    if (!wrap) { return; }
    var stamp = el('div', 'cover__stamp');
    stamp.innerHTML = coverStamp().map(function (r) {
      return '<div class="cover__cell"><i>' + esc(r.k) + '</i><b>' + esc(r.v) + '</b></div>';
    }).join('');
    wrap.appendChild(stamp);
  }

  /* --- чертёж обложки ------------------------------------------------------ */
  function initCover() {
    var cv = document.getElementById('coverCanvas');
    if (!cv) { return; }
    var ctx = cv.getContext('2d');
    if (!ctx) { return; }
    var plan = coverPlan();
    var st = { p: 0, raf: 0, last: 0, W: 0, H: 0, done: false };

    function palette() {
      var cs = getComputedStyle(document.body);
      function v(name, def) {
        var s = cs.getPropertyValue(name);
        return (s && s.trim()) ? s.trim() : def;
      }
      if (st.print) {
        return { accent: '#b8431a', ink: '#000000', muted: '#4a4a4a', line: '#c4c4c4', paper: '#ffffff' };
      }
      return {
        accent: v('--accent', '#ff7a45'),
        ink: v('--ink', '#ffffff'),
        muted: v('--muted', '#8a939b'),
        line: v('--line', 'rgba(255,255,255,0.16)'),
        paper: v('--paper', '#0b1016')
      };
    }

/* кегль подписи подгоняем под ширину комнаты: на узком холсте текст
   налезал на стены. Не влезает совсем — подпись не рисуем. */
function fitFont(text, maxW, weight, base, min) {
  var fs = base;
  ctx.font = weight + ' ' + fs + 'px ' + COVER_MONO;
  while (fs > min && ctx.measureText(text).width > maxW) {
    fs -= 0.5;
    ctx.font = weight + ' ' + fs + 'px ' + COVER_MONO;
  }
  return ctx.measureText(text).width <= maxW ? fs : 0;
}

/* текст не влезает в блок — режем с многоточием, но не молча */
/* перенос описания этапа на две строки */
function wrapText(text, maxW, maxLines) {
  ctx.font = '500 9px ' + COVER_MONO;
  var words = String(text).split(/\s+/), lines = [], cur = '';
  for (var i = 0; i < words.length; i++) {
    var t = cur ? cur + ' ' + words[i] : words[i];
    if (ctx.measureText(t).width <= maxW) { cur = t; continue; }
    if (cur) { lines.push(cur); cur = ''; }
    if (lines.length >= maxLines) { return lines; }
    cur = words[i];
  }
  if (cur && lines.length < maxLines) { lines.push(cur); }
  return lines;
}

function fitText(text, maxW, weight, base, min) {
  var fs = base;
  ctx.font = weight + ' ' + fs + 'px ' + COVER_MONO;
  if (ctx.measureText(text).width <= maxW) { return { text: text, size: fs }; }
  while (fs > min) {
    fs -= 0.5;
    ctx.font = weight + ' ' + fs + 'px ' + COVER_MONO;
    if (ctx.measureText(text).width <= maxW) { return { text: text, size: fs }; }
  }
  var cut = text;
  while (cut.length > 2 && ctx.measureText(cut + '…').width > maxW) { cut = cut.slice(0, -1); }
  return { text: cut + '…', size: min };
}

/* маршрут работ: блок-схема настоящих этапов в стиле чертежа */
function drawRoute(spec) {
  var W = st.W, H = st.H, pal = palette(), p = st.p;
  var padL = 34, padR = 16, padT = 26, padB = 30;
  var aw = W - padL - padR, ah = H - padT - padB;
  var n = spec.nodes.length;
  if (aw < 80 || ah < 40 || n < 2) { return; }

  var gap = Math.min(12, Math.max(6, (ah / n) * 0.22));
  var bh = (ah - gap * (n - 1)) / n;
  var bx = padL, bw = aw;

  /* шапка листа */
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = pal.muted;
  ctx.font = '600 10px ' + COVER_MONO;
  ctx.fillText(spec.title, bx, padT - 10);
  ctx.textAlign = 'right';
  ctx.fillText(n + ' ' + plural(n, 'этап', 'этапа', 'этапов').toUpperCase(), bx + bw, padT - 10);
  ctx.textAlign = 'left';

  /* вертикальная ось маршрута */
  ctx.strokeStyle = pal.line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(bx - 16, padT);
  ctx.lineTo(bx - 16, padT + n * bh + (n - 1) * gap);
  ctx.stroke();

  var shown = Math.ceil(n * Math.max(0, Math.min(1, p * 1.15)));
  spec.nodes.forEach(function (nd, i) {
    if (i >= shown) { return; }
    var y = padT + i * (bh + gap);
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 1;
    ctx.strokeRect(bx + 0.5, y + 0.5, bw - 1, bh - 1);
    ctx.fillStyle = pal.accent;
    ctx.font = '700 9px ' + COVER_MONO;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(('0' + nd.n).slice(-2), bx + 8, y + 7);
var fit = fitText(nd.title, bw - 42, 600, 11, 8);
ctx.fillStyle = pal.ink;
ctx.font = '600 ' + fit.size + 'px ' + COVER_MONO;
ctx.textBaseline = 'middle';
var ty = nd.text && bh >= 42 ? y + bh / 2 - 9 : y + bh / 2;
ctx.fillText(fit.text, bx + 28, ty);
if (nd.text && bh >= 42) {
  ctx.fillStyle = pal.muted;
  ctx.font = '500 9px ' + COVER_MONO;
  wrapText(nd.text, bw - 42, 2).forEach(function (ln, k) {
    ctx.fillText(ln, bx + 28, ty + 13 + k * 11);
  });
}
    if (i < n - 1 && i + 1 < shown) {
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.2;
      var cx = bx + 14, y1 = y + bh + gap;
      ctx.beginPath();
      ctx.moveTo(cx, y + bh); ctx.lineTo(cx, y1 - 5);
      ctx.moveTo(cx - 3, y1 - 7); ctx.lineTo(cx, y1 - 3); ctx.lineTo(cx + 3, y1 - 7);
      ctx.stroke();
    }
  });

  /* размерная линия снизу */
  if (p > 0.8) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, (p - 0.8) / 0.2);
    var yb = padT + n * bh + (n - 1) * gap + 14;
    ctx.strokeStyle = pal.muted;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bx, yb); ctx.lineTo(bx + bw, yb);
    ctx.moveTo(bx, yb - 4); ctx.lineTo(bx, yb + 4);
    ctx.moveTo(bx + bw, yb - 4); ctx.lineTo(bx + bw, yb + 4);
    ctx.stroke();
    ctx.fillStyle = pal.muted;
    ctx.font = '500 9px ' + COVER_MONO;
    ctx.textAlign = 'center';
    ctx.fillText('маршрут работ', bx + bw / 2, yb - 6);
    ctx.restore();
  }
}

function size() {
      var box = cv.parentNode;
      var r = box.getBoundingClientRect();
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var W = Math.max(260, Math.round(r.width));
      var H = Math.max(180, Math.round(r.height));
      if (!st.W || st.W !== W || st.H !== H) {
        cv.width = Math.round(W * dpr);
        cv.height = Math.round(H * dpr);
        st.W = W; st.H = H;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function draw() {
      var W = st.W, H = st.H, p = st.p, pal = palette();
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = pal.paper;
      ctx.fillRect(0, 0, W, H);

      /* сетка чертежа */
      ctx.strokeStyle = pal.line;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (var gx = 0; gx <= W; gx += 24) { ctx.moveTo(gx + 0.5, 0); ctx.lineTo(gx + 0.5, H); }
      for (var gy = 0; gy <= H; gy += 24) { ctx.moveTo(0, gy + 0.5); ctx.lineTo(W, gy + 0.5); }
      ctx.stroke();
      ctx.globalAlpha = 1;

      /* рамка листа */
      var m = 16;
      ctx.strokeStyle = pal.line;
      ctx.lineWidth = 1;
      ctx.strokeRect(m + 0.5, m + 0.5, W - 2 * m - 1, H - 2 * m - 1);

      /* метки реза по углам */
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.5;
      var t = 12;
      var corners = [[m, m, -1, -1], [W - m, m, 1, -1], [m, H - m, -1, 1], [W - m, H - m, 1, 1]];
      corners.forEach(function (c) {
        ctx.beginPath();
        ctx.moveTo(c[0] + c[2] * t, c[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(c[0], c[1] + c[3] * t);
        ctx.stroke();
      });

      /* призрак номера листа */
      ctx.save();
      ctx.globalAlpha = 0.05;
      ctx.fillStyle = pal.ink;
      ctx.font = '700 ' + Math.round(Math.min(H * 0.5, W * 0.42)) + 'px ' + COVER_MONO;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('01', W - m - 6, H - m - 10);
      ctx.restore();

/* план объекта */
if (plan && plan.kind === 'route') {
  drawRoute(plan);
} else if (plan && plan.list && plan.list.length) {
        var padL = 44, padR = 18, padT = 18, padB = 32;
        var aw = W - padL - padR, ah = H - padT - padB;
        if (aw > 40 && ah > 40) {
var sc = Math.min(aw / plan.w, ah / plan.h);
/* кегль подписи зависит от масштаба: на узком холсте 11 px не влезают */
var fsBase = Math.max(8, Math.min(11, Math.round(sc * 2.6)));
          var ox = padL + (aw - plan.w * sc) / 2;
          var oy = padT + (ah - plan.h * sc) / 2;
          function X(v) { return ox + v * sc; }
          function Y(v) { return oy + v * sc; }

          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, W * p, H);
          ctx.clip();

          /* контур и перегородки */
          ctx.strokeStyle = pal.ink;
          ctx.lineWidth = 2;
          ctx.strokeRect(X(0), Y(0), plan.w * sc, plan.h * sc);
          ctx.strokeStyle = pal.muted;
          ctx.lineWidth = 1;
          plan.cuts.forEach(function (c) {
            ctx.beginPath();
            ctx.moveTo(X(c.x1), Y(c.y1));
            ctx.lineTo(X(c.x2), Y(c.y2));
            ctx.stroke();
          });

          /* комнаты */
          plan.list.forEach(function (it) {
            var w = it.r.w * sc, h = it.r.h * sc;
            if (w < 26 || h < 16) { return; }
            var cx = X(it.r.x + it.r.w / 2), cy = Y(it.r.y + it.r.h / 2);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = pal.ink;
var fsN = fitFont(it.room.name, w - 10, 600, fsBase, 7);
if (!fsN) { return; }
ctx.font = '600 ' + fsN + 'px ' + COVER_MONO;
ctx.fillText(it.room.name, cx, cy);
});
          ctx.restore();

          /* подписи проявляются после линий */
          var la = Math.max(0, Math.min(1, (p - 0.55) / 0.35));
          if (la > 0) {
            ctx.save();
            ctx.globalAlpha = la;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            plan.list.forEach(function (it) {
              var w = it.r.w * sc, h = it.r.h * sc;
              if (w < 26 || h < 16) { return; }
              var cx = X(it.r.x + it.r.w / 2), cy = Y(it.r.y + it.r.h / 2);
              ctx.fillStyle = pal.ink;
var fsN = fitFont(it.room.name, w - 10, 600, fsBase, 7);
if (!fsN) { return; }
ctx.font = '600 ' + fsN + 'px ' + COVER_MONO;
ctx.fillText(it.room.name, cx, cy);
/* площадь считаем только там, где единицы плана — метры */
var ar = IS_DRAFTING ? (it.r.w * it.r.h) : 0;
if (ar > 0 && h > fsN * 2.8) {
var at = draftNum(ar, 1) + ' м²';
var fsA = fitFont(at, w - 8, 500, Math.max(8, fsN - 1), 7);
if (fsA) {
ctx.fillStyle = pal.muted;
ctx.font = '500 ' + fsA + 'px ' + COVER_MONO;
ctx.fillText(at, cx, cy + fsN + 3);
}
}
            });
            ctx.restore();
          }

          /* размерная линия снизу */
          if (p > 0.8) {
            ctx.save();
            ctx.globalAlpha = Math.min(1, (p - 0.8) / 0.2);
            var yb = Y(plan.h) + 14;
            ctx.strokeStyle = pal.muted;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(X(0), yb); ctx.lineTo(X(plan.w), yb);
            ctx.moveTo(X(0), yb - 4); ctx.lineTo(X(0), yb + 4);
            ctx.moveTo(X(plan.w), yb - 4); ctx.lineTo(X(plan.w), yb + 4);
            ctx.stroke();
            ctx.fillStyle = pal.muted;
            ctx.font = '500 10px ' + COVER_MONO;
            ctx.textAlign = 'center';
            ctx.fillText('условная планировка', (X(0) + X(plan.w)) / 2, yb - 6);
            ctx.restore();
          }
        }
      }
    }

    function tick(ts) {
      if (!st.last) { st.last = ts; }
      var dt = (ts - st.last) / 1000;
      st.last = ts;
      if (st.p < 1) {
      if (st.p < 1) {
        st.p = Math.min(1, st.p + dt / 1.4);
        draw();
        /* проявление закончилось — цикл больше не нужен. Метка нужна
           проверке: по ней видно, что финальный кадр уже нарисован. */
        if (st.p >= 1) {
          st.raf = 0;
          try { window.__coverReady = true; } catch (e) { }
          return;
        }
      }
        /* проявление закончилось — цикл больше не нужен, а проверка может
           снимать кадр: метка говорит, что чертёж дорисован полностью */
        if (st.p >= 1) {
          st.raf = 0;
          try { window.__coverReady = true; } catch (e) { }
          return;
        }
        draw();
      }
      st.raf = requestAnimationFrame(tick);
    }

    function relayout() {
      size();
      draw();
    }

    size();
    draw();
    st.raf = requestAnimationFrame(tick);
    window.addEventListener('resize', relayout);
    window.addEventListener('beforeprint', function () { st.print = true; draw(); });
    window.addEventListener('afterprint', function () { st.print = false; draw(); });
    if (document.fonts && document.fonts.ready) {
      try { document.fonts.ready.then(relayout); } catch (e) { }
    }
    /* размеры могут прийти после загрузки шрифтов и картинок */
    window.addEventListener('load', relayout);
    setTimeout(relayout, 400);
  }

  /* --------------------------------------------------------------------------
     ЛИЧНОСТЬ САЙТА + АРХЕТИП ПЕРВОГО ЭКРАНА
     Атрибуты на <html> — их читает CSS (style.css, блок 26). Здесь только
     раскладка по значениям из config\design-map.json.
     -------------------------------------------------------------------------- */
  function applyPersonality() {
    var root = document.documentElement;
    root.setAttribute('data-mech', MECHANIC);
    root.setAttribute('data-shape', SHAPE);
    root.setAttribute('data-display', DISPLAY);
    root.setAttribute('data-display-weight', DISPLAY_WEIGHT);
    root.setAttribute('data-texture', TEXTURE);
    root.setAttribute('data-motion', MOTION);
    /* новые оси (03.12.2026) */
    root.setAttribute('data-grid', GRID);
    root.setAttribute('data-img', IMGSTYLE);
    /* стиль сайта (04.12.2026) */
    root.setAttribute('data-style', STYLE);
    if (SITE_HUE) { root.setAttribute('data-hue', String(SITE_HUE)); }
  }

  /* --- СВОЙ ОТТЕНОК САЙТА ---------------------------------------------------
     У каждого проекта свой оттенок акцента. Тема задаёт базовый цвет
     (--accent и его спутники), а карта дизайна — сдвиг оттенка в градусах.
     Здесь базовый цвет читается из темы, переводится в HSL, оттенок сдвигается
     на заданное число градусов, и результат пишется обратно в переменные.

     Так тема сохраняет свой характер (светлота, насыщенность, тёмный или
     светлый акцент), а цвет становится собственным у каждого сайта.
     Ничего не «придумывается»: сдвиг приходит из карты дизайна. */
  function hexToRgb(str) {
    str = String(str || '').trim();
    if (str.charAt(0) === '#') {
      var h = str.slice(1);
      if (h.length === 3) { h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; }
      if (h.length < 6) { return null; }
      var n = parseInt(h.slice(0, 6), 16);
      if (isNaN(n)) { return null; }
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    var m = str.match(/(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)/);
    if (!m) { return null; }
    return [Math.round(parseFloat(m[1])), Math.round(parseFloat(m[2])), Math.round(parseFloat(m[3]))];
  }

  function rgbToHsl(r, g, b) {
    r = r / 255; g = g / 255; b = b / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var l = (max + min) / 2;
    var h = 0, s = 0;
    if (max !== min) {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) { h = (g - b) / d + (g < b ? 6 : 0); }
      else if (max === g) { h = (b - r) / d + 2; }
      else { h = (r - g) / d + 4; }
      h *= 60;
    }
    return [h, s * 100, l * 100];
  }

  function hslCss(h, s, l, a) {
    h = ((h % 360) + 360) % 360;
    s = Math.max(0, Math.min(100, s));
    l = Math.max(0, Math.min(100, l));
    var base = 'hsl(' + h.toFixed(1) + ' ' + s.toFixed(1) + '% ' + l.toFixed(1) + '%';
    /* Скобку ОБЯЗАТЕЛЬНО закрываем. Раньше здесь стоял base без ')', и
       значение уходило в стиль битым: «hsl(272.1 69.6% 51.0%».
       Прямая подстановка в color такую ошибку ещё прощала, а вот
       градиенты и color-mix() — нет: у ВСЕХ 63 сайтов молча пропадали
       градиент кнопки, мягкое свечение фона и подложка --accent-soft.
       Сайт выглядел беднее, чем задумано, а ошибки не было видно. */
    return (a == null) ? base + ')' : base + ' / ' + a + ')';
  }

  function applySiteHue() {
    if (!SITE_HUE) { return; }
    /* Стили mono и retro задают цвет сами: монохром с цветным акцентом —
       не монохром, а охра в ретро-стиле важнее любого сдвига оттенка. */
    if (STYLE === 'mono' || STYLE === 'retro') { return; }
    var root = document.documentElement;
    var cs = window.getComputedStyle(root);
    function shifted(name, alpha) {
      var rgb = hexToRgb(cs.getPropertyValue(name));
      if (!rgb) { return null; }
      var hsl = rgbToHsl(rgb[0], rgb[1], rgb[2]);
      return hslCss(hsl[0] + SITE_HUE, hsl[1], hsl[2], alpha);
    }
    var accent = shifted('--accent');
    if (!accent) { return; }
    var ink = shifted('--accent-ink') || accent;
    var hi = shifted('--accent-hi') || accent;
    var light = shifted('--accent-light') || hslCss(0, 0, 80);
    root.style.setProperty('--accent', accent);
    root.style.setProperty('--accent-ink', ink);
    root.style.setProperty('--accent-hi', hi);
    root.style.setProperty('--accent-light', light);
    /* полупрозрачные спутники цвета: берём тот же оттенок, но с прозрачностью */
    var rgb = hexToRgb(cs.getPropertyValue('--accent'));
    if (rgb) {
      var hsl = rgbToHsl(rgb[0], rgb[1], rgb[2]);
      root.style.setProperty('--accent-soft', hslCss(hsl[0] + SITE_HUE, hsl[1], hsl[2], 0.10));
      root.style.setProperty('--glow', hslCss(hsl[0] + SITE_HUE, hsl[1], hsl[2], 0.42));
    }
  }

  /* Контейнеры для архетипов checklist и type создаём сами: разметка
     templates\site\index.html — зона соседнего чата, а эти блоки нужны
     только части сайтов. Контейнер всегда создаётся (пустой он не виден —
     display:none), чтобы разметка не «прыгала» при смене архетипа. */
  function heroBox(id, cls, host, anchor) {
    var box = document.getElementById(id);
    if (box) { return box; }
    if (!host) { return null; }
    box = el('div', cls);
    box.id = id;
    if (anchor && anchor.parentNode === host) {
      host.insertBefore(box, anchor.nextSibling);
    } else {
      host.appendChild(box);
    }
    return box;
  }

  /* Названия услуг из контента. Услуги лежат группами (services[].items[]),
     поэтому разворачиваем в плоский список — иначе список «что входит» и
     лента услуг останутся пустыми. */
  function serviceNames() {
    var out = [];
    var groups = Array.isArray(D.services) ? D.services : [];
    groups.forEach(function (g) {
      if (!g) { return; }
      if (Array.isArray(g.items)) {
        g.items.forEach(function (it) {
          if (it && (it.name || it.title)) { out.push(String(it.name || it.title)); }
        });
      } else if (g.name || g.title) {
        out.push(String(g.name || g.title));
      }
    });
    return out;
  }

  /* Список «что входит» для архетипа checklist: берём услуги из контента —
     это те же формулировки, что на странице услуг, ничего не выдумано. */
  function renderHeroList() {
    var copy = document.querySelector('#hero .hero__copy');
    var box = heroBox('hero-list', 'hero__list', copy, copy ? copy.querySelector('.hero__actions') : null);
    if (!box) { return; }
    var items = serviceNames();
    if (items.length < 2) {
      (D.advantages || []).forEach(function (a) {
        if (a && (a.title || a.text)) { items.push(String(a.title || a.text)); }
      });
    }
    if (!items.length) { return; }
    var ul = document.createElement('ul');
    items.slice(0, 4).forEach(function (t) {
      var li = document.createElement('li');
      li.appendChild(document.createTextNode(t));
      ul.appendChild(li);
    });
    box.innerHTML = '';
    box.appendChild(ul);
  }

  /* Лента услуг для архетипа type: те же услуги, что и в блоке услуг. */
  function renderHeroRibbon() {
    var wrap = document.querySelector('#hero > .wrap');
    var inner = document.getElementById('hero') ? document.querySelector('#hero .hero__inner') : null;
    var box = heroBox('hero-ribbon', 'hero__ribbon', wrap, inner);
    if (!box) { return; }
    var names = serviceNames();
    if (names.length < 4) {
      (D.advantages || []).forEach(function (a) {
        if (a && a.title) { names.push(String(a.title)); }
      });
    }
    if (!names.length) { return; }
    names = names.slice(0, 10);
    /* лента едет бесшовно: набор дублируется дважды, сдвиг ровно на −50 % */
    var track = el('div', 'hero__ribbon__track');
    for (var pass = 0; pass < 2; pass++) {
      names.forEach(function (n) {
        var sp = document.createElement('span');
        sp.textContent = n;
        track.appendChild(sp);
      });
    }
    box.innerHTML = '';
    box.appendChild(track);
  }

  /* --- АРХЕТИП: PRICE (цены ведут) --------------------------------------------
     На первом экране — настоящий прайс: первые три позиции из content\pricing.
     Те же цены, что в блоке «Тарифы», ничего не выдумано. */
  function renderHeroPrices() {
    if (MECHANIC !== 'price') { return; }
    var inner = document.querySelector('#hero .hero__inner');
    var copy = document.querySelector('#hero .hero__copy');
    var box = heroBox('hero-prices', 'hero__prices', inner, copy);
    if (!box) { return; }
    var items = (Array.isArray(D.pricing) ? D.pricing : []).slice(0, 3);
    if (!items.length) { box.parentNode.removeChild(box); return; }
    box.innerHTML = '';
    var head = el('div', 'hero__pricesHead');
    head.textContent = 'Цены на услуги';
    box.appendChild(head);
    var list = el('div', 'hero__pricesList');
    items.forEach(function (p) {
      var card = el('div', 'hero__price');
      var val = '<span class="hero__priceVal">' + esc(p.price || '') +
        (p.unit ? ' <i>' + esc(p.unit) + '</i>' : '') + '</span>';
      var feats = '';
      if (Array.isArray(p.features) && p.features.length) {
        feats = '<ul>' + p.features.slice(0, 2).map(function (f) {
          return '<li>' + esc(f) + '</li>';
        }).join('') + '</ul>';
      }
      card.innerHTML = '<b>' + esc(p.name || '') + '</b>' + val + feats;
      list.appendChild(card);
    });
    box.appendChild(list);
  }

  /* --- АРХЕТИП: PROOF (доверие ведёт) -----------------------------------------
     Три причины из блока «Почему мы» — те же формулировки, ничего не выдумано.
     Крупные цифры (рейтинг, отзывы, часы) выводит renderHero() в .hero__stats. */
  function renderHeroProof() {
    if (MECHANIC !== 'proof') { return; }
    var copy = document.querySelector('#hero .hero__copy');
    var box = heroBox('hero-proof', 'hero__proof', copy,
      copy ? copy.querySelector('.hero__actions') : null);
    if (!box) { return; }
    var adv = (D.advantages || []).filter(function (a) {
      return a && (a.title || a.text);
    }).slice(0, 3);
    if (!adv.length) { box.parentNode.removeChild(box); return; }
    box.innerHTML = '';
    adv.forEach(function (a) {
      var item = el('div', 'hero__proofItem');
      item.innerHTML = '<div><b>' + esc(a.title || '') + '</b>' +
        (a.text ? '<span>' + esc(a.text) + '</span>' : '') + '</div>';
      box.appendChild(item);
    });
  }

  /* --- АРХЕТИП: DIARY (лента работ ведёт) --------------------------------------
     Горизонтальная лента фотографий из галереи — как лента в соцсети.
     Снимки и подписи — те же, что в блоке «Работы». */
  function renderHeroDiary() {
    if (MECHANIC !== 'diary') { return; }
    var wrap = document.querySelector('#hero > .wrap');
    var inner = document.querySelector('#hero .hero__inner');
    var box = heroBox('hero-diary', 'hero__diary', wrap, inner);
    if (!box) { return; }
    var shots = (Array.isArray(D.gallery) ? D.gallery : []).filter(function (g) {
      return g && g.src;
    }).slice(0, 5);
    if (!shots.length) { box.parentNode.removeChild(box); return; }
    box.innerHTML = '';
    var track = el('div', 'hero__diaryTrack');
    shots.forEach(function (g) {
      var cell = el('figure', 'hero__diaryItem');
      cell.innerHTML = '<img src="' + esc(g.src) + '" alt="' + esc(g.alt || '') +
        '" loading="lazy" decoding="async">' +
        (g.alt ? '<figcaption>' + esc(g.alt) + '</figcaption>' : '');
      track.appendChild(cell);
    });
    box.appendChild(track);
  }

  /* --- АРХЕТИП: ZONE (зона выезда ведёт) ---------------------------------------
     Адрес, часы работы и телефон крупно на первом экране: «выездной» клиент
     ищет, где находится компания и когда её можно ждать. Данные — из company. */
  function renderHeroZone() {
    if (MECHANIC !== 'zone') { return; }
    var copy = document.querySelector('#hero .hero__copy');
    var box = heroBox('hero-zone', 'hero__zone', copy,
      copy ? copy.querySelector('.hero__actions') : null);
    if (!box) { return; }
    var addr = [C.city, C.address].filter(Boolean).join(', ');
    if (!addr && !C.phone) { box.parentNode.removeChild(box); return; }
    box.innerHTML = '';
    if (addr) {
      var row = el('div', 'hero__zoneRow');
      row.innerHTML = '<span class="hero__zoneLabel">Адрес</span><b>' + esc(addr) + '</b>';
      box.appendChild(row);
    }
    if (C.workTime) {
      var w = el('div', 'hero__zoneRow');
      w.innerHTML = '<span class="hero__zoneLabel">Часы работы</span><b>' + esc(C.workTime) + '</b>';
      box.appendChild(w);
    }
    if (C.phone) {
      var p = el('div', 'hero__zoneRow');
      p.innerHTML = '<span class="hero__zoneLabel">Телефон</span>' +
        '<a href="tel:' + esc(C.phoneRaw || '') + '">' + esc(C.phone) + '</a>';
      box.appendChild(p);
    }
  }

  /* ==========================================================================
     ШЕСТЬ НОВЫХ ПЕРВЫХ ЭКРАНОВ (03.12.2026)

     Задача владельца: «не шаблоны» — у каждого сайта должна быть своя
     композиция, а не один каркас с переставленными блоками. Поэтому первые
     экраны теперь не только разные по подписи, но и устроены по-разному:
     у одного каталог услуг, у другого цитата клиента, у третьего крупные
     цифры, у четвёртого график работ, у пятого мозаика фотографий, у
     шестого стопка карточек.

     Данные для всех шести — из контента проекта (services, reviews, stats,
     steps, gallery, pricing). Ничего не выдумывается: показываем ровно то,
     что клиент уже заявил.
     ========================================================================== */

  /* Полоса под первым экраном: общий приём для новых архетипов — текстовый
     блок остаётся сверху (заголовок, лид, кнопка), а под ним идёт полоса
     со СВОИМ устройством: карточки, цифры, лента, мозаика. */
  function heroBand(id, cls) {
    var wrap = document.querySelector('#hero > .wrap');
    var inner = document.querySelector('#hero .hero__inner');
    return heroBox(id, cls, wrap, inner);
  }

  /* --- CATALOG: каталог услуг вместо фотографии ---------------------------- */
  function renderHeroCatalog() {
    if (MECHANIC !== 'catalog') { return; }
    var box = heroBand('hero-catalog', 'hero__catalog');
    if (!box) { return; }
    var cards = [];
    (Array.isArray(D.services) ? D.services : []).forEach(function (g) {
      if (!g) { return; }
      (g.items || []).forEach(function (it) {
        if (it && it.name) { cards.push(it); }
      });
    });
    if (!cards.length) { box.parentNode.removeChild(box); return; }
    box.innerHTML = '';
    var head = el('div', 'hero__bandHead');
    head.innerHTML = '<span class="hero__bandLabel">Каталог услуг</span>' +
      '<b class="hero__bandTitle">' + esc(cards.length + ' ' + plural(cards.length, 'услуга', 'услуги', 'услуг')) + '</b>';
    box.appendChild(head);
    var grid = el('div', 'hero__catalogGrid');
    cards.slice(0, 8).forEach(function (c) {
      var card = el('article', 'hero__catalogCard');
      card.innerHTML = '<b>' + esc(c.name) + '</b>' +
        (c.text ? '<span>' + esc(c.text) + '</span>' : '') +
        (c.price ? '<i>' + esc(c.price) + '</i>' : '');
      grid.appendChild(card);
    });
    box.appendChild(grid);
  }

  /* --- QUOTE: цитата клиента вторым столбцом первого экрана ---------------- */
  function renderHeroQuote() {
    if (MECHANIC !== 'quote') { return; }
    var reviews = (Array.isArray(D.reviews) ? D.reviews : []).filter(function (r) {
      return r && r.text && r.text.length > 40;
    });
    if (!reviews.length) { return; }
    /* берём отзыв с наибольшим рейтингом — самый сильный аргумент */
    reviews.sort(function (a, b) { return (b.rating || 0) - (a.rating || 0); });
    var r = reviews[0];
    var inner = document.querySelector('#hero .hero__inner');
    var copy = document.querySelector('#hero .hero__copy');
    if (!inner || !copy) { return; }
    /* Цитата встаёт ВТОРЫМ СТОЛБЦОМ, а не над заголовком: над — она
       отодвигала кнопку за сгиб ноутбука (замерено 03.12 на chistyeuslugi:
       низ кнопки 749 px при высоте окна 720). */
    var box = heroBox('hero-quote', 'hero__quote', inner, copy);
    if (!box) { return; }
    var stars = '';
    for (var i = 0; i < Math.max(0, Math.min(5, r.rating || 5)); i++) { stars += '★'; }
    /* Цитата — короткая: полный отзыв занимает пол-экрана и уводит кнопку
       за первый экран телефона. Берём первые 180 знаков и режем по слову. */
    var text = String(r.text || '').trim();
    if (text.length > 180) {
      text = text.slice(0, 180);
      var cut = text.lastIndexOf(' ');
      if (cut > 100) { text = text.slice(0, cut); }
      text += '…';
    }
    box.innerHTML = '<div class="hero__quoteMark">”</div>' +
      '<blockquote>' + esc(text) + '</blockquote>' +
      '<div class="hero__quoteWho"><b>' + esc(r.name || 'Клиент') + '</b>' +
      (r.date ? '<span>' + esc(r.date) + '</span>' : '') +
      (stars ? '<i>' + stars + '</i>' : '') + '</div>';
  }

  /* --- NUMBERS: крупные цифры фактов -------------------------------------- */
  function renderHeroNumbers() {
    if (MECHANIC !== 'numbers') { return; }
    var stats = (Array.isArray(D.stats) ? D.stats : []).filter(function (s) {
      return s && s.value;
    }).slice(0, 4);
    if (!stats.length) { return; }
    var box = heroBand('hero-numbers', 'hero__numbers');
    if (!box) { return; }
    box.innerHTML = '';
    var grid = el('div', 'hero__numbersGrid');
    stats.forEach(function (s) {
      var cell = el('div', 'hero__number');
      cell.innerHTML = '<b>' + esc(s.value) + '</b><span>' + esc(s.label || '') + '</span>';
      grid.appendChild(cell);
    });
    box.appendChild(grid);
  }

  /* --- SCHEDULE: график работ шагами --------------------------------------- */
  function renderHeroSchedule() {
    if (MECHANIC !== 'schedule') { return; }
    var steps = (Array.isArray(D.steps) ? D.steps : []).filter(function (s) {
      return s && s.title;
    }).slice(0, 4);
    if (!steps.length) { return; }
    var box = heroBand('hero-schedule', 'hero__schedule');
    if (!box) { return; }
    box.innerHTML = '';
    var list = el('ol', 'hero__scheduleList');
    steps.forEach(function (s, i) {
      var li = el('li', 'hero__scheduleStep');
      li.innerHTML = '<span class="hero__scheduleN">' + (i + 1) + '</span>' +
        '<b>' + esc(s.title) + '</b>' +
        (s.text ? '<span>' + esc(s.text) + '</span>' : '');
      list.appendChild(li);
    });
    box.appendChild(list);
  }

  /* --- MOSAIC: мозаика фотографий ------------------------------------------ */
  function renderHeroMosaic() {
    if (MECHANIC !== 'mosaic') { return; }
    var shots = (Array.isArray(D.gallery) ? D.gallery : []).filter(function (g) {
      return g && g.src;
    }).slice(0, 5);
    if (shots.length < 4) { return; }
    var box = heroBand('hero-mosaic', 'hero__mosaic');
    if (!box) { return; }
    box.innerHTML = '';
    var grid = el('div', 'hero__mosaicGrid');
    shots.forEach(function (g) {
      var cell = el('figure', 'hero__mosaicItem');
      cell.innerHTML = '<img src="' + esc(g.src) + '" alt="' + esc(g.alt || '') +
        '" loading="lazy" decoding="async">';
      grid.appendChild(cell);
    });
    box.appendChild(grid);
  }

  /* --- STACK: карточки услуг стопкой -------------------------------------- */
  function renderHeroStack() {
    if (MECHANIC !== 'stack') { return; }
    var prices = (Array.isArray(D.pricing) ? D.pricing : []).filter(function (p) {
      return p && p.name;
    }).slice(0, 3);
    if (!prices.length) { return; }
    var box = heroBand('hero-stack', 'hero__stack');
    if (!box) { return; }
    box.innerHTML = '';
    var deck = el('div', 'hero__stackDeck');
    prices.forEach(function (p) {
      var card = el('article', 'hero__stackCard');
      var feats = (p.features || []).slice(0, 3).map(function (f) {
        return '<li>' + esc(f) + '</li>';
      }).join('');
      card.innerHTML = '<b>' + esc(p.name) + '</b>' +
        '<div class="hero__stackPrice">' + esc(p.price || '') + '</div>' +
        (p.unit ? '<div class="hero__stackUnit">' + esc(p.unit) + '</div>' : '') +
        (feats ? '<ul>' + feats + '</ul>' : '');
      deck.appendChild(card);
    });
    box.appendChild(deck);
  }

  /* Русские окончания для чисел: 1 направление, 2 направления, 5 направлений. */
  function plural(n, one, few, many) {
    var n10 = n % 10, n100 = n % 100;
    if (n10 === 1 && n100 !== 11) { return one; }
    if (n10 >= 2 && n10 <= 4 && (n100 < 10 || n100 >= 20)) { return few; }
    return many;
  }

  function init() {
    applyThemeAndSeo();
    /* Свой оттенок акцента (03.12.2026) — считаем ПОСЛЕ применения темы:
       базовый цвет берётся из темы, оттенок сдвигается на значение из карты
       дизайна. Тема задаёт характер, карта — цвет. */
    applySiteHue();
    applySkin();
    applyPersonality();
    /* Секцию «Живая доска» создаём ДО раскладки: applyLayout() переставляет
       секции по списку компоновки, и к этому моменту она уже должна быть в DOM. */
    renderLesson();
    renderEstimate();
    renderPlan();
    applyLayout();
    renderHeader();
    renderSectionHeads();
    renderHero();
    renderHeroList();
    renderHeroRibbon();
    renderHeroPrices();
    renderHeroProof();
    renderHeroDiary();
    renderHeroZone();
    /* шесть новых первых экранов (03.12.2026) */
    renderHeroCatalog();
    renderHeroQuote();
    renderHeroNumbers();
    renderHeroSchedule();
    renderHeroMosaic();
    renderHeroStack();
    renderDraftIndex();
    keepAccentWhole();
    window.addEventListener('resize', keepAccentWhole);
    /* после подгрузки шрифта ширина акцента меняется — пересчитываем.
       Шрифт заголовка (Unbounded) часто приходит ПОЗЖЕ, чем срабатывает
       document.fonts.ready: тот резолвится, когда очередь загрузки пуста, а
       запрос шрифта ещё не выдан. Тогда акцент меряется на запасном шрифте
       (уже), а после подмены становится шире и вылезает из заголовка
       (замерено 02.12 на grumgrumych: фраза 860 px при заголовке 842 px).
       Поэтому пересчитываем ещё и по событию loadingdone — оно приходит
       после каждой подгрузки любого шрифта. */
    if (document.fonts && document.fonts.ready) {
      try { document.fonts.ready.then(keepAccentWhole); } catch (e) { }
    }
    if (document.fonts && document.fonts.addEventListener) {
      try {
        document.fonts.addEventListener('loadingdone', function () { keepAccentWhole(); });
      } catch (e) { }
    }
    /* страховка: первая отрисовка может пройти до применения шрифта */
    setTimeout(keepAccentWhole, 400);
    renderAdvantages();
    renderServices();
    renderPricing();
    renderSteps();
    renderGallery();
    renderReviews();
    renderFaq();
    renderCta();
    renderContacts();
    renderFooter();
    renderSheetTags();
    renderCover();
    /* число колонок галереи меняется при смене ширины окна — пересчитываем
       раскладку последнего ряда (иначе снова появляется «дыра») */
    var galTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(galTimer);
      galTimer = setTimeout(fitGalleryLastRow, 200);
    });

    initHeaderFit();
    /* название в шапке подгоняем после того, как скрипт решил судьбу меню:
       если меню спряталось под бургер, названию стало шире. */
    fitBrandText();
    window.addEventListener('resize', fitBrandText);
    if (document.fonts && document.fonts.ready) {
      try { document.fonts.ready.then(fitBrandText); } catch (e) { }
    }
    /* высота шапки считается последней: после подгонки названия шапка могла
       стать выше (две строки), и отступ под неё должен это учесть. */
    initChromeHeight();
    initMenu();
    initScroll();
    initActiveNav();
    initReveal();
    initLightbox();
    initForm();
    initStickyCta();
    initLesson();
    initEstimate();
    initPlan();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
