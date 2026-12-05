# Smart Resume Parser

Upload PDF or DOCX resumes and get structured candidate profiles: contact details, skills, experience, education, projects and certifications. Review and correct each profile, filter candidates by skill or confidence, and export them to CSV. Each user has an account and sees only their own resumes.

| Folder | What it is | Details |
| --- | --- | --- |
| [`backend/`](backend/) | Node.js + Express API, PostgreSQL, Groq LLM with a rule-based fallback | [backend/README.md](backend/README.md) |
| [`frontend/`](frontend/) | React + Vite web app | [frontend/README.md](frontend/README.md) |

This repository combines the former `Resume_parser_service` and `resume_parser_fe` repositories. Their full commit history is kept, including per-folder history.

## Features

- **Accounts**: register and log in (JWT). Resumes, candidates and files are private to each account.
- **Password reset**: "Forgot password?" emails a one-time link (valid for 1 hour) through any SMTP provider.
- **Upload**: drag and drop several PDF or DOCX files (5 MB each), with upload progress and per-file status.
- **Scanned PDFs**: PDFs with no text layer are read with OCR (Tesseract, inside the server; no extra service).
- **Parsing**: Groq (`llama-3.1-8b-instant`) extracts the profile; a rule-based parser takes over if the LLM is unavailable. Each profile gets a confidence score and a list of fields that were not found.
- **Duplicates**: a resume with an email you already have is linked to the existing candidate.
- **Review**: edit any field, parse the original file again, download it, or delete it.
- **Candidates**: search, filter by confidence and skill, sort, page through results, and export to CSV.
- **Overview**: totals, average confidence, resumes that need review, confidence breakdown and top skills.
- **Light and dark mode**: switch between Light, Dark and System (follows the operating system).
- **Storage**: original files are stored in PostgreSQL, so nothing depends on the server's disk.

## How it works

1. The browser uploads a file to `POST /api/parse/upload`; the backend stores it in the database.
2. `POST /api/parse/resumes/:id/parse` reads the text (`pdf-parse` or `mammoth`; scanned PDFs are rendered to images and read with Tesseract OCR) and sends it to Groq, or to the rule-based parser.
3. The result is saved as a candidate with experience, education, projects, certifications and skills, then shown for review.

## Run locally

Requirements: Node.js 22, PostgreSQL.

```bash
# 1. Backend (http://localhost:3000)
cd backend
npm install
cp .env.example .env      # Windows: copy .env.example .env
                          # set DB_URL, JWT_SECRET, optionally GROQ_API_KEY
psql "$DB_URL" -f db/schema.sql   # first time only; later changes are applied on start
npm run dev

# 2. Frontend (http://localhost:5173), in a second terminal
cd frontend
npm install
npm run dev
```

Open the frontend, create an account and upload a resume.

## Tests

```bash
cd backend  && npm test    # needs TEST_DB_URL (a separate database; the tests empty it)
cd frontend && npm test
cd frontend && npm run lint
```

GitHub Actions runs each project's checks only when files in its folder change (`.github/workflows/`). Both workflows can also be started by hand from the Actions tab.

## Deployment

| Service | Platform | Settings |
| --- | --- | --- |
| Backend | Render | `render.yaml` (root directory `backend`). Set `DB_URL`, `GROQ_API_KEY` and `ALLOWED_ORIGINS` (must include the frontend URL). `JWT_SECRET` is generated. For password reset emails set `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` and `APP_URL` (the frontend URL). |
| Frontend | Netlify | `netlify.toml` (base directory `frontend`). Set `VITE_RESUME_API_BASE_URL` to the backend URL. |

After deploying:

- Set `ALLOW_REGISTRATION=false` on the backend once everyone who needs an account has one.
- Resumes uploaded before accounts existed can be given to a user with `npm run assign-legacy -- user@example.com` (in `backend/`).

## Known limitations

- OCR reads the first 3 pages (`OCR_MAX_PAGES`) and takes a few seconds per page. Photos and low-quality scans give weaker results.
- Without SMTP settings, reset emails are not sent (outside production the link is printed to the server log).
- The rate limiter keeps its counts in memory, so they reset when the server restarts.
