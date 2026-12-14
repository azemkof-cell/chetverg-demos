/* CROWN THAI SPA — цифровая страница: поведение (04.12.2026) */
(function () {
  'use strict';

  var doc = document;

  /* --- Шапка: фон появляется после прокрутки --- */
  var top = doc.getElementById('top');
  var onScroll = function () {
    if (!top) return;
    if (window.scrollY > 24) top.classList.add('is-stuck');
    else top.classList.remove('is-stuck');
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* --- Мобильное меню --- */
  var burger = doc.getElementById('burger');
  var mm = doc.getElementById('mm');
  var setMenu = function (open) {
    if (!burger || !mm) return;
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    mm.setAttribute('aria-hidden', open ? 'false' : 'true');
    mm.classList.toggle('is-open', open);
    doc.body.style.overflow = open ? 'hidden' : '';
  };
  if (burger && mm) {
    burger.addEventListener('click', function () {
      setMenu(burger.getAttribute('aria-expanded') !== 'true');
    });
    mm.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setMenu(false);
    });
  }

  /* --- Появление блоков при прокрутке --- */
  var items = [].slice.call(doc.querySelectorAll('.reveal'));
  /* Задержка внутри сеток — каскадно, как в типографике. */
  [].forEach.call(doc.querySelectorAll('.cards, .why, .reviews, .steps, .facts__in, .group'), function (grid) {
    grid.classList.add('stagger');
  });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* --- Форма: собираем текст заявки и открываем мессенджер --- */
  /* Ошибка стоит у своего поля: текст под полем, связь через aria-describedby,
     состояние — aria-invalid. Помечаются ВСЕ пустые обязательные поля, а не
     только первое, и сводка над формой перечисляет их ссылками. */
  function setFieldError(el, on) {
    if (!el || !el.classList) return;
    var wrap = el.closest('.field-wrap');
    var box = wrap ? wrap.querySelector('.field__err') : null;
    var label = el.closest('.field');
    if (on) {
      el.classList.add('is-error');
      if (label) label.classList.add('is-error');
      el.setAttribute('aria-invalid', 'true');
      if (box) {
        var m = box.querySelector('.field__msg');
        if (m) m.textContent = el.getAttribute('data-err') || 'Заполните это поле';
        box.hidden = false;
        if (box.id) el.setAttribute('aria-describedby', box.id);
      }
      return;
    }
    el.classList.remove('is-error');
    if (label) label.classList.remove('is-error');
    el.setAttribute('aria-invalid', 'false');
    el.removeAttribute('aria-describedby');
    if (box) {
      var m2 = box.querySelector('.field__msg');
      if (m2) m2.textContent = '';
      box.hidden = true;
    }
  }
  function clearFieldError(el) { if (el) setFieldError(el, false); }
  function updateErrSummary(bad) {
    var box = doc.getElementById('formErrSum');
    if (!box) return;
    var list = box.querySelector('.form__errsum__list');
    if (!list) return;
    list.innerHTML = '';
    if (!bad || !bad.length) { box.hidden = true; return; }
    bad.forEach(function (el) {
      var li = doc.createElement('li');
      var a = doc.createElement('a');
      var wrap = el.closest('.field-wrap');
      var msg = wrap ? wrap.querySelector('.field__msg') : null;
      a.setAttribute('href', '#' + el.id);
      a.textContent = (msg && msg.textContent) || 'Заполните это поле';
      li.appendChild(a);
      list.appendChild(li);
    });
    box.hidden = false;
  }
  var form = doc.getElementById('form');
  var PHONE = '79851892127';
  var TG = 'crown_thai';
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = (form.elements.name.value || '').trim();
      var tel = (form.elements.phone.value || '').trim();
      var note = (form.elements.note.value || '').trim();
      var ch = form.querySelector('input[name="channel"]:checked');
      var channel = ch ? ch.value : 'wa';
      if (!name || !tel) {
        form.classList.add('is-error');
        var bad = [];
        if (!name) bad.push(form.elements.name);
        if (!tel) bad.push(form.elements.phone);
        bad.forEach(function (el) { setFieldError(el, true); });
        updateErrSummary(bad);
        var sum = doc.getElementById('formErrSum');
        if (sum) sum.focus();
        else if (bad[0]) bad[0].focus();
        return;
      }
      form.classList.remove('is-error');
      clearFieldError(form.elements.name);
      clearFieldError(form.elements.phone);
      updateErrSummary([]);
      var text = 'Здравствуйте! Хочу записаться в Crown Thai SPA';
      if (name) text += ' — ' + name;
      if (selectedProg) text += '. Программа: ' + selectedProg;
      if (note) text += '. Что нужно: ' + note;
      text += '. Телефон: ' + tel;
      var url = channel === 'tg'
        ? 'https://t.me/' + TG + '?text=' + encodeURIComponent(text)
        : 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent(text);
      window.open(url, '_blank');
    });
    form.addEventListener('input', function (e) {
      var el = e.target;
      if (!el || !el.classList || !el.classList.contains('is-error')) return;
      if (!(el.value || '').trim()) return;
      setFieldError(el, false);
      var rest = [].slice.call(form.querySelectorAll('input.is-error'));
      updateErrSummary(rest);
      if (!rest.length) form.classList.remove('is-error');
    });
  }


  /* --- ЖИВАЯ СЦЕНА: 3D-реакция на курсор + параллакс при прокрутке --------- */
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var frame = doc.querySelector('.hero__frame');
  var shot = doc.querySelector('.hero__shot');
  var chip = doc.querySelector('.hero__chip');
  var copy = doc.querySelector('.hero__copy');

  if (frame && !reduceMotion) {
    var amp = window.innerWidth < 900 ? 4 : 8;
    frame.addEventListener('pointermove', function (e) {
      var r = frame.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - .5;
      var y = (e.clientY - r.top) / r.height - .5;
      frame.style.setProperty('--rx', (-y * amp * .8).toFixed(2) + 'deg');
      frame.style.setProperty('--ry', (x * amp).toFixed(2) + 'deg');
      frame.style.setProperty('--px', (x * -16).toFixed(1) + 'px');
      frame.style.setProperty('--py', (y * -16).toFixed(1) + 'px');
      if (chip) chip.style.setProperty('--cx', (x * 22).toFixed(1) + 'px');
    });
    frame.addEventListener('pointerleave', function () {
      frame.style.setProperty('--rx', '0deg');
      frame.style.setProperty('--ry', '0deg');
      frame.style.setProperty('--px', '0px');
      frame.style.setProperty('--py', '0px');
      if (chip) chip.style.setProperty('--cx', '0px');
    });
  }

  /* При прокрутке снимок уходит медленнее текста — глубина кадра. */
  if (frame && copy && !reduceMotion) {
    var onScrollMove = function () {
      var y = window.scrollY;
      if (y > window.innerHeight * 1.1) return;
      frame.style.setProperty('--fy', (-y * .05).toFixed(1) + 'px');
      copy.style.setProperty('--cy1', (-y * .015).toFixed(1) + 'px');
    };
    window.addEventListener('scroll', onScrollMove, { passive: true });
  }

  /* --- Бегущая строка: бесконечная лента без разрыва ---------------------- */
  /* В списке каждая программа дважды подряд — сдвиг на -50 % даёт ровную петлю. */

  /* --- Программы: раскрывающийся список (одна строка открыта) ---------- */
  var prgRows = [].slice.call(doc.querySelectorAll('.prg__row'));
  prgRows.forEach(function (row) {
    var head = row.querySelector('.prg__head');
    if (!head) return;
    head.addEventListener('click', function () {
      var wasOpen = row.classList.contains('is-open');
      prgRows.forEach(function (r) {
        r.classList.remove('is-open');
        var h = r.querySelector('.prg__head');
        if (h) h.setAttribute('aria-expanded', 'false');
      });
      if (!wasOpen) {
        row.classList.add('is-open');
        head.setAttribute('aria-expanded', 'true');
      }
    });
  });

  /* --- Выбранная программа едет в заявку ------------------------------- */
  var pick = doc.getElementById('formPick');
  var pickName = doc.getElementById('formPickName');
  var selectedProg = '';
  var smoothOK = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  [].slice.call(doc.querySelectorAll('.prg__cta')).forEach(function (cta) {
    cta.addEventListener('click', function (e) {
      e.preventDefault();
      selectedProg = cta.getAttribute('data-prog') || '';
      if (pickName) pickName.textContent = selectedProg;
      if (pick) pick.hidden = false;
      var booking = doc.getElementById('booking');
      if (booking) booking.scrollIntoView({ behavior: smoothOK ? 'smooth' : 'auto', block: 'start' });
      if (form && form.elements.name) {
        setTimeout(function () { form.elements.name.focus({ preventScroll: true }); }, smoothOK ? 650 : 0);
      }
    });
  });

  /* --- Вопросы: один открыт, остальные закрываются --- */
  var faq = [].slice.call(doc.querySelectorAll('.faq details'));
  faq.forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (!d.open) return;
      faq.forEach(function (o) { if (o !== d) o.open = false; });
    });
  });
})();
