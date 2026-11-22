import { send_json } from '../http_utils.js';
import {
  compare_text,
  get_album_or_404,
  get_artist_or_404,
  get_genre_or_404,
  get_song_or_404,
  sort_songs,
  to_song_summary,
} from '../lookup.js';
import type { Router } from '../router.js';
import { get_db } from '../store.js';

export function register_public_routes(router: Router): void {
  router.add('GET', '/api/health', async ({ res }) => {
    send_json(res, 200, { status: 'ok' });
  });

  router.add('GET', '/api/genres', async ({ res }) => {
    const db = await get_db();
    const genres = db.genres
      .map((genre) => ({
        ...genre,
        artist_count: db.artists.filter((artist) => artist.genre_id === genre.id).length,
      }))
      .sort((a, b) => compare_text(a.name, b.name));
    send_json(res, 200, genres);
  });

  router.add('GET', '/api/genres/:id', async ({ res, params }) => {
    const db = await get_db();
    const genre = get_genre_or_404(db, params.id!);
    const artists = db.artists
      .filter((artist) => artist.genre_id === genre.id)
      .map((artist) => ({
        ...artist,
        album_count: db.albums.filter((album) => album.artist_id === artist.id).length,
        song_count: db.songs.filter((song) => song.artist_id === artist.id).length,
      }))
      .sort((a, b) => compare_text(a.name, b.name));
    send_json(res, 200, { genre, artists });
  });

  router.add('GET', '/api/artists/:id', async ({ res, params }) => {
    const db = await get_db();
    const artist = get_artist_or_404(db, params.id!);
    const genre = get_genre_or_404(db, artist.genre_id);
    const albums = db.albums
      .filter((album) => album.artist_id === artist.id)
      .map((album) => ({
        ...album,
        song_count: db.songs.filter((song) => song.album_id === album.id).length,
      }))
      .sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || compare_text(a.title, b.title));
    const songs = db.songs
      .filter((song) => song.artist_id === artist.id)
      .sort((a, b) => compare_text(a.title, b.title))
      .map(to_song_summary);
    send_json(res, 200, { artist, genre, albums, songs });
  });

  router.add('GET', '/api/albums/:id', async ({ res, params }) => {
    const db = await get_db();
    const album = get_album_or_404(db, params.id!);
    const artist = get_artist_or_404(db, album.artist_id);
    const genre = get_genre_or_404(db, artist.genre_id);
    const songs = sort_songs(db.songs.filter((song) => song.album_id === album.id)).map(to_song_summary);
    send_json(res, 200, { album, artist, genre, songs });
  });

  router.add('GET', '/api/songs/:id', async ({ res, params }) => {
    const db = await get_db();
    const song = get_song_or_404(db, params.id!);
    const artist = get_artist_or_404(db, song.artist_id);
    const genre = get_genre_or_404(db, artist.genre_id);
    const album = song.album_id ? get_album_or_404(db, song.album_id) : null;
    const artist_albums = db.albums
      .filter((item) => item.artist_id === artist.id)
      .sort((a, b) => compare_text(a.title, b.title));
    send_json(res, 200, { song: to_song_summary(song), artist, genre, album, artist_albums });
  });

  router.add('GET', '/api/songs/:id/lyrics', async ({ res, params }) => {
    const db = await get_db();
    const song = get_song_or_404(db, params.id!);
    const artist = get_artist_or_404(db, song.artist_id);
    const genre = get_genre_or_404(db, artist.genre_id);
    send_json(res, 200, { song: to_song_summary(song), artist, genre, lyrics: song.lyrics });
  });
}
