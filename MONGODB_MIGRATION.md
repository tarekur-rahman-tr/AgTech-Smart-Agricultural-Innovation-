# AgTech — MongoDB migration

The original frontend pages, styling and existing FastAPI AI service are retained. A new Express backend has been added under `backend/` because the uploaded ZIP did not contain the previous Express/MySQL backend source files.

Follow `backend/README.md` for Atlas setup, environment configuration, seeding and run commands.

Important: the supplied archive contained a local frontend `.env` and Git metadata. These were intentionally excluded from the deliverable to avoid redistributing credentials or repository history. Copy `agtech-frontend/.env.example` to `agtech-frontend/.env` and set `VITE_USE_MOCK=false`.
