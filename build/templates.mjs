// Шаблоны страниц. Вся вёрстка — здесь; тексты и файлы — в content/*.yml
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// неразрывный пробел после коротких слов — правило своё для каждого языка (i18n.mjs)
const typo = (ctx, s) => esc(s).replace(ctx.t.nbsp, '$1$2\u00a0');
// с большой буквы: «лаборатория» → «Лаборатория», «houdini» → «Houdini»; «iPhone» не трогаем
const up = s => { s = String(s ?? ''); return /^[a-zа-яё][^A-ZА-ЯЁ]/.test(s) || /^[a-zа-яё]$/.test(s) ? s[0].toUpperCase() + s.slice(1) : s; };
// теги карточек: «#3d #звук» → «3D · Звук» — без решёток, каждый с большой буквы
const tags = s => String(s ?? '').split(/\s*#/).map(t => t.trim()).filter(Boolean).map(t => /^3d$/i.test(t) ? '3D' : up(t)).join(' · ');
const paras = s => String(s ?? '').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
const isVideo = p => /\.(mp4|webm|mov|m4v)(\?|$)/i.test(p || '');
const isGlb = p => /\.(glb|gltf)(\?|$)/i.test(p || '');

/* ===================== общие части ===================== */
// Счётчики Яндекс Метрики и Google Analytics — только на основном домене, чтобы превью не портило статистику
function counters(ctx) {
  const { yandex_metrika: ym, google_analytics: ga } = ctx.site;
  if (!ym && !ga) return '';
  const host = (ctx.B || '').replace(/^https?:\/\//, '');
  return `<script>
(function(){if(location.hostname.replace(/^www\\./,'')!=='${host}')return;
${ga ? `var g=document.createElement('script');g.async=1;g.src='https://www.googletagmanager.com/gtag/js?id=${ga}';document.head.appendChild(g);
window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('js',new Date());gtag('config','${ga}');` : ''}
${ym ? `(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})(window,document,'script','https://mc.yandex.ru/metrika/tag.js','ym');
ym(${ym},'init',{clickmap:true,trackLinks:true,accurateTrackBounce:true,webvisor:true});` : ''}
})();
</script>${ym ? `\n<noscript><div><img src="https://mc.yandex.ru/watch/${ym}" style="position:absolute;left:-9999px" alt=""></div></noscript>` : ''}`;
}

function head(ctx, o) {
  const { B, asset, t, lang } = ctx;
  const url = `${ctx.home}${o.path || ''}`;
  // пара страниц на двух языках: hreflang ставим, только если перевод есть
  const pair = o.robots ? null : ctx.pair(o.path || '');
  const img = o.og_image ? `${B}/${o.og_image.replace(/^\/+/, '')}` : '';
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(o.title)}</title>
${o.description ? `<meta name="description" content="${esc(o.description)}">` : ''}
${o.robots ? `<meta name="robots" content="${o.robots}">` : `<link rel="canonical" href="${url}">`}
${pair ? `<link rel="alternate" hreflang="en" href="${pair.en}">
<link rel="alternate" hreflang="ru" href="${pair.ru}">
<link rel="alternate" hreflang="x-default" href="${pair.en}">` : ''}
<meta property="og:type" content="${o.type || 'website'}">
<meta property="og:site_name" content="${esc(ctx.site.name)}">
<meta property="og:locale" content="${t.locale}">${pair ? `
<meta property="og:locale:alternate" content="${ctx.other.t.locale}">` : ''}
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(o.og_title || o.title)}">
${o.og_description || o.description ? `<meta property="og:description" content="${esc(o.og_description || o.description)}">` : ''}
${img ? `<meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">` : ''}
<link rel="icon" href="${ctx.up}favicon.ico" sizes="32x32">
<link rel="icon" type="image/png" sizes="512x512" href="${asset('/assets/og/icon-512.png')}">
<link rel="apple-touch-icon" href="${asset('/assets/og/apple-touch-icon.png')}">
<meta name="theme-color" content="#F2F1EF">
<link rel="preload" href="${ctx.up}assets/fonts/suisse-book.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${ctx.up}assets/fonts/suisse-regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${asset('/assets/css/style.css')}">
${o.ld ? `<script type="application/ld+json">\n${JSON.stringify(o.ld)}\n</script>` : ''}
${o.models ? `<script type="module" src="${asset('/assets/js/model-viewer.min.js')}"></script>` : ''}
${counters(ctx)}
</head>
<body${o.bodyClass ? ` class="${o.bodyClass}"` : ''}>
`.replace(/\n{2,}/g, '\n');
}

// tone — тон первого кадра под шапкой: { d: компьютер, m: телефон }; нет кадра — нет и подложки
function nav(ctx, current, onHome, path = '', tone = null) {
  const index = `${ctx.root}index.html`;
  const p = onHome ? '' : index;
  const { t } = ctx;
  const hasLab = ctx.lab.length > 0;   // нет экспериментов на этом языке — нет и пункта меню
  const cur = k => current === k ? ' aria-current="page"' : '';
  const { site, asset } = ctx;
  const ava = site.avatar_video
    ? `<video src="${asset(site.avatar_video)}" poster="${asset(site.avatar)}" muted loop playsinline autoplay></video>`
    : `<img src="${asset(site.avatar)}" alt="${esc(site.name)}, ${esc(site.role)}">`;
  return `
