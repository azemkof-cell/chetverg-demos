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
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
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

  function clearFieldError(el) {
    if (!el || !el.classList) return;
    el.classList.remove('is-error');
    var wrap = closest(el, '.field');
    if (wrap) wrap.classList.remove('is-error');
  }

  function initLeadForm() {
    var form = qs('[data-lead-form]');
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

      if (!name || !tel) {
        form.classList.add('is-error');
        var bad = !name ? nameEl : telEl;
        if (bad) {
          bad.classList.add('is-error');
          var wrap = closest(bad, '.field');
          if (wrap) wrap.classList.add('is-error');
          focusEl(bad);
        }
        return;
      }
      form.classList.remove('is-error');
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
      win.open(url, '_blank');
    });

    /* ошибка гаснет при правке */
    on(form, 'input', function (e) {
      form.classList.remove('is-error');
      clearFieldError(e.target);
    });
  }

  /* ---- 8. мобильное меню ---- */

  function initMenu() {
    var toggle = qs('[data-menu-toggle]');
    var panel = qs('[data-menu-panel]');
    if (!toggle || !panel) return;
    var isOpen = false;
    var prevOverflow = '';

    function setMenu(open) {
      isOpen = open;
      if (open) panel.classList.add('is-open');
      else panel.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        prevOverflow = doc.body.style.overflow;
        doc.body.style.overflow = 'hidden';
      } else {
        doc.body.style.overflow = prevOverflow;
      }
    }
    on(toggle, 'click', function (e) {
      e.preventDefault();
      setMenu(!isOpen);
    });
    /* переход по ссылке закрывает */
    on(panel, 'click', function (e) {
      var link = closest(e.target, 'a');
      if (link && panel.contains(link)) setMenu(false);
    });
    /* escape закрывает */
    on(doc, 'keydown', function (e) {
      if (!isOpen) return;
      if (e.key === 'Escape' || e.keyCode === 27) setMenu(false);
    });
    /* клик мимо панели закрывает */
    on(doc, 'click', function (e) {
      if (!isOpen) return;
      var t = e.target;
      if (!t || !t.nodeType) return;
      if (panel.contains(t) || toggle.contains(t)) return;
      setMenu(false);
    });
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

  /* ------------------------------ старт ------------------------------- */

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
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})();
