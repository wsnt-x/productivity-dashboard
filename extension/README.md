# Dayflow Focus Blocker

Кроссбраузерное расширение-компаньон (Chrome/Chromium 121+ и Firefox 121+) для Dayflow. Список доменов и настройки по-прежнему управляются сайтом Dayflow, а на чужих вкладках расширение показывает плавающее мини-окно активного Pomodoro-таймера.

## Скачать

Готовый архив собирается командой `npm run extension:zip` (запускается автоматически перед `dev`/`build`) и лежит в `frontend/public/dayflow-focus-blocker.zip`. Его же можно скачать кнопкой «Скачать ZIP» в Settings → «Блокировка отвлекающих сайтов» или на экране Focus.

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

## Плавающий Pomodoro

- `pomodoro-widget.js` внедряется на все сайты, кроме `localhost`/`127.0.0.1`, где уже есть штатный таймер Dayflow.
- Виджет раз в 5 секунд запрашивает `GET http://127.0.0.1:8000/api/pomodoro/state`. Если прямой `fetch` блокируется CORS/CSP или mixed content, запрос повторяется через background service worker.
- Пока таймер неактивен, виджет скрыт. Во время работы показываются фаза, `MM:SS`, кнопка паузы/продолжения и кнопка остановки.
- Кнопки отправляют команду в `POST /api/pomodoro/control`; сайт Dayflow забирает её и применяет к своему авторитетному состоянию таймера.
- Позицию окна можно менять перетаскиванием. Координаты сохраняются в `chrome.storage.local` под ключом `dayflowTimerPosition`.
- Сайт Dayflow отправляет снимок состояния в `PUT /api/pomodoro/state`. Для запущенного интервала используется абсолютный `ends_at`, поэтому виджет корректно считает время даже между опросами. Для паузы сайт присылает heartbeat раз в 10 секунд.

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
  fetch /api/pomodoro/state + /api/pomodoro/control
    ⇅
pomodoro-widget.js (все сайты, кроме localhost/127.0.0.1)
```

- Сайт присылает `PING` для проверки установки и `START_FOCUS` с `endTime`, списком доменов и адресом приложения.
- Background нормализует домены (`https://www.YouTube.com/watch` → `youtube.com`), обновляет динамические правила `declarativeNetRequest` и ставит `alarm` на конец сессии.
- После `endTime` правила снимаются даже если вкладка Dayflow закрыта или браузер перезапускался.
- При паузе, сбросе или завершении фокуса сайт присылает `STOP_FOCUS`.
- `blocked.html` показывает домен, обратный отсчёт и кнопку возврата в Dayflow.
- Выбранная в Dayflow тема передаётся расширению через `SET_THEME`/`START_FOCUS`, сохраняется в `storage.local` и применяется на странице блокировки, включая Nord, Catppuccin и Everforest Pro.

## Ограничения и настройка под свой домен

- `content-script.js` (мост для блокировки) подключается только на `localhost` и `127.0.0.1`; `pomodoro-widget.js` — на `<all_urls>`. Для серверного развёртывания добавьте домен сайта в первую запись `content_scripts.matches` и исключите его в `pomodoro-widget.js`.
- Блокируются переходы в основной вкладке (`main_frame`); подзапросы и фоновые запросы не блокируются.
- Блокировка действует, пока расширение включено и Dayflow передал активную сессию. Отключение расширения снимает правила.
- Расширению нужен доступ к произвольным сайтам (`<all_urls>`), иначе браузер не позволит перенаправлять переходы.
