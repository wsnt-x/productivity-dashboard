<div align="center">
  <img src="frontend/public/dayflow.svg" width="88" height="88" alt="Dayflow" />
  <h1>Dayflow</h1>
  <p><strong>Минималистичный фокус-таймер, Pomodoro и блокировщик отвлекающих сайтов — в одном приложении.</strong></p>

  <p>
    <a href="https://dayflowfocus.vercel.app">
      <img alt="Открыть Dayflow" src="https://img.shields.io/badge/Открыть-Dayflow-000000?style=for-the-badge&logo=vercel&logoColor=white" />
    </a>
  </p>

  <p>
    <img alt="React 19" src="https://img.shields.io/badge/React-19-18181B?style=flat-square&logo=react&logoColor=white" />
    <img alt="TypeScript 7" src="https://img.shields.io/badge/TypeScript-7-18181B?style=flat-square&logo=typescript&logoColor=white" />
    <img alt="Vite 8" src="https://img.shields.io/badge/Vite-8-18181B?style=flat-square&logo=vite&logoColor=white" />
    <img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-18181B?style=flat-square&logo=fastapi&logoColor=white" />
    <img alt="PostgreSQL / Neon" src="https://img.shields.io/badge/PostgreSQL-Neon-18181B?style=flat-square&logo=postgresql&logoColor=white" />
    <img alt="Chrome & Firefox" src="https://img.shields.io/badge/Chrome_%26_Firefox-MV3-18181B?style=flat-square&logo=googlechrome&logoColor=white" />
    <img alt="MIT License" src="https://img.shields.io/badge/License-MIT-18181B?style=flat-square" />
  </p>

  <p>
    Тёмная и белые темы · настраиваемые часы и фоны · звуки смены обстановки · PiP-таймер · блокировка сайтов
  </p>
</div>

---

## Скриншоты

<p align="center">
  <img src="docs/screenshots/focus-dark.png" alt="Главный экран Dayflow в тёмной теме" width="100%" />
</p>

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/settings-drawer.png" alt="Выезжающая панель настроек" />
    </td>
    <td width="50%">
      <img src="docs/screenshots/focus-white.png" alt="Белая тема, часы-кольцо и прогресс-бар" />
    </td>
  </tr>
  <tr>
    <td align="center"><sub>Настройки открываются справа поверх главного экрана</sub></td>
    <td align="center"><sub>Белая тема · часы-кольцо · прогресс-бар</sub></td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/extension-blocked.png" alt="Страница блокировки расширения" width="76%" />
</p>
<p align="center"><sub>Страница блокировки всегда тёмная и не зависит от выбранной темы сайта</sub></p>

## Что умеет

| Модуль | Возможности |
| --- | --- |
| **Focus** | Главный экран: добавление, выполнение и удаление задач прямо на месте, план блока, крупный таймер, полноэкранный режим, точки прогресса сессий |
| **Pomodoro** | Настройка длительностей и количества сессий, автоматические переходы, пауза/продолжение, пропуск перерыва, выбор при сбросе — перезапустить текущий интервал или всю сессию |
| **Секундомер** | Отдельный режим на главном экране: счёт вверх, старт/пауза/сброс, синхронизация с PiP, темами часов и Wake Lock; переключатель — кнопка в правом нижнем углу |
| **Оформление** | Тёмная и белая темы · фон «Минимализм» или собственное изображение · 4 темы часов · регулировка размера часов · опциональный прогресс-бар |
| **Звук** | Выбор звука при смене обстановки: «Классика», «Колокол», «Капли», «Дерево» · регулировка громкости 0–100% · предпрослушивание |
| **Экран** | Опция «Предотвращать выключение экрана» на время запущенного таймера (Screen Wake Lock API) |
| **Блокировщик** | Список отвлекающих доменов, ручная блокировка на 15/30/60 минут, автоблокировка во время Pomodoro, включая уже открытые вкладки |
| **Мини-таймер** | Плавающее окно Document Picture-in-Picture с тем же состоянием таймера и управлением |
| **Данные** | Локально — SQLite, в продакшене — Neon Postgres · без аккаунтов, трекеров и рекламы |

## Быстрый старт

Нужны **Python 3.12+**, **Node.js 22+** и npm.

```bash
./start.sh           # сайт локально
./start.sh --mobile  # плюс доступ с телефона по Wi-Fi
```

Скрипт поднимает backend и frontend, собирает ZIP расширения и останавливает оба процесса по `Ctrl+C`.

| Сервис | Адрес |
| --- | --- |
| Сайт | <http://localhost:5173> |
| API | <http://127.0.0.1:8000> |
| Swagger | <http://127.0.0.1:8000/docs> |
| Health | <http://127.0.0.1:8000/api/health> |

