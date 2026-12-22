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
      const clearHistory = animateHistory(history);
      const clearWell = animateWell(wide);
      return () => {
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
    const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    heroTl
      .from('.bottle', { opacity: 0, scale: 0.9, duration: 1.5, ease: 'power2.out' }, 0)
      .from('.hero__head .l', { yPercent: 110, opacity: 0, duration: 1.05, stagger: 0.12 }, 0.25)
      .from('.hero__sub', { y: 26, opacity: 0, duration: .8 }, 0.7)
      .from('.hero__meta .row', { y: 18, opacity: 0, duration: .6, stagger: 0.1 }, 0.8)
      .from('.hero__corner-tr', { y: 20, opacity: 0, duration: 1 }, 0.6)
      .from('.hero__medal', { opacity: 0, scale: 0.7, rotate: -8, duration: 1.2, ease: 'back.out(1.4)' }, 0.9)
      .from('.hero__medal-cap', { opacity: 0, y: 12, duration: .7 }, 1.3)
      .from('.hero__scrollcue', { opacity: 0, duration: .6 }, 1.1);

    // Вступление и прокрутка двигают разные слои, включая быстрый старт со ссылок.
    const orbit = { turn: 0 };
    let azimuth = 12, elevation = 86, dragging = false;
    const drawOrbit = () => {
      if (!mv || dragging) return;
      mv.cameraOrbit = (azimuth + orbit.turn) + 'deg ' + elevation + 'deg 100%';
    };
    mv?.addEventListener('camera-change', event => {
      if (event.detail.source !== 'user-interaction') return;
      const { theta, phi } = mv.getCameraOrbit();
      azimuth = theta * 180 / Math.PI - orbit.turn;
      elevation = phi * 180 / Math.PI;
    }, { signal: events.signal });
    mv?.addEventListener('pointerdown', () => { dragging = true; }, { signal: events.signal });
    for (const type of ['pointerup', 'pointercancel']) {
      window.addEventListener(type, () => { dragging = false; }, { signal: events.signal });
    }

    const hero = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true }
    });
    hero.to(orbit, { turn: 106, duration: 1, onUpdate: drawOrbit }, 0)
      .to('.bottle model-viewer', { scale: .86, transformOrigin: '50% 48%', duration: 1 }, 0)
      .to('.hero__seam', { scaleX: 1, duration: .44 }, .02)
      .to('.hero__seam', { opacity: 0, duration: .38 }, .61)
      .to('.hero__copy', { yPercent: -9, opacity: .1, duration: .53 }, .35)
      .to('.hero__media .stage', { opacity: .15, duration: .7 }, .18)
      .to('.hero__media', { opacity: 0, duration: .42 }, .55);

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
          const r = bottle.getBoundingClientRect();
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
      mv?.setAttribute('camera-orbit', '12deg 86deg 100%');
    };
  }

  // Один отсчёт 0…1 для всех слоёв. При смене media query остаётся исходный кадр.
  function cutaway(box, track, id, build, sticky = box) {
    const svg = box.querySelector('.cutaway');
    const plate = svg.querySelector('image');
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
      const inset = typeof dry === 'function' ? 55 : 0;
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
        const r = 4 + (i * 13 % 11);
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

  function blending({ tl, add, layer, clip, gradient, flow, fill, fizz, flash }) {
    const tank = clip('M653 241Q653 161 731 151H1133Q1204 166 1204 242V565H1113Q1096 582 1111 610H1204V742Q1205 790 1260 790V873Q1195 872 1151 887L828 895Q655 895 652 751Z');
    const bronze = gradient([[0,'#271005'],[.07,'#64391d'],[.2,'#36190b'],[.6,'#1e0b05'],[.92,'#532811'],[1,'#241008']]);
    // Сначала камера заполняется негазированным купажом.
    const still = gradient([[0,'#230002'],[.2,'#420002'],[.82,'#680100'],[1,'#880a03',0]], true);
    const quiet = add(clip('M653 241H1205V891H653Z', tank), 'ellipse', { cx: 966, cy: 539, rx: 317, ry: 420, fill: still });
    tl.to(quiet, { opacity: 0, duration: .18 }, .58);
    fill(tank, 650, 610, 235, 897, .22, .68, bronze, 19);
    const exit = add(layer, 'path', { d: 'M1218 784Q1248 797 1300 797H1573V870H1218Z', fill: '#25120d' });
    tl.fromTo(exit, { opacity: .92 }, { opacity: 0, duration: .14 }, .8);
    const inlet = add(tank, 'g');
    for (const [width, color, opacity] of [[38,'#4b0200',.82],[29,'#b60c00',.85],[9,'#ff973a',.48]]) {
      const stream = add(inlet, 'path', {
        d: 'M650 497Q722 494 727 592L731 884', stroke: color, opacity,
        'stroke-width': width, fill: 'none', 'stroke-dasharray': '0 500'
      });
      tl.to(stream, { attr: { 'stroke-dasharray': '430 500' }, duration: .085 }, .16)
        .to(stream, { attr: { 'stroke-dasharray': '28 500' }, duration: .247 }, .245);
    }
    flash(inlet, .16, .51);
    flow('M154 310C418 310 350 402 497 476', 85, '#ff7234', 0, .26);
    flow('M166 750C383 750 364 602 483 524', 74, '#b9efff', 0, .26);
    flow('M463 498H670', 44, '#ff9c49', .15, .32);
    flow('M1380 108H1350Q1302 109 1302 178V490Q1302 584 1200 584H1120', 24, '#fff3c2', .47, .66);
    fizz(tank, 1104, 586, -272, 329, .59, .98, 38);
    flow('M1055 826Q1170 830 1250 830H1570', 62, '#ff984a', .78, 1);
    return [[.22,'Вода и сироп'], [.55,'Купаж'], [.82,'Подача CO₂'], [1.1,'На розлив']];
  }

  function aquifer({ tl, add, layer, clip, flow, fill, flash, gradient }) {
    const pipe = clip('M530 162H591V999H530Z');
    const steel = gradient([[0,'#211612'],[.16,'#665546'],[.26,'#9b8172'],[.6,'#48342a'],[.91,'#241c1a'],[1,'#99775e']]);
    fill(pipe, 529, 64, 204, 1006, .23, .87, steel, 10);
    const water = clip('M63 888Q186 863 302 889T509 880V1174L433 1195L271 1154L64 1170ZM616 883H1058V1160L800 1205L616 1160Z');
    for (const x of [287, 832]) {
      const light = gradient([[0,'#e1ffff',.95],[.45,'#4de0ff',.42],[1,'#089bff',0]], true);
      const glow = add(water, 'ellipse', { cx: x, cy: 1022, rx: 300, ry: 190, fill: light });
      flash(glow, 0, .46);
      tl.to(glow, { x: x < 560 ? 210 : -210, duration: .4 }, 0);
    }
    flow('M562 992V200', 45, '#b1f5ff', .35, .95, pipe);
    flow('M559 127V80Q559 47 594 47H700', 40, '#defbff', .82, 1);
    return [[.32,'Водоносный горизонт'], [.4,'Глина'], [.72,'Известняк'],
      [.8,'Песок'], [.87,'Почва'], [1.1,'Устье скважины']];
  }

  function extraction({ tl, add, layer, clip, gradient, flow, fill, flash }) {
    const tank = clip('M569 397Q573 337 693 315H1234Q1333 340 1335 401V851Q1335 1005 1151 1005H768Q566 1005 569 833Z');
    const steel = gradient([[0,'#343332'],[.08,'#82786b'],[.14,'#554e49'],[.48,'#9d9890'],[.55,'#686762'],[.79,'#4d433b'],[.86,'#b29e84'],[.97,'#53473b'],[1,'#201915']]);
    fill(tank, 566, 775, 429, 1010, .44, .94, steel, 21);
    for (const y of [795, 711, 630]) {
      const rotor = clip('M181 ' + (y-22) + 'h134v40H181Z');
      const sheen = gradient([[0,'#fff7d8',0],[.5,'#fff7d8',.96],[1,'#fff7d8',0]]);
      const stripe = add(rotor, 'rect', { x: 124, y: y-22, width: 55, height: 40, fill: sheen });
      tl.to(stripe, { x: 198, duration: .095, repeat: 8 }, (795-y) / 2200);
    }
    const pipe = 'M247 357V200Q247 116 331 116H900Q971 116 971 186V228';
    flow(pipe, 66, '#b0f2ff', .06, .43);
    flow(pipe, 43, '#e7fbff', .36, .81);
    const jet = add(layer, 'g');
    const water = gradient([[0,'#aff8ff',.85],[.11,'#fff'],[.22,'#6793a1'],[.63,'#abdae8',.5],[.86,'#ecffff'],[1,'#517386']]);
    const stream = add(jet, 'rect', { x: 942, y: 307, width: 62, height: 0, fill: water });
    tl.to(stream, { attr: { height: 700 }, duration: .08 }, .36)
      .to(stream, { attr: { height: 122 }, duration: .5 }, .44);
    flash(jet, .36, .97, .9);
    return [[.11,'Погружной насос'], [.42,'Подача воды'], [.92,'Наполнение бака'], [1.1,'Резервуар']];
  }

  function filtration({ tl, add, layer, flow, flash, clip, gradient }) {
    flow('M14 358C126 358 252 364 335 434', 70, '#c5efff', 0, .34);
    const amber = gradient([[0,'#fcda8c'],[.62,'#d77c19'],[1,'#693004']], true);
    for (let i = 0; i < 16; i++) {
      const t = .01 + i * .014;
      const y = 454 + (i * 173 % 489);
      const grain = add(layer, 'circle', { cx: 10, cy: 350, r: 5 + i % 7, fill: amber });
      tl.fromTo(grain, { attr: { cx: 10, cy: 334 + i * 13 % 70 }, opacity: 0 },
        { opacity: 1, duration: .04 }, t)
        .to(grain, { attr: { cx: 280, cy: 394 }, duration: .15 }, t)
        .to(grain, { attr: { cx: 306 + i * 37 % 164, cy: y }, duration: (y - 390) / 1650 }, t + .15);
    }
    for (const [x, start] of [[273,.14],[605,.46]]) {
      const folds = clip('M' + x + ' 372h245v618h-245Z');
      const filter = add(folds, 'g');
      const wash = gradient([[0,'#aeedff',.78],[.44,'#58c8ef',.5],[1,'#317ea6',0]], true);
      const wet = add(filter, 'ellipse', { cx: x + 123, cy: 320, rx: 310, ry: 298, fill: wash });
      tl.to(wet, { y: 740, duration: .34 }, start);
      flash(filter, start, start + .42);
      for (let i = 0; i < 6; i++) {
        const t = start + (i % 3) * .023;
        flow('M' + (x + 15 + i * 40) + ' 376V989', 21, '#e4ffff', t, t + .31, folds);
      }
    }
    flow('M329 1146Q520 1198 753 1154Q825 1140 890 1042Q941 991 1100 1010', 77, '#adf2ff', .69, 1);
    return [[.18,'Вход воды'], [.49,'Первая ступень'], [.79,'Вторая ступень'], [1.1,'Чистая вода']];
  }

  function bottling({ tl, add, layer, clip, flow, copy, fill, flash, gradient, fizz }) {
    const bottle = clip('M615 388H831V870Q733 910 615 870Z');
    fill(bottle, 615, 210, 432, 901, .16, .58, dry => copy(dry, 378), 12);
    const pour = add(layer, 'g');
    const cola = gradient([[0,'#f57510'],[.13,'#f03608'],[.26,'#5f0300'],[.8,'#a40c00'],[1,'#ff9c29']]);
    const stream = add(pour, 'rect', { x: 706, y: 288, width: 25, height: 0, fill: cola });
    tl.to(stream, { attr: { height: 613 }, duration: .1 }, .06)
      .to(stream, { attr: { height: 144 }, duration: .42 }, .16);
    flash(pour, .055, .605);
    fizz(bottle, 718, 812, 49, 308, .41, .76, 14);
    flow('M142 227Q147 153 217 153H714V273', 36, '#ffe49e', 0, .15);

    // Транспортёр проходит ровно один шаг между дозатором и прессом.
    const conveyor = clip('M141 286H1280Q1334 286 1334 365V816Q1334 890 1255 890H164Q106 888 106 817V371Q106 286 141 286Z');
    const shade = gradient([[0,'#1a0c05'],[.48,'#100605'],[1,'#180a05']]);
    add(conveyor, 'rect', { x: 97, y: 285, width: 1245, height: 585, fill: shade });
    add(conveyor, 'rect', { x: 96, y: 870, width: 1240, height: 20, fill: '#523621' });
    add(conveyor, 'rect', { x: 96, y: 872, width: 1240, height: 3, fill: '#e9c6a1' });
    const belt = add(conveyor, 'g');
    for (const offset of [-378, 0]) {
      const empty = add(belt, 'g', { transform: 'translate(' + offset + ' 0)' });
      copy(clip('M291 292H396V355Q391 430 428 505L437 537V889H249V537L260 505Q293 435 291 292Z', empty));
    }
    copy(clip('M666 290H776V357Q772 424 806 505L817 537V889H628V537L640 504Q674 427 666 290Z', belt));
    copy(clip('M1044 289H1175V356Q1174 433 1205 513V889H1013V512Q1046 443 1044 289Z', belt));
    tl.fromTo(conveyor, { opacity: 0 }, { opacity: 1, duration: .015 }, .59)
      .to(belt, { x: 385, duration: .19, ease: 'power1.inOut' }, .605)
      .to(conveyor, { opacity: 0, duration: .018 }, .795);
    // Следующая пустая бутылка встаёт под дозатор одновременно с укупоркой.
    const next = add(layer, 'g');
    const nextBottle = clip('M615 388H831V870Q733 910 615 870Z', next);
    fill(nextBottle, 615, 210, 432, 901, .845, .976, dry => copy(dry, 378), 12);
    tl.fromTo(next, { opacity: 0 }, { opacity: 1, duration: .012 }, .793);
    const refill = add(next, 'rect', { x: 706, y: 288, width: 25, height: 0, fill: cola });
    tl.to(refill, { attr: { height: 613 }, duration: .045 }, .8)
      .to(refill, { attr: { height: 144 }, duration: .131 }, .845);
    flash(refill, .8, .99);
    // Показываем горлышко из соседней позиции до опускания пробки.
    const neck = clip('M1036 276H1180V347H1036Z');
    copy(neck, 390);
    tl.fromTo(neck, { opacity: 0 }, { opacity: 1, duration: .015 }, .794);
    const die = add(layer, 'g');
    copy(clip('M1045 208H1200V277H1045Z', die));
    const cap = add(layer, 'g');
    copy(clip('M1052 287H1170V325H1052Z', cap));
    tl.fromTo(cap, { y: -30, opacity: 0 }, { opacity: 1, duration: .04 }, .765)
      .to(die, { y: 29, duration: .083, ease: 'power2.inOut' }, .805)
      .to(cap, { y: 0, duration: .083, ease: 'power2.inOut' }, .805)
      .to(neck, { opacity: 0, duration: .02 }, .875)
      .to(die, { y: 0, duration: .085, ease: 'power1.inOut' }, .9);
    flow('M209 904H1230', 29, '#ffcf87', .56, .78);
    return [[.1,'Дозатор'], [.6,'Наполнение'], [.79,'Конвейер'], [.92,'Укупорка'], [1.1,'Готовая бутылка']];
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
    gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: history, start: 'top top', end: 'bottom bottom', scrub: true,
        onUpdate: ({ progress }) => select(Math.round(progress * count))
      }
    })
      .fromTo('.hp-fill', { scaleX: 1 / steps.length }, { scaleX: 1 }, 0)
      .fromTo('.heritage__ruler i', { scaleX: 0 }, { scaleX: 1 }, 0);
    gsap.from('.heritage__steps', {
      yPercent: -12, opacity: .32, ease: 'none',
      scrollTrigger: { trigger: history, start: 'top 83%', end: 'top 14%', scrub: true }
    });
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
