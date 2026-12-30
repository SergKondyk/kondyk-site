// Сборка сайта на двух языках:
//   content/en/*.yml → _site/*.html      (английская версия, корень)
//   content/*.yml    → _site/ru/*.html   (русская версия)
// Запуск: npm run build   (локально: npm run dev — сборка + сервер на :8080)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import yaml from 'js-yaml';
import * as T from './templates.mjs';
import { dict } from './i18n.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, '_site');
const read = p => yaml.load(fs.readFileSync(path.join(ROOT, p), 'utf8')) || {};
const list = dir => fs.existsSync(path.join(ROOT, dir))
  ? fs.readdirSync(path.join(ROOT, dir)).filter(f => /\.ya?ml$/.test(f)).map(f => ({ file: f, ...read(path.join(dir, f)) }))
  : [];

let sharp = null;
try { sharp = (await import('sharp')).default; } catch { console.warn('sharp не установлен — без размытых превью'); }

/* ---------- помощники для путей к файлам ---------- */
const hashCache = new Map();
// "/assets/x.jpg" → "<up>assets/x.jpg?v=1a2b3c4d" (версия по содержимому — браузер не держит старый файл)
// up — путь от страницы до корня сайта: '' для английской версии, '../' для /ru/
function asset(up, p) {
  if (!p) return '';
  if (/^(https?:|data:|mailto:|tel:)/.test(p)) return p;
  const rel = p.replace(/^\/+/, '');
  const abs = path.join(ROOT, rel);
  if (!hashCache.has(rel)) {
    let v = '';
    try { v = crypto.createHash('md5').update(fs.readFileSync(abs)).digest('hex').slice(0, 8); }
    catch { console.warn('  ! нет файла:', rel); }
    hashCache.set(rel, v);
  }
  const v = hashCache.get(rel);
  return up + (v ? `${rel}?v=${v}` : rel);
}
const lqCache = new Map();
async function lqip(p) {
  if (!sharp || !p || /\.(mp4|webm|mov|glb)$/i.test(p)) return '';
  const rel = p.replace(/^\/+/, '');
  if (lqCache.has(rel)) return lqCache.get(rel);
  let out = '';
  try {
    const buf = await sharp(path.join(ROOT, rel)).resize(24).jpeg({ quality: 60 }).toBuffer();
    out = `data:image/jpeg;base64,${buf.toString('base64')}`;
  } catch {}
  lqCache.set(rel, out);
  return out;
}

/* ---------- данные ---------- */
const byOrder = (a, b) => (a.order ?? 999) - (b.order ?? 999);
const load = dir => list(dir).filter(c => c.published !== false).sort(byOrder)
  .map(c => ({ ...c, slug: String(c.slug || c.file.replace(/\.ya?ml$/, '')) }));

const siteRu = read('content/site.yml');
const siteEn = read('content/en/site.yml');
// Общее для двух языков берём из русских настроек, если в английских поле пустое: картинки, видео, счётчики, контакты
const SHARED = ['domain', 'yandex_metrika', 'google_analytics', 'avatar', 'avatar_video', 'about_image', 'about_video', 'email', 'phone', 'telegram', 'instagram'];
for (const k of SHARED) siteEn[k] ||= siteRu[k];
const { label: _ruLabel, ...heroMedia } = siteRu.hero || {};
siteEn.hero = { ...heroMedia, ...Object.fromEntries(Object.entries(siteEn.hero || {}).filter(([, v]) => v)) };

const B = (siteRu.domain || '').replace(/\/$/, '');
const makeCtx = (lang, site, dir, home, up, toOther) => ({
  lang, t: dict[lang], site, B, home,
  root: '', up, toOther,                       // пути со страниц: к своей главной, к assets, к другому языку
  asset: p => asset(up, p),
  cases: load(`${dir}/cases`), lab: load(`${dir}/lab`)
});
const en = makeCtx('en', siteEn, 'content/en', `${B}/`, '', 'ru/');
const ru = makeCtx('ru', siteRu, 'content', `${B}/ru/`, '../', '../');
en.other = ru; ru.other = en;

for (const ctx of [en, ru]) {
  for (const c of ctx.cases) { c.url = c.has_page ? `${c.slug}.html` : ''; c.lq = await lqip(c.cover_image); }
  for (const l of ctx.lab) l.url = l.has_page ? `lab-${l.slug}.html` : '';
  ctx.files = new Set(['', ...[...ctx.cases, ...ctx.lab].map(x => x.url).filter(Boolean)]);
}
// есть ли страница на обоих языках (одинаковый slug) — для hreflang и кнопки EN / RU
const pair = p => en.files.has(p) && ru.files.has(p) ? { en: en.home + p, ru: ru.home + p } : null;
en.pair = ru.pair = pair;

