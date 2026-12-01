#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

MOBILE=0
if [[ "${1:-}" == "--mobile" ]]; then
  MOBILE=1
fi

if [[ ! -x backend/.venv/bin/uvicorn ]]; then
  echo "Не найден backend/.venv."
  echo "Установите зависимости:"
  echo "  cd backend"
  echo "  python3.12 -m venv .venv"
  echo "  .venv/bin/pip install -r requirements-dev.txt"
  exit 1
fi

if [[ ! -d frontend/node_modules ]]; then
  echo "Не найден frontend/node_modules."
  echo "Установите зависимости: cd frontend && npm install"
  exit 1
fi

if [[ ! -f backend/.env ]]; then
  cp backend/.env.example backend/.env
fi

BACKEND_PID=""
FRONTEND_PID=""

cleanup() {
  trap - INT TERM EXIT
  echo
  echo "Останавливаю Dayflow..."
  [[ -n "$FRONTEND_PID" ]] && kill "$FRONTEND_PID" 2>/dev/null || true
  [[ -n "$BACKEND_PID" ]] && kill "$BACKEND_PID" 2>/dev/null || true
  wait 2>/dev/null || true
}
trap cleanup INT TERM EXIT

echo "Собираю ZIP расширения..."
(cd frontend && npm run extension:zip >/dev/null)

echo "Запускаю backend..."
(cd backend && exec .venv/bin/uvicorn app.main:app --reload --host 127.0.0.1 --port 8000) &
BACKEND_PID=$!

echo "Запускаю frontend..."
if [[ "$MOBILE" -eq 1 ]]; then
  (cd frontend && exec ./node_modules/.bin/vite --host 0.0.0.0 --port 5173) &
else
  (cd frontend && exec ./node_modules/.bin/vite --port 5173) &
fi
FRONTEND_PID=$!

echo
echo "Сайт:  http://localhost:5173"
echo "API:   http://127.0.0.1:8000"
echo "Docs:  http://127.0.0.1:8000/docs"
if [[ "$MOBILE" -eq 1 ]]; then
  LAN_IP="$(ipconfig getifaddr en0 2>/dev/null || true)"
  if [[ -n "$LAN_IP" ]]; then
    echo "Телефон: http://${LAN_IP}:5173"
  fi
fi
echo "Остановить: Ctrl+C"
echo

wait "$BACKEND_PID" "$FRONTEND_PID"
