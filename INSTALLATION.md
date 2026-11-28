# Installation

How to set up and run the Music Browser.

## Prerequisites

- Node.js 22 or newer and npm.
- No database server is needed. The backend uses a local SQLite file.
- API keys for the music services. Everything works without them, with less data.

## Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` and set at least:

| Variable | What it does |
| --- | --- |
| `ADMIN_EMAIL` | the email of the first admin, created on the first start |
| `ADMIN_PASSWORD` | the password of that admin, at least 8 characters |
| `SESSION_SECRET` | a random string of at least 32 characters |
| `MUSICBRAINZ_CONTACT` | your contact address, MusicBrainz asks for it |
| `AI_PROVIDER` | the provider for the ai features, `gemini` by default |
| `AI_MODEL` | the model name |
| `AI_API_KEY` | the key of that provider |
| `THEAUDIODB_API_KEY` | optional, for the cover art and the track data |
| `FANART_API_KEY` | optional, for the fan art |
| `YOUTUBE_API_KEY` | optional, for the video previews |

Then, in a second terminal:

```bash
cd frontend
npm install
npm run dev
```

## Run

```bash
# backend
cd backend
npm run seed
npm run dev

# frontend, in a second terminal
cd frontend
npm run dev
```

- Backend: http://localhost:4001
- Frontend: http://localhost:6001
- The frontend proxies `/api` to the backend, so another device on the network only needs port 6001.
- The database is `backend/data/music_browser.sqlite`.

## Checks

```bash
cd backend && npm run typecheck
cd frontend && npm run typecheck && npm run build
```

## Notes

- The shared frontend pieces are listed in `SHARED_RESOURCES.md`.
- Without the api keys the catalog stays empty, so add the keys before you seed the sample data.
- The SQLite file is local and is not committed. Delete it to recreate it on the next start.
