import { config } from './config.js';
import { HttpError } from './http_utils.js';

const request_timeout_ms = 10000;

interface DeezerTrack {
  id?: number;
  title?: string;
  title_short?: string;
  duration?: number;
  preview?: string;
  artist?: { name?: string };
}

export interface TrackQuery {
  title: string;
  artist: string;
  duration_seconds: number | null;
}

async function get_json<T>(url: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      headers: { 'User-Agent': `MusicBrowser/0.1 ( ${config.musicbrainz_contact} )`, Accept: 'application/json' },
      signal: AbortSignal.timeout(request_timeout_ms),
    });
  } catch (error) {
    console.error('deezer request failed:', error instanceof Error ? (error.cause ?? error) : error);
    throw new HttpError(502, 'could not reach deezer');
  }
  if (response.status === 429) throw new HttpError(429, 'deezer is busy. try again later.');
  if (!response.ok) throw new HttpError(502, `deezer returned status ${response.status}`);
  return (await response.json()) as T;
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\(.*?\)|\[.*?\]/g, ' ')
    .replace(/\s+-\s+.*$/, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function title_matches(wanted: string, found: string): boolean {
  const a = normalize(wanted);
  const b = normalize(found);
  return a.length > 0 && a === b;
}

export async function find_track_id(query: TrackQuery): Promise<string | null> {
  const q = `artist:"${query.artist.replace(/"/g, ' ')}" track:"${query.title.replace(/"/g, ' ')}"`;
  const data = await get_json<{ data?: DeezerTrack[] }>(`${config.deezer_base_url}/search?q=${encodeURIComponent(q)}&limit=10`);
  const wanted_artist = normalize(query.artist);
  const matches = (data.data ?? []).filter(
    (track) =>
      track.id &&
      track.artist?.name &&
      normalize(track.artist.name) === wanted_artist &&
      (title_matches(query.title, track.title ?? '') || title_matches(query.title, track.title_short ?? '')),
  );
  if (matches.length === 0) return null;
  if (query.duration_seconds) {
    const wanted = query.duration_seconds;
    matches.sort((a, b) => Math.abs((a.duration ?? 0) - wanted) - Math.abs((b.duration ?? 0) - wanted));
  }
  return String(matches[0]!.id);
}

export async function get_preview_url(track_id: string): Promise<string | null> {
  if (!/^\d+$/.test(track_id)) return null;
  const track = await get_json<DeezerTrack & { error?: unknown }>(`${config.deezer_base_url}/track/${track_id}`);
  return typeof track.preview === 'string' && /^https:\/\//.test(track.preview) ? track.preview : null;
}