// тон верхней полосы первого кадра (под именем и меню): светлый — тёмный текст, тёмный — белый
async function topTone(p, focus, aspect) {
  if (!sharp || !p) return 'dark';
  try {
    const img = sharp(path.join(ROOT, p.replace(/^\/+/, '')));
    const { width: w, height: h } = await img.metadata();
    const [fx, fy] = String(focus || '50% 50%').split(/\s+/).map(v => (parseFloat(v) || 0) / 100);
    const cw = Math.min(w, h * aspect), ch = Math.min(h, w / aspect);            // как object-fit: cover
    const box = { left: Math.round((w - cw) * fx), top: Math.round((h - ch) * fy), width: Math.floor(cw), height: Math.max(1, Math.floor(ch * 0.2)) };
    const { data } = await img.extract(box).resize(48, 6, { fit: 'fill' }).toColourspace('srgb').removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const lin = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    let sum = 0;
    for (let i = 0; i < data.length; i += 3) sum += 0.2126 * lin(data[i]) + 0.7152 * lin(data[i + 1]) + 0.0722 * lin(data[i + 2]);
    return sum / (data.length / 3) > 0.4 ? 'light' : 'dark';
  } catch { return 'dark'; }
}
for (const ctx of [en, ru]) {
  const h = ctx.site.hero || {};
  ctx.tone = { d: await topTone(h.image, '', 2560 / 600), m: await topTone(h.mobile_image || h.image, '', 4 / 5) };
  for (const c of ctx.cases) {
    const img = c.hero_image || c.cover_image;
    c.tone = { d: await topTone(img, c.hero_focus, 2560 / 600), m: await topTone(img, c.hero_focus, 1) };
  }
}

// плитка: размеры кадров, чтобы решить, какая плитка широкая, а какая высокая
async function dims(p) {
  if (!p) return null;
  const rel = p.replace(/^\/+/, '');
  try {
    if (/\.(mp4|webm|mov)$/i.test(rel)) return null;
    if (sharp) { const m = await sharp(path.join(ROOT, rel)).metadata(); return { w: m.width, h: m.height }; }
  } catch {}
  return null;
}
for (const item of [en, ru].flatMap(x => [...x.cases, ...x.lab])) for (const b of item.blocks || []) {
  if (b.type !== 'mosaic') continue;
  for (const it of b.items || []) { const d = await dims(it.poster || it.file); if (d) { it.w = d.w; it.h = d.h; } }
}

/* ---------- вывод ---------- */
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'ru'), { recursive: true });
const write = (f, s) => { fs.writeFileSync(path.join(OUT, f), s); console.log('  ✓', f); };

for (const ctx of [en, ru]) {
  const dir = ctx.lang === 'ru' ? 'ru/' : '';
  const { cases, lab } = ctx;
  write(`${dir}index.html`, T.home(ctx));
  cases.forEach((c, i) => {
    if (!c.has_page) return;
    const next = cases.length > 1 ? cases[(i + 1) % cases.length] : null;   // следующий по порядку
    write(`${dir}${c.slug}.html`, T.casePage(ctx, c, next));
  });
  lab.filter(l => l.has_page).forEach(l => write(`${dir}lab-${l.slug}.html`, T.labPage(ctx, l)));
  // 404 открывается по любому адресу, поэтому пути в ней — от корня домена
  write(`${dir}404.html`, T.notFound({ ...ctx, root: `/${dir}`, up: '/', toOther: `/${ctx.lang === 'ru' ? '' : 'ru/'}`, asset: p => asset('/', p) }));
}

const redirect = (from, to) => write(`${from}.html`, `<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>Переезд…</title>
<link rel="canonical" href="${B}/${to.replace(/#.*$/, '').replace(/(^|\/)index\.html$/, '$1')}"><meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0; url=${to}"><script>location.replace(${JSON.stringify(to)})</script></head>
<body><a href="${to}">Страница переехала →</a></body></html>\n`);

// русские страницы раньше жили в корне: у кого нет английской пары — переадресуем в /ru/
for (const f of ru.files) if (f && !en.files.has(f)) redirect(f.replace(/\.html$/, ''), `ru/${f}`);

// переадресация со старых адресов Cargo: /старый-адрес → старый-адрес.html с мгновенным переходом
const redirectsFile = path.join(ROOT, 'content', 'redirects.yml');
if (fs.existsSync(redirectsFile)) {
  for (const r of yaml.load(fs.readFileSync(redirectsFile, 'utf8')) || []) {
    if (!r?.from || !r?.to) continue;
    const from = String(r.from).replace(/^\/+|\/+$/g, '');
    if (fs.existsSync(path.join(OUT, `${from}.html`))) continue;   // не затираем настоящие страницы
    redirect(from, String(r.to));
  }
}
write('sitemap.xml', T.sitemap([en, ru]));
write('llms.txt', T.llms(en));
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${B}/sitemap.xml\n`);

// статичные файлы
fs.cpSync(path.join(ROOT, 'assets'), path.join(OUT, 'assets'), { recursive: true });
// файлы подтверждения прав (Яндекс Вебмастер, Google) лежат в корне репозитория
const verifyFiles = fs.readdirSync(ROOT).filter(f => /^(yandex_|google)[\w-]*\.html$/.test(f));
for (const f of ['favicon.ico', 'CNAME', '.nojekyll', ...verifyFiles]) {
  if (fs.existsSync(path.join(ROOT, f))) fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));
}
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
for (const x of [en, ru]) console.log(`Готово ${x.lang.toUpperCase()}: ${x.cases.length} кейсов, ${x.lab.length} в лаборатории`);
