# Выкатка (деплой)

## Способ выкатки

Выкатка **автоматическая** — через GitHub Actions, вручную деплоить не нужно.

1. Коммит пушится в ветку `main`.
2. Запускается workflow **«Deploy to Firebase Hosting on merge»**:
   - `actions/checkout@v5`
   - `actions/setup-node@v5` (Node 22)
   - `npm ci`
   - `npm run build` → собирает `public/`
   - `FirebaseExtended/action-hosting-deploy@v0.11.0` → деплой на канал `live`
3. На pull request запускается **«Deploy to Firebase Hosting on PR»** → preview-канал (ссылка на превью появляется в PR).

## Локальная сборка (для проверки перед push)

```bash
npm install    # один раз
npm run build  # → public/
```

## Что делает сборка (`build.mjs`)

- минифицирует `index.html`, `policy.html` и `404.html`;
- минифицирует `js/feedback.js` → `public/js/feedback.min.js`;
- в `public/index.html` заменяет ссылку `js/feedback.js` → `js/feedback.min.js?v=<хеш>`;
- копирует `img/*.webp`, `favicon.png`, `robots.txt`, `sitemap.xml`;
- дописывает `?v=<хеш содержимого>` к ссылкам на кэшируемые файлы (иначе годовой кэш из `firebase.json` маскирует их обновление).

## Особенности

- **Сайт чисто статический.** Node используется только на этапе сборки (локально или в CI), в рантайме на хостинге его нет.
- **`public/` не хранится в git** — это артефакт сборки (прописан в `.gitignore`).
- **Источник правды — файлы в корне** репозитория (`index.html`, `js/feedback.js`, `policy.html`, `img/`, …). Локально `index.html` можно открывать напрямую — он ссылается на исходный `js/feedback.js`.
- **Картинки:** в публикацию попадают `.webp` из `img/` (логотип и фото); векторный исходник логотипа — `src/mb_logo.svg`.
- **Форма обратной связи** отправляет данные на внешний API `https://outdoor-event.ru` (отдельный проект владельца). Это осознанное решение, а не ошибка — «чинить» не нужно.
- **Firebase:** проект `mojbuhgalter-3ea88`; service account хранится в GitHub-секрете `FIREBASE_SERVICE_ACCOUNT_MOJBUHGALTER_3EA88`.

## Если push отклонён (scope `workflow`)

GitHub запрещает пушить изменения в `.github/workflows/` токеном без права `workflow`. Ошибка выглядит так:

```
! [remote rejected] main -> main (refusing to allow an OAuth App to create or update workflow ... without `workflow` scope)
```

Исправление (потребуется подтвердить в браузере):

```powershell
gh auth refresh -h github.com -s workflow
```

## Пути к инструментам (Windows)

В некоторых оболочках (в т.ч. pwsh-сессиях) `git` и `gh` не попадают в `PATH`:

- `git` → `C:\Program Files\Git\cmd\git.exe`
- `gh`  → `C:\Program Files\GitHub CLI\gh.exe`

Node: локально v22, в CI — Node 22 (`actions/setup-node`).

## Ручной деплой (запасной вариант)

Если понадобится деплоить без CI:

```bash
npm install -g firebase-tools   # если firebase-tools ещё не установлен
firebase login
npm run build
firebase deploy --only hosting
```
