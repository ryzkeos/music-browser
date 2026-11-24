import { is_ai_configured } from './ai.js';
import { config } from './config.js';
import { generate_description } from './descriptions.js';
import { needs_description_lookup, set_song_description } from './queries.js';
import { create_rate_limiter } from './rate_limit.js';

const error_cooldown_ms = 5 * 60 * 1000;
const in_flight = new Map<string, Promise<void>>();
const cooldown_until = new Map<string, number>();
const limiter = create_rate_limiter(config.lyrics_lookups_per_ip, config.lyrics_lookups_window_ms);

async function write(song_id: string): Promise<void> {
  try {
    set_song_description(song_id, await generate_description('song', song_id));
  } catch (error) {
    cooldown_until.set(song_id, Date.now() + error_cooldown_ms);
    console.error('automatic song description failed:', error instanceof Error ? error.message : error);
  }
}

export async function ensure_song_description(song_id: string, ip: string): Promise<void> {
  if (!is_ai_configured() || !needs_description_lookup(song_id)) return;
  let pending = in_flight.get(song_id);
  if (!pending) {
    if ((cooldown_until.get(song_id) ?? 0) > Date.now()) return;
    if (!limiter.is_allowed(ip)) return;
    limiter.record(ip);
    pending = write(song_id).finally(() => in_flight.delete(song_id));
    in_flight.set(song_id, pending);
  }
  await Promise.race([pending, new Promise<void>((resolve) => setTimeout(resolve, config.lyrics_lookup_wait_ms))]);
}
