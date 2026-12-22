/* =========================================================================
   КОЛА ОТ МАРТИНА — interactions + GSAP scroll animations
   ========================================================================= */
(() => {
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const hasGSAP = !!(window.gsap && window.ScrollTrigger);
  if (hasGSAP) gsap.registerPlugin(ScrollTrigger);

  /* ---------- Smooth anchor scrolling ---------- */
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (!id || id.length < 2) return;
      const el = document.querySelector(id);
      if (!el) return;
      if (motionPreference.matches || e.detail === 0) return;
      e.preventDefault();
      el.scrollIntoView({ behavior: 'smooth' });
    });
  });

  /* ---------- Header colour inversion on dark sections ---------- */
  (() => {
    const header = document.getElementById('header');
    const sections = document.querySelectorAll('[data-theme]');
    if (!header || !sections.length) return;
    const setHeaderTheme = () => {
      const probeY = header.offsetHeight / 2 + 4;
      let current = null;
      sections.forEach(s => {
        const r = s.getBoundingClientRect();
        if (r.top <= probeY && r.bottom > probeY) current = s;
      });
      if (current) header.classList.toggle('is-light', current.dataset.theme === 'light');
    };
    setHeaderTheme();
    window.addEventListener('scroll', setHeaderTheme, { passive: true });
    window.addEventListener('resize', setHeaderTheme);
  })();

  /* ---------- Process progress tracking ---------- */
  (() => {
    const progress = document.getElementById('processProgress');
    const steps = document.querySelectorAll('.process__step');
    if (!progress || !steps.length) return;
    const items = progress.querySelectorAll('.process__progress-item');
    let active = -1;
    const tick = () => {
      if (innerWidth <= 900) return;
      let bestIdx = -1, bestDist = Infinity;
      const mid = window.innerHeight * 0.5;
      steps.forEach((s, i) => {
        const r = s.getBoundingClientRect();
        const center = r.top + r.height / 2;
        if (r.top < window.innerHeight * 0.85 && r.bottom > window.innerHeight * 0.15) {
          const d = Math.abs(center - mid);
          if (d < bestDist) { bestDist = d; bestIdx = i; }
        }
      });
      if (bestIdx < 0 || active === bestIdx) return;
      active = bestIdx;
      items.forEach((it, i) => it.classList.toggle('is-active', i === bestIdx));
    };
    window.addEventListener('scroll', tick, { passive: true });
    window.addEventListener('resize', tick);
    tick();
  })();

  /* ---------- Forms: AJAX submit to send.php ---------- */
  document.querySelectorAll('form.form').forEach(form => {
    // Если у формы нет action (главная страница пока без send.php) — оставляем fallback visual feedback
    if (!form.action || form.action.endsWith('#')) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = form.querySelector('.btn');

      // Удалим предыдущие сообщения
      form.querySelectorAll('.form-success, .form-error').forEach(el => el.remove());

      const originalLabel = btn ? btn.innerHTML : '';
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = 'Отправка…';
      }

      try {
        const formData = new FormData(form);
        const res = await fetch(form.action, {
          method: 'POST',
          body: formData,
          headers: { 'X-Requested-With': 'XMLHttpRequest', 'Accept': 'application/json' }
        });
        let data = {};
        try { data = await res.json(); } catch (_) { /* not json */ }

        if (res.ok && data.ok) {
          form.classList.add('form--sent');
          const success = document.createElement('div');
          success.className = 'form-success';
          success.setAttribute('role', 'status');
          success.setAttribute('aria-live', 'polite');
          success.innerHTML = '<strong>Заявка получена ✓</strong>' +
            (data.message ? '<span>' + data.message + '</span>' : 'Менеджер свяжется в&nbsp;течение рабочего дня.');
          form.appendChild(success);
          form.reset();
        } else {
          throw new Error(data.message || 'Ошибка отправки');
        }
      } catch (err) {
        const error = document.createElement('div');
        error.className = 'form-error';
        error.setAttribute('role', 'alert');
        error.textContent = err.message || 'Ошибка сети. Напишите на profopt2013@mail.ru';
        form.appendChild(error);
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = originalLabel;
        }
      }
    });
  });

  if (hasGSAP) {
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference) and (min-height: 540px)', animateProcess);
    media.add('(prefers-reduced-motion: no-preference)', initMotion);
    media.add({
      wide: '(min-width: 901px)',
      enabled: '(prefers-reduced-motion: no-preference) and (min-height: 660px) and (min-width: 360px)'
    }, ({ conditions: { wide, enabled } }) => {
      if (!enabled) return;
      const history = document.querySelector('#heritage');
      const well = document.querySelector('#well');
      history.classList.remove('heritage--flat');
      well.classList.add('well--animated');
      const clearHero = animateHeroExit(history);
      const clearHistory = animateHistory(history);
      const clearWell = animateWell(wide);
      return () => {
        clearHero();
        clearHistory();
        clearWell();
        history.classList.add('heritage--flat');
        well.classList.remove('well--animated');
      };
    });
    window.addEventListener('load', () => ScrollTrigger.refresh());
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  }

  function initMotion(context) {
    const events = new AbortController();
    const mv = document.querySelector('model-viewer');
    /* ---------- HERO intro timeline ---------- */
    gsap.set('.bottle', { xPercent: -50, x: 0 });
    const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    heroTl
      .from('.bottle', { opacity: 0, scale: 0.9, duration: 1.5, ease: 'power2.out' }, 0)
      .from('.hero__head .l', { yPercent: 110, opacity: 0, duration: 1.05, stagger: 0.12 }, 0.25)
      .from('.hero__sub', { y: 26, opacity: 0, duration: .8 }, 0.7)
      .from('.hero__meta .row', { y: 18, opacity: 0, duration: .6, stagger: 0.1 }, 0.8)
      .from('.hero__corner-tr', { y: 20, opacity: 0, duration: 1 }, 0.6)
      .from('.hero__medal img', { opacity: 0, duration: 1.2 }, 0.9)
      .from('.hero__medal', { scale: 0.7, rotate: -8, duration: 1.2, ease: 'back.out(1.4)' }, 0.9)
      .from('.hero__medal-cap', { opacity: 0, y: 12, duration: .7 }, 1.3)
      .from('.hero__scrollcue span', { opacity: 0, duration: .6 }, 1.1);

    if (mv) {
      /* ---------- Hover-wobble на бутылке (через bbox-проверку) ---------- */
      const bottle = document.querySelector('.bottle');
      const heroSec = document.querySelector('.hero');
      if (bottle && heroSec && matchMedia('(hover: hover) and (pointer: fine)').matches) {
        let isWobbling = false;
        let wasInside = false;
        context.add('triggerWobble', () => {
          if (isWobbling) return;
          isWobbling = true;
          gsap.to(bottle, {
            keyframes: [
              { rotation:  2.4, duration: 0.14, ease: 'power2.out' },
              { rotation: -1.8, duration: 0.18, ease: 'power1.inOut' },
              { rotation:  1.2, duration: 0.18, ease: 'power1.inOut' },
              { rotation: -0.6, duration: 0.18, ease: 'power1.inOut' },
              { rotation:  0,   duration: 0.24, ease: 'power2.out' }
            ],
            transformOrigin: '50% 95%',
            onComplete: () => { isWobbling = false; }
          });
        });
        heroSec.addEventListener('mousemove', (e) => {
          const r = mv.getBoundingClientRect();
          // суженный hit-box по центру (60% ширины, 70% высоты) — реальный силуэт бутылки
          const padX = r.width * 0.20;
          const padY = r.height * 0.15;
          const inside =
            e.clientX > r.left + padX &&
            e.clientX < r.right - padX &&
            e.clientY > r.top + padY &&
            e.clientY < r.bottom - padY;
          if (inside && !wasInside) context.triggerWobble();
          wasInside = inside;
        }, { signal: events.signal });
        heroSec.addEventListener('mouseleave', () => { wasInside = false; }, { signal: events.signal });
      }
    }

    const wellEntry = gsap.timeline({
      scrollTrigger: { trigger: '#well', start: 'top bottom', end: 'top 12%', scrub: true }
    });
    wellEntry.from('.well .section-head', { y: 28, opacity: 0, duration: .48 }, .05)
      .from('.well__diagram, .well__copy', { opacity: .15, duration: .55 }, .45)
      .from('.well__guide', { scaleY: 0, transformOrigin: '50% 0%', ease: 'none', duration: .65 }, 0);

    animateChapters();
    return () => {
      events.abort();
    };
  }

  // Один отсчёт 0…1 для всех слоёв. При смене media query остаётся исходный кадр.
  function cutaway(box, track, id, build, sticky = box) {
    const svg = box.querySelector('.cutaway');
    const plate = svg.querySelector('.cutaway-plate');
    const note = box.querySelector('.cutaway-note span');
    const original = note.textContent;
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        id, trigger: track, scrub: true,
        start: () => 'top ' + getComputedStyle(sticky).top,
        end: () => '+=' + Math.max(1, track.offsetHeight - sticky.offsetHeight)
      }
    });
    tl.from(box.querySelector('.process__meter'), { scaleX: 0, duration: 1 }, 0);

    function add(parent, name, attrs = {}) {
      const el = document.createElementNS('http://www.w3.org/2000/svg', name);
      for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
      parent.appendChild(el);
      return el;
    }
    const layer = add(svg, 'g', { 'aria-hidden': true });
    const defs = add(layer, 'defs');
    let serial = 0;
    function paint(name, attrs = {}) {
      const key = id + '-fx-' + serial++;
      const element = add(defs, name, { id: key, ...attrs });
      return [element, 'url(#' + key + ')'];
    }
    function gradient(stops, radial = false) {
      const [g, url] = paint(radial ? 'radialGradient' : 'linearGradient');
      for (const [offset, color, alpha = 1] of stops) {
        add(g, 'stop', { offset, 'stop-color': color, 'stop-opacity': alpha });
      }
      return url;
    }
    function clip(d, parent = layer) {
      const [mask, url] = paint('clipPath');
      add(mask, 'path', { d });
      return add(parent, 'g', { 'clip-path': url });
    }
    function copy(parent, x = 0, y = 0) {
      return add(parent, 'use', { href: '#' + plate.id, x, y });
    }
    function flash(el, start, end, opacity = 1) {
      const fade = Math.min(.065, (end - start) / 3);
      tl.fromTo(el, { opacity: 0 }, { opacity, duration: fade }, start)
        .to(el, { opacity: 0, duration: fade }, end - fade);
    }

    // Блик движется внутри трубы, зависимость от прокрутки остаётся обратимой.
    function flow(d, width, color, start, end, parent = layer) {
      const path = add(defs, 'path', { d });
      const length = path.getTotalLength();
      const shine = gradient([[0,'#fff'],[.13,color,.92],[.46,color,.48],[1,color,0]], true);
      const g = add(parent, 'g');
      add(g, 'ellipse', { rx: width * 1.58, ry: width * .59, fill: shine });
      const front = { distance: 0 };
      tl.to(front, {
        distance: length, duration: end - start,
        onUpdate() {
          const p = path.getPointAtLength(front.distance);
          const q = path.getPointAtLength(front.distance + 1);
          const angle = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI;
          g.setAttribute('transform', 'translate(' + p.x + ' ' + p.y + ') rotate(' + angle + ')');
        }
      }, start);
      flash(g, start, end);
    }

    // Пустая часть скрывает жидкость до ватерлинии. Кромка берётся из того же снимка.
    function fill(parent, x, width, surface, bottom, start, end, dry, rim = 18) {
      const cover = add(parent, 'g');
      const rect = add(cover, 'rect', { x, width, y: surface - rim, height: bottom - surface + rim });
      if (typeof dry === 'string') {
        rect.setAttribute('fill', dry);
        // Плавный стык с освещённым сводом резервуара.
        const [fade, fadeUrl] = paint('linearGradient', {
          gradientUnits: 'userSpaceOnUse', x1: 0, x2: 0, y1: surface - rim * 4, y2: surface - rim
        });
        add(fade, 'stop', { offset: 0, 'stop-color': 'white', 'stop-opacity': 0 });
        add(fade, 'stop', { offset: 1, 'stop-color': 'white' });
        const [mask, url] = paint('mask');
        add(mask, 'rect', { x, width, y: 0, height: bottom, fill: fadeUrl });
        cover.setAttribute('mask', url);
        add(cover, 'rect', { x, width, y: surface - rim * 4, height: rim * 3 + 1, fill: dry });
      } else {
        const [mask, url] = paint('clipPath');
        mask.appendChild(rect);
        cover.setAttribute('clip-path', url);
        dry(cover);
      }
      const lip = add(parent, 'g');
      const inset = typeof dry === 'function' ? 51 : 0;
      const lipWidth = width - 2 * inset;
      copy(clip('M' + (x + inset) + ' ' + (surface - rim) + 'h' + lipWidth +
        'v' + (rim * 2) + 'h-' + lipWidth + 'Z', lip));
      tl.to(rect, { attr: { height: rim }, duration: end - start }, start)
        .fromTo(lip, { y: bottom - surface }, { y: 0, duration: end - start }, start)
        .to(cover, { opacity: 0, duration: .04 }, end - .04)
        .to(lip, { opacity: 0, duration: .02 }, end);
    }

    function fizz(parent, x, y, spread, rise, start, end, count) {
      const foam = gradient([[0, '#270d03', .05], [.7, '#ffb55e', .1], [.9, '#ffbd66', .75], [1, '#561702', .4]], true);
      for (let i = 0; i < count; i++) {
        const n = (i * 37 % 97) / 97;
        const r = 3 + (i * 13 % 8);
        const t = start + (end - start) * (i / count) * .63;
        const duration = (end - start) * (.35 + .25 * n);
        const bubble = add(parent, 'g');
        add(bubble, 'circle', { r, fill: foam });
        add(bubble, 'ellipse', { cx: -r * .26, cy: -r * .64, rx: r * .36, ry: r * .15, fill: '#fff6cb' });
        tl.fromTo(bubble, { x, y, scale: .32 }, {
          x: x + spread * (.1 + n), y: y - rise * (1 - .45 * n), scale: 1,
          duration, ease: 'power1.in'
        }, t);
        flash(bubble, t, t + duration);
      }
    }
    const labels = build({ tl, add, layer, copy, clip, flow, flash, gradient, fill, fizz });
    function update() {
      const p = tl.progress();
      const [, text] = labels.find(([until]) => p < until) || [1, original];
      if (note.textContent !== text) note.textContent = text;
    }
    tl.eventCallback('onUpdate', update);
    update();
    return () => {
      layer.remove();
      note.textContent = original;
    };
  }

  function animateProcess() {
    const section = document.querySelector('#process');
    section.classList.add('process--moving');
    const builders = [extraction, filtration, blending, bottling];
    const clear = gsap.utils.toArray('.process__step', section).map((step, i) =>
      cutaway(step.querySelector('.photo'), step, 'machine-' + (i + 1),
        builders[i], step.querySelector('.process__stage')));
    return () => {
      clear.forEach(remove => remove());
      section.classList.remove('process--moving');
    };
  }

  function blending({ tl, add, layer, clip, gradient, flow, fill, fizz }) {
    const chamber = clip('M589 420Q592 357 657 352V575Q595 561 589 510ZM701 353H1210V579H701ZM1245 352Q1320 367 1323 433V486Q1311 557 1245 578Z');
    const dry = gradient([[0,'#26201d'],[.06,'#4e4844'],[.17,'#24201e'],[.63,'#221e1b'],[.91,'#302a28'],[1,'#554b46']]);
    const syrup = gradient([[0,'#8d2106'],[.2,'#580808'],[.55,'#360006'],[.88,'#5e0504'],[1,'#a72a05']]);
    const quiet = add(chamber, 'rect', { x: 585, y: 404, width: 732, height: 174, fill: syrup });
    tl.to(quiet, { opacity: 0, duration: .2 }, .55);
    fill(chamber, 586, 733, 403, 581, .21, .62, dry, 9);
    const outlet = add(layer, 'rect', { x: 1322, y: 442, width: 199, height: 40, fill: dry });
    tl.to(outlet, { attr: { x: 1521, width: 0 }, duration: .17 }, .79);
    flow('M71 366H324C404 366 424 451 555 449', 52, '#ff4729', 0, .27);
    flow('M71 562H322C415 562 458 478 554 469', 46, '#49efff', 0, .27);
    flow('M456 463Q548 446 645 457', 48, '#f68565', .16, .36);
    flow('M797 681H906Q940 681 940 646V564', 16, '#fffbea', .44, .63);
    for (const side of [-1, 1]) fizz(chamber, 934, 563, side * 92, 153, .57, .98, 22);
    flow('M1238 465H1531', 35, '#ffc1a0', .77, 1);
    return [[.21,'Вода и сироп'], [.51,'Купаж'], [.81,'Подача CO₂'], [1.1,'Купаж и CO₂']];
  }

  function aquifer({ tl, add, clip, flow, fill, flash, gradient }) {
    const pipe = clip('M522 260H600V1116H522Z');
    const glass = gradient([[0,'#66605e'],[.12,'#e4e2df'],[.17,'#54514f'],[.27,'#252222'],[.76,'#211e1c'],[.9,'#686461'],[.94,'#fff'],[1,'#625957']]);
    fill(pipe, 521, 81, 319, 1116, .17, .87, glass, 7);
    const bed = clip('M194 1098H923L907 1168H203Z');
    for (const x of [279, 841]) {
      const gleam = gradient([[0,'#82ffff',.85],[.5,'#12dafa',.32],[1,'#00bfe8',0]], true);
      const glow = add(bed, 'ellipse', { cx: x, cy: 1133, rx: 180, ry: 69, fill: gleam });
      flash(glow, 0, .33);
      tl.to(glow, { x: x < 560 ? 211 : -211, duration: .31 }, 0);
    }
    flow('M561 1112V318', 43, '#63faff', .23, .94, pipe);
    flow('M561 313V164Q561 123 609 123H700', 38, '#f4fcff', .81, 1);
    return [[.22,'Горизонт'], [.27,'Глина'], [.5,'Известняк'], [.56,'Песок'],
      [.69,'Почва'], [.88,'Подъём воды'], [1.1,'Скважина № 21051']];
  }

  function extraction({ tl, add, layer, clip, gradient, flow, fill, flash }) {
    const tank = clip('M845 459Q854 397 914 393H1286Q1356 394 1363 455V716Q1363 808 1268 810H949Q845 809 845 720Z');
    const glass = gradient([[0,'#5f5d59'],[.04,'#282624'],[.06,'#c4c1bf'],[.12,'#383737'],[.2,'#22201f'],[.8,'#211e1c'],[.9,'#353433'],[.945,'#adaba9'],[.978,'#2c2a28'],[1,'#888480']]);
    fill(tank, 844, 520, 503, 808, .43, .94, glass, 13);
    const sheen = gradient([[0,'#f4f0e8',0],[.5,'#fff',.92],[1,'#f4f0e8',0]]);
    for (const y of [732, 658, 585]) {
      const rotor = clip('M277 ' + (y - 15) + 'h110v26H277Z');
      const stripe = add(rotor, 'rect', { x: 228, y: y - 15, width: 49, height: 26, fill: sheen });
      tl.to(stripe, { x: 161, duration: .09, repeat: 8 }, (732 - y) / 2100);
    }
    const pipe = 'M332 362V279Q332 176 437 176H1023Q1109 176 1109 267V309';
    flow(pipe, 42, '#63faff', .04, .39);
    flow(pipe, 34, '#3fe3ff', .26, .63);
    flow(pipe, 31, '#63faff', .5, .87);
    const water = gradient([[0,'#e2faff',.7],[.16,'#fff'],[.29,'#009aca'],[.65,'#24dafa',.18],[.88,'#eefcff'],[1,'#16b3cf']]);
    const stream = add(layer, 'rect', { x: 1094, y: 368, width: 28, height: 0, fill: water });
    tl.to(stream, { attr: { height: 440 }, duration: .09 }, .34)
      .to(stream, { attr: { height: 135 }, duration: .51 }, .43);
    flash(stream, .34, .97, .87);
    return [[.13,'Погружной насос'], [.4,'Подача воды'], [.92,'Наполнение бака'], [1.1,'Резервуар']];
  }

  function filtration({ tl, add, layer, flow, flash, clip, gradient }) {
    flow('M77 501H354', 40, '#f9faf7', 0, .33);
    const grit = gradient([[0,'#fffaca'],[.65,'#ffb11b'],[1,'#a44100']], true);
    for (let i = 0; i < 13; i++) {
      const start = i * .018;
      const y = 489 + (i * 17 % 33);
      const grain = add(layer, 'circle', { cx: 76, cy: y, r: 4 + i % 5, fill: grit });
      tl.from(grain, { opacity: 0, duration: .025 }, start)
        .to(grain, { attr: { cx: 363 }, duration: .19 }, start)
        .to(grain, { attr: { cx: 427 + i * 23 % 57, cy: 425 + i * 67 % 150 }, duration: .1 }, start + .19);
    }
    const wet = gradient([[0,'#defaff',.66],[.5,'#36e4ff',.32],[1,'#00badd',0]], true);
    for (const [x, start] of [[423,.18],[817,.5]]) {
      const folds = clip('M' + x + ' 410h344v180h-344Z');
      const front = add(folds, 'ellipse', { cx: x - 28, cy: 499, rx: 155, ry: 210, fill: wet });
      tl.to(front, { x: 412, duration: .32 }, start);
      flash(front, start, start + .36);
      for (let i = 0; i < 4; i++) {
        const t = start + i * .061;
        flow('M' + (x + 35 + i * 83) + ' 416v166', 16, '#fff', t, t + .136, folds);
      }
    }
    flow('M1215 499H1510', 43, '#e1faff', .76, 1);
    return [[.17,'Вход воды'], [.5,'Первая ступень'], [.79,'Вторая ступень'], [1.1,'Чистая вода']];
  }

  function bottling({ tl, add, layer, clip, flow, copy, fill, flash, gradient, fizz }) {
    const cola = gradient([[0,'#ff9037'],[.16,'#ec3505'],[.36,'#8c0f00'],[.8,'#b01b04'],[1,'#ffc259']]);
    // Пустое стекло берём из левой позиции того же кадра. Два налива разделены ходом ленты.
    function pour(parent, start, rise, end) {
      const inside = clip('M704 355H882V756H704Z', parent);
      fill(inside, 704, 178, 393, 755, rise, end, dry => copy(dry, 379), 8);
      const jet = add(parent, 'rect', { x: 786, y: 259, width: 14, height: 0, fill: cola });
      tl.to(jet, { attr: { height: 496 }, duration: rise - start }, start)
        .to(jet, { attr: { height: 134 }, duration: end - rise }, rise);
      flash(jet, start, end + .016);
      return inside;
    }
    const bottle = pour(layer, .05, .135, .55);
    fizz(bottle, 794, 718, 32, 256, .37, .57, 12);
    flow('M221 119H792V254', 19, '#ffefe4', 0, .14);

    // Прежняя бутылка уходит вправо, новая занимает её место под прессом.
    const conveyor = add(layer, 'g', { mask: 'url(#belt-window)' });
    add(conveyor, 'rect', { x: 165, y: 263, width: 1256, height: 509, fill: '#160f0b' });
    const belt = add(conveyor, 'g');
    for (const [x, dx] of [[414,-379],[414,0],[793,0],[1171,0]]) {
      const item = add(belt, 'g', { transform: 'translate(' + dx + ' 0)' });
      copy(clip('M' + (x - 83) + ' 264h166v508h-166Z', item));
    }
    tl.fromTo(conveyor, { opacity: 0 }, { opacity: 1, duration: .012 }, .568)
      .to(belt, { x: 379, duration: .224, ease: 'power1.inOut' }, .58)
      .to(conveyor, { opacity: 0, duration: .012 }, .804);
    const next = add(layer, 'g');
    pour(next, .818, .852, .979);
    tl.fromTo(next, { opacity: 0 }, { opacity: 1, duration: .012 }, .804);

    const neck = clip('M1125 263H1216V307H1125Z');
    copy(neck, 378);
    tl.fromTo(neck, { opacity: 0 }, { opacity: 1, duration: .012 }, .804)
      .to(neck, { opacity: 0, duration: .012 }, .898);
    const die = add(layer, 'g');
    copy(clip('M1099 172H1241V249H1099Z', die));
    const cap = add(layer, 'g');
    copy(clip('M1128 264H1214V289H1128Z', cap));
    tl.fromTo(cap, { y: -24, opacity: 0 }, { opacity: 1, duration: .038 }, .773)
      .to(die, { y: 24, duration: .09, ease: 'power2.inOut' }, .811)
      .to(cap, { y: 0, duration: .09, ease: 'power2.inOut' }, .811)
      .to(die, { y: 0, duration: .085, ease: 'power1.inOut' }, .909);
    flow('M257 782H1313', 20, '#f4eee2', .555, .811);
    return [[.1,'Дозатор'], [.57,'Наполнение'], [.8,'Конвейер'], [.94,'Укупорка'], [1.1,'Готовая бутылка']];
  }

  function animateChapters() {
    const scrub = (trigger, start = 'top 96%', end = 'top 64%') => ({
      trigger, start: 'clamp(' + start + ')', end: 'clamp(' + end + ')', scrub: true
    });
    const lift = (selector, distance = 24) => {
      gsap.utils.toArray(selector).forEach(el => {
        gsap.from(el, { y: distance, opacity: .45, ease: 'power1.out', scrollTrigger: scrub(el) });
      });
    };
    gsap.utils.toArray('.chapter-line').forEach(line => {
      gsap.from(line, { scaleX: 0, ease: 'none', scrollTrigger: scrub(line.parentElement, 'top bottom', 'top 48%') });
    });
    lift('#process .section-head, #formats .section-head, #tasting .section-head, .press__eyebrow, #partners .section-head, #contact .section-head', 14);
    lift('.formats__intro, .logistics__item, .tasting__head h2, .tasting__meta, .tasting__foot, .partners__intro > *, .contact__intro > *');
    gsap.utils.toArray('.format-card').forEach((card, i) => {
      gsap.from(card.querySelector('.format-card__vis'), {
        yPercent: i ? 12 : 8, scale: .91, transformOrigin: '50% 100%', opacity: .5,
        ease: 'power1.out', scrollTrigger: scrub(card, 'top 94%', i ? 'top 39%' : 'top 49%')
      });
    });
    lift('.tasting__result-rank, .tasting__result-score, .tasting__result-context', 18);
    gsap.from('.score-scale i', { scaleX: 0, ease: 'none', scrollTrigger: scrub('.score-scale', 'top 90%', 'top 56%') });
    gsap.to('.marquee__track', {
      x: () => -Math.min(document.querySelector('.marquee__item').offsetWidth, innerWidth * .86),
      ease: 'none', scrollTrigger: { ...scrub('.marquee', 'top bottom', 'bottom top'), invalidateOnRefresh: true }
    });
    lift('.press__quote .cite, .press__quote blockquote, .press__quote-srcs-title', 20);
    const order = document.querySelector('.order-steps');
    gsap.utils.toArray('li', order).forEach((step, i) => {
      const line = step.querySelector('.order-step__line');
      const edge = start => () => {
        const offset = step.offsetWidth < order.clientWidth ? i * 12 : 0;
        return 'clamp(top ' + (start - offset) + '%)';
      };
      gsap.from(line, { scaleX: 0, ease: 'none',
        scrollTrigger: { trigger: step, start: edge(93), end: edge(81), scrub: true } });
      gsap.from(step.querySelector('.order-step__num'), {
        y: 10, opacity: .55, ease: 'none', scrollTrigger: scrub(step)
      });
    });
    gsap.from('.footer__finish', {
      scaleX: 0, ease: 'none',
      scrollTrigger: { trigger: '#footer', start: 'top bottom', end: 'bottom bottom', scrub: true }
    });
  }

  function animateHeroExit(history) {
    const events = new AbortController();
    const hero = document.querySelector('#hero');
    const media = hero.querySelector('.hero__media');
    const bottle = hero.querySelector('.bottle');
    const mv = bottle.querySelector('model-viewer');
    const pin = history.querySelector('.heritage__pin');
    const pairs = history.querySelectorAll('.hstep--0 .hstep__num-i > span');

    // Вступление и прокрутка двигают разные слои, включая быстрый старт со ссылок.
    const orbit = { turn: 0 };
    let azimuth = 12, elevation = 86, dragging = false;
    const drawOrbit = () => {
      if (dragging) return;
      mv.cameraOrbit = (azimuth + orbit.turn) + 'deg ' + elevation + 'deg 100%';
    };
    mv.addEventListener('camera-change', event => {
      if (event.detail.source !== 'user-interaction') return;
      const { theta, phi } = mv.getCameraOrbit();
      azimuth = theta * 180 / Math.PI - orbit.turn;
      elevation = phi * 180 / Math.PI;
    }, { signal: events.signal });
    mv.addEventListener('pointerdown', () => { dragging = true; }, { signal: events.signal });
    for (const type of ['pointerup', 'pointercancel']) {
      window.addEventListener(type, () => { dragging = false; }, { signal: events.signal });
    }

    // На узком экране дождёмся, пока в кадр войдёт вся бутылка.
    const start = () => Math.max(0, media.offsetTop - innerHeight * .12);
    const distance = () => hero.offsetHeight - start();
    const centerX = () => hero.clientWidth / 2 - bottle.offsetLeft;
    const centerY = () => pin.offsetHeight * .52 - (media.offsetTop - start() + bottle.offsetTop + bottle.offsetHeight / 2);
    const bottleHeight = () => Math.min(pin.offsetHeight * .76, hero.clientWidth * 1.08);
    const size = () => bottleHeight() / bottle.offsetHeight;
    // Между парами оставляем место под наклонённую этикетку.
    const halfGap = () => Math.max(hero.clientWidth * .12, bottleHeight() * .17);
    const pairWidth = () => Math.min(hero.clientWidth * .44 - halfGap(), pin.offsetHeight * .66);

    // Считаем от неподвижной сетки, даже если браузер выделил цифры в отдельный слой.
    function pairCenter(el, axis) {
      let value = (axis === 'x' ? el.offsetWidth : el.offsetHeight) / 2;
      for (let node = el; node && node !== pin; node = node.offsetParent) {
        value += axis === 'x' ? node.offsetLeft : node.offsetTop;
      }
      return value;
    }

    // У обоих экранов одна система координат только на время перехода.
    gsap.set(hero, { overflowX: 'clip', overflowY: 'visible' });
    gsap.set(media, { pointerEvents: 'none' });
    gsap.set(mv, { pointerEvents: 'auto' });
    const tl = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
      scrollTrigger: {
        trigger: hero, start: () => 'top+=' + start() + ' top', end: 'bottom top',
        scrub: true, invalidateOnRefresh: true
      }
    });
    tl.to(media, { y: distance, duration: 1, ease: 'none' }, 0)
      .fromTo(pin, { y: () => -distance() }, { y: 0, duration: 1, ease: 'none' }, 0)
      .to('.hero__copy, .hero__scrollcue', { opacity: 0, duration: .27, ease: 'power1.out' }, 0)
      .set('.hero__copy .left, .hero__meta .row span', { pointerEvents: 'none' }, .27)
      .to('.hero__medal', { autoAlpha: 0, duration: .16, ease: 'power1.out' }, 0)
      .to('.hero__media .stage, .hero__media .floor, .hero__media .grain', { opacity: 0, duration: .32 }, 0)
      .fromTo(pin, { opacity: 0 }, { opacity: 1, duration: .25 }, .19)
      .to(mv, { x: centerX, y: centerY, scale: size, rotation: -11, duration: .46 }, 0)
      .to(orbit, { turn: -28, duration: .45, onUpdate: drawOrbit }, 0)
      .to(orbit, { turn: 106, duration: .46, onUpdate: drawOrbit }, .45)
      .fromTo(pairs, { xPercent: i => i ? -25 : 25 },
        { xPercent: 0, duration: .26, ease: 'power2.out' }, .19)
      .to(mv, { y: () => centerY() - pin.offsetHeight * .045, duration: .18 }, .46)
      .to(mv, { y: () => centerY() + pin.offsetHeight * .12, duration: .26 }, .64)
      .to(mv, {
        x: () => centerX() + hero.clientWidth * .55 + bottleHeight() * .55,
        rotation: 38, scale: () => size() * 1.2, duration: .42, ease: 'power1.inOut'
      }, .48)
      .set(mv, { autoAlpha: 0 }, .91)
      .fromTo(pairs, {
        x: (i, el) => hero.clientWidth / 2 + (i ? 1 : -1) *
          (pairWidth() / 2 + halfGap()) - pairCenter(el, 'x'),
        y: (_, el) => pin.offsetHeight * .52 - pairCenter(el, 'y'),
        scale: (_, el) => pairWidth() / el.offsetWidth
      }, { x: 0, y: 0, scale: 1, duration: .32 }, .56)
      .fromTo('.hstep--0 .hstep__txt', { y: 36, opacity: 0 },
        { y: 0, opacity: 1, duration: .16, ease: 'power2.out' }, .84);

    return () => {
      events.abort();
      mv.setAttribute('camera-orbit', '12deg 86deg 100%');
    };
  }

  function animateHistory(history) {
    const steps = gsap.utils.toArray('.hstep', history);
    const current = history.querySelector('.hp-cur');
    const count = steps.length - 1;
    let active = -1;
    let animations = [];

    // Скролл выбирает главу, короткое движение доигрывается даже при остановке на границе.
    function select(index) {
      if (index === active) return;
      animations.forEach(animation => animation.cancel());
      const step = steps[index];
      steps.forEach(item => item.classList.toggle('is-current', item === step));
      current.textContent = String(index + 1).padStart(2, '0');
      if (active !== -1) {
        const direction = Math.sign(index - active);
        const enter = (selector, offset, duration) => step.querySelector(selector).animate([
          { transform: 'translateY(' + offset * direction + 'px)', opacity: .35 },
          { transform: 'translateY(0)', opacity: 1 }
        ], { duration, easing: 'cubic-bezier(.22,.61,.36,1)' });
        animations = [enter('.hstep__num-i', 48, 320), enter('.hstep__txt', 20, 260)];
      }
      active = index;
    }

    select(0);
    gsap.set('.hp-fill', { scaleX: 1 / steps.length });
    gsap.set('.heritage__ruler i', { scaleX: 0 });
    gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: history, start: 'top top', end: 'bottom bottom', scrub: true,
        onUpdate: ({ progress }) => select(Math.round(progress * count))
      }
    })
      .to('.hp-fill, .heritage__ruler i', { scaleX: 1 }, 0);
    gsap.to('.heritage__pin', {
      opacity: 0, ease: 'none', immediateRender: false,
      scrollTrigger: { trigger: history, start: 'bottom 80%', end: 'bottom 18%', scrub: true }
    });
    return () => {
      animations.forEach(animation => animation.cancel());
      steps.forEach(step => step.classList.remove('is-current'));
    };
  }

  function animateWell(wide) {
    const diagram = document.querySelector('.well__diagram');
    const track = document.querySelector(wide ? '.well__grid' : '.well__diagram-wrap');
    return cutaway(diagram, track, 'well-rise', aquifer);
  }

  /* ---------- FORMATS: ПЭТ tab-switcher ---------- */
  const petCard = document.querySelector('#pet-card');
  if (petCard) {
    const data = JSON.parse(petCard.getAttribute('data-vols'));
    const tabs = petCard.querySelectorAll('.format-tab');
    const photos = petCard.querySelectorAll('.pet-photo');
    const volEl = petCard.querySelector('#pet-vol');
    const tagEl = petCard.querySelector('#pet-tagline');
    const packEl = petCard.querySelector('#pet-pack');
    const palletEl = petCard.querySelector('#pet-pallet');
    const chanEl = petCard.querySelector('#pet-channel');

    const panel = petCard.querySelector('#pet-panel');

    let swapTimer;
    const setVol = (key, { focus = false } = {}) => {
      const v = data[key];
      if (!v) return;
      // Переключение фото через is-active (CSS делает crossfade)
      photos.forEach(p => {
        p.classList.toggle('is-active', p.getAttribute('data-vol') === key);
      });
      // Кросс-фейд текстов
      clearTimeout(swapTimer);
      const applyVolume = () => {
        volEl.innerHTML = v.label + '<span>л</span>';
        tagEl.textContent = v.tagline;
        packEl.textContent = v.pack;
        if (palletEl) palletEl.textContent = v.pallet || '';
        chanEl.textContent = v.channel;
        petCard.classList.remove('is-swapping');
      };
      if (motionPreference.matches || !petCard.dataset.ready) {
        applyVolume();
        petCard.dataset.ready = 'true';
      } else {
        petCard.classList.add('is-swapping');
        swapTimer = setTimeout(applyVolume, 230);
      }
      // Активный таб + roving tabindex
      let activeId = null;
      tabs.forEach(t => {
        const active = t.getAttribute('data-vol') === key;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
        t.setAttribute('tabindex', active ? '0' : '-1');
        if (active) activeId = t.id;
      });
      if (panel && activeId) panel.setAttribute('aria-labelledby', activeId);
      if (focus) {
        const next = Array.from(tabs).find(t => t.getAttribute('data-vol') === key);
        if (next) next.focus();
      }
    };

    const tabsArr = Array.from(tabs);
    tabsArr.forEach((tab, idx) => {
      tab.addEventListener('click', () => setVol(tab.getAttribute('data-vol')));
      // Клавиатурная навигация: ←/→/Home/End — WAI-ARIA tablist
      tab.addEventListener('keydown', (e) => {
        let nextIdx = null;
        if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabsArr.length;
        else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabsArr.length) % tabsArr.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = tabsArr.length - 1;
        if (nextIdx === null) return;
        e.preventDefault();
        setVol(tabsArr[nextIdx].getAttribute('data-vol'), { focus: true });
      });
    });

    setVol('2');
    if (hasGSAP && 'ResizeObserver' in window) {
      const size = new ResizeObserver(() => ScrollTrigger.refresh(true));
      size.observe(petCard);
      size.observe(document.querySelector('.contact__grid'));
    }
  }


})();