<header class="nav${tone ? ` is-over over-${tone.d} over-m-${tone.m}` : ''}" data-nav>
  <a href="${index}" class="logo">${esc(site.name)}</a>
  <div class="nav__right">
    <nav class="nav__links" aria-label="${t.nav_label}">
      <a href="${p}#work"${cur('work')}>${t.work}</a>${hasLab ? `
      <a href="${p}#lab"${cur('lab')}>${t.lab}</a>` : ''}
      <a href="${p}#about">${t.about}</a>
      <a href="#contact">${t.contact}</a>
    </nav>
    ${langSwitch(ctx, path)}
    <button class="burger" aria-label="${t.menu_open}" aria-expanded="false" aria-controls="menu"></button>
  </div>
</header>

<div class="menu" id="menu" aria-hidden="true">
  <div class="menu__in">
    <div class="menu__about stagger" style="--d:0">
      <div class="ava" aria-hidden="true">${ava}</div>
      <div class="menu__who">
        <p>${esc(t.who(site.name, site.role))}</p>
        <p>${typo(ctx, site.menu_who).replace(/ (для.агентств)/, '<br class="br-d"> $1')}</p>
      </div>
    </div>
    <nav class="menu__nav" aria-label="${t.menu_label}">
      ${[[index, t.home], [`${p}#work`, t.work], hasLab && [`${p}#lab`, t.lab], [`${p}#about`, t.about], ['#contact', t.contact]]
        .filter(Boolean).map(([href, label], i) => `<a class="stagger" style="--d:${i + 1}" href="${href}">${label}</a>`).join('\n      ')}
    </nav>
    <div class="menu__touch stagger" style="--d:3">
      <h3>${t.get_in_touch}</h3>
      <ul>
        ${contacts(ctx, t.menu_contacts).map(c => `<li class="${c.cls}"><a href="${c.href}"><span class="t-label">${c.label}</span><span class="t-text">${esc(c.hint || c.text)}</span><span class="ic" aria-hidden="true"></span></a></li>`).join('\n        ')}
      </ul>
    </div>
  </div>
</div>
`;
}
// кнопка EN / RU: та же страница на другом языке, а если перевода нет — главная того языка
function langSwitch(ctx, path) {
  const o = ctx.other;
  const mark = l => `<span class="lang__${l === ctx.lang ? 'on' : 'off'}">${l.toUpperCase()}</span>`;
  return `<a class="lang" href="${ctx.toOther}${ctx.pair(path) && path ? path : 'index.html'}" hreflang="${o.lang}" aria-label="${ctx.t.switch_label}">${mark('en')} / ${mark('ru')}</a>`;
}

// контакты в порядке, заданном для языка; пустые (например, LinkedIn) не показываем
function contacts(ctx, order) {
  const { site, t } = ctx;
  const all = {
    telegram: site.telegram && { cls: 'g-tg', label: 'Telegram', hint: t.telegram_hint, text: `@${site.telegram}`, href: `https://t.me/${site.telegram}` },
    mail: site.email && { cls: 'g-mail', label: t.mail, text: site.email, href: `mailto:${site.email}`, copy: site.email },
    phone: site.phone && { cls: 'g-tel', label: t.phone, text: site.phone, href: `tel:${tel(site.phone)}` },
    instagram: site.instagram && { cls: 'g-ig', label: 'Instagram', text: `@${site.instagram}`, href: `https://www.instagram.com/${site.instagram}/` },
    linkedin: site.linkedin && { cls: 'g-li', label: 'LinkedIn', text: site.name, href: esc(site.linkedin) }
  };
  return order.map(k => all[k]).filter(Boolean);
}
const tel = s => String(s || '').replace(/[^\d+]/g, '');

