# mojbuhgalter

Mojbuhgalter landing page — статический сайт частного бухгалтера (ИП Копылова М. А., г. Долгопрудный).

## Сборка

Сайт собирается в каталог `public/` (это артефакт сборки, в git он не хранится — прописан в `.gitignore`).

```bash
npm install    # один раз
npm run build  # минификация + сборка в public/
```

Что делает `npm run build` (скрипт `build.mjs`):

- минифицирует `index.html` → `public/index.html` (в т.ч. встроенный CSS/JS; ссылку на `js/feedback.js` заменяет на `js/feedback.min.js?v=<хеш>`);
- минифицирует `policy.html` → `public/policy.html`;
- минифицирует `404.html` → `public/404.html` (Firebase отдаёт её с кодом 404 вместо главной);
- минифицирует `js/feedback.js` → `public/js/feedback.min.js`;
- копирует `img/*.webp`, `favicon.png`, `robots.txt`, `sitemap.xml`;
- дописывает `?v=<хеш содержимого>` к ссылкам на кэшируемые файлы (`js/feedback.min.js`, `img/*.webp`, `favicon.png`): они отдаются с `Cache-Control: max-age=31536000`, и без версии в ссылке браузер не увидит обновление.

Источник правды — файлы в корне (`index.html`, `js/feedback.js`, `policy.html`, `img/`, …). Локально можно открывать `index.html` напрямую — он ссылается на исходный `js/feedback.js`.

## Деплой

На push в `main` GitHub Actions выполняет `npm ci && npm run build` и деплоит `public/` в Firebase Hosting (проект `mojbuhgalter-3ea88`). На pull request деплоится preview-канал.

Подробная памятка по выкатке и её особенностям — в [DEPLOY.md](DEPLOY.md).

## API формы обратной связи

Форма на сайте чисто статическая — данные отправляются на внешний API `https://outdoor-event.ru` (отдельный проект владельца, чтобы не поднимать серверную часть для лендинга). Это осознанное решение, а не ошибка.
