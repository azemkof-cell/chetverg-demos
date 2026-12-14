/* DIGITAL KIT — библиотека поведения страниц, которые собирает генератор.
   04.12.2026 · ES5, IIFE, без зависимостей и внешних загрузок.
   КОНТРАКТ: [data-tilt] (+ .hero__photo/[data-tilt-photo], data-amp) — наклон фото;
   [data-parallax] (data-speed) — параллакс; [data-motes="N"] — пылинки;
   [data-reveal] — появление блока (.reveal → .is-in); [data-stagger] — каскад;
   [data-accordion] (.prg__row/.prg__head, "multi") — аккордеон;
   [data-program="Имя"], [data-program-pick], [data-booking] — выбор программы;
   [data-lead-form] (data-company, data-wa, data-tg) — заявка;
   [data-menu-toggle], [data-menu-panel] — меню; [data-header] — шапка (.is-stuck).
   «Уменьшение движения» отключает наклон, параллакс и пылинки. */
(function () {
  'use strict';

  var doc = document;
  var win = window;
  var PASSIVE = { passive: true };
  var state = { program: '' };   /* выбранная программа — общая для всех форм */

  function qs(sel, root) { return (root || doc).querySelector(sel); }
  function qsa(sel, root) { return [].slice.call((root || doc).querySelectorAll(sel)); }
  function on(el, type, fn, opts) { if (el) el.addEventListener(type, fn, opts || false); }
  function trim(str) { return String(str == null ? '' : str).replace(/^\s+|\s+$/g, ''); }
  function rand(min, max) { return min + Math.random() * (max - min); }
  function setVar(el, name, value) {
    if (el && el.style && el.style.setProperty) el.style.setProperty(name, value);
  }
  /* closest вручную: в старых Edge его нет */
  function closest(el, sel) {
    var node = el, fn;
    while (node && node.nodeType === 1) {
      fn = node.matches || node.msMatchesSelector || node.webkitMatchesSelector;
      if (fn && fn.call(node, sel)) return node;
      node = node.parentNode;
    }
    return null;
  }
  function reduceMotion() {
    if (!win.matchMedia) return false;
    var mq = win.matchMedia('(prefers-reduced-motion: reduce)');
    return !!(mq && mq.matches);
  }
  function pageY() {
    return win.scrollY || doc.documentElement.scrollTop || doc.body.scrollTop || 0;
  }
  function focusEl(el) {
    if (!el || typeof el.focus !== 'function') return;
    try { el.focus({ preventScroll: true }); } catch (err) { el.focus(); }
  }

  /* ---- 1. наклон фото по курсору ---- */

  function initTilt() {
    if (reduceMotion()) return;
    qsa('[data-tilt]').forEach(function (box) {
      var photo = qs('.hero__photo', box) || qs('[data-tilt-photo]', box) || box;
      var ampAttr = parseFloat(box.getAttribute('data-amp'));
      var ampFixed = isNaN(ampAttr) ? null : ampAttr;

      /* амплитуда — максимальный угол: 8°, на узком экране 4°; data-amp важнее */
      function amp() {
        return ampFixed !== null ? ampFixed : (win.innerWidth < 900 ? 4 : 8);
      }
      function put(rx, ry, px, py) {
        setVar(photo, '--rx', rx); setVar(photo, '--ry', ry);
        setVar(photo, '--px', px); setVar(photo, '--py', py);
      }
      function onMove(e) {
        if (e.pointerType === 'touch') return;
        var r = box.getBoundingClientRect();
        if (!r.width || !r.height) return;
        var x = (e.clientX - r.left) / r.width - 0.5;   /* −0.5…0.5 */
        var y = (e.clientY - r.top) / r.height - 0.5;
        var a = amp();
        put((-(y * 2) * a * 0.8).toFixed(2) + 'deg',    /* наклон по X */
            ((x * 2) * a).toFixed(2) + 'deg',           /* наклон по Y */
            ((x * 2) * (-a * 2)).toFixed(2) + 'px',      /* сдвиг слоя */
            ((y * 2) * (-a * 2)).toFixed(2) + 'px');
      }
      function onLeave() { put('0deg', '0deg', '0px', '0px'); }

      /* pointermove + mousemove — запасной путь для старых браузеров */
      on(box, 'pointermove', onMove);
      on(box, 'mousemove', onMove);
      on(box, 'pointerleave', onLeave);
      on(box, 'mouseleave', onLeave);
    });
  }

  /* ---- 2. параллакс при прокрутке ---- */

  function initParallax() {
    if (reduceMotion()) return;
    var items = qsa('[data-parallax]');
    if (!items.length) return;

    function update() {
      var y = pageY();
      /* ниже первого экрана параллакс не нужен */
      if (y > win.innerHeight * 1.1) return;
      items.forEach(function (el) {
        var speed = parseFloat(el.getAttribute('data-speed'));
        if (isNaN(speed)) speed = 0.05;
        setVar(el, '--fy', (-y * speed).toFixed(1) + 'px');
      });
    }
    on(win, 'scroll', update, PASSIVE);
    update();
  }

  /* ---- 3. пылинки ---- */

  function initMotes() {
    if (reduceMotion()) return;
    qsa('[data-motes]').forEach(function (box) {
      var count = parseInt(box.getAttribute('data-motes'), 10);
      if (isNaN(count) || count < 1) count = 7;
      var frag = doc.createDocumentFragment();
      for (var i = 0; i < count; i++) {
        var mote = doc.createElement('span');
        mote.style.setProperty('--x', rand(0, 100).toFixed(1) + '%');
        mote.style.setProperty('--y', rand(0, 100).toFixed(1) + '%');
        mote.style.setProperty('--sz', rand(2, 5).toFixed(1) + 'px');
        mote.style.setProperty('--d', rand(0, 14).toFixed(1) + 's');
        frag.appendChild(mote);
      }
      box.appendChild(frag);
    });
  }

  /* ---- 4. появление блоков ---- */

  function initReveal() {
    var items = qsa('[data-reveal]');
    if (!items.length) return;
    items.forEach(function (el) { el.classList.add('reveal'); });

    var IO = win.IntersectionObserver;
    if (!IO) {
      /* без наблюдателя показываем всё сразу */
      items.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    var io = new IO(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -4% 0px', threshold: 0 });
    items.forEach(function (el) { io.observe(el); });

    /* СТРАХОВКА: элемент выше экрана не набирает порог и остаётся невидимым.
       Показываем всё, что рядом с экраном. Контент не должен ждать. */
    function sweep() {
      var h = win.innerHeight || 800;
      items.forEach(function (el) {
        if (el.classList.contains('is-in')) return;
        var r = el.getBoundingClientRect();
        /* Всё, что выше экрана, посетитель уже «прошёл» — показываем.
           Иначе при резком переходе (якорь, End, перетаскивание полосы)
           блоки, которые пролистали, остаются невидимыми: это ровно тот
           «спрятанный контент», который запрещён нашим правилом. */
        if (r.bottom <= 0 || (r.top < h * 1.2 && r.bottom > -h * 0.2)) el.classList.add('is-in');
      });
    }
    var ticking = false;
    on(win, 'scroll', function () {
      if (ticking) return;
      ticking = true;
      (win.requestAnimationFrame || function (fn) { win.setTimeout(fn, 16); })(function () {
        ticking = false; sweep();
      });
    }, PASSIVE);
    win.setTimeout(sweep, 1200);
  }

  /* ---- 5. каскад внутри группы ---- */

  function initStagger() {
    qsa('[data-stagger]').forEach(function (el) { el.classList.add('stagger'); });
  }

  /* ---- 6. аккордеон ---- */

  function initAccordion() {
    qsa('[data-accordion]').forEach(function (box) {
      var multi = box.getAttribute('data-accordion') === 'multi';
      var rows = qsa('.prg__row', box);
      if (!rows.length) return;

      function closeRow(row) {
        row.classList.remove('is-open');
        var h = qs('.prg__head', row);
        if (h) h.setAttribute('aria-expanded', 'false');
      }
      rows.forEach(function (row) {
        var head = qs('.prg__head', row);
        if (!head) return;
        /* aria-expanded по разметке */
        head.setAttribute('aria-expanded',
          row.classList.contains('is-open') ? 'true' : 'false');
        on(head, 'click', function () {
          var wasOpen = row.classList.contains('is-open');
          /* по умолчанию открыта одна строка */
          if (!multi) rows.forEach(closeRow);
          if (wasOpen) closeRow(row);
          else {
            row.classList.add('is-open');
            head.setAttribute('aria-expanded', 'true');
          }
        });
      });
    });
  }

  /* ---- 7. выбор программы и заявка ---- */

  /* первое видимое поле (скрытые пропускаем) */
  function firstField(form) {
    var inputs = qsa('input', form);
    for (var i = 0; i < inputs.length; i++) {
      if (inputs[i].type === 'hidden') continue;
      return inputs[i];
    }
    return null;
  }
  function fieldEl(form, name) { return qs('[name="' + name + '"]', form); }
  function fieldValue(form, name) {
    var el = fieldEl(form, name);
    return el && typeof el.value === 'string' ? trim(el.value) : '';
  }
  /* канал: радиокнопка name="channel" или скрытое поле */
  function pickChannel(form) {
    var radios = qsa('input[name="channel"]', form);
    for (var i = 0; i < radios.length; i++) {
      if (radios[i].type === 'radio' && radios[i].checked && radios[i].value) {
        return radios[i].value;
      }
    }
    var hidden = qs('input[type="hidden"][name="channel"]', form);
    if (hidden && trim(hidden.value)) return trim(hidden.value);
    return 'wa';
  }
  function scrollToEl(el) {
    if (!el || typeof el.scrollIntoView !== 'function') return false;
    var smooth = !reduceMotion();
    try {
      el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    } catch (err) {
      el.scrollIntoView(true);
      return false;
    }
    return smooth;
  }

  function initProgramPick() {
    qsa('[data-program]').forEach(function (btn) {
      on(btn, 'click', function (e) {
        /* ссылка ведёт в запись — скроллим сами */
        if (btn.tagName === 'A') e.preventDefault();
        var name = trim(btn.getAttribute('data-program'));
        state.program = name;

        var pick = qs('[data-program-pick]');
        if (pick) {
          pick.removeAttribute('hidden');
          pick.textContent = 'Программа: ' + name;
        }
        var smooth = scrollToEl(qs('[data-booking]'));
        var form = qs('[data-lead-form]');
        var field = form ? firstField(form) : null;
        if (field) setTimeout(function () { focusEl(field); }, smooth ? 650 : 0);
      });
    });
  }

  /* Круг v47. Ошибка стоит у своего поля: текст ошибки лежит рядом с полем
     (.field__err), связан с ним через aria-describedby и помечает его
     aria-invalid="true". Текст лежит ВНЕ <label>: внутри подписи он попал бы
     в доступное имя поля, и имя менялось бы вместе с ошибкой.
     Источники: WCAG 3.3.1 «Error Identification» и 3.3.3 «Error Suggestion»;
     GOV.UK Design System «Error message»; MDN «aria-describedby»;
     W3C WAI «User Notification». */
  function errBoxOf(el) {
    var wrap = closest(el, '.field-wrap');
    return wrap ? qs('.field__err', wrap) : null;
  }
  function setFieldError(el, on) {
    if (!el || !el.classList) return;
    var box = errBoxOf(el);
    var label = closest(el, '.field');
    if (on) {
      var msg = trim(el.getAttribute('data-err')) || 'Заполните это поле';
      el.classList.add('is-error');
      if (label) label.classList.add('is-error');
      el.setAttribute('aria-invalid', 'true');
      if (box) {
        var m = qs('.field__msg', box);
        if (m) m.textContent = msg;
        box.removeAttribute('hidden');
        if (box.id) el.setAttribute('aria-describedby', box.id);
      }
      return;
    }
    el.classList.remove('is-error');
    if (label) label.classList.remove('is-error');
    /* «не ошибочно» — явно, а не отсутствием атрибута */
    el.setAttribute('aria-invalid', 'false');
    el.removeAttribute('aria-describedby');
    if (box) {
      var m2 = qs('.field__msg', box);
      if (m2) m2.textContent = '';
      box.setAttribute('hidden', 'hidden');
    }
  }
  function clearFieldError(el) {
    if (!el || !el.classList) return;
    setFieldError(el, false);
  }

  /* Сводка ошибок (GOV.UK «Error summary»): перечисляет, что не заполнено,
     ссылкой на каждое поле. Прячется, пока ошибок нет. */
  function errSumEl(form) { return qs('.form__errsum', form); }
  function updateErrSummary(form, bad) {
    var box = errSumEl(form);
    if (!box) return;
    var list = qs('.form__errsum__list', box);
    if (!list) return;
    list.textContent = '';
    if (!bad || !bad.length) {
      box.setAttribute('hidden', 'hidden');
      return;
    }
    for (var i = 0; i < bad.length; i++) {
      var el = bad[i];
      var b = errBoxOf(el);
      var m = b ? qs('.field__msg', b) : null;
      var text = (m && trim(m.textContent)) || 'Заполните это поле';
      var li = doc.createElement('li');
      if (el.id) {
        var a = doc.createElement('a');
        a.setAttribute('href', '#' + el.id);
        a.textContent = text;
        li.appendChild(a);
      } else {
        li.textContent = text;
      }
      list.appendChild(li);
    }
    box.removeAttribute('hidden');
  }

  /* Статус формы: видимая строка и одновременно живая область для
     скринридера (WCAG 4.1.3). Элемент один на форму — в секции записи и в
     листе верхнего слоя, поэтому объявление не дублируется. */
  function setFormStatus(form, text, isError) {
    if (!form) return;
    var box = form.querySelector('.form__status');
    if (!box) return;
    box.textContent = text || '';
    if (isError) box.classList.add('is-error');
    else box.classList.remove('is-error');
  }

  function initLeadForm() {
    qsa('[data-lead-form]').forEach(initOneLeadForm);
  }

  /* Формы может быть две: та же форма стоит в подвале страницы и в листе
     верхнего слоя (popover). Обе должны работать одинаково. */
  function initOneLeadForm(form) {
    if (!form) return;
    /* своя проверка полей — браузерная не нужна */
    form.setAttribute('novalidate', 'novalidate');

    on(form, 'submit', function (e) {
      e.preventDefault();
      var nameEl = fieldEl(form, 'name');
      var telEl = fieldEl(form, 'phone');
      var name = fieldValue(form, 'name');
      var tel = fieldValue(form, 'phone');
      var note = fieldValue(form, 'note');
      var company = trim(form.getAttribute('data-company'));
      var wa = trim(form.getAttribute('data-wa')).replace(/[^0-9]/g, '');
      var tg = trim(form.getAttribute('data-tg')).replace(/^@/, '');

      /* Проверяем ВСЕ обязательные поля, а не первое пустое: у каждого
         своего поля своя ошибка (WCAG 3.3.1). */
      var required = [];
      if (nameEl) required.push(nameEl);
      if (telEl) required.push(telEl);
      var bad = [];
      for (var i = 0; i < required.length; i++) {
        var el = required[i];
        if (trim(el.value)) setFieldError(el, false);
        else {
          setFieldError(el, true);
          bad.push(el);
        }
      }
      if (bad.length) {
        form.classList.add('is-error');
        updateErrSummary(form, bad);
        /* страница говорит вслух: что не заполнено (WCAG 4.1.3) */
        setFormStatus(form, 'Проверьте отмеченные поля — они обязательны.', true);
        /* фокус на сводку: её читают целиком, ссылки ведут к полям */
        var sum = errSumEl(form);
        if (sum) {
          scrollToEl(sum);
          focusEl(sum);
        } else if (bad[0]) focusEl(bad[0]);
        return;
      }
      form.classList.remove('is-error');
      updateErrSummary(form, []);
      if (nameEl) clearFieldError(nameEl);
      if (telEl) clearFieldError(telEl);

      var text = 'Здравствуйте! Хочу записаться в ' + company;
      text += ' — ' + name;
      if (state.program) text += '. Программа: ' + state.program;
      if (note) text += '. Что нужно: ' + note;
      text += '. Телефон: ' + tel;

      var channel = pickChannel(form);
      var url = (channel === 'tg' && tg)
        ? 'https://t.me/' + tg + '?text=' + encodeURIComponent(text)
        : 'https://wa.me/' + wa + '?text=' + encodeURIComponent(text);
      /* сообщаем, что произошло: дальше — мессенджер */
      setFormStatus(form, 'Открываем мессенджер — отправьте готовое сообщение.', false);
      win.open(url, '_blank');
      /* форма может лежать в листе верхнего слоя — закрываем его */
      var pop = closest(form, '[popover]');
      if (pop && pop.hidePopover) { try { pop.hidePopover(); } catch (err) { } }
    });

    /* Ошибка гаснет при правке — и только у того поля, которое правят:
       остальные ошибочные поля остаются помеченными (WCAG 3.3.1). */
    on(form, 'input', function (e) {
      var el = e.target;
      if (!el || !el.classList) return;
      if (!el.classList.contains('is-error')) return;
      if (!trim(el.value)) return;
      setFieldError(el, false);
      var rest = qsa('input.is-error', form);
      updateErrSummary(form, rest);
      if (!rest.length) {
        form.classList.remove('is-error');
        setFormStatus(form, '', false);
      }
    });
  }

  /* ---- 8. мобильное меню ---- */

  /* Меню — нативный верхний слой (Popover API): кнопка-инвокер открывает и
     закрывает панель сама, Escape и крестик тоже работают без скрипта.
     Скрипту остаётся мелочь: имя кнопки, aria-expanded и блокировка
     прокрутки. В старом браузере без popover — прежний путь на классах. */
  function initMenu() {
    var toggle = qs('[data-menu-toggle]');
    var panel = qs('[data-menu-panel]');
    if (!toggle || !panel) return;
    var prevOverflow = '';

    function lockScroll(open) {
      if (open) {
        prevOverflow = doc.body.style.overflow;
        doc.body.style.overflow = 'hidden';
      } else {
        doc.body.style.overflow = prevOverflow;
      }
    }

    if (typeof HTMLElement !== 'undefined' && 'popover' in HTMLElement.prototype) {
      function syncState() {
        var open = false;
        try { open = panel.matches(':popover-open'); } catch (err) { open = false; }
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        /* имя кнопки совпадает с её состоянием: открыть / закрыть */
        toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
        /* Прокрутку страницы теперь держит CSS: overscroll-behavior на панели
           и на подложке. body{overflow:hidden} убирал полосу прокрутки —
           вёрстка прыгала по горизонтали, а позиция прокрутки могла сброситься
           (Chrome for Developers, Modern Web Guidance:
           «prevent-page-scroll-under-modal-dialog» — не блокировать прокрутку
           через overflow на html/body). */
      }
      on(panel, 'toggle', syncState);
      /* переход по ссылке закрывает (якорь сам верхний слой не закрывает) */
      on(panel, 'click', function (e) {
        var link = closest(e.target, 'a');
        if (!link || !panel.contains(link)) return;
        if (panel.hidePopover) { try { panel.hidePopover(); } catch (err) { } }
      });
      syncState();
      return;
    }

    /* старый браузер: панель открывает скрипт */
    var isOpen = false;
    function setMenu(open) {
      isOpen = open;
      if (open) panel.classList.add('is-open');
      else panel.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      lockScroll(open);
    }
    on(toggle, 'click', function (e) {
      e.preventDefault();
      setMenu(!isOpen);
    });
    on(panel, 'click', function (e) {
      var link = closest(e.target, 'a');
      if (link && panel.contains(link)) setMenu(false);
    });
    on(doc, 'keydown', function (e) {
      if (!isOpen) return;
      if (e.key === 'Escape' || e.keyCode === 27) setMenu(false);
    });
    on(doc, 'click', function (e) {
      if (!isOpen) return;
      var t = e.target;
      if (!t || !t.nodeType) return;
      if (panel.contains(t) || toggle.contains(t)) return;
      setMenu(false);
    });
    /* крестик в панели: в старом браузере он не нативный */
    var closeBtn = qs('[data-menu-close]');
    if (closeBtn) on(closeBtn, 'click', function (e) { e.preventDefault(); setMenu(false); });
  }

  /* ---- 9. шапка ---- */

  function initHeader() {
    var header = qs('[data-header]');
    if (!header) return;
    function update() {
      if (pageY() > 24) header.classList.add('is-stuck');
      else header.classList.remove('is-stuck');
    }
    on(win, 'scroll', update, PASSIVE);
    update();
  }

  /* ---- 10. кино-галерея (data-film) ----
     Разметка: <section data-film="gallery">
       <div class="film__stage">
         <img class="film__img" src="…" alt="…">
         <div class="film__cap"><span class="film__n">01</span><p class="film__t">…</p></div>
       </div>
       <div class="film__bar">
         <button class="film__btn" data-film-prev>←</button>
         <div class="film__dots"></div>
         <button class="film__btn" data-film-next>→</button>
         <span class="film__count">1 / 4</span>
       </div>
       <script type="application/json" data-film-data>{"photos":[{"src":"…","caption":"…","alt":"…"}]}</script>
     </section>
     Кадры приходят из JSON-скрипта внутри секции. Листание: кнопки,
     точки, клавиши ←/→, свайп на телефоне. Автосмены нет. */

  function initFilm() {
    qsa('[data-film]').forEach(function (root) {
      var dataEl = qs('[data-film-data]', root);
      var photos = [];
      if (dataEl) {
        try {
          var raw = JSON.parse(dataEl.textContent || '{}');
          if (raw && raw.photos && raw.photos.length) photos = raw.photos;
        } catch (err) { photos = []; }
      }
      if (!photos.length) return;

      var img = qs('.film__img', root);
      var capN = qs('.film__n', root);
      var capT = qs('.film__t', root);
      var dotsBox = qs('.film__dots', root);
      var count = qs('.film__count', root);
      var prev = qs('[data-film-prev]', root);
      var next = qs('[data-film-next]', root);
      var stage = qs('.film__stage', root) || root;
      var idx = 0;
      var anim = !reduceMotion();
      var timer = null;

      /* точка на каждый кадр */
      if (dotsBox) {
        var frag = doc.createDocumentFragment();
        photos.forEach(function (p, i) {
          var dot = doc.createElement('button');
          dot.type = 'button';
          dot.className = 'film__dot';
          dot.setAttribute('data-film-dot', String(i));
          dot.setAttribute('aria-label', 'Кадр ' + (i + 1));
          frag.appendChild(dot);
        });
        dotsBox.appendChild(frag);
      }

      function pad2(n) { return (n < 10 ? '0' : '') + n; }

      function apply() {
        var p = photos[idx] || {};
        if (img) {
          if (p.src) img.setAttribute('src', p.src);
          /* v25: кадр обёрнут в <picture> с WebP — меняем и <source>,
             иначе в плёнке останется первое фото. Если webp нет,
             браузер сам вернётся к JPEG внутри <img>. */
          var picEl = img.parentNode;
          if (picEl && picEl.tagName === 'PICTURE') {
            var srcEl = picEl.querySelector('source');
            if (srcEl && p.src) srcEl.setAttribute('srcset', p.src.replace(/\.[a-z0-9]+$/i, '.webp'));
          }
          img.setAttribute('alt', p.alt || p.caption || '');
          img.style.opacity = '1';
        }
        if (capN) capN.textContent = pad2(idx + 1);
        if (capT) capT.textContent = p.caption || '';
        if (count) count.textContent = (idx + 1) + ' / ' + photos.length;
        qsa('[data-film-dot]', root).forEach(function (dot, i) {
          if (i === idx) dot.classList.add('is-on');
          else dot.classList.remove('is-on');
        });
      }

      function show(n) {
        idx = (n + photos.length) % photos.length;
        if (anim && img) {
          img.style.opacity = '0';
          if (timer) clearTimeout(timer);
          timer = setTimeout(apply, 180);
        } else {
          apply();
        }
      }

      on(prev, 'click', function () { show(idx - 1); });
      on(next, 'click', function () { show(idx + 1); });
      qsa('[data-film-dot]', root).forEach(function (dot, i) {
        on(dot, 'click', function () { show(i); });
      });

      /* клавиши ←/→ — только когда секция на экране */
      on(doc, 'keydown', function (e) {
        var left = e.key === 'ArrowLeft' || e.keyCode === 37;
        var right = e.key === 'ArrowRight' || e.keyCode === 39;
        if (!left && !right) return;
        var t = e.target;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
        var r = root.getBoundingClientRect();
        if (!(r.bottom > 0 && r.top < (win.innerHeight || 0))) return;
        show(left ? idx - 1 : idx + 1);
      });

      /* свайп на телефоне */
      var sx = 0, sy = 0, tracking = false;
      on(stage, 'touchstart', function (e) {
        if (!e.touches || !e.touches.length) return;
        sx = e.touches[0].clientX; sy = e.touches[0].clientY;
        tracking = true;
      }, PASSIVE);
      on(stage, 'touchend', function (e) {
        if (!tracking) return;
        tracking = false;
        var t = e.changedTouches && e.changedTouches[0];
        if (!t) return;
        var dx = t.clientX - sx, dy = t.clientY - sy;
        if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy)) return;
        show(dx < 0 ? idx + 1 : idx - 1);
      }, PASSIVE);

      apply();
    });
  }

  /* ---- 12. подгонка заголовков: ни одно слово не рвётся пополам ----
     Проверяем фактическую разбивку строк (Range по каждому слову): если слово
     разорвано или шире колонки — уменьшаем кегль и меряем заново.
     Ширина колонки и раскладка пересчитываются на каждом шаге. */
  function fitHeadings() {
    var titles = qsa('.hero__title, h2');
    if (!titles.length) return;

    /* все слова заголовка: узел текста, позиция в нём, текст */
    function wordsOf(el) {
      var out = [];
      var walker = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
      var node;
      while ((node = walker.nextNode())) {
        var text = node.nodeValue || '';
        var re = /\S+/g;
        var m;
        while ((m = re.exec(text))) {
          out.push({ node: node, start: m.index, end: m.index + m[0].length, text: m[0] });
        }
      }
      return out;
    }

    function measure(el) {
      var range = doc.createRange();
      var words = wordsOf(el);
      var longest = 0;
      var split = false;
      words.forEach(function (w) {
        range.setStart(w.node, w.start);
        range.setEnd(w.node, w.end);
        var rects = range.getClientRects();
        if (rects.length > 1) split = true;
        var wpx = 0;
        for (var i = 0; i < rects.length; i++) wpx = Math.max(wpx, rects[i].width);
        if (rects.length === 1 && wpx > longest) longest = wpx;
      });
      return { longest: longest, split: split };
    }

    titles.forEach(function (el) {
      if (!el.parentNode) return;
      el.style.fontSize = '';
      var base = parseFloat(win.getComputedStyle(el).fontSize);
      if (!base) return;
      var min = base * 0.66;
      var size = base;
      var guard = 0;

      while (guard < 10) {
        guard++;
        el.style.fontSize = size + 'px';
        var cs = win.getComputedStyle(el);
        var avail = el.clientWidth - parseFloat(cs.paddingLeft || 0) - parseFloat(cs.paddingRight || 0);
        if (!(avail > 40)) return;
        var m = measure(el);
        if (!m.split && m.longest <= avail + 0.5) break;
        if (m.longest > avail) {
          size = Math.floor(size * (avail / m.longest) * 0.99);
        } else {
          size = Math.floor(size * 0.96);
        }
        if (size < min) { size = min; el.style.fontSize = size + 'px'; break; }
      }
      el.style.fontSize = size + 'px';
    });
  }

  /* ---- 10. счётчики: число растёт, когда блок появился ---- */

  function initCounters() {
    var items = qsa('[data-count]');
    if (!items.length || reduceMotion()) return;
    var IO = win.IntersectionObserver;

    function run(el) {
      var target = parseFloat(el.getAttribute('data-count'));
      var dec = parseInt(el.getAttribute('data-count-dec'), 10) || 0;
      var sep = el.getAttribute('data-count-sep') || '.';
      if (isNaN(target)) return;
      var dur = 1100, t0 = null;

      function frame(ts) {
        if (t0 === null) t0 = ts;
        var p = Math.min(1, (ts - t0) / dur);
        var e = 1 - Math.pow(1 - p, 3);
        var v = target * e;
        var s = dec ? v.toFixed(dec) : String(Math.round(v));
        if (sep === ',') s = s.replace('.', ',');
        el.textContent = s;
        if (p < 1) win.requestAnimationFrame(frame);
      }
      win.requestAnimationFrame(frame);
    }

    if (!IO) { items.forEach(run); return; }
    var io = new IO(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        run(entry.target);
      });
    }, { threshold: 0.35 });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---- 11. полоса прогресса ---- */

  /* v24-progress-timeline: полосу чтения ведёт CSS-таймлайн прокрутки
     (Baseline 2026) — прогресс считает браузер, JS не нужен.
     Старый путь остаётся запасным: браузер без поддержки и режим
     «меньше движения», где анимацию гасит prefers-reduced-motion. */
  function initProgress() {
    var bar = qs('[data-progress]');
    if (!bar) return;
    var cssTl = false;
    try {
      cssTl = !!(win.CSS && win.CSS.supports && win.CSS.supports('animation-timeline', 'scroll()'));
    } catch (e) { cssTl = false; }
    var mq = win.matchMedia ? win.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var jsOn = false;
    function upd() {
      var h = doc.documentElement.scrollHeight - win.innerHeight;
      var p = h > 0 ? pageY() / h : 0;
      if (p < 0) p = 0;
      if (p > 1) p = 1;
      bar.style.setProperty('--p', (p * 100).toFixed(2) + '%');
    }
    function startJs() {
      if (jsOn) return;
      jsOn = true;
      on(win, 'scroll', upd, PASSIVE);
      on(win, 'resize', upd, PASSIVE);
      upd();
    }
    function stopJs() {
      if (!jsOn) return;
      jsOn = false;
      win.removeEventListener('scroll', upd, PASSIVE);
      win.removeEventListener('resize', upd, PASSIVE);
      bar.style.setProperty('--p', '0%');
    }
    function apply() {
      if (cssTl && !(mq && mq.matches)) stopJs(); else startJs();
    }
    apply();
    if (mq) {
      if (mq.addEventListener) mq.addEventListener('change', apply);
      else if (mq.addListener) mq.addListener(apply);
    }
  }

  /* ------------------------------ старт ------------------------------- */

  /* --- ДЛИННЫЕ ОТЗЫВЫ: первые строки, остальное — по кнопке. ---
     Текст клиента не сокращаем: он целиком в DOM, кнопка лишь раскрывает. */
  function initLongReviews() {
    var LIMIT = 420;
    var seq = 0;
    qsa('.review__text, .reviewL blockquote').forEach(function (el) {
      var text = trim(el.textContent);
      if (text.length <= LIMIT) return;
      var card = closest(el, '.review') || closest(el, '.reviewL');
      if (!card) return;
      el.classList.add('is-long');
      var btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'review__more';
      btn.textContent = 'Читать полностью';
      /* aria-expanded живёт на кнопке, а не на цитате: на blockquote этот
         атрибут недопустим (Lighthouse: aria-allowed-attr), и состояние
         «показано / свернуто» относится именно к кнопке. Связь с текстом —
         через aria-controls, текст получает свой id. */
      if (!el.id) el.id = 'review-text-' + (++seq);
      btn.setAttribute('aria-controls', el.id);
      btn.setAttribute('aria-expanded', 'false');
      on(btn, 'click', function () {
        var open = card.classList.toggle('is-open');
        btn.textContent = open ? 'Свернуть' : 'Читать полностью';
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      if (el.parentNode) el.parentNode.insertBefore(btn, el.nextSibling);
    });
  }

  /* --- ПОДПИСЬ: перекрестие следует за курсором по чертежу клиента. ---
     Слушаем хост (герой), а не сам .sig: он pointer-events:none. */
  function initSignature() {
    var els = qsa('[data-sig]');
    if (!els.length) return;
    if (win.matchMedia && !win.matchMedia('(pointer:fine)').matches) return;
    els.forEach(function (el) {
      var host = closest(el, '.hero') || el.parentNode || doc;
      function move(ev) {
        var r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        el.style.setProperty('--px', (ev.clientX - r.left) + 'px');
        el.style.setProperty('--py', (ev.clientY - r.top) + 'px');
      }
      function reset() {
        el.style.setProperty('--px', '50%');
        el.style.setProperty('--py', '50%');
      }
      on(host, 'pointermove', move);
      on(host, 'pointerleave', reset);
    });
  }

  /* --- ПРОЯВЛЕНИЕ ПО СКРОЛЛУ: страховка для нижнего края страницы. ---
     Анимация привязана к прокрутке: элемент «доезжает» до конца диапазона
     entry, только если страницу есть куда докрутить. У самого низа до
     конца не дойти — и фото осталось бы обрезанным навсегда. Такие
     элементы отключаем: они и так в кадре. */
  function initScrollReveal() {
    if (reduceMotion()) return;
    var els = qsa('.gal__cell img,.galW__cell img,.mat__img,.film__img');
    if (!els.length) return;
    function check() {
      var docH = doc.documentElement.scrollHeight;
      var vh = win.innerHeight || 800;
      els.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (!r.height) return;
        var absBottom = r.bottom + pageY();
        if (docH - absBottom < vh * 2) el.style.animation = 'none';
      });
    }
    check();
    var t = null;
    on(win, 'load', check);
    on(win, 'resize', function () {
      if (t) clearTimeout(t);
      t = setTimeout(check, 200);
    });
  }

  /* --- МАГНИТНАЯ КНОПКА: тянем только надпись, рамка и хит-зона на месте. ---
     Правило методики: hover не двигает сам блок; движется внутренний слой,
     и смещение не больше 7 px, иначе промах по кнопке. */
  function initMagnetic() {
    if (reduceMotion()) return;
    if (!win.matchMedia || !win.matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    qsa('.hero__cta .btn, .studio__cta .btn').forEach(function (btn) {
      var label = qs('.btn__label', btn);
      if (!label) {
        label = doc.createElement('span');
        label.className = 'btn__label';
        while (btn.firstChild) label.appendChild(btn.firstChild);
        btn.appendChild(label);
      }
      var R = 0.22, MAX = 7;
      on(btn, 'pointermove', function (e) {
        var r = btn.getBoundingClientRect();
        var dx = e.clientX - (r.left + r.width / 2);
        var dy = e.clientY - (r.top + r.height / 2);
        setVar(label, '--mx', Math.max(-MAX, Math.min(MAX, dx * R)).toFixed(1) + 'px');
        setVar(label, '--my', Math.max(-MAX, Math.min(MAX, dy * R)).toFixed(1) + 'px');
      });
      on(btn, 'pointerleave', function () {
        setVar(label, '--mx', '0px');
        setVar(label, '--my', '0px');
      });
    });
  }

  /* ---- 21. Блик под курсором на карточках ---- */
  function initGlow() {
    if (reduceMotion()) return;
    if (!win.matchMedia || !win.matchMedia('(hover: hover)').matches) return;
    qsa('.amen,.whyCard,.trust__card,.price__card').forEach(function (card) {
      var raf = null;
      on(card, 'pointermove', function (e) {
        if (raf) return;
        var r = card.getBoundingClientRect();
        var x = e.clientX - r.left;
        var y = e.clientY - r.top;
        raf = win.requestAnimationFrame(function () {
          raf = null;
          setVar(card, '--px', x + 'px');
          setVar(card, '--py', y + 'px');
        });
      });
      on(card, 'pointerleave', function () {
        setVar(card, '--px', '50%');
        setVar(card, '--py', '50%');
      });
    });
  }

  function initAll() {
    initTilt();
    initParallax();
    initMotes();
    initReveal();
    initStagger();
    initAccordion();
    initProgramPick();
    initLeadForm();
    initMenu();
    initHeader();
    initFilm();
    initCounters();
    initProgress();
    initLongReviews();
    initSignature();
    initMagnetic();
    initGlow();
    initScrollReveal();
    fitHeadings();
    /* после загрузки шрифтов кегль может измениться — пересчитываем */
    if (doc.fonts && doc.fonts.ready && doc.fonts.ready.then) {
      doc.fonts.ready.then(function () { fitHeadings(); });
    }
    var resizeTimer = null;
    on(win, 'resize', function () {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { fitHeadings(); }, 160);
    });
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})();
