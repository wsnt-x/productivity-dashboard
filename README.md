<p align="center">
  <img src="frontend/public/dayflow.svg" width="72" height="72" alt="Dayflow" />
</p>

<h1 align="center">Dayflow</h1>

<p align="center">
  <strong>Задачи, концентрация и цифровая гигиена — в одном локальном приложении.</strong>
</p>

<p align="center">
  Task manager, Pomodoro, Focus Mode и блокировщик отвлекающих сайтов.<br />
  Без аккаунтов, облака и сторонних сервисов: все данные остаются на вашем компьютере.
</p>

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white" />
  <img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-0.165-009688?logo=fastapi&logoColor=white" />
  <img alt="SQLite" src="https://img.shields.io/badge/SQLite-3-003B57?logo=sqlite&logoColor=white" />
  <img alt="License" src="https://img.shields.io/badge/license-MIT-5146E5" />
</p>

---

## Скриншоты

![Focus](docs/screenshots/focus.jpg)

## Зачем это

Dayflow — личный инструмент, который не пытается быть «ещё одним комбайном». Он закрывает короткий цикл:

1. Добавить задачи прямо на главном экране.
2. Собрать из них план фокуса на блок из четырёх сессий по 25 минут.
3. Работать по таймеру, отмечая выполненные задачи, — отвлекающие домены блокируются расширением-компаньоном.
4. Завершить блок и перейти к следующему.

Все задачи создаются внутри приложения и хранятся в базе Dayflow: локально в SQLite или в Postgres при деплое на Vercel. Никаких внешних аккаунтов и сторонних интеграций нет.

## Возможности

| Модуль | Что умеет |
| --- | --- |
| **Pomodoro** | План задач на блок из N сессий, фокус, короткий и длинный перерыв, настройки длительностей, выбор звука смены обстановки и громкости, пауза/продолжение/сброс, автоматические переходы, восстановление после перезагрузки |
| **Focus Mode** | Главный экран приложения: добавление задач, список задач блока, текущая задача, большой таймер, прогресс и полноэкранный режим |
| **Distraction Blocker** | Список доменов, ручная блокировка на 15/30/60 минут, автоблокировка во время работы и перерывов Pomodoro, включая уже открытые вкладки, через расширение для Chrome и Firefox |
| **Мини-таймер** | Document Picture-in-Picture-окно поверх других окон: то же состояние таймера, управление паузой и сбросом; в браузерах без API кнопка скрыта и показано пояснение |
| **Settings** | Настройки Pomodoro, предотвращение выключения экрана во время таймера, управление блокировщиком, установка расширения, выбор темы и фона оформления |

## Быстрый старт

Нужны **Python 3.12+**, **Node.js 22+** и npm.

### Одной командой

Если зависимости уже установлены:

```bash
./start.sh           # сайт на компьютере
./start.sh --mobile  # плюс доступ с телефона по Wi-Fi
```

Скрипт поднимает backend и frontend, собирает ZIP расширения и останавливает оба процесса по `Ctrl+C`.

- Сайт: <http://localhost:5173>
- API: <http://127.0.0.1:8000>
- Swagger: <http://127.0.0.1:8000/docs>

### Вручную

#### 1. Backend

```bash
cd backend
python3.12 -m venv .venv
.venv/bin/pip install -r requirements-dev.txt
cp .env.example .env
.venv/bin/uvicorn app.main:app --reload
```

API: <http://127.0.0.1:8000> · Swagger: <http://127.0.0.1:8000/docs> · health: `/api/health`

#### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Приложение: <http://localhost:5173> — сразу открывается таймер Focus с задачами; настройки открываются кнопкой-шестерёнкой в правом нижнем углу как выезжающая справа панель (также доступны по `/settings`). Старые адреса `/dashboard`, `/tasks` и `/statistics` перенаправляют на главный экран. Vite проксирует `/api` на backend.

#### 3. Проверка

```bash
cd backend && .venv/bin/python -m pytest
cd frontend && npm run lint && npm run build
cd frontend && npm run test:extension
```

## Доступ с телефона

Телефон и компьютер должны быть в одной Wi-Fi сети.

**Режим разработки**

```bash
cd frontend
npm run dev:mobile
```

Vite покажет адрес вида `Network: http://192.168.x.x:5173` — откройте его на телефоне. Backend можно оставить на `127.0.0.1:8000`: Vite сам проксирует `/api`.