<details>
<summary><strong>Запуск вручную</strong></summary>

**Backend**

```bash
cd backend
python3.12 -m venv .venv
.venv/bin/pip install -r requirements-dev.txt
cp .env.example .env
.venv/bin/uvicorn app.main:app --reload
```

**Frontend**

```bash
cd frontend
npm install
npm run dev
```

Приложение сразу открывается на главном экране Focus. Настройки открываются кнопкой-шестерёнкой в правом нижнем углу как выезжающая справа панель; прямой адрес `/settings` тоже работает. Старые адреса `/dashboard`, `/tasks` и `/statistics` перенаправляют на `/`.

**Проверки**

```bash
cd backend && .venv/bin/python -m pytest
cd frontend && npm run lint && npm run build
cd frontend && npm run test:extension
```

</details>

## Как это устроено

```mermaid
flowchart LR
  subgraph Client["Браузер"]
    UI["React SPA<br/>Focus · Drawer настроек · PiP"]
    EXT["Расширение-компаньон<br/>Chrome / Firefox · MV3"]
  end

  UI -->|"HTTP /api"| API["FastAPI + SQLAlchemy"]
  UI <-->|"postMessage"| EXT
  EXT -->|"declarativeNetRequest"| BLOCK["blocked.html<br/>всегда тёмная тема"]
  API --> DB[("PostgreSQL / Neon<br/>SQLite локально")]
```

- **Сайт — единственный источник состояния:** задачи, настройки, таймер, расписание блокировки.
- **Расширение не имеет своих настроек и не ходит в API:** получает команды `PING`, `START_FOCUS`, `STOP_FOCUS` через content script, ставит правила `declarativeNetRequest` и снимает их по `alarms` в `endTime`.
- **Данные пользователя:** локально хранятся в `backend/dayflow.db` (SQLite), в продакшене — в Neon Postgres по `DATABASE_URL`.
- **Состояние таймера** и план задач блока переживают перезагрузку через `localStorage`; при перезагрузке идущий таймер встаёт на паузу и не запускается сам.

## Продакшен

