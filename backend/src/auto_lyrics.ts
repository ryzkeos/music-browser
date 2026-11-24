import { config } from './config.js';
import { find_lyrics } from './lrclib.js';
import { get_song_for_lookup, mark_lyrics_checked, needs_lyrics_lookup, set_song_lyrics } from './queries.js';
import { create_rate_limiter } from './rate_limit.js';

const error_cooldown_ms = 5 * 60 * 1000;
const in_flight = new Map<string, Promise<void>>();
const cooldown_until = new Map<string, number>();
const limiter = create_rate_limiter(config.lyrics_lookups_per_ip, config.lyrics_lookups_window_ms);

async function lookup(song_id: string): Promise<void> {
  const song = get_song_for_lookup(song_id);
  if (!song) return;
  try {
    const result = await find_lyrics({
      title: song.title,
      artist: song.artist_name,
      album: song.album_title ?? '',
      duration_seconds: song.duration_seconds,
    });
    if (result.status === 'found') set_song_lyrics(song_id, result.lyrics);
    else mark_lyrics_checked(song_id);
  } catch (error) {
    cooldown_until.set(song_id, Date.now() + error_cooldown_ms);
    console.error('automatic lyrics lookup failed:', error instanceof Error ? error.message : error);
  }
}

export async function ensure_lyrics(song_id: string, ip: string): Promise<void> {
  if (!needs_lyrics_lookup(song_id)) return;
  let pending = in_flight.get(song_id);
  if (!pending) {
    if ((cooldown_until.get(song_id) ?? 0) > Date.now()) return;
    if (!limiter.is_allowed(ip)) return;
    limiter.record(ip);
    pending = lookup(song_id).finally(() => in_flight.delete(song_id));
    in_flight.set(song_id, pending);
  }
  await Promise.race([pending, new Promise<void>((resolve) => setTimeout(resolve, config.lyrics_lookup_wait_ms))]);
}
