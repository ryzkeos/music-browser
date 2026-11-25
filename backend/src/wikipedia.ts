import { config } from './config.js';
import { HttpError } from './http_utils.js';

const request_timeout_ms = 10000;
const description_max = 1800;

interface WikiPage {
  title?: string;
  index?: number;
  extract?: string;
}

interface WikiResponse {
  query?: { pages?: Record<string, WikiPage> };
}

export interface WikiSummary {
  text: string;
  url: string;
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function trim_to_sentence(text: string): string {
  if (text.length <= description_max) return text;
  const cut = text.slice(0, description_max);
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('.\n'));
  return (end > description_max / 2 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, '') + '…').trim();
}

function clean_extract(text: string): string {
  return trim_to_sentence(
    text
      .replace(/\[\d+\]|\[citation needed\]/g, '')
      .replace(/\s*[—–]\s*/g, ', ')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .join('\n\n'),
  );
}

export async function find_song_summary(title: string, artist: string): Promise<WikiSummary | null> {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    generator: 'search',
    gsrsearch: `"${title}" ${artist} song`,
    gsrlimit: '6',
    gsrnamespace: '0',
    prop: 'extracts',
    exintro: '1',
    explaintext: '1',
    exlimit: 'max',
    redirects: '1',
  });
  let response: Response;
  try {
    response = await fetch(`${config.wikipedia_base_url}/w/api.php?${params}`, {
      headers: { 'User-Agent': `MusicBrowser/0.1 ( ${config.musicbrainz_contact} )`, Accept: 'application/json' },
      signal: AbortSignal.timeout(request_timeout_ms),
    });
  } catch (error) {
    console.error('wikipedia request failed:', error instanceof Error ? (error.cause ?? error) : error);
    throw new HttpError(502, 'could not reach wikipedia');
  }
  if (response.status === 429) throw new HttpError(429, 'wikipedia is busy. try again later.');
  if (!response.ok) throw new HttpError(502, `wikipedia returned status ${response.status}`);
  const data = (await response.json()) as WikiResponse;
  const pages = Object.values(data.query?.pages ?? {}).sort((a, b) => (a.index ?? 99) - (b.index ?? 99));
  const wanted_title = normalize(title);
  const wanted_artist = normalize(artist);
  for (const page of pages) {
    const page_title = normalize(page.title ?? '');
    const extract = page.extract?.trim() ?? '';
    if (!extract || !page_title.startsWith(wanted_title)) continue;
    const head = normalize(extract.slice(0, 600));
    if (!head.includes(wanted_artist)) continue;
    if (!/\b(song|single|track|ballad|recording)\b/.test(head)) continue;
    return { text: clean_extract(extract), url: `${config.wikipedia_base_url}/wiki/${encodeURIComponent((page.title ?? '').replace(/ /g, '_'))}` };
  }
  return null;
}