**Docker**

```bash
docker compose up --build -d
```

Откройте `http://<IP-компьютера>:8080`. IP на macOS: `ipconfig getifaddr en0`.

Ограничения: блокировщик сайтов работает только в десктопных Chrome/Firefox — на мобильном браузере расширений нет. Задачи и Pomodoro работают. В приложении нет авторизации, поэтому открывайте его только в доверенной домашней сети; если страница не открывается, разрешите входящие подключения для Node/порта в брандмауэре.

## Как это устроено

```
┌──────────────────────────────┐        ┌──────────────────────────────┐
│ React SPA                    │  HTTP  │ FastAPI + SQLAlchemy         │
│ TanStack Query · React Router│ ─────▶ │ SQLite: backend/dayflow.db   │
└──────────────┬───────────────┘        └──────────────────────────────┘
               │
               │ window.postMessage
┌──────────────▼───────────────┐        ┌──────────────────────────────┐
│ content-script (расширение)  │ ─────▶ │ background (MV3)             │
└──────────────────────────────┘        │ declarativeNetRequest        │
                                        │ alarms · blocked.html        │
                                        └──────────────────────────────┘
```

- Сайт — единственный источник состояния блокировки: список доменов, старт/пауза/сброс таймера.
- Расширение не имеет собственных настроек и не ходит в API: оно получает команды через content script и снимает правила по `endTime` через `alarms`.
- Активное состояние Pomodoro-таймера и план задач блока хранятся в `localStorage`, чтобы переживать перезагрузку; история сессий — в базе.

## Технологии

**Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4, shadcn/ui (Base UI), Lucide, React Router 7, TanStack Query, date-fns.

**Backend:** Python 3.12, FastAPI, SQLAlchemy 2.0, Pydantic 2, SQLite.

**Расширение:** Manifest V3, `declarativeNetRequest`, `storage`, `alarms`; Chrome/Chromium 121+ и Firefox 121+.

**Инфраструктура:** pytest, oxlint, Docker Compose, nginx.

## Оформление

В **Settings → Оформление** можно выбрать тему и фон страницы; выбор сохраняется в `localStorage`:

- **Тёмная** — чёрный минимализм по умолчанию.
- **Белая** — чистый белый фон и графитовые акценты.
- **Мягкая белая** — тёплый молочный фон для глаз.

Фоны работают с любой темой:

- **Минимализм** — однотонный фон по умолчанию.
- **Сияние** — тестовый фон с мягким нейтральным свечением.
- **Сетка** — тестовый фон с тонкой сеткой и подсветкой.

Стили часов на главном экране:

- **Минимализм** — крупные плотные цифры по умолчанию.
- **Кольцо** — цифры внутри кругового индикатора прогресса.
- **Моно** — моноширинное табло в рамке.
- **Тонкий** — лёгкие крупные цифры.

Также в разделе «Часы» можно включить **прогресс-бар** — тонкую полосу прогресса текущего интервала под часами.

Окно блокировки домена в расширении оформлено в тёмной минималистичной палитре.

## Мини-таймер поверх окон

На главном экране таймера есть кнопка с иконкой PiP. По нажатию открывается плавающее окно через **Document Picture-in-Picture API**. В окне те же данные, что и на странице: кольцо прогресса, оставшееся время, режим (Focus / Short Break / Long Break), пауза или продолжение и сброс. Это не отдельный таймер: окно получает состояние из общего `PomodoroProvider`, поэтому оба интерфейса синхронизированы, а закрытие окна не останавливает сессию.

Плавающее окно поддерживают Chrome, Edge и Opera (Chromium 116+). Firefox и Safari этот API пока не поддерживают — кнопка PiP там не показывается, вместо неё выводится пояснение. Расширение-компаньон отвечает только за блокировку доменов; страница блокировки всегда оформлена в тёмной минималистичной теме. Собственного окна с таймером у расширения нет.

## Структура проекта

