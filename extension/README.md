# Dayflow Focus Blocker

Кроссбраузерное расширение-компаньон (Chrome/Chromium 121+ и Firefox 121+) для Dayflow. Собственного интерфейса, авторизации и настроек у расширения нет: список доменов и таймер полностью управляются сайтом Dayflow. Блокировка действует во время активной сессии Pomodoro, включая перерывы.

## Скачать

Готовый архив собирается командой `npm run extension:zip` (запускается автоматически перед `dev`/`build`) и лежит в `frontend/public/dayflow-focus-blocker.zip`. Скрипт сборки находится в `extension/scripts/zip-extension.mjs`. Архив можно скачать кнопкой «Скачать ZIP» в Settings → «Блокировка отвлекающих сайтов» или на экране Focus.

## Установка

Chrome / Chromium / Edge:

1. Откройте `chrome://extensions` и включите «Режим разработчика».
2. Нажмите «Загрузить распакованное» и выберите папку `extension`.
3. Перезагрузите вкладку Dayflow.

Firefox (временная установка):

1. Откройте `about:debugging#/runtime/this-firefox`.
2. Нажмите «Load Temporary Add-on…» и выберите скачанный ZIP (или распакуйте его и выберите `manifest.json`).
3. Перезагрузите вкладку Dayflow. Временное расширение работает до перезапуска Firefox.

Firefox (постоянная установка, unlisted):

1. Соберите архив: `cd frontend && npm run extension:zip`. Внутри `manifest.json` уже есть `browser_specific_settings.gecko.id` (`dayflow-blocker@local.dayflow`), а сам манифест лежит в корне ZIP.
2. Откройте [addons.mozilla.org/developers](https://addons.mozilla.org/developers/) → **Submit a New Add-on** → **On your own** (unlisted).
3. Загрузите `frontend/public/dayflow-focus-blocker.zip` и дождитесь автоматической проверки и подписи — обычно это занимает несколько минут.
4. Скачайте подписанный `.xpi` со страницы версии в AMO.
5. Установите его в Firefox: `about:addons` → шестерёнка → **Install Add-on From File…** → выберите `.xpi`. Либо просто откройте `.xpi` в Firefox.
6. Для обновления поднимите `version` в `extension/manifest.json`, снова соберите ZIP и загрузите новую версию в AMO. `gecko.id` менять нельзя — иначе Firefox будет считать это другим расширением.

Альтернатива для автоматизации — `web-ext sign --api-key … --api-secret …` с AMO API credentials. В обычном Firefox неподписанное расширение на постоянной основе установить нельзя; временная установка через `about:debugging` работает до перезапуска браузера.

## Как это работает

```
Dayflow (сайт)
  window.postMessage(PING / START_FOCUS / STOP_FOCUS)
    ⇅
content-script.js (изолированный мир, домены localhost/127.0.0.1)
    ⇅ runtime.sendMessage
background.js
  declarativeNetRequest → редирект на blocked.html
  alarms → снятие блокировки в endTime
```

- Сайт присылает `PING` для проверки установки и `START_FOCUS` с `endTime`, списком доменов и адресом приложения. Для перерывов сайт присылает тот же `START_FOCUS` с новым `endTime`, поэтому блокировка не снимается между фазами.
- Background нормализует домены (`https://www.YouTube.com/watch` → `youtube.com`), обновляет динамические правила `declarativeNetRequest` и ставит `alarm` на конец сессии.
- При старте блокировки расширение также проверяет уже открытые вкладки через `tabs.query` и переводит совпавшие домены на `blocked.html`; правило `declarativeNetRequest` само по себе срабатывает только при новой навигации.
- После `endTime` правила снимаются даже если вкладка Dayflow закрыта или браузер перезапускался.
- При паузе, сбросе или завершении фокуса сайт присылает `STOP_FOCUS`.
- `blocked.html` показывает домен, обратный отсчёт и кнопку возврата в Dayflow.
- Выбранная в Dayflow тема передаётся расширению через `SET_THEME`/`START_FOCUS`, сохраняется в `storage.local` и применяется на странице блокировки, включая Nord, Catppuccin и Everforest Pro.

## Ограничения и настройка под свой домен

- `content_scripts.matches` содержит только `localhost` и `127.0.0.1` (любые порты). Для серверного развёртывания добавьте домен сайта в `extension/manifest.json`.
- Блокируются переходы в основной вкладке (`main_frame`); подзапросы и фоновые запросы не блокируются.
- Блокировка действует, пока расширение включено и Dayflow передал активную сессию. Отключение расширения снимает правила.
- Расширению нужен доступ к произвольным сайтам (`<all_urls>`) и разрешение `tabs`, иначе браузер не позволит перенаправлять переходы и проверять уже открытые вкладки.