function foot(ctx) {
  const { site, asset, t } = ctx;
  const list = contacts(ctx, t.footer_contacts);
  const askHref = t.ask_via === 'mail' ? `mailto:${site.email}` : `https://t.me/${site.telegram}?text=${encodeURIComponent(t.ask_prefill)}`;
  const [a, b] = String(site.footer_ask || t.footer_ask).split(/(?<=\?)\s*/);
  return `
<div class="reel" id="reel" aria-hidden="true" role="dialog" aria-label="${t.video}">
  <button class="reel__close" aria-label="${t.close}"></button>
  <div class="player" data-player data-modal>
    <video playsinline preload="none"></video>
  </div>
</div>

<footer class="footer${list.length > 4 ? ' footer--5' : ''} grid" id="contact">
  <p class="footer__ask"><a href="${askHref}">${esc(a)}${b ? `<br>${esc(b)}` : ''}</a></p>
  ${list.map(c => `<div class="footer__col${c.copy ? ' footer__col--mail' : ''}">
    <span class="label">${c.label}</span>
    <a href="${c.href}">${esc(c.text)}</a>${c.copy ? `
    <button class="copy" data-copy="${esc(c.copy)}">${t.copy}</button>` : ''}
  </div>`).join('\n  ')}
  <div class="status mono">
    <span class="status__place" data-place>${esc(site.city)}</span>
    <span class="status__now" data-now>${t.status}</span>
    <span class="status__copy">© <span data-year>${new Date().getFullYear()}</span> ${esc(site.name)}</span>
  </div>
</footer>

<script src="${asset('/assets/js/lenis.min.js')}"></script>
<script src="${asset('/assets/js/main.js')}"></script>
</body>
</html>
`;
}

/* ===================== главная ===================== */
function caseCard(ctx, c) {
  const { asset } = ctx;
  const link = c.url ? `href="${c.url}"` : `href="#" aria-disabled="true"`;
  const style = `--ar:${c.card_ratio || '16/9'}${c.lq ? `;--lq:url(${c.lq})` : ''}`;
  let media;
  if (c.cover_type === 'slides') {
    const slides = [c.cover_image, ...(c.cover_slides || [])].filter(Boolean);
    media = `<div class="card__media card__slides" style="${style}">
          ${slides.map((s, i) => `<img src="${asset(s)}" alt="${i ? `${esc(c.title)} — ${ctx.t.frame} ${i + 1}` : esc(c.cover_alt || c.title)}"${i ? '' : ' class="is-on"'} loading="lazy">`).join('\n          ')}
        </div>`;
  } else {
    media = `<div class="card__media" style="${style}">
          <img src="${asset(c.cover_image)}" alt="${esc(c.cover_alt || c.title)}" loading="lazy">
          ${c.cover_video ? `<video data-src="${asset(c.cover_video)}" muted loop playsinline preload="none"></video>` : ''}
        </div>`;
  }
  return `
      <a class="card cl-${c.card_layout || 'medium-left'} rv" ${link} data-tags="${(c.filters || []).join(' ')}">
        ${media}
        <div class="card__cap">
          <h3 class="card__title">${esc(c.title)}${c.url ? ' <span class="arrow">→</span>' : ''}</h3>
          <p class="card__desc">${typo(ctx, c.card_desc)}</p>
          <p class="card__tags mono">${esc(tags(c.card_tags))}${c.age ? ` <span class="card__age">${esc(c.age)}</span>` : ''}</p>
        </div>
      </a>`;
}

function labCard(ctx, l, i, reveal = true) {
  const { asset } = ctx;
  const link = l.url ? `href="${l.url}"` : `href="#" aria-disabled="true"`;
  const media = l.cover_image
    ? `<div class="lab-card__media"><img src="${asset(l.cover_image)}" alt="${esc(l.title)}" loading="lazy">${l.cover_video ? `<video data-src="${asset(l.cover_video)}" muted loop playsinline preload="none"></video>` : ''}</div>`
    : `<div class="lab-card__media ph ph--${l.placeholder || 'sand'}"><span class="ph__note mono">${ctx.t.ph_video}</span></div>`;
  return `
      <a class="lab-card${reveal ? ' rv' : ''}" ${link} style="--d:${i}">
        ${media}
        <p class="lab-card__title">${esc(l.title)}</p>
        <p class="lab-card__tag mono">${esc(up(l.tag))}</p>
      </a>`;
}

