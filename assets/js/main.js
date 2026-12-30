/* kondyk.com — прототип v2 */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(hover: none)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- Надписи по языку страницы (<html lang>) ---------- */
  const EN = document.documentElement.lang === 'en';
  const L = EN ? {
    menuOpen: 'Open menu', menuClose: 'Close menu', pause: 'Pause', watch: 'Watch', seek: 'Seek', sound: 'Sound', volume: 'Volume',
    soundOn: 'Turn sound on', soundOff: 'Turn sound off', drag: 'Drag', zoom: 'Enlarge', close: 'Close',
    caseSoon: 'This case is coming soon.', soon: 'Soon', copied: 'Copied ✓'
  } : {
    menuOpen: 'Открыть меню', menuClose: 'Закрыть меню', pause: 'Пауза', watch: 'Смотреть', seek: 'Перемотка', sound: 'Звук', volume: 'Громкость',
    soundOn: 'Включить звук', soundOff: 'Выключить звук', drag: 'Листать', zoom: 'Увеличить', close: 'Закрыть',
    caseSoon: 'Кейс переезжает на новый сайт — скоро здесь.', soon: 'Скоро', copied: 'Скопировано ✓'
  };

  /* ---------- Мобильный тизер: вертикальная нарезка вместо широкой полосы ---------- */
  const mob = matchMedia('(max-width: 820px)');
  const heroSrc = () => $$('video[data-src-m]').forEach(v => {
    if (!v.dataset.srcD) { v.dataset.srcD = v.getAttribute('src'); v.dataset.posterD = v.getAttribute('poster') || ''; }
    const want = mob.matches ? v.dataset.srcM : v.dataset.srcD;
    if (v.getAttribute('src') !== want) {
      v.poster = mob.matches ? v.dataset.posterM : v.dataset.posterD;
      v.src = want; v.play().catch(() => {});
      const img = v.parentElement.querySelector('img'); if (img) img.src = v.poster;
    }
  });
  heroSrc(); mob.addEventListener('change', heroSrc);

  /* ---------- Плавный скролл ---------- */
  let lenis = null;
  // на телефоне — родная прокрутка: Lenis там не нужен и мешает горизонтальным лентам
  if (!reduce && !touch && window.Lenis) {
    lenis = new Lenis({ lerp: 0.3, wheelMultiplier: 1 });  // выше lerp — резче скролл (0.1 плавно, 0.3 почти без задержки, 1 — как в браузере)
    const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
  const scrollTo = id => {
    const el = document.querySelector(id);
    if (!el) return false;
    lenis ? lenis.scrollTo(el, { offset: -10 }) : el.scrollIntoView({ behavior: 'smooth' });
    return true;
  };

  /* ---------- Шапка: прячется при скролле вниз, появляется при скролле вверх ---------- */
  const nav = $('[data-nav]');
  let lastY = window.scrollY, menuOpen = false;
  // после первого экрана (тизер) у шапки появляется подложка — на телефоне имя не налезает на текст
  const heroEl = $('.hero, .case-hero');
  const solidAt = () => (heroEl ? heroEl.offsetHeight - nav.offsetHeight : 40);
  const onScroll = () => {
    const y = window.scrollY, dy = y - lastY;
    nav.classList.toggle('is-solid', y > solidAt());
    if (heroEl) nav.classList.toggle('is-over', y <= solidAt());   // пока шапка над первым кадром
    if (!menuOpen) {
      if (y < 80) nav.classList.remove('is-hidden');
      else if (dy > 4) nav.classList.add('is-hidden');
      else if (dy < -4) nav.classList.remove('is-hidden');
    }
    lastY = y;
  };
  lenis ? lenis.on('scroll', onScroll) : addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Бургер и полноэкранное меню ---------- */
  const burger = $('.burger'), menu = $('#menu');
  const setMenu = open => {
    menuOpen = open;
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? L.menuClose : L.menuOpen);
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', !open);
    nav.classList.toggle('is-open', open);
    nav.classList.remove('is-hidden');
    document.documentElement.style.overflow = open ? 'hidden' : '';
    if (lenis) open ? lenis.stop() : lenis.start();
  };
  burger.addEventListener('click', () => setMenu(!menuOpen));
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (menuOpen) setMenu(false); closeReel(); } });

  /* якорные ссылки (в шапке и в меню) */
  $$('a[href*="#"]').forEach(a => a.addEventListener('click', e => {
    const url = new URL(a.href, location.href);
    if (url.pathname !== location.pathname || !url.hash) return;
    if (menuOpen) setMenu(false);
    if (scrollTo(url.hash)) e.preventDefault();
  }));
  $$('.menu a').forEach(a => a.addEventListener('click', () => setMenu(false)));

  /* ---------- Плеер с контролами по наведению ---------- */
  const ICON = {
    play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>',
    sound: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8.5a5 5 0 0 1 0 7" stroke="currentColor" stroke-width="1.6" fill="none"/><path d="M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>',
    muted: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="1.6"/></svg>'
  };
  const fmt = t => { t = Math.max(0, t || 0); return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`; };
  const players = [];
  $$('[data-player]').forEach(p => {
    const v = $('video', p);
    p.insertAdjacentHTML('beforeend', `
      <div class="player__big" aria-hidden="true"><span></span></div>
      <div class="player__ui">
        <button class="player__btn" data-pp aria-label="${L.pause}">${ICON.pause}</button>
        <span class="player__time" data-time>0:00 / 0:00</span>
        <div class="player__bar" data-bar role="slider" aria-label="${L.seek}" tabindex="0"><span class="player__fill" data-fill></span></div>
        <button class="player__btn" data-mute aria-label="${L.sound}">${ICON.muted}</button>
        <input class="player__vol" data-vol type="range" min="0" max="1" step="0.01" value="0.5" aria-label="${L.volume}">
      </div>`);
    const vol = $('[data-vol]', p);
    const paintVol = () => vol.style.setProperty('--v', (v.muted ? 0 : v.volume) * 100 + '%');
    vol.addEventListener('input', e => { e.stopPropagation(); v.volume = +vol.value; v.muted = v.volume === 0; paintVol(); });
    vol.addEventListener('click', e => e.stopPropagation());
    v.addEventListener('volumechange', () => { if (!v.muted) vol.value = v.volume; paintVol(); });
    paintVol();
    const pp = $('[data-pp]', p), mute = $('[data-mute]', p), bar = $('[data-bar]', p), fill = $('[data-fill]', p), time = $('[data-time]', p);
    const sync = () => {
      p.classList.toggle('is-paused', v.paused);
      pp.innerHTML = v.paused ? ICON.play : ICON.pause;
      pp.setAttribute('aria-label', v.paused ? L.watch : L.pause);
      mute.innerHTML = v.muted ? ICON.muted : ICON.sound;
      mute.setAttribute('aria-label', v.muted ? L.soundOn : L.soundOff);
    };
    const toggle = () => (v.paused ? v.play().catch(() => {}) : v.pause());
    pp.addEventListener('click', e => { e.stopPropagation(); toggle(); });
    v.addEventListener('click', toggle);
    mute.addEventListener('click', e => { e.stopPropagation(); v.muted = !v.muted; if (!v.muted && v.paused) v.play().catch(() => {}); sync(); });
    ['play', 'pause', 'volumechange', 'loadedmetadata'].forEach(ev => v.addEventListener(ev, sync));
    v.addEventListener('timeupdate', () => {
      if (v.duration) fill.style.width = (v.currentTime / v.duration) * 100 + '%';
      time.textContent = `${fmt(v.currentTime)} / ${fmt(v.duration)}`;
    });
    let drag = false;
    const seek = e => { const r = bar.getBoundingClientRect(); const k = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); if (v.duration) v.currentTime = k * v.duration; };
    bar.addEventListener('pointerdown', e => { drag = true; bar.setPointerCapture(e.pointerId); seek(e); e.stopPropagation(); });
    bar.addEventListener('pointermove', e => drag && seek(e));
    bar.addEventListener('pointerup', () => (drag = false));
    bar.addEventListener('click', e => e.stopPropagation());
    bar.addEventListener('keydown', e => { if (e.key === 'ArrowRight') v.currentTime += 5; if (e.key === 'ArrowLeft') v.currentTime -= 5; });
    sync();
    players.push({ p, v });
  });

  /* ---------- Тизер шоурила: курсор-кнопка и модальный плеер ---------- */
  const TRI = '<svg viewBox="0 0 10 12" aria-hidden="true"><path d="M0 0l10 6-10 6z"/></svg>';
  const reel = $('#reel');
  const rv = reel ? $('video', reel) : null;

  /* курсор-кнопка «Шоурил ▶» / «Смотреть ▶»: центр кнопки — на кончике курсора */
  $$('[data-watch]').forEach(box => {
    const label = box.dataset.label || L.watch;
    box.insertAdjacentHTML('beforeend',
      `<div class="hc hc--bg" aria-hidden="true"></div><div class="hc hc--fg" aria-hidden="true">${label} ${TRI}</div>` +
      `<span class="watch__m" aria-hidden="true">${label} ${TRI}</span>`);
    const bg = $('.hc--bg', box), fg = $('.hc--fg', box);
    const open = () => openReel(box.dataset.video, box.dataset.poster);
    box.addEventListener('click', open);
    box.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    if (touch) return;
    let x = 0, y = 0, tx = 0, ty = 0, raf = 0;
    const W = () => fg.offsetWidth, H = 44, PAD = 10;
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const aim = e => {
      const r = box.getBoundingClientRect();
      tx = clamp(e.clientX - r.left - W() / 2, PAD, r.width - W() - PAD);
      ty = clamp(e.clientY - r.top - H / 2, PAD, r.height - H - PAD);
    };
    const loop = () => {
      x += (tx - x) * 0.22; y += (ty - y) * 0.22;
      // позиция — свойством translate: масштаб подложки (scale) не сдвигает её центр
      const t = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
      bg.style.translate = t; fg.style.translate = t;
      raf = requestAnimationFrame(loop);
    };
    box.addEventListener('pointerenter', e => { bg.style.setProperty('--w', W() + 'px'); aim(e); x = tx; y = ty; cancelAnimationFrame(raf); loop(); });
    box.addEventListener('pointermove', aim);
    box.addEventListener('pointerleave', () => cancelAnimationFrame(raf));
  });

  /* ---------- Карусель: плавная лента с инерцией (как прокрутка страницы) ---------- */
  $$('[data-carousel]').forEach(sec => {
    const track = $('[data-track]', sec), rail = $('[data-rail]', sec), items = $$('.carousel__item', rail), count = $('[data-count]', sec);
    if (!items.length) return;
    const pad = n => String(n).padStart(2, '0');
    const setCount = x => {
      if (!count) return;
      let i = 0; items.forEach((it, k) => { if (it.offsetLeft - items[0].offsetLeft <= x + 40) i = k; });
      const t = `${pad(i + 1)} / ${pad(items.length)}`; if (count.textContent !== t) count.textContent = t;
    };
    if (touch) {                       // телефон: родная прокрутка, только счётчик
      track.addEventListener('scroll', () => setCount(track.scrollLeft), { passive: true });
      return;
    }
    let x = 0, tx = 0, raf = 0, max = 0;
    const measure = () => { max = Math.max(0, rail.scrollWidth - track.clientWidth); tx = Math.min(max, Math.max(0, tx)); };
    const loop = () => {
      x += (tx - x) * 0.09;                                    // мягкое догоняние, как у Lenis
      if (Math.abs(tx - x) < 0.3) x = tx;
      rail.style.transform = `translate3d(${-x.toFixed(2)}px,0,0)`;
      setCount(x);
      raf = x !== tx || down ? requestAnimationFrame(loop) : 0;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
    const go = v => { tx = Math.min(max, Math.max(0, v)); kick(); };
    // доводка: ближайший кадр к точке, где лента остановилась бы сама (плюс самый конец ленты)
    const snap = v => {
      const pts = [...items.map(it => Math.min(max, it.offsetLeft - items[0].offsetLeft)), max];
      return pts.reduce((a, b) => Math.abs(b - v) < Math.abs(a - v) ? b : a, 0);
    };
    let wheelT = 0;
    measure(); addEventListener('resize', () => { measure(); go(tx); });
    items.forEach(it => $$('img', it).forEach(im => im.complete || im.addEventListener('load', measure, { once: true })));

    // тачпад: горизонтальный жест листает ленту, вертикальный — страницу
    track.addEventListener('wheel', e => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault(); e.stopPropagation(); go(tx + e.deltaX);
      clearTimeout(wheelT); wheelT = setTimeout(() => go(snap(tx)), 160);   // жест закончился — доезжаем до кадра
    }, { passive: false });
    // клавиатура: к следующему / предыдущему кадру
    track.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const offs = items.map(it => it.offsetLeft - items[0].offsetLeft);
      const next = e.key === 'ArrowRight' ? offs.find(o => o > tx + 5) : [...offs].reverse().find(o => o < tx - 5);
      go(next ?? (e.key === 'ArrowRight' ? max : 0));
    });

    // перетаскивание мышкой: лента идёт за курсором, после отпускания — плавный выбег
    let down = false, sx = 0, st = 0, moved = 0, samples = [];
    track.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true; moved = 0; sx = e.clientX; st = tx; samples = [[e.clientX, performance.now()]];
      track.setPointerCapture(e.pointerId); kick();
    });
    track.addEventListener('pointermove', e => {
      aim(e);
      if (!down) return;
      const dx = e.clientX - sx; moved = Math.max(moved, Math.abs(dx));
      if (moved > 3) track.classList.add('is-drag');
      tx = Math.min(max + 80, Math.max(-80, st - dx));      // небольшой «резиновый» запас у краёв
      samples.push([e.clientX, performance.now()]); if (samples.length > 6) samples.shift();
    });
    const end = () => {
      if (!down) return; down = false; track.classList.remove('is-drag');
      const [a, b] = [samples[0], samples[samples.length - 1]];
      const v = (b[0] - a[0]) / Math.max(16, b[1] - a[1]);  // px/мс по последним движениям
      go(snap(tx - v * 320));                                // выбег и мягкая остановка на ближайшем кадре
    };
    track.addEventListener('pointerup', end); track.addEventListener('pointercancel', end);
    track.addEventListener('click', e => { if (moved > 3) { e.preventDefault(); e.stopPropagation(); } }, true);

    // курсор-плашка «тянуть», как «Смотреть»
    sec.classList.add('dragzone');
    sec.insertAdjacentHTML('beforeend', `<div class="hc hc--bg" aria-hidden="true"></div><div class="hc hc--fg" aria-hidden="true">${L.drag}</div>`);
    const bg = $('.hc--bg', sec), fg = $('.hc--fg', sec);
    let px = 0, py = 0, cx = 0, cy = 0, craf = 0;
    function aim(e) { const r = sec.getBoundingClientRect(); cx = e.clientX - r.left - fg.offsetWidth / 2; cy = e.clientY - r.top - 22; }
    const cloop = () => { px += (cx - px) * .22; py += (cy - py) * .22; const t = `${px.toFixed(1)}px ${py.toFixed(1)}px`; bg.style.translate = t; fg.style.translate = t; craf = requestAnimationFrame(cloop); };
    track.addEventListener('pointerenter', e => { bg.style.setProperty('--w', fg.offsetWidth + 'px'); aim(e); px = cx; py = cy; cancelAnimationFrame(craf); cloop(); sec.classList.add('is-hover'); });
    track.addEventListener('pointerleave', () => { cancelAnimationFrame(craf); sec.classList.remove('is-hover'); });
  });

  /* ---------- Плитка-архив: клик — кадр крупно, стрелки листают, Esc закрывает ---------- */
  $$('[data-mosaic]').forEach(sec => {
    const tiles = $$('.mosaic__tile', sec); if (!tiles.length) return;
    let lb = $('.lightbox');
    if (!lb) { document.body.insertAdjacentHTML('beforeend', '<div class="lightbox" aria-hidden="true"><div class="lightbox__media"></div><span class="lightbox__cap"></span><span class="lightbox__count"></span></div>'); lb = $('.lightbox'); }
    let cur = 0;
    const show = i => {
      cur = (i + tiles.length) % tiles.length; const t = tiles[cur]; const src = t.dataset.full;
      $('.lightbox__media', lb).innerHTML = /\.(mp4|webm)/.test(src) ? `<video src="${src}" autoplay muted loop playsinline></video>` : `<img src="${src}" alt="">`;
      $('.lightbox__cap', lb).textContent = t.dataset.cap || '';
      $('.lightbox__count', lb).textContent = `${String(cur + 1).padStart(2, '0')} / ${String(tiles.length).padStart(2, '0')}`;
    };
    const open = i => { show(i); lb.classList.add('is-open'); lb.setAttribute('aria-hidden', 'false'); lenis && lenis.stop(); lb._tiles = { show: d => show(cur + d) }; };
    tiles.forEach((t, i) => { t.addEventListener('click', e => { open(i); lb._aim && lb._aim(e); }); t.addEventListener('keydown', e => { if (e.key === 'Enter') open(i); }); });
    // курсор-плашка «Увеличить», как «Смотреть»
    if (!touch) {
      const grid = $('.mosaic__grid', sec);
      sec.classList.add('dragzone');
      sec.insertAdjacentHTML('beforeend', `<div class="hc hc--bg" aria-hidden="true"></div><div class="hc hc--fg" aria-hidden="true">${L.zoom}</div>`);
      const bg = $('.hc--bg', sec), fg = $('.hc--fg', sec);
      let px = 0, py = 0, cx = 0, cy = 0, raf = 0;
      const aim = e => { const r = sec.getBoundingClientRect(); cx = e.clientX - r.left - fg.offsetWidth / 2; cy = e.clientY - r.top - 22; };
      const loop = () => { px += (cx - px) * .22; py += (cy - py) * .22; const t = `${px.toFixed(1)}px ${py.toFixed(1)}px`; bg.style.translate = t; fg.style.translate = t; raf = requestAnimationFrame(loop); };
      tiles.forEach(t => {
        t.addEventListener('pointerenter', e => { bg.style.setProperty('--w', fg.offsetWidth + 'px'); aim(e); if (!sec.classList.contains('is-hover')) { px = cx; py = cy; cancelAnimationFrame(raf); loop(); } sec.classList.add('is-hover'); });
      });
      grid.addEventListener('pointermove', aim);
      grid.addEventListener('pointerleave', () => { cancelAnimationFrame(raf); sec.classList.remove('is-hover'); });
      grid.addEventListener('pointerover', e => { if (!e.target.closest('.mosaic__tile')) sec.classList.remove('is-hover'); });
    }
    if (!lb._bound) {
      lb._bound = true;
      const close = () => { lb.classList.remove('is-open', 'is-hover'); lb.setAttribute('aria-hidden', 'true'); $('.lightbox__media', lb).innerHTML = ''; lenis && lenis.start(); };
      // курсор-плашка «Закрыть» — в той же стилистике, что «Увеличить»
      if (!touch) {
        lb.insertAdjacentHTML('beforeend', `<div class="hc hc--bg" aria-hidden="true"></div><div class="hc hc--fg hc--x" aria-hidden="true" title="${L.close}"><i></i></div>`);
        const bg = $('.hc--bg', lb), fg = $('.hc--fg', lb);
        let px = 0, py = 0, cx = 0, cy = 0, raf = 0;
        const aim = e => { cx = e.clientX - fg.offsetWidth / 2; cy = e.clientY - 22; };
        const loop = () => { px += (cx - px) * .22; py += (cy - py) * .22; const t = `${px.toFixed(1)}px ${py.toFixed(1)}px`; bg.style.translate = t; fg.style.translate = t; raf = lb.classList.contains('is-open') ? requestAnimationFrame(loop) : 0; };
        lb.addEventListener('pointermove', e => {
          aim(e);
          if (!lb.classList.contains('is-hover')) { bg.style.setProperty('--w', fg.offsetWidth + 'px'); px = cx; py = cy; lb.classList.add('is-hover'); }
          if (!raf) raf = requestAnimationFrame(loop);
        });
        lb._aim = e => { aim(e); bg.style.setProperty('--w', fg.offsetWidth + 'px'); px = cx; py = cy; lb.classList.add('is-hover'); if (!raf) raf = requestAnimationFrame(loop); };
      }
      lb.addEventListener('click', close);
      addEventListener('keydown', e => {
        if (!lb.classList.contains('is-open')) return;
        if (e.key === 'Escape') close();
        if (e.key === 'ArrowRight') lb._tiles.show(1);
        if (e.key === 'ArrowLeft') lb._tiles.show(-1);
      });
    }
  });

  /* полноэкранный плеер: звук включён, громкость 50%, интерфейс гаснет через 3 с */
  let idleT = null;
  const wake = () => {
    if (!reel) return;
    reel.classList.remove('is-idle');
    clearTimeout(idleT);
    idleT = setTimeout(() => { if (rv && !rv.paused) reel.classList.add('is-idle'); }, 3000);
  };
  // Vimeo: ролик открывается во встроенном плеере Vimeo поверх страницы
  const vimeoId = u => (String(u).match(/vimeo\.com\/(?:video\/)?(\d+)/) || [])[1];
  function openReel(src, poster) {
    if (!reel || !src) return;
    const vid = vimeoId(src);
    reel.classList.toggle('is-vimeo', !!vid);
    $$('.reel__frame', reel).forEach(f => f.remove());
    if (vid) {
      const h = (String(src).match(/[?&]h=([\w]+)/) || [])[1];
      reel.insertAdjacentHTML('beforeend', `<iframe class="reel__frame" src="https://player.vimeo.com/video/${vid}?autoplay=1&title=0&byline=0&portrait=0&dnt=1${h ? '&h=' + h : ''}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`);
      reel.classList.add('is-open'); reel.setAttribute('aria-hidden', 'false');
      document.documentElement.style.overflow = 'hidden'; lenis && lenis.stop();
      return;
    }
    if (rv.getAttribute('src') !== src) { rv.src = src; rv.poster = poster || ''; }
    reel.classList.add('is-open'); reel.setAttribute('aria-hidden', 'false');
    document.documentElement.style.overflow = 'hidden'; lenis && lenis.stop();
    rv.muted = false; rv.volume = 0.5; rv.currentTime = 0;
    rv.play().catch(() => { rv.muted = true; rv.play().catch(() => {}); });
    if (reel.requestFullscreen) reel.requestFullscreen().catch(() => {});
    wake();
  }
  function closeReel() {
    if (!reel || !reel.classList.contains('is-open')) return;
    reel.classList.remove('is-open', 'is-idle'); reel.setAttribute('aria-hidden', 'true');
    document.documentElement.style.overflow = ''; lenis && lenis.start();
    rv.pause(); clearTimeout(idleT);
    $$('.reel__frame', reel).forEach(f => f.remove());
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  if (reel) {
    $('.reel__close', reel).addEventListener('click', closeReel);
    ['pointermove', 'pointerdown', 'keydown'].forEach(ev => reel.addEventListener(ev, wake));
    rv.addEventListener('pause', () => { reel.classList.remove('is-idle'); clearTimeout(idleT); });
    rv.addEventListener('play', wake);
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && reel.classList.contains('is-open')) closeReel(); });
  }

  /* ---------- Появление при скролле ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.rv').forEach(el => io.observe(el));

  /* ---------- Видео в кейсе: играют, только когда видны ---------- */
  const vio = new IntersectionObserver(es => es.forEach(e => (e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause())), { threshold: 0.15 });
  $$('video[data-inview]').forEach(v => vio.observe(v));

  /* ---------- Обложки: часть играет сразу, остальные — по наведению ---------- */
  // размытое превью: чёткая обложка проявляется, когда загрузилась
  $$('.card__media > img:first-child').forEach(img => {
    const ok = () => img.classList.add('is-ready');
    img.complete && img.naturalWidth ? ok() : img.addEventListener('load', ok, { once: true });
  });
  $$('.card, .lab-card').forEach(card => {
    const v = $('video', card);
    const slides = $$('.card__slides img', card);
    let timer = null, idx = 0, loadT = null;
    if (v) {
      const bar = document.createElement('span'); bar.className = 'card__load'; $('.card__media, .lab-card__media', card).appendChild(bar);
      v.addEventListener('playing', () => { clearTimeout(loadT); card.classList.remove('is-loading'); card.classList.add('is-playing'); });
      v.addEventListener('waiting', () => { clearTimeout(loadT); loadT = setTimeout(() => card.classList.add('is-loading'), 200); });
    }
    // слайды Ганчи: подгружаем заранее, чтобы не было паузы на первом переключении
    if (slides.length) slides.forEach(s => (s.loading = 'eager'));
    const next = () => { slides[idx].classList.remove('is-on'); idx = (idx + 1) % slides.length; slides[idx].classList.add('is-on'); };
    const start = () => {
      if (v) {
        if (!v.src) v.src = v.dataset.src;
        clearTimeout(loadT); loadT = setTimeout(() => { if (v.paused || v.readyState < 3) card.classList.add('is-loading'); }, 200);
        v.play().catch(() => {});
      }
      if (slides.length) {
        clearInterval(timer); clearTimeout(loadT);
        loadT = setTimeout(next, 120);            // первый кадр меняется сразу
        timer = setInterval(next, 750);
      }
    };
    const stop = () => {
      clearTimeout(loadT); card.classList.remove('is-loading');
      if (v) v.pause();                   // замирает на текущем кадре; при наведении — продолжает с того же места
      if (slides.length) clearInterval(timer); // листалка тоже замирает на текущем кадре
    };
    if (touch) {                              // на телефоне — играет, пока карточка на экране
      new IntersectionObserver(es => es.forEach(e => (e.isIntersecting ? start() : stop())), { threshold: touch ? 0.6 : 0.25 }).observe(card);
    } else {
      card.addEventListener('mouseenter', start);
      card.addEventListener('mouseleave', stop);
      card.addEventListener('focus', start);
      card.addEventListener('blur', stop);
    }
  });

  /* ---------- Кейсы, которые ещё переносятся ---------- */
  $$('.card[aria-disabled="true"]').forEach(c => c.addEventListener('click', e => {
    e.preventDefault();
    const d = $('.card__desc', c);
    if (!d.dataset.orig) d.dataset.orig = d.textContent;
    d.textContent = L.caseSoon;
    setTimeout(() => (d.textContent = d.dataset.orig), 2200);
  }));

  // заглушки лаборатории: клик никуда не ведёт
  $$('.lab-card[aria-disabled="true"]').forEach(c => c.addEventListener('click', e => {
    e.preventDefault();
    const t = $('.lab-card__tag', c); if (!t.dataset.orig) t.dataset.orig = t.textContent;
    t.textContent = L.soon; setTimeout(() => (t.textContent = t.dataset.orig), 1600);
  }));

  /* ---------- Фильтр по тегам ---------- */
  const filters = $$('.filters button');
  filters.forEach(b => b.addEventListener('click', () => {
    filters.forEach(x => x.setAttribute('aria-pressed', x === b));
    const f = b.dataset.f;
    $$('.card').forEach(c => c.classList.toggle('is-hidden', !(f === 'all' || c.dataset.tags.split(' ').includes(f))));
  }));

  /* ---------- Копировать почту ---------- */
  $$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); } catch (e) {}
    const t = b.textContent; b.textContent = L.copied;
    setTimeout(() => (b.textContent = t), 1600);
  }));

  /* ---------- Живой статус: время в городе, день недели, «что сейчас» ---------- */
  // русская версия — Геленджик (живёт по московскому времени), английская — Таллин
  const PLACE = EN
    ? { city: 'Tallinn, Estonia', tz: 'Europe/Tallinn', sea: 'sea', lat: 59.5, lon: 24.75, key: 'kondyk-sea-tallinn' }
    : { city: 'Геленджик', tz: 'Europe/Moscow', sea: 'море', lat: 44.55, lon: 38.05, key: 'kondyk-sea' };
  const TZ = PLACE.tz;
  // Температура моря: живые данные Open-Meteo, кэш 3 часа.
  // Пока ответа нет: Геленджик — среднее по месяцу, Таллин — без температуры.
  const SEA_AVG = [8, 8, 9, 12, 17, 22, 25, 26, 22, 18, 14, 11];
  const fmtSea = t => `${t > 0 ? '+' : ''}${Math.round(t)}°`;
  let SEA = EN ? '' : fmtSea(SEA_AVG[new Date().getMonth()]);
  (async () => {
    await null; // дождаться объявления updateStatus ниже
    const KEY = PLACE.key;
    try {
      const c = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (c && Date.now() - c.at < 3 * 3600e3) { SEA = fmtSea(c.t); return updateStatus(); }
    } catch (e) {}
    try {
      const r = await fetch(`https://marine-api.open-meteo.com/v1/marine?latitude=${PLACE.lat}&longitude=${PLACE.lon}&current=sea_surface_temperature&timezone=${encodeURIComponent(TZ)}`);
      const t = (await r.json())?.current?.sea_surface_temperature;
      if (typeof t === 'number') {
        SEA = fmtSea(t);
        try { localStorage.setItem(KEY, JSON.stringify({ t, at: Date.now() })); } catch (e) {}
        updateStatus();
      }
    } catch (e) {}
  })();
  const pool = EN ? {
    morning: ['Morning, having tea and going through my mail.'],
    day: ['Sketching a storyboard in pencil. Still available.', 'Modelling an assembly mechanism. Tricky, but it seems to be working out.',
      'Looking at new cases on Behance.', 'Setting up materials in Houdini. Write or call.',
      'Listening to Daft Punk and sketching a 3D illustration. Available.', 'Looking out of the window. The clouds are very good today.',
      'Rendering. Something good seems to be coming out.', 'Doing the paperwork. I do not like it, but I do it.'],
    lunch: ['Lunch. Not for long, still available.'],
    afternoon: ['Preparing adaptations. Phone and email are on.', 'Rendering. Something good seems to be coming out.',
      'Modelling an assembly mechanism. Tricky, but it seems to be working out.'],
    evening: ['Evening, editing to music.', 'Thinking over an idea.'],
    night: ["Night here. I'll reply in the morning."],
    weekend: ['Day off. If it is urgent, write to me on Telegram.']
  } : {
    morning: ['Утро, пью чай и смотрю почту.'],
    day: ['Рисую раскадровку карандашом. Но я на связи.', 'Моделирую сборочный механизм. Сложно, но вроде что-то получается.',
      'Сижу, вдохновляюсь новыми кейсами на Behance.', 'Настраиваю материалы в Houdini. Пишите, звоните.',
      'Слушаю Daft Punk и рисую скетч для 3D-иллюстрации. Я на связи.', 'Стою и смотрю в окно. Сегодня необычайно красивые облака.',
      'Идёт рендер. Вроде что-то красивое вырисовывается.', 'Заполняю бухгалтерские бумажки. Не люблю, но заполняю.'],
    lunch: ['Обед. Ненадолго. Но я на связи.'],
    afternoon: ['Паяю что-то для Лаборатории.', 'Собираю адаптации. Телефон и почта работают.',
      'Ушёл за детьми в сад, скоро вернусь.', 'Снимаю на набережной. Я на связи.',
      'Идёт рендер. Вроде что-то красивое вырисовывается.', 'Моделирую сборочный механизм. Сложно, но вроде что-то получается.'],
    evening: ['Вечер, монтирую под музыку.', 'Смотрю на море и думаю над идеей.'],
    night: ['Ночь. Отвечу утром — или пишите в Telegram.'],
    weekend: ['Выходной, у моря. Срочное — в Telegram.']
  };
  const parts = () => {
    const f = new Intl.DateTimeFormat('ru-RU', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    const o = Object.fromEntries(f.formatToParts(new Date()).map(p => [p.type, p.value]));
    const wd = new Date(new Date().toLocaleString('en-US', { timeZone: TZ })).getDay();
    return { hh: +o.hour, time: `${o.hour}:${o.minute}`, wd };
  };
  // сезонное: в декабре — новогодние кейвижуалы, во второй половине декабря — итоги года
  const seasonal = () => {
    const d = new Date(new Date().toLocaleString('en-US', { timeZone: TZ }));
    const out = [];
    if (d.getMonth() === 11) out.push(EN ? 'Working on New Year key visuals. Will show them soon.' : 'Работаю над новогодними кейвижуалами. Скоро покажу.');
    if (d.getMonth() === 11 && d.getDate() >= 15) out.push(EN ? 'Looking back at the year.' : 'Подвожу итоги года.');
    return out;
  };
  const pick = (arr, seed) => arr[Math.abs(Math.sin(seed) * 10000 | 0) % arr.length];
  const updateStatus = () => {
    const { hh, time, wd } = parts();
    const weekend = wd === 0 || wd === 6;
    const slot = weekend && hh >= 9 && hh < 21 ? 'weekend'
      : hh < 8 ? 'night' : hh < 10 ? 'morning' : hh < 13 ? 'day' : hh < 14 ? 'lunch' : hh < 18 ? 'afternoon' : hh < 22 ? 'evening' : 'night';
    const d = new Date(); const seed = d.getUTCFullYear() * 1e5 + (d.getUTCMonth() + 1) * 1e3 + d.getUTCDate() * 30 + hh;
    $$('[data-place]').forEach(el => (el.textContent = `${PLACE.city} · ${time}${SEA ? ` · ${PLACE.sea} ${SEA}` : ''}`));
    const list = (slot === 'day' || slot === 'afternoon') ? [...pool[slot], ...seasonal()] : pool[slot];
    const off = slot === 'night' || slot === 'weekend';         // ночь и выходные — лампочка фиолетовая
    $$('[data-now]').forEach(el => { el.textContent = pick(list, seed); el.classList.toggle('is-off', off); });
  };
  updateStatus(); setInterval(updateStatus, 30000);
  $$('[data-year]').forEach(el => (el.textContent = new Date().getFullYear()));
})();
