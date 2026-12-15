# TypeSmart — anime typing academy

React + Vite + Tailwind frontend, FastAPI + SQLite backend (PostgreSQL-ready via `DATABASE_URL`).

## Run (development, two terminals)
```bash
# 1) backend  (http://localhost:8000)
cd backend && pip install -r requirements.txt
TYPESMART_DEV=1 python -m uvicorn app.main:app --reload --port 8000

# 2) frontend (http://localhost:5173, proxies /api and /ws to :8000)
cd frontend && npm install && npm run dev
```
## Run (single process)
```bash
cd frontend && npm install && npm run build      # creates frontend/dist
cd ../backend && python -m uvicorn app.main:app --port 8000   # serves the app at http://localhost:8000
```
## Email
Without `SMTP_HOST` set, no email is sent. In dev mode (`TYPESMART_DEV=1`, default) the register and
forgot-password screens show a button that performs verification/reset directly.
For production set `TYPESMART_DEV=0`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, `APP_URL`, `SECRET_KEY`.

## Tests
`cd backend && python -m pytest -q tests`