export function home(ctx) {
  const { site, cases, lab, asset, B, t } = ctx;
  const h = site.hero || {};
  const person = personLD(ctx);
  const ld = { '@context': 'https://schema.org', '@graph': [person,
    { '@type': 'WebSite', '@id': `${ctx.home}#site`, url: ctx.home, name: site.name, inLanguage: ctx.lang, publisher: { '@id': `${B}/#person` } }] };
  const clients = (site.clients || []).join(' · ') + ((site.clients_desktop_only || []).length ? `<span class="d-only"> · ${site.clients_desktop_only.join(' · ')}</span>` : '');
  return head(ctx, { title: site.seo_title, description: site.seo_description, og_title: site.og_title, og_description: site.og_description, og_image: site.og_image, path: '', ld })
  + nav(ctx, '', true, '', ctx.tone) + `
<main>
  <section class="hero watch" aria-label="${t.showreel_label}" data-watch data-label="${esc(h.label || t.showreel)}" data-video="${asset(h.reel || h.video)}" data-poster="${asset(h.image)}" tabindex="0" role="button">
    <img src="${asset(h.image)}" alt="${t.showreel}: ${esc(site.name)}, ${esc(site.role)}">
    <video src="${asset(h.video)}" poster="${asset(h.image)}"${h.mobile_video ? ` data-src-m="${asset(h.mobile_video)}" data-poster-m="${asset(h.mobile_image)}"` : ''} muted loop playsinline autoplay preload="auto"></video>
  </section>

  <section class="intro grid">
    <span class="label">${t.intro}</span>
    <h1 class="intro__lead rv">${typo(ctx, site.intro)}${site.intro_muted ? ` <em>${typo(ctx, site.intro_muted)}</em>` : ''}</h1>
    <div class="intro__meta mono muted rv">
      <span>${clients}</span>
    </div>
  </section>

  <section class="work grid" id="work">
    <div class="work__head">
      <h2>${t.work} <span class="muted">${cases.length}</span></h2>
      <div class="filters" role="group" aria-label="${t.filters_label}">
        <button data-f="all" aria-pressed="true">${t.filter_all}</button>
        ${(site.filters || []).filter(f => cases.some(c => (c.filters || []).includes(f.key))).map(f => `<button data-f="${f.key}" aria-pressed="false">${esc(up(f.label))}</button>`).join('\n        ')}
      </div>
    </div>
    <div class="cards">${cases.map(c => caseCard(ctx, c)).join('\n')}
    </div>
  </section>

  <section class="about grid" id="about">
    <div class="about__head"><span class="label">${t.about}</span></div>
    <div class="about__film rv${site.about_video || site.about_image ? ' about__film--media' : ''}">${site.about_video
      ? `<video src="${asset(site.about_video)}"${site.about_image ? ` poster="${asset(site.about_image)}"` : ''} muted loop playsinline preload="none" data-inview></video>`
      : site.about_image
        ? `<img src="${asset(site.about_image)}" alt="${esc(site.name)}" loading="lazy">`
        : `<span class="mono muted">${esc(site.about_placeholder)}</span>`}</div>
    <div class="about__text rv">
      ${paras(site.about).map(p => `<p>${typo(ctx, p)}</p>`).join('\n      ')}
    </div>
  </section>
${lab.length ? `
  <section class="lab grid" id="lab">
    <div class="lab__head"><span class="label">${t.lab}</span><span class="mono muted">${esc(up(site.lab_note))}</span></div>
    <p class="lab__text rv">${typo(ctx, site.lab_intro)}</p>
    <div class="lab__row rv" data-lab-row>${lab.map((l, i) => labCard(ctx, l, i, false)).join('')}
    </div>
  </section>` : ''}
</main>
` + foot(ctx);
}

/* ===================== блоки кейса / лаборатории ===================== */
function mediaEl(ctx, file, poster, alt, opts = {}) {
  const { asset } = ctx;
  if (isVideo(file)) return `<video src="${asset(file)}"${poster ? ` poster="${asset(poster)}"` : ''} muted loop playsinline preload="none" data-inview${opts.attrs || ''}></video>`;
  return `<img src="${asset(file)}" alt="${esc(alt)}" loading="lazy"${opts.attrs || ''}>`;
}
const cap = (ctx, c) => c ? `\n      <figcaption>${typo(ctx, up(c))}</figcaption>` : '';

const SIZE = { full: 'm-full', right: 'm-off', left: 'm-l7', portrait: 'm-portrait' };

