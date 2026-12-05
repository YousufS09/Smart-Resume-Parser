# Smart Resume Parser: Frontend

React single-page app for the Smart Resume Parser backend: log in, upload resumes, browse candidates, and review, edit, re-parse, download or delete each profile. Each account sees only its own resumes.

## Tech stack

React 19, React Router 7, Axios, Vite, oxlint, Vitest, Testing Library. Plain CSS with design tokens (no UI library). Deployed on Netlify.

## Pages

| Route | Page |
| --- | --- |
| `/login`, `/register` | Log in or create an account. Every other page redirects here when logged out, then returns to the page that was asked for. |
| `/dashboard` | Overview: candidates, average confidence, resumes that need review (below 75%), email coverage, recently parsed resumes, confidence breakdown and top skills. Bands and skills link to the filtered candidate list. |
| `/upload` | Drag and drop or choose PDF/DOCX files (5 MB max each). Files are uploaded and parsed one at a time with progress, status, retry, and a summary of the latest result. |
| `/results` | Candidates table with search, confidence and skill filters, sorting, paging and CSV export. Filters live in the URL (`?q=`, `?confidence=`, `?skill=`, `?sort=`), so the header search and dashboard links open filtered views. |
| `/results/:id` | Candidate profile: experience timeline, projects, education, certifications, contact details, skills and source file. Actions: edit, download original, parse again, delete. `?edit=1` opens the edit form. |

## Design

- **Tokens** are in `src/index.css`: colours, type scale, radii and focus ring, with a light and a dark theme.
- **Light / dark mode:** the switch in the header (and on the login page) offers Light, Dark and System, where System follows the operating system setting.
  - The choice is saved in `localStorage` (`resumeai.theme`) and applied before the first paint, so there is no flash on load.
  - The logic is in `src/theme.js` and `components/ThemeToggle.jsx`.
- **Shared pieces** are in `src/App.css`: buttons, panels, notices, pills and form fields.
- **Type:** IBM Plex Sans for all text, with tabular figures for numbers.
- **Colours:** pine green for actions on a cool grey-green background. Highlighter yellow is kept for extracted data only: the brand mark (`components/BrandMark.jsx`), the candidate name on a profile, and the drop zone while dragging.
- **Accessibility:**
  - visible keyboard focus;
  - reduced motion respected;
  - a file input that keyboard users can reach;
  - colour plus text for every confidence level.
- **Small screens:** the sidebar collapses to icons, and the layouts stack into one column.

## Login

The token returned by the backend is kept in `localStorage` and sent as `Authorization: Bearer <token>` on every API call. Any `401` response logs the user out. The account panel at the bottom of the sidebar shows the signed-in user and the Log out button.

## Setup

```bash
npm install
npm run dev
```

The app runs on `http://localhost:5173` (or the next free port) and expects the backend at `http://localhost:3000` by default.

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

CI (`.github/workflows/frontend-ci.yml` at the repository root) runs lint, tests and build when files in `frontend/` change.

## Deployment

The root `netlify.toml` uses `frontend/` as the base directory, builds with `npm run build`, publishes `dist/`, and redirects all routes to `index.html` so client-side routes work on refresh.
