import { config } from './config.js';
import { HttpError } from './http_utils.js';
import { is_musicbrainz_configured } from './musicbrainz.js';

const request_timeout_ms = 15000;
const max_retry_wait_ms = 10000;
const max_lyrics_length = 20000;

let chain: Promise<unknown> = Promise.resolve();
let last_request_at = 0;

export interface LyricsLookup {
  title: string;
  artist: string;
  album: string;
  duration_seconds: number | null;
}

export type LyricsResult =
  | { status: 'found'; lyrics: string; truncated: boolean }
  | { status: 'instrumental' }
  | { status: 'not_found' };

interface LrclibTrack {
  instrumental?: boolean;
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function retry_wait(response: Response): number {
  const seconds = Number(response.headers.get('retry-after'));
  const base = Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : 2000;
  return Math.min(base, max_retry_wait_ms) + Math.floor(Math.random() * 300);
}

async function send_once(url: string): Promise<Response> {
  const wait = last_request_at + config.lrclib_min_gap_ms - Date.now();
  if (wait > 0) await sleep(wait);
  last_request_at = Date.now();
  try {
    return await fetch(url, {
      headers: {
        'User-Agent': `MusicBrowser/0.1 ( ${config.musicbrainz_contact} )`,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(request_timeout_ms),
    });
  } catch (error) {
    const cause = error instanceof Error ? (error.cause ?? error) : error;
    console.error('lrclib request failed:', cause);
    throw new HttpError(502, 'could not reach the lyrics service');
  }
}

async function fetch_track(url: string): Promise<LrclibTrack | null> {
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const response = await send_once(url);
    if (response.ok) return (await response.json()) as LrclibTrack;
    if (response.status === 404) return null;
    if (response.status === 429 && attempt === 1) {
      await sleep(retry_wait(response));
      continue;
    }
    if (response.status === 429) throw new HttpError(429, 'the lyrics service is busy. try again in a minute.');
    throw new HttpError(502, `the lyrics service returned status ${response.status}`);
  }
  return null;
}

function strip_timestamps(synced: string): string {
  return synced
    .split('\n')
    .map((line) => line.replace(/^(\s*\[[^\]]*\])+\s*/, '').trimEnd())
    .join('\n');
}

function to_result(track: LrclibTrack): LyricsResult {
  if (track.instrumental) return { status: 'instrumental' };
  const plain = track.plainLyrics?.trim() || (track.syncedLyrics ? strip_timestamps(track.syncedLyrics).trim() : '');
  if (!plain) return { status: 'not_found' };
  const normalized = plain.replace(/\r\n?/g, '\n');
  const truncated = normalized.length > max_lyrics_length;
  return { status: 'found', lyrics: truncated ? normalized.slice(0, max_lyrics_length) : normalized, truncated };
}

export function find_lyrics(lookup: LyricsLookup): Promise<LyricsResult> {
  if (!is_musicbrainz_configured()) {
    return Promise.reject(new HttpError(503, 'lyrics import is not set up. set MUSICBRAINZ_CONTACT in backend/.env'));
  }
  const build_url = (exact: boolean) => {
    const url = new URL(`${config.lrclib_base_url}/api/get`);
    url.searchParams.set('track_name', lookup.title);
    url.searchParams.set('artist_name', lookup.artist);
    if (exact && lookup.album) url.searchParams.set('album_name', lookup.album);
    if (exact && lookup.duration_seconds) url.searchParams.set('duration', String(lookup.duration_seconds));
    return url.toString();
  };
  const has_extras = Boolean(lookup.album || lookup.duration_seconds);
  const run = chain.then(async () => {
    let track = await fetch_track(build_url(true));
    if (!track && has_extras) track = await fetch_track(build_url(false));
    return track ? to_result(track) : ({ status: 'not_found' } as const);
  });
  chain = run.catch(() => undefined);
  return run;
}
