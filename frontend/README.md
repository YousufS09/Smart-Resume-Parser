# Resume Parser Frontend

React single-page app for the Resume Parser Service: log in, upload resumes, browse parsed candidates, and view, edit, re-parse, download, or delete each profile. Each account sees only its own resumes.

## Tech stack

React 19, React Router 7, Axios, Vite, oxlint, Vitest, Testing Library. Deployed on Netlify.

## Pages

| Route | Page |
| --- | --- |
| `/login`, `/register` | Log in or create an account. Every other page redirects here when logged out, then returns to the page that was asked for. |
| `/dashboard` | Parsing metrics: totals, average confidence, top skills, recent resumes |
| `/upload` | Drag-and-drop upload of PDF/DOCX files (5 MB max), parsed one at a time with per-file status and retry |
| `/results` | Searchable, paged table of parsed resumes. `?q=` filters by name, email, skill, or filename (used by the header search) |
| `/results/:id` | Candidate profile with links, skills, experience, education, certifications, projects, and raw parsed JSON. Actions: edit, download original, re-parse, delete |

## Login

The token returned by the backend is kept in `localStorage` and sent as `Authorization: Bearer <token>` on every API call. Any `401` response logs the user out. "Log out" in the header removes the token from the browser.

## Setup

```bash
npm install
npm run dev
```

The app runs on `http://localhost:5173` and expects the backend at `http://localhost:3000` by default.

## Configuration

Set these in a `.env.local` file, or in the Netlify site settings for deployments:

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_RESUME_API_BASE_URL` | `http://localhost:3000/api/parse` | Backend URL. A bare origin or `/api` is expanded to `/api/parse`. |
| `VITE_RESUME_API_TIMEOUT_MS` | `120000` | Request timeout. Parsing with the LLM can take several seconds. |

The backend must allow the frontend's origin in its `ALLOWED_ORIGINS` setting.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Lint with oxlint |
| `npm test` | Run the Vitest tests (helpers, login and protected routes, profile edit form) |

CI (`.github/workflows/frontend-ci.yml`) runs lint, tests, and build on every push and pull request to `main`.

## Deployment

The root `netlify.toml` uses `frontend/` as the base directory, builds with `npm run build`, publishes `dist/`, and redirects all routes to `index.html` so client-side routes work on refresh.
