/* =============================================================================
   play.js — интерактивный блок «Попробуйте прямо сейчас».

   Идея: сайт не просто рассказывает об услугах, а даёт клиенту что-то сделать
   руками прямо в браузере — как «сыграйте партию с компьютером» в шахматном
   сайте. Шесть типов виджетов, у каждого проекта свой тип и свои данные,
   поэтому блок выглядит и работает по-разному.

   Типы (поле play.type в content\<slug>.json):
     calculator — расчёт: ползунки/поля → цена или срок
     quiz      — опрос из вопросов → подбор услуги/варианта
     checklist — чек-лист с прогрессом и итогом
     matcher   — выбор симптомов → подходящие работы
     preview   — предпросмотр: меняем картинку (фильтр, цвет, формат)
     game      — мини-игра с очками и уровнем сложности

   Блок включается только если в данных сайта есть поле play.
   ========================================================================== */
(function () {
  'use strict';

  var D = window.SITE_DATA || {};
  var PLAY = D.play || null;
  if (!PLAY || !PLAY.type) { return; }

  var el = function (id) { return document.getElementById(id); };
  var esc = function (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };
  var money = function (n) {
    var v = Math.round(Number(n) || 0);
    var s = String(v), out = '';
    while (s.length > 3) { out = ',' + s.slice(-3) + out; s = s.slice(0, -3); }
    return s + out;
  };

  function init() {
    var root = el('play');
    if (!root) { return; }

    var head = '';
    if (PLAY.eyebrow || PLAY.title) {
      head += '<div class="section__head">' +
        '<div><p class="eyebrow">' + esc(PLAY.eyebrow || 'Попробуйте прямо сейчас') + '</p>' +
        '<h2 class="h-lg">' + esc(PLAY.title || '') + '</h2></div>' +
        (PLAY.lead ? '<div class="section__head__lead"><p class="lead">' + esc(PLAY.lead) + '</p></div>' : '') +
        '</div>';
    }

    var body = '';
    if (PLAY.type === 'calculator') { body = renderCalculator(); }
    else if (PLAY.type === 'quiz') { body = renderQuiz(); }
    else if (PLAY.type === 'checklist') { body = renderChecklist(); }
    else if (PLAY.type === 'matcher') { body = renderMatcher(); }
    else if (PLAY.type === 'preview') { body = renderPreview(); }
    else if (PLAY.type === 'game') { body = renderGame(); }

    root.innerHTML = '<div class="wrap">' + head + '<div class="playbox" id="playbox">' + body + '</div></div>';
    root.hidden = false;

    if (PLAY.type === 'calculator') { initCalculator(); }
    else if (PLAY.type === 'quiz') { initQuiz(); }
    else if (PLAY.type === 'checklist') { initChecklist(); }
    else if (PLAY.type === 'matcher') { initMatcher(); }
    else if (PLAY.type === 'preview') { initPreview(); }
    else if (PLAY.type === 'game') { initGame(); }
  }

  /* ---------------------------------------------------------------- CALC --- */
  function renderCalculator() {
    var f = PLAY.fields || [];
    var h = '<div class="calc">';
    h += '<div class="calc__fields">';
    f.forEach(function (x) {
      if (x.type === 'select') {
        h += '<label class="calc__field"><span>' + esc(x.label) + '</span><select data-calc="' + esc(x.key) + '">';
        (x.options || []).forEach(function (o) {
          h += '<option value="' + esc(o.value) + '"' + (String(o.value) === String(x.value) ? ' selected' : '') + '>' + esc(o.label) + '</option>';
        });
        h += '</select></label>';
      } else {
        var val = x.value == null ? x.min : x.value;
        h += '<label class="calc__field"><span>' + esc(x.label) + ' <b data-calc-out="' + esc(x.key) + '">' + esc(val) + '</b>' + esc(x.unit || '') + '</span>' +
          '<input type="range" data-calc="' + esc(x.key) + '" min="' + esc(x.min) + '" max="' + esc(x.max) + '" step="' + esc(x.step || 1) + '" value="' + esc(val) + '">' +
          '<span class="calc__range"><i>' + esc(x.min) + '</i><i>' + esc(x.max) + '</i></span></label>';
      }
    });
    h += '</div>';
    h += '<div class="calc__result"><div class="calc__result-label">' + esc(PLAY.resultLabel || 'Ориентировочно') + '</div>' +
      '<div class="calc__result-value" id="calc-out">—</div>' +
      '<div class="calc__result-note" id="calc-note"></div>' +
      '<a class="btn btn--block" href="#form-request">' + esc(PLAY.cta || 'Оставить заявку') + '</a></div>';
    h += '</div>';
    return h;
  }

  function initCalculator() {
    var box = el('playbox');
    var out = el('calc-out');
    var note = el('calc-note');

    function calc() {
      var vals = {};
      box.querySelectorAll('[data-calc]').forEach(function (i) {
        vals[i.getAttribute('data-calc')] = i.value;
      });
      var res = 0;
      try { res = new Function('v', 'return (' + PLAY.formula + ');')(vals); } catch (e) { res = 0; }
      if (isNaN(res)) { res = 0; }
      out.textContent = (PLAY.prefix || '') + money(res) + (PLAY.suffix || '');
      var noteText = '';
      if (PLAY.note) {
        try { noteText = new Function('v', 'return (' + PLAY.note + ');')(vals); } catch (e2) { noteText = ''; }
      }
      note.textContent = noteText || '';
      (PLAY.fields || []).forEach(function (x) {
        if (x.type !== 'select') {
          var o = box.querySelector('[data-calc-out="' + x.key + '"]');
          if (o) { o.textContent = vals[x.key]; }
        }
      });
    }
    box.querySelectorAll('[data-calc]').forEach(function (i) {
      i.addEventListener('input', calc);
      i.addEventListener('change', calc);
    });
    calc();
  }

  /* ----------------------------------------------------------------- QUIZ --- */
  function renderQuiz() {
    var q = PLAY.questions || [];
    var h = '<div class="quiz" id="quiz">' +
      '<div class="quiz__step" id="quiz-step"></div>' +
      '<div class="quiz__progress"><i id="quiz-bar"></i></div>' +
      '<div class="quiz__result" id="quiz-result" hidden></div></div>';
    return h;
  }

  function initQuiz() {
    var qs = PLAY.questions || [];
    var step = el('quiz-step');
    var bar = el('quiz-bar');
    var res = el('quiz-result');
    var idx = 0;
    var chosen = [];

    function draw() {
      if (idx >= qs.length) {
        step.hidden = true;
        bar.parentNode.hidden = true;
        res.hidden = false;
        var score = 0;
        chosen.forEach(function (c, i) {
          if (qs[i] && qs[i].answer === c) { score++; }
        });
        var pct = qs.length ? Math.round((score / qs.length) * 100) : 0;
        var rec = PLAY.result || {};
        var body = '';
        if (rec.byScore) {
          Object.keys(rec.byScore).forEach(function (k) {
            var from = parseInt(k.split('-')[0], 10);
            var to = k.indexOf('-') > 0 ? parseInt(k.split('-')[1], 10) : 999;
            if (pct >= from && pct <= to) { body = rec.byScore[k]; }
          });
        }
        if (!body) { body = rec.default || ''; }
        res.innerHTML = '<div class="quiz__score"><b>' + pct + '%</b><span>' + esc(PLAY.resultLabel || 'Результат') + '</span></div>' +
          '<div class="quiz__answer">' + body + '</div>' +
          '<a class="btn btn--block" href="#form-request">' + esc(PLAY.cta || 'Оставить заявку') + '</a>';
        return;
      }
      var q = qs[idx];
      var h = '<div class="quiz__q"><span class="quiz__num">Вопрос ' + (idx + 1) + ' из ' + qs.length + '</span>' +
        '<h3 class="h-md">' + esc(q.question) + '</h3></div><div class="quiz__opts">';
      (q.options || []).forEach(function (o) {
        h += '<button type="button" class="quiz__opt" data-q="' + esc(o.value) + '"><b>' + esc(o.label) + '</b>' +
          (o.note ? '<span>' + esc(o.note) + '</span>' : '') + '</button>';
      });
      h += '</div>';
      step.innerHTML = h;
      step.querySelectorAll('[data-q]').forEach(function (b) {
        b.addEventListener('click', function () {
          chosen.push(b.getAttribute('data-q'));
          idx++;
          draw();
        });
      });
      bar.style.width = Math.round((idx / qs.length) * 100) + '%';
    }
    draw();
  }

  /* ------------------------------------------------------------ CHECKLIST --- */
  function renderChecklist() {
    var h = '<div class="check"><div class="check__items" id="check-items"></div>' +
      '<div class="check__side"><div class="check__ring" id="check-ring"><b id="check-count">0</b><span>из ' + (PLAY.items || []).length + '</span></div>' +
      '<div class="check__note" id="check-note"></div>' +
      '<a class="btn btn--block" href="#form-request">' + esc(PLAY.cta || 'Оставить заявку') + '</a></div></div>';
    return h;
  }

  function initChecklist() {
    var items = PLAY.items || [];
    var box = el('check-items');
    var h = '';
    items.forEach(function (it, i) {
      h += '<label class="check__item"><input type="checkbox" data-check="' + i + '"><span class="check__box"></span>' +
        '<span class="check__text"><b>' + esc(it.title) + '</b>' + (it.note ? '<i>' + esc(it.note) + '</i>' : '') + '</span></label>';
    });
    box.innerHTML = h;

    var count = el('check-count');
    var note = el('check-note');
    var ring = el('check-ring');

    function upd() {
      var n = 0;
      box.querySelectorAll('[data-check]').forEach(function (c) { if (c.checked) { n++; } });
      count.textContent = n;
      ring.style.setProperty('--p', (n / (items.length || 1)) * 100 + '%');
      var msg = '';
      if (PLAY.messages) {
        Object.keys(PLAY.messages).forEach(function (k) {
          var from = parseInt(k.split('-')[0], 10);
          var to = k.indexOf('-') > 0 ? parseInt(k.split('-')[1], 10) : 999;
          if (n >= from && n <= to) { msg = PLAY.messages[k]; }
        });
      }
      note.textContent = msg || '';
    }
    box.querySelectorAll('[data-check]').forEach(function (c) { c.addEventListener('change', upd); });
    upd();
  }

  /* -------------------------------------------------------------- MATCHER --- */
  function renderMatcher() {
    var h = '<div class="match"><div class="match__left"><div class="match__title">' + esc(PLAY.prompt || 'Что вас беспокоит?') + '</div>' +
      '<div class="match__items" id="match-items"></div></div>' +
      '<div class="match__right"><div class="match__out" id="match-out"><p class="lead">' + esc(PLAY.hint || 'Отметьте симптомы — покажем, с чем обычно сталкиваются клиенты.') + '</p></div></div></div>';
    return h;
  }

  function initMatcher() {
    var sym = PLAY.symptoms || [];
    var box = el('match-items');
    var out = el('match-out');
    var h = '';
    sym.forEach(function (s, i) {
      h += '<label class="match__item"><input type="checkbox" data-sym="' + i + '"><span class="check__box"></span><span>' + esc(s.label) + '</span></label>';
    });
    box.innerHTML = h;

    function upd() {
      var picked = [];
      box.querySelectorAll('[data-sym]').forEach(function (c) { if (c.checked) { picked.push(parseInt(c.getAttribute('data-sym'), 10)); } });
      if (!picked.length) {
        out.innerHTML = '<p class="lead">' + esc(PLAY.hint || 'Отметьте симптомы — покажем, с чем обычно сталкиваются клиенты.') + '</p>';
        return;
      }
      var scores = {};
      (PLAY.rules || []).forEach(function (r) {
        var hit = 0;
        (r.symptoms || []).forEach(function (i) { if (picked.indexOf(i) >= 0) { hit++; } });
        if (hit > 0) {
          if (!scores[r.service]) { scores[r.service] = { n: 0, hit: 0, note: r.note, price: r.price }; }
          scores[r.service].n++;
          scores[r.service].hit += hit;
        }
      });
      var list = Object.keys(scores).map(function (k) { return { k: k, v: scores[k] }; });
      list.sort(function (a, b) { return b.v.hit - a.v.hit; });
      var html = '<h3 class="h-md">Похоже на это:</h3><ul class="match__list">';
      list.slice(0, 4).forEach(function (x) {
        html += '<li><b>' + esc(x.k) + '</b>' + (x.v.note ? '<span>' + esc(x.v.note) + '</span>' : '') + '</li>';
      });
      html += '</ul>';
      if (list.length && list[0].v.price) {
        html += '<p class="match__price">Ориентировочно: <b>' + esc(list[0].v.price) + '</b></p>';
      }
      html += '<a class="btn btn--block" href="#form-request">' + esc(PLAY.cta || 'Вызвать мастера') + '</a>';
      out.innerHTML = html;
    }
    box.querySelectorAll('[data-sym]').forEach(function (c) { c.addEventListener('change', upd); });
  }

  /* -------------------------------------------------------------- PREVIEW --- */
  function renderPreview() {
    var h = '<div class="prev"><div class="prev__stage"><div class="prev__frame" id="prev-frame">' +
      '<img id="prev-img" src="' + esc(PLAY.image || 'assets/img/hero.svg') + '" alt="">' +
      '<div class="prev__badge" id="prev-badge"></div></div></div>' +
      '<div class="prev__panel"><div class="prev__title">' + esc(PLAY.prompt || 'Попробуйте вариант') + '</div>' +
      '<div class="prev__opts" id="prev-opts"></div>' +
      '<div class="prev__note" id="prev-note"></div>' +
      '<a class="btn btn--block" href="#form-request">' + esc(PLAY.cta || 'Оставить заявку') + '</a></div></div>';
    return h;
  }

  function initPreview() {
    var opts = PLAY.options || [];
    var box = el('prev-opts');
    var img = el('prev-img');
    var badge = el('prev-badge');
    var note = el('prev-note');
    var h = '';
    opts.forEach(function (o, i) {
      h += '<button type="button" class="prev__opt" data-prev="' + i + '"><i style="background:' + esc(o.color || '#888') + '"></i>' +
        '<b>' + esc(o.label) + '</b>' + (o.note ? '<span>' + esc(o.note) + '</span>' : '') + '</button>';
    });
    box.innerHTML = h;

    function apply(i) {
      var o = opts[i];
      if (!o) { return; }
      var style = [];
      if (o.filter) { style.push('filter:' + o.filter); }
      if (o.brightness) { style.push('brightness(' + o.brightness + ')'); }
      if (o.contrast) { style.push('contrast(' + o.contrast + ')'); }
      if (o.saturate) { style.push('saturate(' + o.saturate + ')'); }
      if (o.hue) { style.push('hue-rotate(' + o.hue + ')'); }
      if (o.background) { style.push('background:' + o.background); }
      if (o.frame) { style.push('border:' + o.frame); }
      if (o.aspect) { style.push('aspect-ratio:' + o.aspect); }
      img.style.cssText = style.join(';');
      badge.textContent = o.label;
      note.textContent = o.note || '';
      box.querySelectorAll('[data-prev]').forEach(function (b) { b.classList.remove('is-active'); });
      var cur = box.querySelector('[data-prev="' + i + '"]');
      if (cur) { cur.classList.add('is-active'); }
    }
    box.querySelectorAll('[data-prev]').forEach(function (b) {
      b.addEventListener('click', function () { apply(parseInt(b.getAttribute('data-prev'), 10)); });
    });
    apply(0);
  }

  /* ----------------------------------------------------------------- GAME --- */
  // Ноты: игра «Какая нота звучит?» — звук синтезируется в браузере (Web Audio),
  // никаких аудиофайлов. Сложность растёт: 4 ноты → 7 → 12 полутонов.
  var NOTE_SETS = [
    ['До', 'Ре', 'Ми', 'Фа'],
    ['До', 'Ре', 'Ми', 'Фа', 'Соль', 'Ля', 'Си'],
    ['До', 'До♯', 'Ре', 'Ре♯', 'Ми', 'Фа', 'Фа♯', 'Соль', 'Соль♯', 'Ля', 'Ля♯', 'Си']
  ];
  var NOTE_FREQ = {
    'До': 261.63, 'До♯': 277.18, 'Ре': 293.66, 'Ре♯': 311.13, 'Ми': 329.63, 'Фа': 349.23,
    'Фа♯': 369.99, 'Соль': 392.00, 'Соль♯': 415.30, 'Ля': 440.00, 'Ля♯': 466.16, 'Си': 493.88
  };
  var actx = null;
  function playNote(name) {
    try {
      if (!actx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) { return false; }
        actx = new AC();
      }
      if (actx.state === 'suspended') { actx.resume(); }
      var osc = actx.createOscillator();
      var g = actx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = NOTE_FREQ[name] || 440;
      var t = actx.currentTime;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.22, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      osc.connect(g);
      g.connect(actx.destination);
      osc.start();
      osc.stop(t + 1.0);
      return true;
    } catch (e) { return false; }
  }

  function renderGame() {
    var h = '<div class="game"><div class="game__main">' +
      '<div class="game__bar"><span class="game__score">Очки: <b id="game-score">0</b></span>' +
      '<span class="game__level" id="game-level">Уровень 1</span>' +
      '<span class="game__best" id="game-best"></span></div>' +
      '<div class="game__board" id="game-board"></div>' +
      '<div class="game__hint" id="game-hint"></div>' +
      '<div class="game__ctrl"><button type="button" class="btn btn--sm" id="game-start">' + esc(PLAY.startLabel || 'Начать игру') + '</button>' +
      '<button type="button" class="btn btn--ghost btn--sm" id="game-reset">Заново</button></div>' +
      '</div><div class="game__side">' +
      '<div class="game__rules">' + (PLAY.rulesText || '') + '</div>' +
      '<a class="btn btn--block" href="#form-request">' + esc(PLAY.cta || 'Записаться') + '</a></div></div>';
    return h;
  }

  function initGame() {
    var cfg = PLAY.game || {};
    var board = el('game-board');
    var scoreEl = el('game-score');
    var levelEl = el('game-level');
    var hintEl = el('game-hint');
    var bestEl = el('game-best');
    var score = 0;
    var level = 1;
    var state = null;

    var best = 0;
    try { best = parseInt(localStorage.getItem('best_' + (D.company && D.company.name || 'x')) || '0', 10) || 0; } catch (e) { best = 0; }
    bestEl.textContent = best ? 'Рекорд: ' + best : '';

    function newRound() {
      var lo = cfg.min == null ? 1 : cfg.min;
      var hi = cfg.max == null ? 10 : cfg.max;
      var span = Math.max(1, hi - lo);
      var a = lo + Math.floor(Math.random() * (span + 1));
      var b = lo + Math.floor(Math.random() * (span + 1));

      // --- игра «Какая нота звучит?» ------------------------------------------
      if (cfg.op === 'notes') {
        var setIdx = level <= 2 ? 0 : (level <= 4 ? 1 : 2);
        var pool = NOTE_SETS[setIdx];
        var correct = pool[Math.floor(Math.random() * pool.length)];
        var opts = [correct];
        var guard = 0;
        while (opts.length < 4 && guard < 50) {
          guard++;
          var cand = pool[Math.floor(Math.random() * pool.length)];
          if (opts.indexOf(cand) < 0) { opts.push(cand); }
        }
        opts.sort(function () { return Math.random() - 0.5; });
        board.innerHTML = '<div class="game__q">' + esc(cfg.prompt || 'Какая нота звучит?') + '</div>' +
          '<div class="game__expr"><button type="button" class="btn btn--sm" id="game-listen">♪ Послушать ноту</button></div>' +
          '<div class="game__answers" id="game-answers"></div>';
        hintEl.textContent = cfg.hint || 'Нажмите «Послушать» — звук даст браузер.';
        var ah = '';
        opts.forEach(function (v) {
          ah += '<button type="button" class="game__ans" data-ans="' + esc(v) + '">' + esc(v) + '</button>';
        });
        el('game-answers').innerHTML = ah;
        var listen = el('game-listen');
        if (listen) { listen.addEventListener('click', function () { playNote(correct); }); }
        el('game-answers').querySelectorAll('[data-ans]').forEach(function (b) {
          b.addEventListener('click', function () {
            if (b.getAttribute('data-ans') === correct) {
              score += 10 * level;
              level = Math.min(cfg.maxLevel || 5, level + 1);
              scoreEl.textContent = score;
              levelEl.textContent = 'Уровень ' + level;
              if (score > best) {
                best = score;
                bestEl.textContent = 'Рекорд: ' + best;
                try { localStorage.setItem('best_' + (D.company && D.company.name || 'x'), String(best)); } catch (e2) { }
              }
              playNote(correct);
              newRound();
            } else {
              b.classList.add('is-wrong');
              score = Math.max(0, score - 5);
              scoreEl.textContent = score;
              level = Math.max(1, level - 1);
              levelEl.textContent = 'Уровень ' + level;
            }
          });
        });
        return;
      }

      if (cfg.op === 'mul') {
        var aa = Math.max(2, Math.round(a / 2) + 1);
        var bb = Math.max(2, Math.round(b / 2) + 1);
        a = aa; b = bb;
      }
      state = { a: a, b: b, op: cfg.op || '+' };
      board.innerHTML = '<div class="game__q">' + esc(cfg.prompt || 'Посчитайте') + '</div>' +
        '<div class="game__expr">' + a + ' <em>' + esc(state.op) + '</em> ' + b + ' = <b class="game__slot">?</b></div>' +
        '<div class="game__answers" id="game-answers"></div>';
      hintEl.textContent = cfg.hint || '';
      var ans = a + b;
      if (cfg.op === 'mul') { ans = a * b; }
      if (cfg.op === '-') { ans = a - b; }
      var wrongs = [ans + 1, ans - 1, ans + 2, ans - 2, ans + 10];
      var set = [ans];
      while (set.length < 4) {
        var w = wrongs[Math.floor(Math.random() * wrongs.length)];
        if (set.indexOf(w) < 0) { set.push(w); }
      }
      set.sort(function () { return Math.random() - 0.5; });
      var ah = '';
      set.forEach(function (v) {
        ah += '<button type="button" class="game__ans" data-ans="' + v + '">' + v + '</button>';
      });
      el('game-answers').innerHTML = ah;
      el('game-answers').querySelectorAll('[data-ans]').forEach(function (b) {
        b.addEventListener('click', function () {
          var v = parseInt(b.getAttribute('data-ans'), 10);
          if (v === ans) {
            score += 10 * level;
            level = Math.min(cfg.maxLevel || 5, level + 1);
            scoreEl.textContent = score;
            levelEl.textContent = 'Уровень ' + level;
            if (score > best) {
              best = score;
              bestEl.textContent = 'Рекорд: ' + best;
              try { localStorage.setItem('best_' + (D.company && D.company.name || 'x'), String(best)); } catch (e2) { }
            }
            newRound();
          } else {
            b.classList.add('is-wrong');
            score = Math.max(0, score - 5);
            scoreEl.textContent = score;
            level = Math.max(1, level - 1);
            levelEl.textContent = 'Уровень ' + level;
          }
        });
      });
    }

    el('game-start').addEventListener('click', function () {
      score = 0; level = 1;
      scoreEl.textContent = '0';
      levelEl.textContent = 'Уровень 1';
      newRound();
    });
    el('game-reset').addEventListener('click', function () {
      score = 0; level = 1;
      scoreEl.textContent = '0';
      levelEl.textContent = 'Уровень 1';
      newRound();
    });
    newRound();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
