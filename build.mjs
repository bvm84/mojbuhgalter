import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { minify as minifyHtml } from 'html-minifier-terser';
import { minify as minifyJs } from 'terser';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, 'public');

const HTML_OPTIONS = {
  collapseWhitespace: true,
  removeComments: true,
  removeRedundantAttributes: true,
  collapseBooleanAttributes: true,
  minifyCSS: true,
  minifyJS: true,
  useShortDoctype: true,
};

async function buildHtml(srcRel, destRel, rewrites = {}) {
  const src = fs.readFileSync(path.join(ROOT, srcRel), 'utf8');
  let out = await minifyHtml(src, HTML_OPTIONS);
  for (const [from, to] of Object.entries(rewrites)) {
    out = out.split(from).join(to);
  }
  fs.writeFileSync(path.join(PUBLIC, destRel), out, 'utf8');
  console.log(`  ✓ ${srcRel} -> public/${destRel}`);
}

async function buildJs(srcRel, destRel) {
  const src = fs.readFileSync(path.join(ROOT, srcRel), 'utf8');
  const out = await minifyJs(src, { compress: true, mangle: true, format: { comments: false } });
  fs.writeFileSync(path.join(PUBLIC, destRel), out.code, 'utf8');
  console.log(`  ✓ ${srcRel} -> public/${destRel}`);
  return out.code;
}

// js и картинки отдаются с кэшем на год (headers в firebase.json),
// поэтому в HTML к ним дописывается ?v=<хеш содержимого>
function contentHash(data) {
  return createHash('sha256').update(data).digest('hex').slice(0, 10);
}

async function main() {
  // Очищаем и пересоздаём public/
  fs.rmSync(PUBLIC, { recursive: true, force: true });
  fs.mkdirSync(PUBLIC, { recursive: true });

  console.log('Сборка сайта:');

  // Версии кэшируемых файлов по хешу содержимого
  const versions = {};

  // JS
  fs.mkdirSync(path.join(PUBLIC, 'js'), { recursive: true });
  versions['js/feedback.min.js'] = contentHash(await buildJs('js/feedback.js', 'js/feedback.min.js'));

  // Изображения (только оптимизированные .webp, которые реально используются)
  fs.mkdirSync(path.join(PUBLIC, 'img'), { recursive: true });
  for (const f of fs.readdirSync(path.join(ROOT, 'img'))) {
    if (f.toLowerCase().endsWith('.webp')) {
      const data = fs.readFileSync(path.join(ROOT, 'img', f));
      fs.writeFileSync(path.join(PUBLIC, 'img', f), data);
      versions[`img/${f}`] = contentHash(data);
    }
  }
  console.log('  ✓ img/*.webp -> public/img/');

  // Статика
  for (const f of ['favicon.png', 'robots.txt', 'sitemap.xml']) {
    fs.copyFileSync(path.join(ROOT, f), path.join(PUBLIC, f));
    console.log(`  ✓ ${f} -> public/${f}`);
  }
  versions['favicon.png'] = contentHash(fs.readFileSync(path.join(ROOT, 'favicon.png')));

  // HTML собираем последним: в index.html заменяем ссылку на feedback.js
  // минифицированной и дописываем ?v=<хеш> к кэшируемым файлам
  const versioned = (file) => `${file}?v=${versions[file]}`;
  const rewrites = { 'js/feedback.js': versioned('js/feedback.min.js') };
  for (const file of Object.keys(versions)) {
    if (file !== 'js/feedback.min.js') rewrites[file] = versioned(file);
  }
  await buildHtml('index.html', 'index.html', rewrites);
  await buildHtml('policy.html', 'policy.html');
  await buildHtml('404.html', '404.html');
  await buildHtml('offer.html', 'offer.html');

  console.log('Готово: public/ собран.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