function block(ctx, b) {
  const { asset, t } = ctx;
  switch (b.type) {
    case 'text':
      return `
  <section class="insert${b.quiet ? ' insert--quiet' : ''} grid">
    ${b.label ? `<span class="label">${esc(up(b.label))}</span>` : ''}
    ${paras(b.text).map(p => `<p class="rv">${typo(ctx, p)}</p>`).join('\n    ')}
  </section>`;
    case 'media':
      if (b.size === 'band') return `
  <figure class="band rv">
    ${mediaEl(ctx, b.file, b.poster, b.alt || b.caption)}
  </figure>${b.caption ? `\n  <section class="grid"><p class="m m-full band__cap mono muted">${typo(ctx, b.caption)}</p></section>` : ''}`;
      return `
  <section class="grid">
    <figure class="m ${SIZE[b.size] || 'm-full'} rv">
      ${mediaEl(ctx, b.file, b.poster, b.alt || b.caption)}${cap(ctx, b.caption)}
    </figure>
  </section>`;
    case 'pair': {
      const wide = b.split === 'wide-left';
      return `
  <section class="grid"${wide ? ' style="padding-top:clamp(24px,4vw,64px)"' : ''}>
    <figure class="m ${wide ? 'm-l7' : 'm-l'} rv">${mediaEl(ctx, b.left, b.left_poster, b.left_alt)}${cap(ctx, b.left_caption)}</figure>
    <figure class="m ${wide ? 'm-r5' : 'm-r'} rv"${wide ? ' style="align-self:end"' : ''}>${mediaEl(ctx, b.right, b.right_poster, b.right_alt)}${cap(ctx, b.right_caption)}</figure>
  </section>`;
    }
    case 'film': {
      const src = b.vimeo || asset(b.video);
      const prev = b.preview || (b.video && !b.vimeo ? b.video : '');
      return `
  <section class="grid">
    <figure class="m m-full rv">
      <div class="case-film watch" data-watch data-label="${esc(b.button || t.watch)}" data-video="${esc(src)}" data-poster="${asset(b.poster)}" tabindex="0" role="button" aria-label="${t.watch_film}">
        ${prev ? `<video src="${asset(prev)}" poster="${asset(b.poster)}" muted loop playsinline preload="none" data-inview></video>` : `<img src="${asset(b.poster)}" alt="${esc(b.caption || t.film_frame)}" loading="lazy">`}
      </div>${cap(ctx, b.caption)}
    </figure>
  </section>`;
    }
    case 'photo_text':
      return `
  <section class="grid pair" style="padding-top:clamp(40px,6vw,96px);padding-bottom:clamp(40px,6vw,96px)">
    <figure class="m m-portrait rv">
      ${mediaEl(ctx, b.image, b.poster, b.alt || b.caption)}${cap(ctx, b.caption)}
    </figure>
    <p class="pair-text rv">${typo(ctx, b.text)}</p>
  </section>`;
    case 'carousel': {
      const items = (b.items || []).filter(i => i.file);
      return `
  <section class="carousel carousel--${b.height || 'medium'}" data-carousel>
    <div class="carousel__head grid">
      <span class="label">${esc(up(b.label || t.frames))}</span>
      <span class="carousel__count mono" data-count>01 / ${String(items.length).padStart(2, '0')}</span>
    </div>
    <div class="carousel__track" data-track tabindex="0" aria-label="${t.carousel_label}">
      <div class="carousel__rail" data-rail>
      ${items.map(i => `<figure class="carousel__item">${mediaEl(ctx, i.file, i.poster, i.alt || i.caption, { attrs: ' draggable="false"' })}${i.caption ? `<figcaption>${typo(ctx, up(i.caption))}</figcaption>` : ''}</figure>`).join('\n      ')}
      </div>
    </div>${b.caption ? `
    <p class="carousel__cap">${typo(ctx, b.caption)}</p>` : ''}
  </section>`;
    }
    case 'mosaic': {
      const items = (b.items || []).filter(i => i.file);
      const shape = i => (i.shape && i.shape !== 'auto') ? i.shape : i.big ? 'big' : (i.w && i.h ? (i.w / i.h > 1.3 ? 'wide' : i.w / i.h < 0.8 ? 'tall' : 'sq') : 'sq');
      return `
  <section class="mosaic" data-mosaic>
    <div class="mosaic__head grid">
      <span class="label">${esc(up(b.label || t.archive))}</span>
      ${b.text ? `<p class="mosaic__note rv">${typo(ctx, b.text)}</p>` : ''}
      ${b.note ? `<span class="mosaic__count mono">${esc(up(b.note))}</span>` : ''}
    </div>
    <div class="mosaic__grid">
      ${items.map((i, k) => `<figure class="mosaic__tile t-${shape(i)}${isVideo(i.file) ? ' is-video' : ''} rv" style="--d:${k % 8};--r:${(i.w && i.h ? i.w / i.h : (isVideo(i.file) ? 1.22 : 1.33)).toFixed(3)};--k:${shape(i) === 'big' ? 2 : 1}" data-full="${asset(isVideo(i.file) ? i.file : i.file)}" data-cap="${esc(i.caption || '')}" tabindex="0">
        ${isVideo(i.file) ? `<video src="${asset(i.file)}"${i.poster ? ` poster="${asset(i.poster)}"` : ''} muted loop playsinline preload="none" data-inview></video>` : `<img src="${asset(i.file)}" alt="${esc(i.alt || i.caption || '')}" loading="lazy">`}
        ${i.caption ? `<figcaption>${esc(i.caption)}</figcaption>` : ''}
      </figure>`).join('\n      ')}
    </div>
  </section>`;
    }
    case 'model':
      return `
  <section class="grid">
    <figure class="m ${SIZE[b.size] || 'm-full'} model rv" style="--model-bg:${esc(b.background || '#E9E7E3')}">
      <model-viewer src="${asset(b.file)}"${b.poster ? ` poster="${asset(b.poster)}"` : ''} alt="${esc(b.alt || b.caption || t.model)}"
        camera-controls disable-zoom${b.autorotate !== false ? ' auto-rotate auto-rotate-delay="0" rotation-per-second="18deg"' : ''}
        interaction-prompt="none" touch-action="pan-y" loading="lazy" reveal="auto" shadow-intensity="0.7" exposure="${b.exposure || 1}"${b.ar ? ' ar ar-modes="webxr scene-viewer quick-look"' : ''}>
        <span class="model__hint mono" slot="progress-bar"></span>
      </model-viewer>${cap(ctx, b.caption || t.model_hint)}
    </figure>
  </section>`;
    default:
      return '';
  }
}
const needsModels = blocks => (blocks || []).some(b => b.type === 'model');

