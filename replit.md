# CineMatch — Movie Recommendation Website

A full-stack ML-powered movie recommendation app. Users can discover movies by searching titles for similar picks, selecting a mood, browsing by genre, or getting random recommendations. TMDB enriches results with posters, ratings, and backdrops.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — starts both Python ML service (port 5001) AND Node.js API server (port 8080)
- `pnpm --filter @workspace/movie-app run dev` — start the React frontend
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- Required env: `TMDB_API_KEY` — TMDB API key for posters/ratings
- Required env: `ML_PORT` — Python ML service port (default: 5001)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9, Python 3.11
- Frontend: React + Vite + Tailwind CSS + shadcn/ui + Framer Motion
- API: Express 5 (Node.js)
- ML Backend: Flask + scikit-learn (TF-IDF + cosine similarity)
- Data: TMDB API (posters, ratings, discover) + local CSV dataset
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — API contract (source of truth)
- `lib/api-client-react/src/generated/` — generated React Query hooks
- `lib/api-zod/src/generated/` — generated Zod schemas
- `artifacts/movie-app/src/` — React frontend
- `artifacts/api-server/src/routes/movies.ts` — movie API routes (Node.js)
- `artifacts/api-server/ml/app.py` — Flask ML service
- `artifacts/api-server/ml/model.py` — TF-IDF recommender engine
- `artifacts/api-server/ml/data/` — dataset CSV + model .pkl files
- `artifacts/api-server/start-dev.sh` — startup script (starts both Python + Node)

## Architecture decisions

- Python ML service runs on internal port 5001; Node.js proxies recommendations to it and enriches results with TMDB
- TMDB is ONLY used for enrichment (posters, ratings, backdrop) — never for recommendations
- TF-IDF vectorizer trained on title + genres + overview + keywords + cast + crew
- Dataset is fetched from TMDB Discover on first startup and cached to CSV; model pkl files saved to disk for faster restarts
- Mood recommendations use genre/keyword scoring, not ML (different UX goal)

## Product

- Search any movie title → ML cosine similarity recommends similar films
- Mood buttons (Happy/Sad/Romantic/Thrilling/Excited/Chill) → genre-matched picks
- Genre chips → browse by category
- Trending section → TMDB weekly trending
- Random picks → serendipitous discovery
- Dark/Light mode toggle, poster cards with rating badges, hover-reveal overviews

## User preferences

- User requested Python ML + Flask backend — keep Python service in artifacts/api-server/ml/
- Red (#E53935) and yellow/gold accent palette
- No heavy UI frameworks on frontend (React is the adaptation for Replit)
- No authentication, no database (dataset from TMDB + CSV)

## Gotchas

- Must run `bash ./start-dev.sh` from api-server directory — it starts Python first, then builds/starts Node.js
- On first startup the Python ML service fetches ~200 movies from TMDB Discover (~5-10 seconds)
- `model.pkl` and `vectorizer.pkl` are cached in `ml/data/` — delete them to retrain
- The `ML_PORT` env var (default 5001) must match between the startup script and movies.ts

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
