import { config } from './config.js';
import { find_track_id } from './deezer.js';
import { get_song_for_lookup, needs_preview_lookup, set_song_deezer_id } from './queries.js';
import { create_rate_limiter } from './rate_limit.js';

const error_cooldown_ms = 5 * 60 * 1000;
const in_flight = new Map<string, Promise<void>>();
const cooldown_until = new Map<string, number>();
const limiter = create_rate_limiter(config.lyrics_lookups_per_ip, config.lyrics_lookups_window_ms);

async function lookup(song_id: string): Promise<void> {
  const song = get_song_for_lookup(song_id);
  if (!song) return;
  try {
    const track_id = await find_track_id({ title: song.title, artist: song.artist_name, duration_seconds: song.duration_seconds });
    set_song_deezer_id(song_id, track_id);
  } catch (error) {
    cooldown_until.set(song_id, Date.now() + error_cooldown_ms);
    console.error('automatic preview lookup failed:', error instanceof Error ? error.message : error);
  }
}

export async function ensure_song_preview(song_id: string, ip: string): Promise<void> {
  if (!needs_preview_lookup(song_id)) return;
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
