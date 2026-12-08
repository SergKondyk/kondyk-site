// Сборка сайта: content/*.yml → _site/*.html
// Запуск: npm run build   (локально: npm run dev — сборка + сервер на :8080)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import yaml from 'js-yaml';
import * as T from './templates.mjs';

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
// "/assets/x.jpg" → "assets/x.jpg?v=1a2b3c4d" (версия по содержимому — браузер не держит старый файл)
export function asset(p) {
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
  return v ? `${rel}?v=${v}` : rel;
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
const site = read('content/site.yml');
const byOrder = (a, b) => (a.order ?? 999) - (b.order ?? 999);
const cases = list('content/cases').filter(c => c.published !== false).sort(byOrder)
  .map(c => ({ ...c, slug: c.slug || c.file.replace(/\.ya?ml$/, '') }));
const lab = list('content/lab').filter(c => c.published !== false).sort(byOrder)
  .map(c => ({ ...c, slug: c.slug || c.file.replace(/\.ya?ml$/, '') }));
for (const c of cases) { c.url = c.has_page ? `${c.slug}.html` : ''; c.lq = await lqip(c.cover_image); }
for (const l of lab) { l.url = l.has_page ? `lab-${l.slug}.html` : ''; }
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
for (const item of [...cases, ...lab]) for (const b of item.blocks || []) {
  if (b.type !== 'mosaic') continue;
  for (const it of b.items || []) { const d = await dims(it.poster || it.file); if (d) { it.w = d.w; it.h = d.h; } }
}

const ctx = { site, cases, lab, asset, B: (site.domain || '').replace(/\/$/, '') };

/* ---------- вывод ---------- */
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const write = (f, s) => { fs.writeFileSync(path.join(OUT, f), s); console.log('  ✓', f); };

write('index.html', T.home(ctx));
cases.forEach((c, i) => {
  if (!c.has_page) return;
  const next = cases.length > 1 ? cases[(i + 1) % cases.length] : null;   // следующий по порядку
  write(`${c.slug}.html`, T.casePage(ctx, c, next));
});
lab.filter(l => l.has_page).forEach(l => write(`lab-${l.slug}.html`, T.labPage(ctx, l)));
write('404.html', T.notFound(ctx));

// переадресация со старых адресов Cargo: /старый-адрес → старый-адрес.html с мгновенным переходом
const redirectsFile = path.join(ROOT, 'content', 'redirects.yml');
if (fs.existsSync(redirectsFile)) {
  for (const r of yaml.load(fs.readFileSync(redirectsFile, 'utf8')) || []) {
    if (!r?.from || !r?.to) continue;
    const from = String(r.from).replace(/^\/+|\/+$/g, '');
    if (fs.existsSync(path.join(OUT, `${from}.html`))) continue;   // не затираем настоящие страницы
    const to = String(r.to);
    write(`${from}.html`, `<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>Переезд…</title>
<link rel="canonical" href="${ctx.B}/${to.replace(/#.*$/, '').replace(/^index\.html$/, '')}"><meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0; url=${to}"><script>location.replace(${JSON.stringify(to)})</script></head>
<body><a href="${to}">Страница переехала →</a></body></html>\n`);
  }
}
write('sitemap.xml', T.sitemap(ctx));
write('llms.txt', T.llms(ctx));
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${ctx.B}/sitemap.xml\n`);

// статичные файлы
fs.cpSync(path.join(ROOT, 'assets'), path.join(OUT, 'assets'), { recursive: true });
// файлы подтверждения прав (Яндекс Вебмастер, Google) лежат в корне репозитория
const verifyFiles = fs.readdirSync(ROOT).filter(f => /^(yandex_|google)[\w-]*\.html$/.test(f));
for (const f of ['favicon.ico', 'CNAME', '.nojekyll', ...verifyFiles]) {
  if (fs.existsSync(path.join(ROOT, f))) fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));
}
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
console.log(`Готово: ${cases.length} кейсов, ${lab.length} в лаборатории`);
