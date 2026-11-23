# Music Browser

A knowledge browser for music: genres, artists, albums, songs and lyrics.

## About

Music Browser is a read-only website for exploring music information. A full screen cover page leads to a stack of pages: genres, then artists, then their albums and songs, then song information, then lyrics. Visitors can only read. An admin logs in to add, edit and delete information.

Stack: React and TypeScript (Vite) on the frontend, Node and TypeScript on the backend with a JSON file store.

## Installation

Requires node 22 or newer.

```
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` and set `ADMIN_EMAIL`, `ADMIN_PASSWORD` (at least 8 characters) and a `SESSION_SECRET` of at least 32 characters. The admin account is created from these on first start.

```
cd ../frontend
npm install
```

## Usage

Run the api, optionally with sample data:

```
cd backend
npm run seed
npm run dev
```

Run the frontend in a second terminal. It proxies `/api` to port 4000:

```
cd frontend
npm run dev
```

Uploaded images are stored in `backend/data/uploads` and are not committed. Back up the `backend/data` folder.

Open http://localhost:5173. Anyone can browse. Visitors can sign up with an email and password to get a user account, which is read-only. Log in with the admin email and password to add, edit and delete content and to manage users from the Users page.

Production: run `npm run build` in `frontend`, then `npm run build` and `npm start` in `backend`. The backend serves the built frontend, so set `NODE_ENV=production` and serve over https.

## Credits

Author: ryzkeos
Published: November 2026

## Version history

- v0.1: first build with cover page, browsing stack, admin login and content management
- v0.2: search across genres, artists, albums and songs with a type filter
- v0.3: admin image upload for artist photos and album covers (png, jpg, webp, up to 2 MB)
- v0.4: stack navigation with a scrollable trail, back button, level label and slide transitions
- v0.5: title case interface text, flat full width stack trail, user accounts with email and password, admin Users page