```
.
├── backend/
│   ├── app/
│   │   ├── core/         настройки, БД, время
│   │   ├── models/       SQLAlchemy-модели
│   │   ├── schemas/      Pydantic-схемы (camelCase JSON)
│   │   ├── routers/      HTTP-эндпоинты
│   │   ├── services/     бизнес-логика
│   │   └── main.py
│   ├── tests/
│   ├── requirements.txt
│   └── requirements-dev.txt
├── frontend/
│   ├── src/
│   │   ├── app/          роутер и layout
│   │   ├── components/   Pomodoro, блокировщик, настройки, extension UI
│   │   ├── hooks/        состояние и API-хуки
│   │   ├── lib/          API-клиент, типы, утилиты
│   │   └── pages/        Focus, Settings
│   └── public/           статические файлы
├── extension/            расширение-компаньон (Chrome + Firefox)
│   └── tests/            тесты расширения
├── docs/screenshots/
├── docker-compose.yml
└── README.md
```

## База данных

SQLite, файл `backend/dayflow.db` создаётся при первом запуске.

| Таблица | Назначение |
| --- | --- |
| `tasks` | Задачи: статус, приоритет, дедлайн, категория, время завершения |
| `pomodoro_sessions` | История фокус-сессий и перерывов; каждая сессия привязана к задаче, над которой шла работа |
| `focus_settings` | Настройки Pomodoro (одна строка) |
| `blocked_sites` | Домены блокировщика |
| `blocker_state` | Текущая блокировка, источник (`manual`/`focus`), автоблокировка |
| `users` | Задел под многопользовательский режим |

Резервная копия — просто копия файла `dayflow.db` (или volume в Docker).

## API

Все эндпоинты под `/api`.

| Группа | Эндпоинты |
| --- | --- |
| Tasks | `GET/POST /tasks`, `GET/PATCH/DELETE /tasks/{id}` |
| Pomodoro | `GET/PATCH /pomodoro/settings`, `GET/POST /pomodoro/sessions` |
| Blocker | `GET/POST /blocker/sites`, `PATCH/DELETE /blocker/sites/{id}`, `GET /blocker/state`, `POST /blocker/activate`, `POST /blocker/deactivate`, `PATCH /blocker/settings` |
| Service | `GET /health` |

## Конфигурация

| Переменная | Где | По умолчанию | Назначение |
| --- | --- | --- | --- |
| `DATABASE_URL` | backend | `sqlite:///backend/dayflow.db` | Подключение к БД |
| `CORS_ORIGINS` | backend | `http://localhost:5173,...` | Разрешённые origins |
| `VITE_API_URL` | frontend (build) | `/api` | Базовый путь API |
| `APP_PORT` | Docker Compose | `8080` | Порт приложения на хосте |

## Docker

```bash
cp .env.example .env
docker compose up --build -d
```

- UI: <http://localhost:8080>
- nginx отдаёт SPA и проксирует `/api/` на FastAPI; backend наружу не публикуется.
- SQLite хранится в volume `dayflow_dayflow-data`.
- Логи: `docker compose logs -f`; остановка: `docker compose down`.
- Бэкап: `docker compose cp backend:/data/dayflow.db ./dayflow-backup.db`.

## Блокировщик и расширение

Браузер не позволяет сайту блокировать чужие вкладки, поэтому используется расширение-компаньон:

1. В **Settings → «Блокировка отвлекающих сайтов»** нажмите **«Скачать ZIP»**.
2. **Chrome/Chromium/Edge:** распакуйте архив → `chrome://extensions` → режим разработчика → «Загрузить распакованное» → выберите папку.
3. **Firefox:** `about:debugging#/runtime/this-firefox` → «Load Temporary Add-on…» → ZIP или `manifest.json`. Для постоянной установки расширение нужно подписать в AMO.
4. Перезагрузите вкладку Dayflow — статус появится в Settings и на экране Focus.

Подробности и ограничения — в [`extension/README.md`](extension/README.md). Для серверного домена добавьте его в `content_scripts.matches` в `extension/manifest.json`.

ZIP не хранится в репозитории: кнопка «Скачать ZIP» запрашивает `/api/extension/download`, и бэкенд собирает архив из папки `extension/` на лету.

## Безопасность и ограничения

- Данные не покидают вашу машину; секретов и внешних аккаунтов нет.
- CORS ограничен явными origins и `chrome-extension://` для расширения.
- Входные данные валидируются Pydantic, запросы к БД — через SQLAlchemy ORM.
- nginx добавляет CSP и security-заголовки; backend-контейнер работает не от root.
- Приложение не содержит аутентификации. При публикации используйте HTTPS и VPN/basic auth, не открывайте API-порт в интернет.
- Блокировка без расширения невозможна — это ограничение браузера, а не приложения.

## Лицензия

[MIT](LICENSE) © 2026 Maksim