- **Сайт:** <https://dayflowfocus.vercel.app>
- **Backend:** FastAPI на Vercel, база — Neon Postgres
- **Расширение:** ZIP по адресу [`/dayflow-focus-blocker.zip`](https://dayflowfocus.vercel.app/dayflow-focus-blocker.zip), версия `0.3.6`

Frontend проксирует `/api/*` на отдельный backend через `frontend/vercel.json`. Для локальной разработки Vite проксирует `/api` на `127.0.0.1:8000`.

## Оформление и настройки

Панель **«Настройки»** открывается справа поверх главного экрана и закрывается по `Esc`, клику по фону или крестику.

- **Темы:** Тёмная и Белая.
- **Фон:** Минимализм или своё изображение с устройства (сохраняется в браузере).
- **Часы:** Минимализм, Кольцо, Моно, Тонкий; можно настроить размер часов (70–130%) и включить тонкий прогресс-бар под часами.
- **Pomodoro:** длительности, сессии до длинного перерыва, автозапуск следующего интервала, звук смены обстановки и громкость.
- **Экран:** запрет выключения экрана, пока таймер запущен.
- **Блокировщик:** домены, ручной запуск на 15/30/60 минут, автоблокировка во время фокуса и перерывов.
- **Расширение:** постоянная кнопка «Скачать расширение» и подсказки по установке.

Все настройки оформления сохраняются в `localStorage` браузера.

## Расширение-компаньон

Браузер не позволяет сайту блокировать чужие вкладки, поэтому используется небольшое расширение для **Chrome / Chromium / Edge 121+** и **Firefox 121+**.

1. Откройте сайт и нажмите **«Скачать расширение»** в **Настройки → Блокировка отвлекающих сайтов**.
2. **Chrome / Edge:** распакуйте ZIP → `chrome://extensions` → включите «Режим разработчика» → «Загрузить распакованное» → выберите папку.
3. **Firefox:** `about:debugging#/runtime/this-firefox` → «Load Temporary Add-on…» → выберите `manifest.json` (временная установка) либо подпишите пакет через AMO для постоянной.
4. Обновите вкладку Dayflow — статус расширения появится в интерфейсе.

Страница блокировки всегда оформлена в единой тёмной минималистичной теме с иконкой-полумесяцем. Подробности, протокол и ограничения — в [`extension/README.md`](extension/README.md).

## Стек

- **Frontend:** React 19 · TypeScript 7 · Vite 8 · Tailwind CSS 4 · Base UI / shadcn · TanStack Query · React Router 7 · Lucide · date-fns
- **Backend:** Python 3.12 · FastAPI · SQLAlchemy 2 · Pydantic 2 · PostgreSQL (Neon) / SQLite
- **Расширение:** Manifest V3 · `declarativeNetRequest` · `storage` · `alarms` · `tabs` · Chrome и Firefox
- **Инструменты:** pytest · oxlint · Docker Compose · nginx · Vercel

## Структура проекта

```text
.
├── backend/              FastAPI, SQLAlchemy, тесты
│   ├── app/
│   │   ├── core/         настройки, БД, время
│   │   ├── models/       модели SQLAlchemy
│   │   ├── schemas/      Pydantic-схемы (camelCase JSON)
│   │   ├── routers/      HTTP-эндпоинты
│   │   ├── services/     бизнес-логика
│   │   └── main.py
│   └── tests/
├── frontend/             React SPA
│   ├── src/
│   │   ├── app/          роутер и layout
│   │   ├── components/   Focus UI, настройки, Pomodoro, блокировщик, расширение
│   │   ├── hooks/        состояние, API-хуки, Wake Lock, темы
│   │   ├── lib/          API-клиент, звуки, темы, утилиты
│   │   └── pages/        Focus, Settings
│   └── public/           статика, favicon, ZIP расширения
├── extension/            расширение-компаньон (Chrome + Firefox)
│   ├── scripts/          сборка ZIP без внешних зависимостей
│   └── tests/            тесты background/content-script
├── docs/screenshots/     скриншоты для README
├── docker-compose.yml
└── README.md
```

## API

Все эндпоинты под `/api`.

| Группа | Эндпоинты |
| --- | --- |
| Tasks | `GET/POST /tasks`, `GET/PATCH/DELETE /tasks/{id}` |
| Pomodoro | `GET/PATCH /pomodoro/settings`, `GET/POST /pomodoro/sessions` |
| Blocker | `GET/POST /blocker/sites`, `PATCH/DELETE /blocker/sites/{id}`, `GET /blocker/state`, `POST /blocker/activate`, `POST /blocker/deactivate`, `PATCH /blocker/settings` |
| Service | `GET /health` |

## База данных

| Таблица | Назначение |
| --- | --- |
| `tasks` | Задачи: статус, приоритет, дедлайн, категория, время завершения |
| `pomodoro_sessions` | История фокус-сессий и перерывов; привязана к задаче, над которой шла работа |
| `focus_settings` | Настройки Pomodoro (одна строка) |
| `blocked_sites` | Домены блокировщика |
| `blocker_state` | Текущая блокировка, источник (`manual`/`focus`), автоблокировка |
| `users` | Задел под многопользовательский режим |

Локально используется `backend/dayflow.db` (SQLite). Для PostgreSQL достаточно задать `DATABASE_URL` — SQLAlchemy-хук `PRAGMA` применяется только к SQLite.

## Конфигурация

| Переменная | Где | По умолчанию | Назначение |
| --- | --- | --- | --- |
| `DATABASE_URL` | backend | `sqlite:///backend/dayflow.db` | Подключение к SQLite или Postgres |
| `CORS_ORIGINS` | backend | `http://localhost:5173,...` | Разрешённые origin-ы |
| `VITE_API_URL` | frontend (build) | `/api` | Базовый путь API |
| `APP_PORT` | Docker Compose | `8080` | Порт приложения на хосте |

## Docker и мобильный доступ

```bash
cp .env.example .env
docker compose up --build -d
```

- UI: <http://localhost:8080>
- nginx отдаёт SPA и проксирует `/api/` на FastAPI; backend наружу не публикуется.
- SQLite хранится в volume `dayflow_dayflow-data`.

Для доступа с телефона в той же Wi-Fi сети: `cd frontend && npm run dev:mobile` — Vite покажет адрес вида `http://192.168.x.x:5173`. Задачи и Pomodoro работают, блокировщик доступен только в десктопных Chrome/Firefox.

## Безопасность и ограничения

- Нет аккаунтов, внешних трекеров и рекламы; данные хранятся в вашей базе.
- Входные данные валидируются Pydantic, запросы к БД идут через SQLAlchemy ORM.
- CORS ограничен явными origin-ами, включая `chrome-extension://` и `moz-extension://`.
- При самостоятельном хостинге используйте HTTPS; приложение не содержит встроенной аутентификации.
- Блокировка сайтов без расширения невозможна — это ограничение браузера, а не приложения.

## Лицензия  

[MIT](LICENSE) © 2026 Maksim
