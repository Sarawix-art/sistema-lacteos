# AGENTS.md

Vite 8 + React 19 SPA for the dairy management system. JavaScript/JSX only — `@types/react` is installed but there is no TypeScript toolchain, `tsconfig`, or typecheck step. The API is a separate repo at `../backend` with its own `AGENTS.md`.

## Repo / git

- This directory is **not a git repository** and is not tracked (`git status` fails). Only `../backend` has `.git`. Do not try to branch or commit here.

## Commands

Run from this directory; use npm (`package-lock.json` is present). Node 20.19+ or 22.12+ is required by Vite 8.

- `npm run dev` — Vite dev server on `http://localhost:5173`.
- `npm run build` — production build to `dist/`; the only build/verification step.
- `npm run lint` — oxlint (config: `.oxlintrc.json`, `react` + `oxc` plugins only).
- `npm run preview` — serve the built app.

There is no test runner, `npm test`, ESLint, or Prettier. Existing code uses no semicolons, single quotes, and trailing commas; match it.

## Code layout

- No router, state library, or API client exists yet: `index.html` → `src/main.jsx` → `src/App.jsx`, mounting into `#root`. Add such dependencies deliberately rather than assuming they are present.
- `src/index.css` (design tokens, dark-mode variables, page layout) and `src/App.css` are plain CSS with native nesting. No Tailwind, PostCSS, Sass, or CSS-modules config.

## Talking to the API

- API base is `http://localhost:3000` (`../backend/.env` sets `PORT`), with **no global prefix**: `/productos`, `/usuarios`, `/pedidos`, ….
- Auth is `Authorization: Bearer <JWT>`; roles are `ADMINISTRADOR` / `CLIENTE`. Request/response fields are snake_case, and error payloads/messages are Spanish (`{ mensaje, ... }`).
- The backend does **not** enable CORS and `vite.config.js` has no proxy, so browser requests from :5173 are blocked. Add a `server.proxy` entry in `vite.config.js` (preferred) or enable CORS in the backend.
