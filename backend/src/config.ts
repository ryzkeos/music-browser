import './paths.js';

function required_env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`missing required env var ${name}`);
  return value;
}

const session_secret = required_env('SESSION_SECRET');
if (session_secret.length < 32) throw new Error('SESSION_SECRET must be at least 32 characters');

if (required_env('ADMIN_PASSWORD').length < 8) throw new Error('ADMIN_PASSWORD must be at least 8 characters');

export const config = {
  port: Number(process.env.PORT ?? 4001),
  host: (process.env.HOST ?? '0.0.0.0').trim(),
  cors_origins: (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((value) => value.trim().replace(/\/+$/, ''))
    .filter(Boolean),
  cors_allow_lan: (process.env.CORS_ALLOW_LAN ?? 'true').toLowerCase() !== 'false',
  is_production: process.env.NODE_ENV === 'production',
  admin_name: (process.env.ADMIN_NAME ?? '').trim() || 'Admin',
  admin_email: required_env('ADMIN_EMAIL').trim().toLowerCase(),
  admin_password: required_env('ADMIN_PASSWORD'),
  session_secret,
  session_ttl_ms: 1000 * 60 * 60 * 8,
  max_body_bytes: 512 * 1024,
  max_upload_bytes: 2 * 1024 * 1024,
  login_max_attempts: 5,
  login_window_ms: 1000 * 60 * 15,
  musicbrainz_contact: (process.env.MUSICBRAINZ_CONTACT ?? '').trim(),
  musicbrainz_base_url: process.env.MUSICBRAINZ_BASE_URL ?? 'https://musicbrainz.org/ws/2',
  musicbrainz_min_gap_ms: Number(process.env.MUSICBRAINZ_MIN_GAP_MS ?? 1100),
  listenbrainz_base_url: (process.env.LISTENBRAINZ_BASE_URL ?? 'https://api.listenbrainz.org').replace(/\/+$/, ''),
  top_artists_count: 20,
  top_artists_pool: 100,
  lyrics_lookup_wait_ms: 8000,
  lyrics_lookups_per_ip: 30,
  lyrics_lookups_window_ms: 1000 * 60 * 10,
  ai_provider: (process.env.AI_PROVIDER ?? 'gemini').trim().toLowerCase(),
  ai_model: (process.env.AI_MODEL ?? 'gemini-3.5-flash-lite').trim(),
  ai_api_key: (process.env.AI_API_KEY ?? '').trim(),
  ai_base_url: (process.env.AI_BASE_URL ?? 'https://generativelanguage.googleapis.com/v1beta').replace(/\/+$/, ''),
  theaudiodb_api_key: (process.env.THEAUDIODB_API_KEY ?? '').trim(),
  theaudiodb_base_url: (process.env.THEAUDIODB_BASE_URL ?? 'https://www.theaudiodb.com/api/v1/json').replace(/\/+$/, ''),
  fanart_api_key: (process.env.FANART_API_KEY ?? '').trim(),
  fanart_base_url: (process.env.FANART_BASE_URL ?? 'https://webservice.fanart.tv/v3').replace(/\/+$/, ''),
  wikipedia_base_url: (process.env.WIKIPEDIA_BASE_URL ?? 'https://en.wikipedia.org').replace(/\/+$/, ''),
  youtube_api_key: (process.env.YOUTUBE_API_KEY ?? '').trim(),
  youtube_base_url: (process.env.YOUTUBE_BASE_URL ?? 'https://www.googleapis.com/youtube/v3').replace(/\/+$/, ''),
  deezer_base_url: (process.env.DEEZER_BASE_URL ?? 'https://api.deezer.com').replace(/\/+$/, ''),
  lrclib_base_url: (process.env.LRCLIB_BASE_URL ?? 'https://lrclib.net').replace(/\/+$/, ''),
  lrclib_min_gap_ms: Number(process.env.LRCLIB_MIN_GAP_MS ?? 700),
  cover_art_base_url: process.env.COVER_ART_BASE_URL ?? 'https://coverartarchive.org',
  import_max_albums: Number(process.env.IMPORT_MAX_ALBUMS ?? 30),
  register_max_attempts: 10,
  register_window_ms: 1000 * 60 * 60,
};
