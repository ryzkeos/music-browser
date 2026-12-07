# Music Browser

A knowledge browser for music: genres, artists, albums, songs and lyrics.

## About

Music Browser is a read only website for exploring music information. A full screen cover page leads into a stack of pages: genres, then artists, then their albums and songs, then the song details, then the lyrics. Visitors can only read. An admin signs in to add, edit and delete anything in the catalog.

The content comes from open sources. Artists, albums, songs and credits are imported from MusicBrainz, lyrics are looked up on LRCLIB, artist images come from TheAudioDB and Fanart, with Deezer as a fallback, and song previews are short clips fetched from Deezer. Song descriptions come from Wikipedia when an article exists, and short taglines can be written on demand with a language model. The top artist list is ranked by ListenBrainz, because MusicBrainz has no popularity ranking.

Regular visitors can sign up with an email and a password to get a read only account and their own profile page. Admins get an import page, a users page, and the tools to fill in missing images, lyrics, taglines and the top artist list. The data lives in SQLite, the api and the frontend are written in TypeScript, and the backend serves the built frontend in production.

## Credits

- Author: ryzkeos
- Published: November 23, 2026
- Built with: React, TypeScript, Vite, Node.js, SQLite
- Data from: MusicBrainz, LRCLIB, TheAudioDB, Fanart, Deezer, ListenBrainz, Wikipedia

## Version history

### v0.1 (2026-11-23)

- Added the backend api with public reads and admin writes, and the React frontend with the cover page and browsing stack.

### v0.2 (2026-11-23)

- Added the search endpoint and the search page with a type filter.

### v0.3 (2026-11-23)

- Added the admin image upload endpoint and the image upload field for artists and albums.

### v0.4 (2026-11-23)

- Added the stack trail, the back button and the level transitions.

### v0.5 (2026-11-23)

- Added title case headings, buttons, labels and notices.
- Added user accounts with email and password, the sign up and log in flow, the users page and the header refresh.

### v0.6 (2026-11-23)

- Added the MusicBrainz import api with rate limiting and background jobs, and the admin import page.

### v0.7 (2026-11-24)

- Moved the database from a JSON file to SQLite, with automatic migration of the old data.

### v0.8 (2026-11-24)

- Added the Import Lyrics button on the lyrics page, using LRCLIB.

### v0.9 (2026-11-24)

- Made the cover page darker with a rough abstract texture and brought back the music bar animation.

### v0.9.1 (2026-11-24)

- Fixed MusicBrainz and LRCLIB network errors failing on slow connections.

### v0.10 (2026-11-24)

- Redesigned the frontend with a dark wall background, a simpler header and softer cards.

### v0.11 (2026-11-24)

- Added Import Top 20 Artists, ranked by ListenBrainz and skipping saved artists, with a stop button.
- Added lyrics that are fetched and saved the first time a song is opened.

### v0.12 (2026-11-24)

- Added artist images from TheAudioDB, Fanart and Deezer, and Write With AI for genre, artist and song descriptions.

### v0.13 (2026-11-24)

- Made the AI text a short iconic tagline, written when a song is first opened.
- Centered the admin buttons in the page headers and cut descriptions at two lines.

### v0.14 (2026-11-25)

- Added 30 second song previews from Deezer on the song page.

### v0.15 (2026-11-25)

- Added the text casing rule for the interface and the database text.
- Moved the backend to port 4001 and the frontend to port 6001, both on 0.0.0.0.

### v0.16 (2026-11-25)

- Made the stack trail read left to right and centered across the full screen width, with capped chips.

### v0.17 (2026-11-25)

- Cleaned up the log in and sign up page: no duplicate top tabs, centered title and text, password rules help and errors only under the field they belong to.

### v0.18 (2026-11-25)

- Made the stack trail a bar under the header with equal 20 percent slots, centered on screen, with the level count removed and a back arrow beside the page titles.

### v0.19 (2026-11-25)

- Started the stack trail at the left with the levels side by side, and moved the back arrow into the left page margin.

### v0.20 (2026-11-25)

- Added back and forward in the trail row.
- Added the full width song description from Wikipedia, the YouTube player and the preview above the lyrics, with sliding info text.

### v0.21 (2026-11-25)

- Added user names in the sign up field, the header and the users table.
- Evened the card buttons, made the lyrics button full width, set the default audio player, and polished the import and users pages.

### v0.22 (2026-11-25)

- Added the profile page with name, email and password editing, the home and profile pages in the account menu, user management with role icons, back buttons and sliding tool button text.

### v0.23 (2026-11-25)

- Fixed the image field, balanced the mobile buttons so a lone button spans the row, and centered the track numbers.

### v0.24 (2026-11-26)

- Made the image field a card with the file name, size and path, and the buttons under the image.
- Fixed the image field so replace and remove use real buttons and always open the file picker.

### v0.25 (2026-11-26)

- Allowed other devices on the network, set the secure cookie flag only over https, and made the cover image match the file info height.

### v0.26 (2026-11-26)

- Fixed large cover images stretching the image field.

### v0.27 (2026-11-26)

- Added profile pictures with upload, drag and drop and remove, and avatars in the header, the account menu and the users table.

### v0.28 (2026-11-26)

- Made the profile cards share the same height on desktop.

### v0.29 (2026-11-29)

- The stack trail is now a real push and pop stack. Opening a page pushes it, Back pops it and Forward brings it back.

### v0.30 (2026-12-07)

- Redesigned the cover page with a gradient title, genre quick links and library totals.
- Redesigned the genres page with a hero panel, stats, filter, sort and colored genre tiles.
- Redesigned the genre page with a hero, stats, artist filter and sort, and round artist photos.
- Added a logo mark, the `/` shortcut to focus search, softer card hover effects and matching loading skeletons.

### v0.31 (2026-12-07)

- Upgraded every page to the new hero header: artist, album, song, lyrics, search, profile, users and import.
- Added tinted information tiles, a readable lyrics column, section counts, a new 404 page and a glowing log in card.

### v0.32 (2026-12-07)

- Log in and sign up now use a split layout with a brand panel, and sign up shows a password strength bar.
- Song lists are now rows with number badges and hover motion.
- Dialogs blur the page behind them and slide in, and messages slide in from the corner.
- Tables, the profile card and the account menu got the new look, and every page now has a footer.

