import { config } from './config.js';
import { HttpError } from './http_utils.js';

const contact_pattern = /^(https?:\/\/[^\s]+|[^\s@]+@[^\s@]+\.[^\s@]+)$/;
const request_timeout_ms = 15000;
const max_attempts = 3;

let chain: Promise<unknown> = Promise.resolve();
let last_request_at = 0;

export function is_musicbrainz_configured(): boolean {
  return contact_pattern.test(config.musicbrainz_contact);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function send_once(url: string): Promise<Response> {
  const wait = last_request_at + config.musicbrainz_min_gap_ms - Date.now();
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
    console.error('musicbrainz request failed:', cause);
    throw new HttpError(502, 'could not reach musicbrainz');
  }
}

async function request_with_retry<T>(url: string): Promise<T> {
  for (let attempt = 1; attempt <= max_attempts; attempt += 1) {
    const response = await send_once(url);
    if (response.ok) return (await response.json()) as T;
    const is_busy = response.status === 503 || response.status === 429;
    if (is_busy && attempt < max_attempts) {
      await sleep(config.musicbrainz_min_gap_ms * 2 * attempt);
      continue;
    }
    if (response.status === 404) throw new HttpError(404, 'musicbrainz does not have that item');
    throw new HttpError(502, `musicbrainz returned status ${response.status}`);
  }
  throw new HttpError(502, 'musicbrainz is busy. try again later.');
}

export function mb_get<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  if (!is_musicbrainz_configured()) {
    return Promise.reject(new HttpError(503, 'import is not set up. set MUSICBRAINZ_CONTACT in backend/.env'));
  }
  const url = new URL(`${config.musicbrainz_base_url}${path}`);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  url.searchParams.set('fmt', 'json');
  const run = chain.then(() => request_with_retry<T>(url.toString()));
  chain = run.catch(() => undefined);
  return run;
}

export interface MbTag {
  name: string;
  count?: number;
}

export interface MbArtist {
  id: string;
  name: string;
  type?: string;
  country?: string;
  disambiguation?: string;
  score?: number;
  area?: { name?: string };
  'life-span'?: { begin?: string; end?: string; ended?: boolean };
  genres?: MbTag[];
  tags?: MbTag[];
}

export interface MbRelation {
  type?: string;
  artist?: { name?: string };
  work?: { title?: string; relations?: MbRelation[] };
}

export interface MbTrack {
  title?: string;
  length?: number | null;
  recording?: { id?: string; title?: string; length?: number | null; relations?: MbRelation[] };
}

export interface MbRelease {
  id: string;
  status?: string;
  date?: string;
  media?: { tracks?: MbTrack[] }[];
}

export interface MbReleaseGroup {
  id: string;
  title: string;
  'primary-type'?: string;
  'secondary-types'?: string[];
  'first-release-date'?: string;
  releases?: MbRelease[];
}
