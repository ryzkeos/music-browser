import { ensure_song_description } from '../auto_description.js';
import { ensure_song_preview } from '../auto_preview.js';
import { ensure_song_youtube } from '../auto_youtube.js';
import { get_preview_url } from '../deezer.js';
import { create_rate_limiter } from '../rate_limit.js';
import { config } from '../config.js';
import { ensure_lyrics } from '../auto_lyrics.js';
import { HttpError, send_json } from '../http_utils.js';
import { get_album_or_404, get_artist_or_404, get_genre_or_404, get_song_or_404 } from '../lookup.js';
import {
  get_song_deezer_id,
  get_song_lyrics,
  list_albums_by_title,
  list_albums_of_artist,
  list_artists_in_genre,
  list_genres,
  list_songs_of_album,
  list_songs_of_artist,
} from '../queries.js';
import type { Router } from '../router.js';

export function register_public_routes(router: Router): void {
  router.add('GET', '/api/health', async ({ res }) => {
    send_json(res, 200, { status: 'ok' });
  });

  router.add('GET', '/api/genres', async ({ res }) => {
    send_json(res, 200, list_genres());
  });

  router.add('GET', '/api/genres/:id', async ({ res, params }) => {
    const genre = get_genre_or_404(params.id!);
    send_json(res, 200, { genre, artists: list_artists_in_genre(genre.id) });
  });

  router.add('GET', '/api/artists/:id', async ({ res, params }) => {
    const artist = get_artist_or_404(params.id!);
    const genre = get_genre_or_404(artist.genre_id);
    send_json(res, 200, { artist, genre, albums: list_albums_of_artist(artist.id), songs: list_songs_of_artist(artist.id) });
  });

  router.add('GET', '/api/albums/:id', async ({ res, params }) => {
    const album = get_album_or_404(params.id!);
    const artist = get_artist_or_404(album.artist_id);
    const genre = get_genre_or_404(artist.genre_id);
    send_json(res, 200, { album, artist, genre, songs: list_songs_of_album(album.id) });
  });

  router.add('GET', '/api/songs/:id', async ({ req, res, params }) => {
    get_song_or_404(params.id!);
    const ip = req.socket.remoteAddress ?? 'unknown';
    await Promise.all([
      ensure_lyrics(params.id!, ip),
      ensure_song_description(params.id!, ip),
      ensure_song_preview(params.id!, ip),
      ensure_song_youtube(params.id!, ip),
    ]);
    const song = get_song_or_404(params.id!);
    const artist = get_artist_or_404(song.artist_id);
    const genre = get_genre_or_404(artist.genre_id);
    const album = song.album_id ? get_album_or_404(song.album_id) : null;
    send_json(res, 200, { song, artist, genre, album, artist_albums: list_albums_by_title(artist.id) });
  });

  const preview_limiter = create_rate_limiter(60, config.lyrics_lookups_window_ms);

  router.add('GET', '/api/songs/:id/preview', async ({ req, res, params }) => {
    const song = get_song_or_404(params.id!);
    const track_id = get_song_deezer_id(song.id);
    if (!track_id) throw new HttpError(404, 'no preview for this song');
    const ip = req.socket.remoteAddress ?? 'unknown';
    if (!preview_limiter.is_allowed(ip)) throw new HttpError(429, 'too many preview requests. try again later.');
    preview_limiter.record(ip);
    const url = await get_preview_url(track_id);
    if (!url) throw new HttpError(404, 'no preview for this song');
    send_json(res, 200, { url });
  });

  router.add('GET', '/api/songs/:id/lyrics', async ({ req, res, params }) => {
    get_song_or_404(params.id!);
    await ensure_lyrics(params.id!, req.socket.remoteAddress ?? 'unknown');
    const song = get_song_or_404(params.id!);
    const artist = get_artist_or_404(song.artist_id);
    const genre = get_genre_or_404(artist.genre_id);
    send_json(res, 200, { song, artist, genre, lyrics: get_song_lyrics(song.id) ?? '' });
  });
}
