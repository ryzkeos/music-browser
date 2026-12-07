# Shared resources

Things other agents should reuse instead of recreating.

## Backend (`backend/src`)

- `types.ts`: Genre, Artist, Album, Song, User, SongSummary
- `http_utils.ts`: HttpError, read_json_body, send_json, send_empty, cookies, security headers
- `validate.ts`: req_text, opt_text, opt_int, opt_url
- `lookup.ts`: get_*_or_404 helpers
- `database.ts`: the only place that opens sqlite. Exports db, transaction(), schema migrations by `PRAGMA user_version`, and the `ulower` function for unicode search. Add schema changes as a new entry in `migrations`, never edit an old one
- `queries.ts`: every sql statement lives here. Routes call these functions and never write sql
- `legacy_import.ts`: one time copy of the old `db.json` into sqlite
- `auth.ts`: signed cookie session, login rate limit
- `router.ts`: route table; `{ admin: true }` marks write routes
- `network.ts`: raises node's 250 ms per attempt connect limit to 5 s so slow routes to musicbrainz and lrclib work. Import it first in `index.ts`
- `paths.ts`, `config.ts`: env and paths
- `passwords.ts`: hash_password, verify_password (scrypt). Never store or log plain passwords
- `users.ts`: normalize_email, check_password_rules, create_user, check_credentials, ensure_admin, to_public_user (strips the hash)
- `rate_limit.ts`: create_rate_limiter, used by login and sign up in `auth.ts`
- `routes/user_routes.ts`: admin only list, role change and delete for users
- `musicbrainz.ts`: mb_get is the only function that calls MusicBrainz. It sends the User-Agent, keeps 1 request per second in one queue and retries 503. Never call MusicBrainz anywhere else
- `import_service.ts`: search_artists, start_import and in-memory import jobs. Imported records carry an `mbid` so re-imports skip what exists
- `ai.ts`: generate_text is the only call to the AI provider. `descriptions.ts` builds the prompts for genre, artist and song text. Add new description kinds there
- `wikipedia.ts`: find_song_summary is the only Wikipedia call. `auto_description.ts` tries it first on song open (`songs.description_source`, `wiki_checked_at`), then falls back to Gemini
- `youtube.ts` and `auto_youtube.ts`: need `YOUTUBE_API_KEY`, save the video id (`songs.youtube_id`) on first open
- frontend `components/marquee.tsx` (sliding overflow text) and `youtube_embed.tsx`
- `deezer.ts`: find_track_id and get_preview_url are the only Deezer track calls. `auto_preview.ts` saves the track id on first open (`songs.deezer_id`). Never store the preview url, it expires
- `lib/text_case.ts`: format_text applies the casing rule (one or two sentences get Title Case, three or more get sentence case, quotes and emails are kept). Run every paragraph or database text through it before showing it. Already used by PageHead, EmptyState, EntityCard, toasts, dialogs and error messages
- `context/stack_context.tsx`: holds the current stack levels. Pages register them with `<StackTrail levels=... />` (renders nothing). `StackBar` in browse_layout draws the bar under the header, and PageHead reads `use_stack_parent` to show the back arrow beside the title
- `components/preview_player.tsx`: the 30 second player on the song page
- `auto_description.ts`: ensure_song_description runs on song reads and saves a tagline once, tracked by `songs.description_checked_at`
- `artist_images.ts`: find_artist_image tries TheAudioDB, Fanart.tv then Deezer. Never call those anywhere else
- `components/form_modal.tsx`: optional `generate` prop adds a Write With AI button under one field
- `listenbrainz.ts`: fetch_top_artists, the only call to ListenBrainz
- `auto_lyrics.ts`: ensure_lyrics runs on song and lyrics reads. Saves results and uses `songs.lyrics_checked_at` so a song is looked up once
- `lrclib.ts`: find_lyrics is the only function that calls LRCLIB. One queue, User-Agent, retries 429 once. It never saves; the admin reviews and saves through the lyrics route
- `routes/import_routes.ts`: admin only search, start and job status
- `uploads.ts`: detect_image (magic byte check), save_upload, serve_upload. Svg is never allowed
- `routes/search_routes.ts`: GET /api/search with q, type and genre_id

## Frontend (`frontend/src`)

- `lib/api.ts`: the only place that calls fetch; ApiError, error_message
- `lib/forms.ts`: field definitions, initial values and payload builders per entity
- `lib/format.ts`: show, plural, duration helpers (missing values render as an em dash symbol)
- `context/ui_context.tsx`: use_ui() gives notify (toasts) and confirm (dialog). Never use window.alert or window.confirm
- `context/auth_context.tsx`: use_auth() gives is_admin, login, logout
- `components/form_modal.tsx`: floating label form dialog for all add and edit flows
- `pages/import_page.tsx`: admin only search, genre choice and progress panel
- `components/auth_field.tsx`: floating label email and password field with show and hide toggle
- `pages/auth_page.tsx` (log in and sign up), `pages/users_page.tsx` (admin only table)
- `context/auth_context.tsx` now exposes user, is_admin, login, register, logout
- `components/image_field.tsx`: file upload field used by form_modal for field type `image`
- `components/stack_trail.tsx`: flat full width row, no background. StackTrail takes `levels` ({ label, to? }, last one is current). Use it on every browse page. Max depth is 5
- `components/browse_layout.tsx`: stack_depth() maps routes to levels and picks the slide direction
- `lib/wall_texture.ts`: paint_wall draws the dark wall texture. Used by `components/wall_background.tsx` (fixed behind every page in browse_layout) and `components/cover_canvas.tsx`
- `components/account_menu.tsx`: header dropdown with Import, Users and Log Out. Add new account links here
- `components/search_box.tsx`, `pages/search_page.tsx`
- `components/modal.tsx`: focus trapped dialog base
- `components/entity_card.tsx`, `song_row.tsx`, `page_head.tsx`, `breadcrumbs.tsx`, `empty_state.tsx`, `async_view.tsx`, `skeleton.tsx`
- `hooks/use_async.ts`, `use_busy.ts`, `use_delete.ts`, `use_document_title.ts`
- `styles/tokens.css`: all colors, spacing and radius tokens, light and dark. Components must use tokens only
- `lib/genre_theme.ts`: genre_hue maps a name to a stable hue, hue_style builds the `--hue` and `--delay` inline style. Genre colors come from this, never hardcode them
- `components/hero_banner.tsx` (page header panel with eyebrow, title, stats and actions), `stat_bar.tsx`, `list_toolbar.tsx` (filter box, sort chips and result count), `genre_tile.tsx`, `logo_mark.tsx`
- `components/skeleton.tsx`: TileGridSkeleton and HeroSkeleton match the new genre layout
- `lib/format.ts`: format_count for numbers with separators
- `components/entity_card.tsx`: `media_shape="round"` gives circular artist images
- `styles/tokens.css`: gradient, glow, motion and `--hue_default` tokens for the new panels
- `components/hero_banner.tsx` now takes `image_url`, `image_shape`, `byline` and string or number stats. It replaces `page_head.tsx` on every page, so reuse it for new pages
- `components/auth_aside.tsx` (brand panel beside the log in and sign up form), `password_meter.tsx` (strength bar for new passwords), `app_footer.tsx` (footer inside `browse_layout`)
- `styles/global.css`: song rows, modal, toast, account menu, tables and the profile card share the same tokens. Use `--duration_*` and `--ease_out` for motion and keep `prefers-reduced-motion` fallbacks

