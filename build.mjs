import fs from 'node:fs';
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
}

async function main() {
  // Очищаем и пересоздаём public/
  fs.rmSync(PUBLIC, { recursive: true, force: true });
  fs.mkdirSync(PUBLIC, { recursive: true });

  console.log('Сборка сайта:');

  // HTML (в index.html ссылку на feedback.js заменяем на минифицированную)
  await buildHtml('index.html', 'index.html', { 'js/feedback.js': 'js/feedback.min.js' });
  await buildHtml('policy.html', 'policy.html');
  await buildHtml('404.html', '404.html');

  // JS
  fs.mkdirSync(path.join(PUBLIC, 'js'), { recursive: true });
  await buildJs('js/feedback.js', 'js/feedback.min.js');

  // Изображения (только оптимизированные .webp, которые реально используются)
  fs.mkdirSync(path.join(PUBLIC, 'img'), { recursive: true });
  for (const f of fs.readdirSync(path.join(ROOT, 'img'))) {
    if (f.toLowerCase().endsWith('.webp')) {
      fs.copyFileSync(path.join(ROOT, 'img', f), path.join(PUBLIC, 'img', f));
    }
  }
  console.log('  ✓ img/*.webp -> public/img/');

  // Статика
  for (const f of ['favicon.png', 'robots.txt', 'sitemap.xml']) {
    fs.copyFileSync(path.join(ROOT, f), path.join(PUBLIC, f));
    console.log(`  ✓ ${f} -> public/${f}`);
  }

  console.log('Готово: public/ собран.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
