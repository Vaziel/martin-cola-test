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
      animateWell(wide);
      return () => {
        clearHistory();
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

  function animateProcess() {
    const section = document.querySelector('#process');
    section.classList.add('process--moving');
    const steps = gsap.utils.toArray('.process__step', section);
    const builders = [extraction, filtration, blending, bottling];
    steps.forEach((step, i) => {
      const stage = step.querySelector('.process__stage');
      // Весь рабочий ход приходится на видимую неподвижную схему.
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          id: 'machine-' + (i + 1), trigger: step, scrub: true,
          start: () => 'top ' + getComputedStyle(stage).top,
          end: () => '+=' + (step.offsetHeight - stage.offsetHeight)
        }
      });
      tl.from(stage.querySelector('.process__meter'), { scaleX: 0, duration: 1 }, 0);
      builders[i](tl);
    });
    return () => section.classList.remove('process--moving');
  }

  function trace(tl, selector, start, duration) {
    const path = document.querySelector(selector);
    const length = path.getTotalLength();
    gsap.set(path, { strokeDasharray: length + ' ' + length });
    tl.fromTo(path, { strokeDashoffset: length }, { strokeDashoffset: 0, duration }, start);
  }

  function extraction(tl) {
    trace(tl, '#proc1-flow', 0, .55);
    const rise = .55 * 224 / 348;
    tl.to('#proc1-front', { opacity: 1, duration: .04 }, 0)
      .to('#proc1-front', { attr: { cy: 42 }, duration: rise }, 0)
      .to('#proc1-front', { attr: { cx: 316 }, duration: .55 - rise }, rise)
      .to('#proc1-front', { opacity: 0, duration: .04 }, .53)
      .fromTo('#proc1-jet', { attr: { y2: 50 }, opacity: 0 },
        { attr: { y2: 118 }, opacity: 1, duration: .08 }, .55)
      .to('#proc1-jet', { attr: { y2: 64 }, duration: .32 }, .63)
      .to('#proc1-jet', { opacity: 0, duration: .04 }, .95)
      .from('#proc1-tank-fill', { attr: { y: 68, height: 0 }, duration: .32 }, .63)
      .from('#proc1-surface', { y: 54, duration: .32 }, .63);
    gsap.utils.toArray('#proc1-drops circle').forEach((dot, i) => {
      const t = .07 + i * .105;
      tl.fromTo(dot, { attr: { cy: 266 } }, { attr: { cy: 46 }, duration: .36 }, t)
        .to(dot, { opacity: .95, duration: .04 }, t)
        .to(dot, { opacity: 0, duration: .04 }, t + .32);
    });
  }

  function filtration(tl) {
    trace(tl, '#proc2-flow-in', 0, .29);
    trace(tl, '#proc2-pleats', .31, .46);
    trace(tl, '#proc2-core', .34, .34);
    trace(tl, '#proc2-flow-out', .68, .29);
    gsap.utils.toArray('#proc2-particles circle').forEach((dot, i) => {
      const cx = dot.getAttribute('cx'), cy = dot.getAttribute('cy');
      const t = .02 + i * .06;
      tl.fromTo(dot, { attr: { cx: 0, cy: 140 }, opacity: 0 },
        { attr: { cx: 144, cy: 140 }, opacity: 1, duration: .3 }, t)
        .to(dot, { attr: { cx, cy }, duration: .12 + .03 * i }, t + .3);
    });
    tl.fromTo('#proc2-front', { attr: { cx: 260 }, opacity: 0 },
      { opacity: 1, duration: .03 }, .66)
      .to('#proc2-front', { attr: { cx: 400 }, duration: .29 }, .68)
      .to('#proc2-front', { opacity: 0, duration: .035 }, .94);
  }

  function blending(tl) {
    trace(tl, '#proc3-flow-syrup', 0, .22);
    trace(tl, '#proc3-flow-water', 0, .22);
    trace(tl, '#proc3-flow-mix', .22, .13);
    trace(tl, '#proc3-co2-flow', .42, .20);
    trace(tl, '#proc3-out', .81, .16);
    tl.from('#proc3-sat-fill', { attr: { y: 320, height: 0 }, duration: .46 }, .35)
      .from('#proc3-surface', { y: 290, duration: .46 }, .35)
      .from('#proc3-valve', { rotation: -70, svgOrigin: '25 0', duration: .11 }, .36);
    gsap.utils.toArray('#proc3-bubbles circle').forEach((dot, i) => {
      const t = .62 + i * .035;
      tl.from(dot, { attr: { cx: 90, cy: 230 }, opacity: 0, duration: .98 - t, ease: 'power1.in' }, t);
    });
  }

  function bottling(tl) {
    const line = '#proc4-bottles';
    const bottle = line + ' [data-i="2"]';
    // Шаг транспортёра 80 единиц. Сначала горлышко под краном, затем под прессом.
    trace(tl, '#proc4-tap-flow', .09, .1);
    tl.fromTo(line, { x: -126 }, { x: -80, duration: .19, ease: 'power1.inOut' }, 0)
      .fromTo('#proc4-pour', { attr: { y2: 124 } },
        { attr: { y2: 240 }, opacity: 1, duration: .08 }, .19)
      .from(bottle + ' .proc4-fill', { attr: { y: -2, height: 0 }, duration: .29 }, .27)
      .to('#proc4-pour', { attr: { y2: 208 }, duration: .29 }, .27)
      .to('#proc4-pour', { attr: { y1: 208 }, opacity: 0, duration: .055 }, .56)
      .to(line, { x: 0, duration: .19, ease: 'power1.inOut' }, .625)
      .to('#proc4-press', { y: 10, duration: .075, ease: 'power1.inOut' }, .815)
      .from(bottle + ' .proc4-cap', { y: -10, opacity: 0, duration: .075 }, .815)
      .to('#proc4-press', { y: 0, duration: .075 }, .89);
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
    // Доступная длина скролла заканчивается ровно при отпускании схемы.
    const path = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: track, start: () => 'top ' + getComputedStyle(diagram).top,
        end: () => '+=' + (track.offsetHeight - diagram.offsetHeight), scrub: true
      }
    });
    path.from('.draw-line', { strokeDashoffset: 320, duration: .12 }, 0)
      .from('#wellPulse', { attr: { r: 4 }, opacity: 0, duration: .1 }, .04)
      .to('#wellPulse', { attr: { r: 32 }, opacity: 0, duration: .21 }, .14)
      .to('#wellDrop', { opacity: 1, duration: .06 }, .07)
      .to('#wellDrop', { y: -335, duration: .42 }, .13)
      .from('#wellFlow', { strokeDashoffset: 335, duration: .42 }, .13)
      .to('#wellDrop', { opacity: 0, duration: .04 }, .53)
      .from('#wellRiseRect', { attr: { y: 21, height: 0 }, duration: .29 }, .55)
      .fromTo('#wellBubbles', { y: 26 }, { y: -74, duration: .33 }, .55)
      .to('#wellBubbles', { opacity: 0, duration: .08 }, .82)
      .from('#wellLabel', { opacity: 0, duration: .08 }, .8)
      .to('#wellFlow', { opacity: .45, duration: .16 }, .84);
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