/* ===================== страница кейса ===================== */
export function casePage(ctx, c, next) {
  const { asset, B, t } = ctx;
  const ld = { '@context': 'https://schema.org', '@type': 'CreativeWork', name: c.h1 || c.title, url: `${ctx.home}${c.slug}.html`,
    image: c.og_image ? `${B}/${c.og_image.replace(/^\/+/, '')}` : undefined, inLanguage: ctx.lang, abstract: c.seo_description || c.card_desc,
    creator: { '@type': 'Person', '@id': `${B}/#person`, name: ctx.site.name, url: ctx.home },
    sourceOrganization: (c.meta || []).find(m => /клиент|client/i.test(m.label)) ? { '@type': 'Organization', name: c.meta.find(m => /клиент|client/i.test(m.label)).value } : undefined };
  return head(ctx, { title: c.seo_title || `${c.title} — ${t.case_title} · ${ctx.site.name}`, description: c.seo_description || c.card_desc,
    og_image: c.og_image || c.hero_image || c.cover_image, path: `${c.slug}.html`, type: 'article', ld, models: needsModels(c.blocks) })
  + nav(ctx, 'work', false, `${c.slug}.html`, c.tone) + `
<main>
  <section class="case-hero" aria-label="${esc(c.title)}">
    <img src="${asset(c.hero_image || c.cover_image)}" alt="${esc(c.hero_alt || c.title)}"${c.hero_focus ? ` style="object-position:${esc(c.hero_focus)}"` : ''}>
    ${c.age ? `<span class="age-mark mono" title="${t.adults_only}">${esc(c.age)}</span>` : ''}
  </section>

  <section class="case-top grid">
    <div class="case-meta mono">
      <a href="index.html#work" class="back">${t.all_work}</a>
      <dl>
        ${(c.meta || []).map(m => `<div><dt>${esc(up(m.label))}:</dt><dd>${esc(m.value)}</dd></div>`).join('\n        ')}
      </dl>
    </div>
  </section>

  <section class="case-head grid">
    <h1 class="rv">${typo(ctx, c.h1 || c.title)}</h1>
    <div class="lead rv">
      ${paras(c.lead).map(p => `<p>${typo(ctx, p)}</p>`).join('\n      ')}
    </div>
    ${(c.facts || []).length ? `<div class="facts rv">${c.facts.map(f => `<span>${esc(f)}</span>`).join('')}</div>` : ''}
  </section>
${(c.blocks || []).map(b => block(ctx, b)).join('\n')}
${(c.credits || []).length || (c.client_credits || []).length ? `
  <section class="credits grid">
    <span class="label">${t.credits}</span>
    <div class="credits__cols${(c.client_credits || []).length ? ' has-client' : ''}">
      ${(c.credits || []).length ? `<div class="credits__col">
        <p class="credits__h mono">${t.team}</p>
        <ul class="rv">
          ${c.credits.map(k => `<li><span>${k.url ? `<a href="${esc(k.url)}" target="_blank" rel="noopener">${esc(k.name)} ↗</a>` : esc(k.name)}</span><span>${esc(k.role)}</span></li>`).join('\n          ')}
        </ul>
      </div>` : ''}
      ${(c.client_credits || []).length ? `<div class="credits__col credits__col--client">
        <p class="credits__h mono">${t.client_side}</p>
        <ul class="rv">
          ${c.client_credits.map(k => `<li><span>${esc(k.name)}</span><span>${esc(k.role)}</span></li>`).join('\n          ')}
        </ul>
      </div>` : ''}
    </div>
  </section>` : ''}
${next ? `
  <a class="next" href="${next.url || 'index.html#work'}">
    <div class="grid">
      <span class="label">${t.next_case}</span>
      <span class="next__title">${esc(next.title)} →</span>
      <span class="next__img"><img src="${asset(next.cover_image)}" alt="${esc(next.cover_alt || next.title)}" loading="lazy"></span>
    </div>
  </a>` : ''}
</main>
` + foot(ctx);
}

