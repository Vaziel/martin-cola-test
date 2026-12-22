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
    const tick = () => {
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
      if (bestIdx >= 0) items.forEach((it, i) => it.classList.toggle('is-active', i === bestIdx));
    };
    window.addEventListener('scroll', tick, { passive: true });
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

    /* ---------- Reveal on scroll ---------- */
    const inGroup = (el) => el.closest(
      '.formats__grid, .tasting__quotes, .press__quotes, .partners__grid, .logistics'
    );

    gsap.utils.toArray('.reveal').forEach(el => {
      if (inGroup(el) || el.closest('#well')) return;
      gsap.from(el, {
        y: 72, opacity: 0, duration: 1, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%' }
      });
    });

    gsap.utils.toArray('.reveal-img').forEach(el => {
      gsap.from(el, {
        y: 60, opacity: 0, scale: 1.06, duration: 1.2, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 90%' }
      });
    });

    /* ---------- Staggered card groups ---------- */
    [['.formats__grid', '.format-card'],
     ['.press__quotes', '.press__quote'],
     ['.partners__grid', '.track'],
     ['.logistics', '.logistics__item']].forEach(([wrapSel, itemSel]) => {
      const wrap = document.querySelector(wrapSel);
      if (!wrap) return;
      gsap.from(wrap.querySelectorAll(itemSel), {
        y: 64, opacity: 0, duration: .9, ease: 'power3.out', stagger: 0.14,
        scrollTrigger: { trigger: wrap, start: 'top 82%' }
      });
    });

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

    gsap.utils.toArray('.h-section:not(.reveal)').forEach(el => {
      gsap.fromTo(el, { y: 34 }, {
        y: -34, ease: 'none',
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 1 }
      });
    });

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

    animateProcess();
    return () => {
      events.abort();
      mv?.setAttribute('camera-orbit', '12deg 86deg 100%');
    };
  }

  function animateProcess() {
    /* ---------- PROCESS: SVG animations ---------- */

    // 01 Извлечение — капли поднимаются по трубе, резервуар наполняется
    const proc1 = document.querySelector('#proc-svg-1');
    if (proc1) {
      const drops = proc1.querySelectorAll('#proc1-drops circle');
      const tankFill = proc1.querySelector('#proc1-tank-fill');
      const flow = proc1.querySelector('#proc1-flow');

      // Циклический поток-дашоффсет (фон, идёт всегда)
      gsap.to(flow, { strokeDashoffset: -120, duration: 2.4, repeat: -1, ease: 'none' });

      // Капли поднимаются с задержкой stagger
      drops.forEach((d, i) => {
        gsap.fromTo(d,
          { attr: { cy: 266 }, opacity: 0 },
          {
            attr: { cy: 48 },
            opacity: 1,
            duration: 1.8,
            ease: 'none',
            repeat: -1,
            delay: i * 0.36,
            repeatDelay: 1.2,
            onUpdate: function() {
              // плавно гасим у вершины
              const cy = parseFloat(d.getAttribute('cy'));
              if (cy < 80) d.setAttribute('opacity', String((cy - 48) / 32 * 0.9));
              else d.setAttribute('opacity', '0.9');
            }
          }
        );
      });

      // Резервуар наполняется по скроллу (clipPath rect высота)
      gsap.fromTo(tankFill,
        { attr: { y: 68, height: 0 } },
        {
          attr: { y: 14, height: 54 },
          ease: 'none',
          scrollTrigger: {
            trigger: '.process__step[data-step="1"]',
            start: 'top 80%',
            end: 'bottom 40%',
            scrub: 1
          }
        }
      );
    }

    // 02 Фильтрация — частицы идут к фильтру, гаснут на мембране, чистый поток на выходе
    const proc2 = document.querySelector('#proc-svg-2');
    if (proc2) {
      const particles = proc2.querySelectorAll('#proc2-particles circle');
      const flowIn = proc2.querySelector('#proc2-flow-in');
      const flowOut = proc2.querySelector('#proc2-flow-out');

      // Циклические потоки-дашоффсеты
      gsap.to(flowIn, { strokeDashoffset: 140, duration: 3.2, repeat: -1, ease: 'none' });
      gsap.to(flowOut, { strokeDashoffset: -140, duration: 2.4, repeat: -1, ease: 'none' });

      // Частицы движутся слева к корпусу и исчезают на мембране (x=140)
      particles.forEach((p, i) => {
        gsap.fromTo(p,
          { attr: { cx: 0 }, opacity: 0 },
          {
            attr: { cx: 140 },
            opacity: 0.9,
            duration: 2.2,
            ease: 'none',
            repeat: -1,
            delay: i * 0.4,
            repeatDelay: 0.6,
            onUpdate: function() {
              const cx = parseFloat(p.getAttribute('cx'));
              // gentle vertical jitter via cy
              p.setAttribute('cy', String(140 + Math.sin(cx / 7) * 8));
              // вход — fade in 0→30, плато 30→120, fade out 120→140 (на мембране)
              if (cx < 30) p.setAttribute('opacity', String(cx / 30 * 0.9));
              else if (cx > 120) p.setAttribute('opacity', String((140 - cx) / 20 * 0.9));
              else p.setAttribute('opacity', '0.9');
            }
          }
        );
      });
    }

    // 03 Купаж и CO₂ — потоки сливаются, сатуратор наполняется, пузыри
    const proc3 = document.querySelector('#proc-svg-3');
    if (proc3) {
      const syrupFlow = proc3.querySelector('#proc3-flow-syrup');
      const waterFlow = proc3.querySelector('#proc3-flow-water');
      const mixFlow = proc3.querySelector('#proc3-flow-mix');
      const co2Flow = proc3.querySelector('#proc3-co2-flow');
      const satFill = proc3.querySelector('#proc3-sat-fill');
      const bubbles = proc3.querySelectorAll('#proc3-bubbles circle');

      gsap.to(syrupFlow, { strokeDashoffset: -160, duration: 2.8, repeat: -1, ease: 'none' });
      gsap.to(waterFlow, { strokeDashoffset: -160, duration: 3.0, repeat: -1, ease: 'none' });
      gsap.to(mixFlow, { strokeDashoffset: -160, duration: 2.2, repeat: -1, ease: 'none' });
      gsap.to(co2Flow, { strokeDashoffset: -200, duration: 2.6, repeat: -1, ease: 'none' });

      // Сатуратор наполняется по скроллу
      gsap.fromTo(satFill,
        { attr: { y: 320, height: 0 } },
        {
          attr: { y: 30, height: 290 },
          ease: 'none',
          scrollTrigger: {
            trigger: '.process__step[data-step="3"]',
            start: 'top 80%',
            end: 'bottom 40%',
            scrub: 1
          }
        }
      );

      // Пузыри поднимаются циклически
      bubbles.forEach((b, i) => {
        gsap.fromTo(b,
          { attr: { cy: 310 }, opacity: 0 },
          {
            attr: { cy: 30 },
            duration: 3.2 + (i % 3) * 0.4,
            ease: 'sine.inOut',
            repeat: -1,
            delay: i * 0.42,
            onUpdate: function() {
              const cy = parseFloat(b.getAttribute('cy'));
              // fade in/out на краях
              if (cy > 290) b.setAttribute('opacity', String((310 - cy) / 20 * 0.85));
              else if (cy < 50) b.setAttribute('opacity', String((cy - 30) / 20 * 0.85));
              else b.setAttribute('opacity', '0.85');
            }
          }
        );
      });
    }

    // 04 Розлив — конвейер, бутылки едут, под краном наполняются + крышка
    const proc4 = document.querySelector('#proc-svg-4');
    if (proc4) {
      const tapFlow = proc4.querySelector('#proc4-tap-flow');
      const pour = proc4.querySelector('#proc4-pour');
      const bottles = proc4.querySelectorAll('.proc4-bottle');
      const fills = proc4.querySelectorAll('.proc4-fill');
      const caps = proc4.querySelectorAll('.proc4-cap');

      // Поток в трубке между танком и краном (всегда)
      gsap.to(tapFlow, { strokeDashoffset: -60, duration: 1.6, repeat: -1, ease: 'none' });

      // Бесконечный конвейер: каждая бутылка едет от -30 до 410 за cycleDuration
      // Шаг = (410 - (-30)) / 4 = 110 px между бутылками
      // Отрицательный delay сдвигает старт каждой → wrap'ы происходят асинхронно
      const cycleDuration = 6;
      const stepDelay = cycleDuration / bottles.length; // 1.5s между бутылками
      const fillPos = 200;
      const fillWindow = 40;
      const capDelay = 8;

      // Pour-индикатор: показывается когда любая бутылка в окне 170..210
      const updatePour = () => {
        let anyInWindow = false;
        bottles.forEach(bot => {
          const cur = gsap.getProperty(bot, 'x');
          if (cur > 170 && cur < 210) anyInWindow = true;
        });
        gsap.to(pour, { opacity: anyInWindow ? 0.85 : 0, duration: 0.2, overwrite: true });
      };

      bottles.forEach((bot, i) => {
        const fill = fills[i];
        const cap = caps[i];
        gsap.fromTo(bot,
          { x: -30 },
          {
            x: 410,
            duration: cycleDuration,
            ease: 'none',
            repeat: -1,
            delay: -i * stepDelay, // отрицательный delay → стартовые позиции сдвинуты
            onRepeat: () => {
              // Сброс на новый цикл
              cap.setAttribute('opacity', '0');
              fill.setAttribute('y', '-2');
              fill.setAttribute('height', '0');
            },
            onUpdate: function() {
              const cur = gsap.getProperty(bot, 'x');
              if (cur < fillPos - fillWindow) {
                fill.setAttribute('y', '-2');
                fill.setAttribute('height', '0');
              } else if (cur < fillPos) {
                const amount = (cur - (fillPos - fillWindow)) / fillWindow;
                const h = amount * 32;
                fill.setAttribute('y', String(-2 - h));
                fill.setAttribute('height', String(h));
              } else {
                fill.setAttribute('y', '-34');
                fill.setAttribute('height', '32');
              }
              if (cur > fillPos + capDelay) {
                cap.setAttribute('opacity', '0.92');
              } else {
                cap.setAttribute('opacity', '0');
              }
              updatePour();
            }
          }
        );
      });
    }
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

    const setVol = (key, { focus = false } = {}) => {
      const v = data[key];
      if (!v) return;
      // Переключение фото через is-active (CSS делает crossfade)
      photos.forEach(p => {
        p.classList.toggle('is-active', p.getAttribute('data-vol') === key);
      });
      // Кросс-фейд текстов
      petCard.classList.add('is-swapping');
      setTimeout(() => {
        volEl.innerHTML = v.label + '<span>л</span>';
        tagEl.textContent = v.tagline;
        packEl.textContent = v.pack;
        if (palletEl) palletEl.textContent = v.pallet || '';
        chanEl.textContent = v.channel;
        petCard.classList.remove('is-swapping');
      }, 230);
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
  }


})();
