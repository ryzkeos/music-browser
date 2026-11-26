# Music Browser

A knowledge browser for music: genres, artists, albums, songs and lyrics.

## About

Music Browser is a read-only website for exploring music information. A full screen cover page leads to a stack of pages: genres, then artists, then their albums and songs, then song information, then lyrics. Visitors can only read. An admin logs in to add, edit and delete information.

Stack: React and TypeScript (Vite) on the frontend, Node and TypeScript on the backend with a SQLite database.

## Installation

Requires node 22.13 or newer. The database uses the built in `node:sqlite` module, which prints an experimental warning on start. That is expected.

```
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` and set `MUSICBRAINZ_CONTACT` (your email or website, required by MusicBrainz for imports), `ADMIN_EMAIL`, `ADMIN_PASSWORD` (at least 8 characters) and a `SESSION_SECRET` of at least 32 characters. The admin account is created from these on first start.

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

Run the frontend in a second terminal. It runs on port 6001 and proxies `/api` and `/uploads` to the backend on port 4001:

```
cd frontend
npm run dev
```

The database is the file `backend/data/music_browser.sqlite` (set `DATABASE_FILE` to move it) and uploaded images are in `backend/data/uploads`. Neither is committed. Back up the `backend/data` folder. If an old `backend/data/db.json` exists, it is copied into the database on first start and renamed to `db.json.migrated`.

Open http://localhost:6001, or http://<your computer's ip>:6001 from another device on the same network. Both servers listen on `0.0.0.0` (set `HOST` in `backend/.env` to change the backend). That makes them reachable by anyone on your network, so use a strong admin password. Anyone can browse. Visitors can sign up with an email and password to get a user account, which is read-only. Log in with the admin email and password to add, edit and delete content and to manage users from the Users page.

Importing: log in as admin, open Import, search an artist and import. It adds the genre, albums, songs, credits and cover links from MusicBrainz, about one request per second, so large artists take a minute or more. Data is from MusicBrainz and cover images from the Cover Art Archive.

Song descriptions come from Wikipedia when an article exists (credited on the page), otherwise from the AI. For the YouTube player on the lyrics page, set `YOUTUBE_API_KEY` in `backend/.env` (YouTube Data API v3 key, free quota). Without it the player is skipped.

Other devices: open `http://<computer_ip>:6001`. To call the backend directly from another origin, set `VITE_API_URL` in the frontend and add the frontend address to `CORS_ORIGINS` in `backend/.env` (private network origins are allowed by default, turn off with `CORS_ALLOW_LAN=false`).

Artist images: set `THEAUDIODB_API_KEY` and `FANART_API_KEY` in `backend/.env` (free keys from theaudiodb.com and fanart.tv). Images are looked up in that order by MusicBrainz id, then on Deezer by exact name, which needs no key. New imports get an image automatically. On the Import page, Fetch Missing Artist Images fills the rest, 40 artists per press. Images are linked from those sites, not copied.

Song previews: when a song is first opened, the server looks for it on Deezer (exact artist and title match, no key needed) and remembers the track id. A Play 30 Second Preview button then appears on the song page. The audio link is fetched fresh each time because Deezer links expire. Previews are only 30 seconds. If you rename a song, it is looked up again.

AI descriptions: they are short iconic taglines, not definitions. When someone opens a song with no description, the server writes one and saves it, and it shows below the information table. A tagline you cleared by hand is not rewritten. Set `AI_PROVIDER=gemini`, `AI_MODEL` and `AI_API_KEY` in `backend/.env`. Admins get a Write With AI button in the genre, artist and song edit forms. It fills the text box and nothing is saved until you press save, because AI can be wrong. New genres created by an import get a description automatically, and on the Import page Write Missing Genre Taglines fills empty ones while Rewrite All Genre Taglines replaces every genre description.

Top artists: on the Import page, Import Top 20 Artists adds the 20 most listened artists that are not saved yet. Ranking comes from ListenBrainz because MusicBrainz has no popularity ranking. It runs in the background and can take an hour or more.

Lyrics: the first time anyone opens a song that has no lyrics, the server looks them up on LRCLIB and saves what it finds. A song with no match is checked only once. This means visitors can trigger outside requests (limited to 30 per 10 minutes per address), so it is meant for personal use. Admins can also press Import Lyrics on a song's lyrics page to load a match into the editor. It looks the song up on LRCLIB (lrclib.net) by title, artist, album and length and opens the result in the editor for review. Nothing is saved until you press Save Lyrics. Most lyrics are copyrighted, so only keep ones you have the right to show. LRCLIB is not asked for more than about one request per second.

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
- v0.6: admin import of artists, albums, songs and credits from MusicBrainz
- v0.7: data moved from a JSON file to SQLite, with automatic migration of old data
- v0.8: admin Import Lyrics button on the lyrics page, using LRCLIB
- v0.18: stack trail is a bar under the header with equal 20% slots centered on screen, level count text removed, and a back arrow beside page titles
- v0.19: stack trail starts at the left with levels side by side (max 20% each), back arrow moved into the left page margin
- v0.20: back and forward in the trail row, full width song description from Wikipedia, YouTube and preview above lyrics, sliding info text
- v0.21: user names (signup field, shown in header and users table), even card buttons, full width lyrics button, default audio player, import and users page panels
- v0.22: profile page (edit name, email, password), home and profile in the account menu, manage users edit and role icons, back buttons, sliding tool button text
- v0.23: image field fix, balanced mobile buttons (lone buttons span the row, smaller sizes), centered track numbers
- v0.24: image field card with file name, size and path, buttons under the image
- v0.25: cors for other devices on the network, cookie secure flag only over https, vite allowed hosts, cover image matches the file info height
- v0.26: large cover images no longer stretch the image field card
- v0.27: profile pictures (upload, drag and drop, remove), avatars in the header, account menu and users table
- v0.28: profile cards share the same height on desktop
- v0.17: cleaner login and sign up page: no duplicate top tabs, centered title and text, password rules help icon, errors only under the field they belong to
- v0.16: stack trail reads left to right, is centered across the full screen width, chips are at most 20% of the screen wide, and it scrolls sideways on small screens
- v0.15: text casing rule (one or two sentences in Title Case, three or more in sentence case), backend on port 4001, frontend on port 6001, both on 0.0.0.0
- v0.14: 30 second song previews from Deezer on the song page
- v0.13: AI text is now a short iconic tagline, song taglines are written when a song is first opened, admin buttons centered in page headers, descriptions cut at two lines
- v0.12: artist images from TheAudioDB, Fanart.tv then Deezer, and Write With AI (Gemini) for genre, artist and song descriptions
- v0.11: Import Top 20 Artists (ranked by ListenBrainz, skips saved ones) with a stop button, and lyrics fetched from LRCLIB and saved the first time a song is opened
- v0.10: dark wall background on every page, simpler header with an account menu, softer cards and spacing
- v0.9.1: fix import and lyrics failing with ETIMEDOUT on slow connections
- v0.9: darker cover page with a rough abstract texture and dim animated music bars
