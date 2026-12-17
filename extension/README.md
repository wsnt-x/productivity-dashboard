<div align="center">
  <h1>Dayflow Focus Blocker</h1>
  <p><strong>Расширение-компаньон Dayflow для Chrome и Firefox: блокирует отвлекающие сайты, пока идёт фокус.</strong></p>

  <p>
    <img alt="Manifest V3" src="https://img.shields.io/badge/Manifest-V3-18181B?style=flat-square" />
    <img alt="Chrome 121+" src="https://img.shields.io/badge/Chrome-121%2B-18181B?style=flat-square&logo=googlechrome&logoColor=white" />
    <img alt="Firefox 121+" src="https://img.shields.io/badge/Firefox-121%2B-18181B?style=flat-square&logo=firefox&logoColor=white" />
    <img alt="Version 0.3.5" src="https://img.shields.io/badge/version-0.3.5-18181B?style=flat-square" />
    <img alt="Always dark" src="https://img.shields.io/badge/theme-always_dark-18181B?style=flat-square" />
  </p>
</div>

---

<p align="center">
  <img src="../docs/screenshots/extension-blocked.png" alt="Страница блокировки Dayflow Focus Blocker" width="80%" />
</p>

## Возможности

- Блокирует домены из списка Dayflow на время Pomodoro-сессии, включая перерывы.
- Сразу перенаправляет уже открытые вкладки с отвлекающих сайтов на страницу блокировки.
- Показывает домен и живой обратный отсчёт до конца сессии.
- Снимает правила автоматически по `endTime`, даже если вкладка Dayflow закрыта или браузер перезапускался.
- **Всегда тёмная минималистичная страница блокировки** с иконкой-полумесяцем — не зависит от выбранной темы сайта.
- Не имеет собственных настроек и не обращается к API Dayflow: всё управление идёт с сайта.

## Скачать

Готовый архив собирается из этой папки скриптом `extension/scripts/zip-extension.mjs` при `npm run build` / `npm run dev` и отдаётся сайтом по адресу:

**https://dayflowfocus.vercel.app/dayflow-focus-blocker.zip**

Также кнопка **«Скачать расширение»** всегда доступна на сайте в **Настройки → Блокировка отвлекающих сайтов**.

## Установка

### Chrome / Chromium / Edge

1. Скачайте ZIP и распакуйте его в отдельную папку.
2. Откройте `chrome://extensions` и включите **«Режим разработчика»**.
3. Нажмите **«Загрузить распакованное»** и выберите папку с `manifest.json`.
4. Перезагрузите вкладку Dayflow.

### Firefox — временная установка

1. Откройте `about:debugging#/runtime/this-firefox`.
2. Нажмите **Load Temporary Add-on…** и выберите `manifest.json` из распакованного ZIP.
3. Перезагрузите вкладку Dayflow.

Временное расширение работает до перезапуска Firefox и подходит для проверки.

### Firefox — постоянная установка

1. Скачайте ZIP на сайте.
2. Откройте [addons.mozilla.org/developers](https://addons.mozilla.org/developers/) → **Submit a New Add-on** → **On your own** (unlisted).
3. Загрузите ZIP и дождитесь проверки и подписи.
4. Скачайте подписанный `.xpi` и установите через `about:addons` → шестерёнка → **Install Add-on From File…**.
5. Для обновления поднимите `version` в `manifest.json`, пересоберите ZIP и загрузите новую версию в AMO.

Для автоматизации подписи можно использовать `web-ext sign --api-key … --api-secret …`. В обычном Firefox неподписанное расширение нельзя установить на постоянной основе; временная установка через `about:debugging` работает до перезапуска браузера.

## Как это работает

```mermaid
flowchart LR
  UI["Dayflow SPA"] -->|"window.postMessage"| CS["content-script.js"]
  CS -->|"runtime.sendMessage"| BG["background.js"]
  BG -->|"declarativeNetRequest"| RULES["Redirect rules"]
  BG -->|"tabs.query / tabs.update"| TABS["Уже открытые вкладки"]
  BG -->|"alarms"| CLEAR["Снятие блокировки в endTime"]
  RULES --> PAGE["blocked.html"]
  TABS --> PAGE
```

- Сайт отправляет `PING` для проверки установки, `START_FOCUS` с `endTime`, списком доменов и адресом приложения, а также `STOP_FOCUS` при паузе, сбросе или завершении фокуса.
- `content-script.js` работает только на доменах Dayflow (`localhost`, `127.0.0.1`, `dayflowfocus.vercel.app`) и пересылает сообщения в background.
- `background.js` нормализует домены (`https://www.YouTube.com/watch` → `youtube.com`), обновляет динамические правила `declarativeNetRequest`, переводит уже открытые подходящие вкладки на `blocked.html` и ставит `alarm` на `endTime`.
- В `blocked.js` остаётся логика домена, сессии, таймера и возврата в Dayflow. Тема не читается ни из URL, ни из `storage`: `blocked.css` содержит единственную тёмную палитру в `:root`.
- Кнопка «Вернуться в Dayflow» закрывает вкладку блокировки, переключает фокус на уже открытую вкладку таймера и не создаёт вторую вкладку с Dayflow. Если открытой вкладки нет, Dayflow открывается в текущей вкладке.

### Кроссбраузерность

Один пакет работает в Chrome и Firefox (Manifest V3):

- `background.service_worker` используется в Chrome, `background.scripts` — в Firefox;
- API выбирается через `globalThis.browser ?? globalThis.chrome`;
- в Firefox `sendMessage` идёт через Promise-ветку, в Chrome — через callback и `runtime.lastError`;
- `browser_specific_settings.gecko` задаёт параметры для Firefox.

## Файлы

| Файл | Назначение |
| --- | --- |
| `manifest.json` | Манифест MV3, разрешения, content scripts, настройки Gecko |
| `background.js` | Правила блокировки, сессия, `alarms`, обработка сообщений |
| `content-script.js` | Мост `postMessage` ↔ `runtime.sendMessage` |
| `blocked.html` / `blocked.css` / `blocked.js` | Страница блокировки в единой тёмной теме |
| `icon.svg` | Иконка приложения для вкладки и бренда на странице блокировки |
| `scripts/zip-extension.mjs` | Сборка ZIP без внешних зависимостей |
| `tests/extension.test.mjs` | Тесты background и content-script |

## Проверка

```bash
cd frontend
npm run test:extension
```

Или напрямую:

```bash
node --test extension/tests/extension.test.mjs
```

## Ограничения и свой домен

- `content_scripts.matches` содержит `localhost`, `127.0.0.1` и `dayflowfocus.vercel.app`. Для своего домена добавьте его в `manifest.json` и обновите `DEFAULT_SITE_URL` в `background.js` и `blocked.js`.
- Блокируются переходы в основной вкладке (`main_frame`); подзапросы и фоновые запросы не блокируются.
- Блокировка действует, пока расширение включено и Dayflow передал активную сессию.
- Нужны разрешения `declarativeNetRequest`, `storage`, `alarms`, `tabs` и доступ к сайтам (`<all_urls>`) — без них браузер не позволит перенаправлять вкладки и проверять уже открытые.
