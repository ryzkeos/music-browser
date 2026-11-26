import { randomUUID } from 'node:crypto';
import { HttpError, send_empty, send_json, type Body } from '../http_utils.js';
import { get_album_or_404, get_artist_or_404, get_genre_or_404, get_song_or_404 } from '../lookup.js';
import {
  delete_album,
  delete_artist,
  delete_genre,
  delete_song,
  find_genre_by_name,
  get_album,
  get_artist,
  get_genre,
  insert_album,
  insert_artist,
  insert_genre,
  insert_song,
  set_song_lyrics,
  update_album,
  update_artist,
  update_genre,
  update_song,
} from '../queries.js';
import { find_lyrics } from '../lrclib.js';
import type { Router } from '../router.js';
import type { Album, Artist, Genre, Song } from '../types.js';
import { opt_int, opt_text, opt_url, req_text } from '../validate.js';

const admin = { admin: true };

function parse_genre_fields(body: Body): Omit<Genre, 'id'> {
  return {
    name: req_text(body, 'name', 80),
    description: opt_text(body, 'description', 1000),
  };
}

function assert_unique_genre_name(name: string, own_id?: string): void {
  const existing = find_genre_by_name(name);
  if (existing && existing.id !== own_id) throw new HttpError(409, 'a genre with that name already exists');
}

function parse_artist_fields(body: Body): Omit<Artist, 'id'> {
  const genre = get_genre(req_text(body, 'genre_id', 64));
  if (!genre) throw new HttpError(400, 'genre not found');
  return {
    genre_id: genre.id,
    name: req_text(body, 'name', 120),
    bio: opt_text(body, 'bio', 4000),
    image_url: opt_url(body, 'image_url'),
  };
}

function get_artist_ref(id: string): Artist {
  const artist = get_artist(id);
  if (!artist) throw new HttpError(400, 'artist not found');
  return artist;
}

function parse_album_fields(body: Body): Omit<Album, 'id' | 'artist_id'> {
  return {
    title: req_text(body, 'title', 160),
    year: opt_int(body, 'year', 0, 3000),
    cover_url: opt_url(body, 'cover_url'),
  };
}

function parse_song_fields(body: Body, artist_id: string): Omit<Song, 'id' | 'artist_id' | 'lyrics' | 'mbid'> {
  const album_ref = opt_text(body, 'album_id', 64);
  let album_id: string | null = null;
  if (album_ref) {
    const album = get_album(album_ref);
    if (!album || album.artist_id !== artist_id) {
      throw new HttpError(400, 'album does not belong to this artist');
    }
    album_id = album.id;
  }
  return {
    album_id,
    title: req_text(body, 'title', 160),
    track_number: opt_int(body, 'track_number', 1, 999),
    duration_seconds: opt_int(body, 'duration_seconds', 1, 86400),
    year: opt_int(body, 'year', 0, 3000),
    writers: opt_text(body, 'writers', 300),
    producers: opt_text(body, 'producers', 300),
    description: opt_text(body, 'description', 2000),
  };
}

export function register_admin_routes(router: Router): void {
  router.add(
    'POST',
    '/api/genres',
    async ({ res, body }) => {
      const fields = parse_genre_fields(body);
      assert_unique_genre_name(fields.name);
      const genre: Genre = { id: randomUUID(), ...fields };
      insert_genre(genre);
      send_json(res, 201, genre);
    },
    admin,
  );

  router.add(
    'PUT',
    '/api/genres/:id',
    async ({ res, params, body }) => {
      const genre = get_genre_or_404(params.id!);
      const fields = parse_genre_fields(body);
      assert_unique_genre_name(fields.name, genre.id);
      update_genre(genre.id, fields.name, fields.description);
      send_json(res, 200, { ...genre, ...fields });
    },
    admin,
  );

  router.add(
    'DELETE',
    '/api/genres/:id',
    async ({ res, params }) => {
      delete_genre(get_genre_or_404(params.id!).id);
      send_empty(res);
    },
    admin,
  );

  router.add(
    'POST',
    '/api/artists',
    async ({ res, body }) => {
      const artist: Artist = { id: randomUUID(), ...parse_artist_fields(body) };
      insert_artist(artist);
      send_json(res, 201, artist);
    },
    admin,
  );

  router.add(
    'PUT',
    '/api/artists/:id',
    async ({ res, params, body }) => {
      const artist = get_artist_or_404(params.id!);
      const fields = parse_artist_fields(body);
      update_artist(artist.id, fields);
      send_json(res, 200, { ...artist, ...fields });
    },
    admin,
  );

  router.add(
    'DELETE',
    '/api/artists/:id',
    async ({ res, params }) => {
      delete_artist(get_artist_or_404(params.id!).id);
      send_empty(res);
    },
    admin,
  );

  router.add(
    'POST',
    '/api/albums',
    async ({ res, body }) => {
      const artist = get_artist_ref(req_text(body, 'artist_id', 64));
      const album: Album = { id: randomUUID(), artist_id: artist.id, ...parse_album_fields(body) };
      insert_album(album);
      send_json(res, 201, album);
    },
    admin,
  );

  router.add(
    'PUT',
    '/api/albums/:id',
    async ({ res, params, body }) => {
      const album = get_album_or_404(params.id!);
      const fields = parse_album_fields(body);
      update_album(album.id, fields);
      send_json(res, 200, { ...album, ...fields });
    },
    admin,
  );

  router.add(
    'DELETE',
    '/api/albums/:id',
    async ({ res, params }) => {
      delete_album(get_album_or_404(params.id!).id);
      send_empty(res);
    },
    admin,
  );

  router.add(
    'POST',
    '/api/songs',
    async ({ res, body }) => {
      const artist = get_artist_ref(req_text(body, 'artist_id', 64));
      const song: Song = { id: randomUUID(), artist_id: artist.id, lyrics: '', ...parse_song_fields(body, artist.id) };
      insert_song(song);
      send_json(res, 201, { id: song.id });
    },
    admin,
  );

  router.add(
    'PUT',
    '/api/songs/:id',
    async ({ res, params, body }) => {
      const song = get_song_or_404(params.id!);
      update_song(song.id, parse_song_fields(body, song.artist_id));
      send_json(res, 200, { id: song.id });
    },
    admin,
  );

  router.add(
    'PUT',
    '/api/songs/:id/lyrics',
    async ({ res, params, body }) => {
      const song = get_song_or_404(params.id!);
      set_song_lyrics(song.id, opt_text(body, 'lyrics', 20000));
      send_json(res, 200, { id: song.id });
    },
    admin,
  );

  router.add(
    'POST',
    '/api/songs/:id/lyrics/import',
    async ({ res, params }) => {
      const song = get_song_or_404(params.id!);
      const artist = get_artist_or_404(song.artist_id);
      const album = song.album_id ? get_album_or_404(song.album_id) : null;
      const result = await find_lyrics({
        title: song.title,
        artist: artist.name,
        album: album?.title ?? '',
        duration_seconds: song.duration_seconds,
      });
      send_json(res, 200, result);
    },
    { admin: true, body: false },
  );

  router.add(
    'DELETE',
    '/api/songs/:id',
    async ({ res, params }) => {
      delete_song(get_song_or_404(params.id!).id);
      send_empty(res);
    },
    admin,
  );
}