/* ===================== страница эксперимента ===================== */
export function labPage(ctx, l) {
  const { asset, lab, t } = ctx;
  const others = lab.filter(x => x !== l).slice(0, 4);
  const video = l.video
    ? `<div class="labp__media${l.video_full ? ' watch' : ''}"${l.video_full ? ` data-watch data-label="${t.watch}" data-video="${asset(l.video_full)}" data-poster="${asset(l.cover_image)}" tabindex="0" role="button"` : ''}>${mediaEl(ctx, l.video, l.cover_image, l.title)}</div>`
    : l.cover_image ? `<img src="${asset(l.cover_image)}" alt="${esc(l.title)}">`
    : `<div class="ph ph--${l.placeholder || 'sand'}"><span class="ph__note mono">${ctx.t.ph_video}</span></div>`;
  const tones = ['sand', 'stone', 'sage', 'mist', 'clay'];
  const ratios = ['4/3', '1/1', '3/4', '4/3'];
  return head(ctx, { title: `${l.title} — ${t.lab_title} · ${ctx.site.name}`, description: l.seo_description || l.description?.split('\n')[0],
    og_image: l.og_image || ctx.site.og_image, path: `lab-${l.slug}.html`, robots: l.noindex === false ? '' : (l.cover_image || l.video ? '' : 'noindex, follow'),
    bodyClass: 'is-lab', models: needsModels(l.blocks) })
  + nav(ctx, 'lab', false, `lab-${l.slug}.html`) + `
<main class="labp">
  <section class="labp__top grid">
    <div class="labp__text">
      <a href="index.html#lab" class="back mono">${t.back_lab}</a>
      <p class="labp__no mono">${t.experiment} ${esc(l.slug)}</p>
      <h1 class="labp__title">${typo(ctx, l.title)}</h1>
      ${(l.meta || []).length ? `<dl class="labp__meta mono">
        ${l.meta.map(m => `<div><dt>${esc(up(m.label))}</dt><dd>${esc(m.value)}</dd></div>`).join('\n        ')}
      </dl>` : ''}
      <div class="labp__desc">
        ${paras(l.description).map(p => `<p>${typo(ctx, p)}</p>`).join('\n        ')}
      </div>
    </div>
    <div class="labp__video rv"${l.video_ratio && l.video_ratio !== '9/16' ? ` style="--r:${esc(l.video_ratio)}"` : ''}>
      ${video}
      ${l.link ? `<a class="labp__insta mono" href="${esc(l.link)}" target="_blank" rel="noopener">${esc(up(l.link_label || t.open))}</a>` : ''}
      ${l.instagram ? `<a class="labp__insta mono" href="${esc(l.instagram)}" target="_blank" rel="noopener">${t.watch_instagram}</a>` : ''}
    </div>
  </section>
${(l.steps || []).length ? `
  <section class="log grid">
    <div class="log__head"><span class="label">${t.how_made}</span></div>
    ${l.steps.map((s, i) => `<figure class="log__item log__item--${i % 2 ? 'r' : 'l'} rv">
      ${s.image ? `<div class="log__media">${mediaEl(ctx, s.image, s.poster, s.title)}</div>` : `<div class="ph ph--${tones[i % 5]}" style="aspect-ratio:${ratios[i % 4]}"><span class="ph__note mono">${ctx.t.ph_photo}</span></div>`}
      <figcaption><span class="log__n mono">${String(i + 1).padStart(2, '0')}</span><span class="log__t">${esc(s.title)}</span><span class="log__d">${typo(ctx, s.text)}</span></figcaption>
    </figure>`).join('\n    ')}
  </section>` : ''}
${(l.blocks || []).map(b => block(ctx, b)).join('\n')}
${others.length ? `
  <section class="labp__more grid">
    <div class="lab__head"><span class="label">${t.more_lab}</span><a class="mono muted" href="index.html#lab">${t.all_lab}</a></div>
    <div class="lab__row">${others.map((o, i) => labCard(ctx, o, i, false)).join('')}
    </div>
  </section>` : ''}
</main>
` + foot(ctx);
}

