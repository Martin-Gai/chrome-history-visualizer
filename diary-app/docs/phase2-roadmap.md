# Phase 2 Multi-Device Roadmap

## Infrastructure
- Move from SQLite to managed PostgreSQL.
- Keep Prisma schema and run migration.
- Deploy app to Vercel with environment variables configured.

## Auth
- Update Google OAuth redirect URI to production domain.
- Keep Google-only login policy.

## Transcription
- Keep text-only persistence policy.
- Replace in-memory session store with Redis for horizontal scaling.

## Product Enhancements
- Improve mobile layout and recording controls.
- Add offline draft buffering before upload.
- Add export (JSON/Markdown) and search.
