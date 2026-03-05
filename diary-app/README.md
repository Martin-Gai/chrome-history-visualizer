# Diary App (MVP)

Web-based diary app with:
- Google sign-in
- Timeline of entries (multiple notes per day)
- Live bilingual voice dictation (Chinese + English)
- Editable transcript before save
- Text-only persistence (no audio storage)

## Tech Stack
- Next.js (App Router, TypeScript)
- Auth.js / NextAuth (Google OAuth)
- Prisma ORM
- SQLite for local MVP
- OpenAI speech transcription API

## Local Setup
1. Install Node.js 20+.
2. Install dependencies:
```bash
npm install
```
3. Create env file:
```bash
cp .env.example .env
```
4. Run Prisma generate and DB push:
```bash
npx prisma generate
npx prisma db push
```
5. Start app:
```bash
npm run dev
```
6. Open [http://localhost:3000](http://localhost:3000).

## Google OAuth Setup
Use Google Cloud OAuth client:
- Authorized JavaScript origin: `http://localhost:3000`
- Authorized redirect URI: `http://localhost:3000/api/auth/callback/google`

Then set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env`.

## API Endpoints
- `POST /api/entries`
- `GET /api/entries?date=YYYY-MM-DD`
- `GET /api/entries/:id`
- `PATCH /api/entries/:id`
- `POST /api/transcribe/session`
- `POST /api/transcribe/chunk`
- `POST /api/transcribe/finalize`

## Testing
```bash
npm run test
```

## Notes
- Audio is processed in memory only and never written to disk by the app.
- Session-based in-memory transcript cache is intended for MVP single-instance deployment.
