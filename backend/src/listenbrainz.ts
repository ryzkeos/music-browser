import { config } from './config.js';
import { HttpError } from './http_utils.js';
import { is_musicbrainz_configured } from './musicbrainz.js';

const request_timeout_ms = 15000;
const various_artists_mbid = '89ad4ac3-39f7-470e-963a-56509c546377';

export interface TopArtist {
  mbid: string;
  name: string;
  listen_count: number;
}

interface TopArtistsResponse {
  payload?: { artists?: { artist_mbid?: string | null; artist_name?: string; listen_count?: number }[] };
}

export async function fetch_top_artists(count: number): Promise<TopArtist[]> {
  if (!is_musicbrainz_configured()) {
    throw new HttpError(503, 'import is not set up. set MUSICBRAINZ_CONTACT in backend/.env');
  }
  const url = new URL(`${config.listenbrainz_base_url}/1/stats/sitewide/artists`);
  url.searchParams.set('range', 'all_time');
  url.searchParams.set('count', String(count));
  let response: Response;
  try {
    response = await fetch(url, {
      headers: { 'User-Agent': `MusicBrowser/0.1 ( ${config.musicbrainz_contact} )`, Accept: 'application/json' },
      signal: AbortSignal.timeout(request_timeout_ms),
    });
  } catch (error) {
    console.error('listenbrainz request failed:', error instanceof Error ? (error.cause ?? error) : error);
    throw new HttpError(502, 'could not reach listenbrainz');
  }
  if (response.status === 204) throw new HttpError(502, 'listenbrainz has no top artist statistics yet');
  if (!response.ok) throw new HttpError(502, `listenbrainz returned status ${response.status}`);
  const data = (await response.json()) as TopArtistsResponse;
  const result: TopArtist[] = [];
  for (const item of data.payload?.artists ?? []) {
    const mbid = item.artist_mbid?.toLowerCase();
    if (!mbid || mbid === various_artists_mbid || !item.artist_name) continue;
    result.push({ mbid, name: item.artist_name, listen_count: item.listen_count ?? 0 });
  }
  return result;
}
