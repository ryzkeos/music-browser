import { config } from './config.js';
import { list_artists_missing_image, set_artist_image } from './queries.js';

const request_timeout_ms = 10000;
const gap_ms = 300;

async function get_json<T>(url: string, headers: Record<string, string> = {}): Promise<T | null> {
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': `MusicBrowser/0.1 ( ${config.musicbrainz_contact} )`, Accept: 'application/json', ...headers },
      signal: AbortSignal.timeout(request_timeout_ms),
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch (error) {
    console.error('artist image request failed:', error instanceof Error ? (error.cause ?? error) : error);
    return null;
  }
}

function is_http_url(value: unknown): value is string {
  return typeof value === 'string' && /^https?:\/\/[^\s]+$/.test(value) && value.length <= 500;
}

async function from_theaudiodb(mbid: string): Promise<string | null> {
  if (!config.theaudiodb_api_key) return null;
  const url = `${config.theaudiodb_base_url}/${encodeURIComponent(config.theaudiodb_api_key)}/artist-mb.php?i=${mbid}`;
  const data = await get_json<{ artists?: { strArtistThumb?: string | null }[] | null }>(url);
  const thumb = data?.artists?.[0]?.strArtistThumb;
  return is_http_url(thumb) ? thumb : null;
}

async function from_fanart(mbid: string): Promise<string | null> {
  if (!config.fanart_api_key) return null;
  const url = `${config.fanart_base_url}/music/${mbid}?api_key=${encodeURIComponent(config.fanart_api_key)}`;
  const data = await get_json<{ artistthumb?: { url?: string }[]; artistbackground?: { url?: string }[] }>(url);
  const found = data?.artistthumb?.[0]?.url ?? data?.artistbackground?.[0]?.url;
  return is_http_url(found) ? found : null;
}

async function from_deezer(name: string): Promise<string | null> {
  const url = `${config.deezer_base_url}/search/artist?q=${encodeURIComponent(`artist:"${name}"`)}&limit=5`;
  const data = await get_json<{ data?: { name?: string; picture_xl?: string; picture_big?: string }[] }>(url);
  const wanted = name.trim().toLowerCase();
  const match = data?.data?.find((item) => item.name?.trim().toLowerCase() === wanted);
  const picture = match?.picture_xl ?? match?.picture_big;
  return is_http_url(picture) && !picture.includes('/images/artist//') ? picture : null;
}

export async function find_artist_image(name: string, mbid: string | null): Promise<string | null> {
  if (mbid) {
    const first = (await from_theaudiodb(mbid)) ?? (await from_fanart(mbid));
    if (first) return first;
  }
  return from_deezer(name);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function fill_missing_artist_images(limit: number): Promise<{ checked: number; filled: number; remaining: number }> {
  const missing = list_artists_missing_image();
  const batch = missing.slice(0, limit);
  let filled = 0;
  for (const artist of batch) {
    const image = await find_artist_image(artist.name, artist.mbid);
    if (image) {
      set_artist_image(artist.id, image);
      filled += 1;
    }
    await sleep(gap_ms);
  }
  return { checked: batch.length, filled, remaining: missing.length - batch.length };
}
