import { config } from './config.js';
import { HttpError } from './http_utils.js';

const request_timeout_ms = 10000;

interface YoutubeSearch {
  items?: { id?: { videoId?: string } }[];
}

export function is_youtube_configured(): boolean {
  return Boolean(config.youtube_api_key);
}

export async function find_video_id(title: string, artist: string): Promise<string | null> {
  const params = new URLSearchParams({
    part: 'snippet',
    type: 'video',
    videoEmbeddable: 'true',
    videoCategoryId: '10',
    maxResults: '1',
    q: `${artist} ${title} official audio`,
  });
  let response: Response;
  try {
    response = await fetch(`${config.youtube_base_url}/search?${params}`, {
      headers: { 'x-goog-api-key': config.youtube_api_key, Accept: 'application/json' },
      signal: AbortSignal.timeout(request_timeout_ms),
    });
  } catch (error) {
    console.error('youtube request failed:', error instanceof Error ? (error.cause ?? error) : error);
    throw new HttpError(502, 'could not reach youtube');
  }
  if (response.status === 403 || response.status === 429) throw new HttpError(429, 'youtube quota reached or key rejected');
  if (!response.ok) throw new HttpError(502, `youtube returned status ${response.status}`);
  const id = ((await response.json()) as YoutubeSearch).items?.[0]?.id?.videoId;
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}
