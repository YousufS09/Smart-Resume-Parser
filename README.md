# Resume Intelligence Platform

Upload PDF or DOCX resumes and get structured candidate profiles (personal info, skills, experience, education, projects, certifications). Each user has an account and sees only their own resumes.

| Folder | What it is | Details |
| --- | --- | --- |
| [`backend/`](backend/) | Node.js + Express API, PostgreSQL, Groq LLM with a rule-based fallback | [backend/README.md](backend/README.md) |
| [`frontend/`](frontend/) | React + Vite web app | [frontend/README.md](frontend/README.md) |

This repository combines the former `Resume_parser_service` and `resume_parser_fe` repositories. Their commit history is kept.

## Run locally

Requirements: Node.js 22, PostgreSQL.

```bash
# 1. Backend (http://localhost:3000)
cd backend
npm install
cp .env.example .env      # set DB_URL, JWT_SECRET, optionally GROQ_API_KEY
psql "$DB_URL" -f db/schema.sql   # first time only
npm run dev

# 2. Frontend (http://localhost:5173), in a second terminal
cd frontend
npm install
npm run dev
```

## Tests

```bash
cd backend  && npm test    # needs TEST_DB_URL (a separate database; the tests empty it)
cd frontend && npm test
```

GitHub Actions runs each project's checks only when files in its folder change (`.github/workflows/`).

## Deployment

| Service | Platform | Settings |
| --- | --- | --- |
| Backend | Render | `render.yaml` (root directory `backend`). Set `DB_URL`, `GROQ_API_KEY` and `ALLOWED_ORIGINS` (must include the frontend URL). `JWT_SECRET` is generated. |
| Frontend | Netlify | `netlify.toml` (base directory `frontend`). Set `VITE_RESUME_API_BASE_URL` to the backend URL. |