/* ===================== 404, sitemap, llms.txt ===================== */
export function notFound(ctx) {
  const { t, root } = ctx;
  return head(ctx, { title: `${t.nf_title} — ${ctx.site.name}`, robots: 'noindex' })
  // GitHub Pages отдаёт корневой 404.html на любой адрес: для /ru/… показываем русскую страницу
  + (ctx.lang === 'en' ? `<script>if(location.pathname.indexOf('/ru/')===0&&location.pathname!=='/ru/404.html')location.replace('/ru/404.html')</script>` : '')
  + nav(ctx, '') + `
<main class="nf grid">
  <p class="label">404</p>
  <h1 class="nf__title">${t.nf_1}<br><span class="muted">${t.nf_2}</span></h1>
  <p class="nf__links"><a href="${root}index.html">${t.nf_home}</a> <a href="${root}index.html#work">${t.nf_work}</a></p>
</main>
` + foot(ctx);
}

// страницы языка, которые должны попасть в поиск
export const pages = ctx => ['', ...ctx.cases.filter(c => c.has_page).map(c => `${c.slug}.html`),
  ...ctx.lab.filter(l => l.has_page && (l.cover_image || l.video)).map(l => `lab-${l.slug}.html`)];

export function sitemap(ctxs) {
  const d = new Date().toISOString().slice(0, 10);
  const url = (ctx, p) => {
    const pair = ctx.pair(p);
    return `  <url><loc>${ctx.home}${p}</loc><lastmod>${d}</lastmod>${pair ? `
    <xhtml:link rel="alternate" hreflang="en" href="${pair.en}"/>
    <xhtml:link rel="alternate" hreflang="ru" href="${pair.ru}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${pair.en}"/>
  ` : ''}</url>`;
  };
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${ctxs.flatMap(ctx => pages(ctx).map(p => url(ctx, p))).join('\n')}
</urlset>
`;
}

function personLD(ctx) {
  const { site, B, t } = ctx;
  return { '@type': 'Person', '@id': `${B}/#person`, name: site.name, alternateName: t.alternate_name || undefined, jobTitle: site.role,
    description: `${site.intro} ${site.intro_muted || ''}`.trim(), url: ctx.home, image: `${B}/${String(site.avatar).replace(/^\/+/, '')}`,
    email: `mailto:${site.email}`, telephone: tel(site.phone),
    address: { '@type': 'PostalAddress', addressLocality: String(site.city || '').split(',')[0], addressCountry: t.country },
    knowsAbout: t.knows,
    sameAs: [`https://www.instagram.com/${site.instagram}/`, `https://t.me/${site.telegram}`, site.linkedin].filter(Boolean) };
}

export function llms(ctx) {
  const { site, cases, lab, t } = ctx;
  const plain = s => String(s || '').replace(/\s+/g, ' ').trim();
  return `# ${site.name}${t.alternate_name ? ` (${t.alternate_name})` : ''}

> ${plain(site.intro)} ${plain(site.intro_muted)}

${site.about_llm ? plain(site.about_llm) + ' ' : ''}${paras(site.about).map(plain).join(' ')}

${t.clients}: ${[...(site.clients || []), ...(site.clients_desktop_only || [])].join(', ')}.

## ${t.work}

${cases.map(c => `- ${c.has_page ? `[${c.title}](${ctx.home}${c.slug}.html)` : c.title}: ${plain(c.has_page ? (c.seo_description || c.card_desc) : c.card_desc)}`).join('\n')}
${lab.some(l => l.has_page && (l.cover_image || l.video)) ? `
## ${t.lab}

${plain(site.lab_intro)}

${lab.filter(l => l.has_page && (l.cover_image || l.video)).map(l => `- [${l.title}](${ctx.home}lab-${l.slug}.html): ${plain(paras(l.description)[0])}`).join('\n')}
` : ''}
## ${t.contact}

- ${t.site}: ${ctx.home}
- ${t.other_version}: ${ctx.other.home}
${contacts(ctx, t.footer_contacts).map(c => `- ${c.label}: ${/^https/.test(c.href) ? c.href : c.text}`).join('\n')}
- ${t.city}: ${site.city}
`;
}
