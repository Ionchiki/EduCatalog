# EduCatalog

Веб-сервис каталогизации учебных материалов с модулем обнаружения дубликатов метаданных.
MVP для проектно-технологической практики.

## Состав
- `backend/`  — REST API (Node.js, Express, Knex, PostgreSQL)
- `frontend/` — SPA (Vue 3, Vite)
- `docker-compose.yml` — PostgreSQL 16 для разработки

## Быстрый старт
1. `docker compose up -d`
2. `cd backend && npm install && cp .env.example .env && npm run migrate && npm run dev`
3. `cd frontend && npm install && npm run dev`
4. Открыть http://localhost:5173