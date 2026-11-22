import { randomUUID } from 'node:crypto';
import { HttpError, send_empty, send_json, type Body } from '../http_utils.js';
import { get_album_or_404, get_artist_or_404, get_genre_or_404, get_song_or_404 } from '../lookup.js';
import type { Router } from '../router.js';
import { get_db, save_db } from '../store.js';
import type { Album, Artist, Database, Genre, Song } from '../types.js';
import { opt_int, opt_text, opt_url, req_text } from '../validate.js';

const admin = { admin: true };

function parse_genre_fields(body: Body): Omit<Genre, 'id'> {
  return {
    name: req_text(body, 'name', 80),
    description: opt_text(body, 'description', 1000),
  };
}

function assert_unique_genre_name(db: Database, name: string, own_id?: string): void {
  const taken = db.genres.some(
    (genre) => genre.id !== own_id && genre.name.toLowerCase() === name.toLowerCase(),
  );
  if (taken) throw new HttpError(409, 'a genre with that name already exists');
}

function parse_artist_fields(db: Database, body: Body): Omit<Artist, 'id'> {
  const genre = get_genre_ref(db, req_text(body, 'genre_id', 64));
  return {
    genre_id: genre.id,
    name: req_text(body, 'name', 120),
    bio: opt_text(body, 'bio', 4000),
    image_url: opt_url(body, 'image_url'),
  };
}

function get_genre_ref(db: Database, id: string): Genre {
  const genre = db.genres.find((item) => item.id === id);
  if (!genre) throw new HttpError(400, 'genre not found');
  return genre;
}

function get_artist_ref(db: Database, id: string): Artist {
  const artist = db.artists.find((item) => item.id === id);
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

function parse_song_fields(db: Database, body: Body, artist_id: string): Omit<Song, 'id' | 'artist_id' | 'lyrics'> {
  const album_ref = opt_text(body, 'album_id', 64);
  let album_id: string | null = null;
  if (album_ref) {
    const album = db.albums.find((item) => item.id === album_ref);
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
      const db = await get_db();
      const fields = parse_genre_fields(body);
      assert_unique_genre_name(db, fields.name);
      const genre: Genre = { id: randomUUID(), ...fields };
      db.genres.push(genre);
      await save_db();
      send_json(res, 201, genre);
    },
    admin,
  );

  router.add(
    'PUT',
    '/api/genres/:id',
    async ({ res, params, body }) => {
      const db = await get_db();
      const genre = get_genre_or_404(db, params.id!);
      const fields = parse_genre_fields(body);
      assert_unique_genre_name(db, fields.name, genre.id);
      Object.assign(genre, fields);
      await save_db();
      send_json(res, 200, genre);
    },
    admin,
  );

  router.add(
    'DELETE',
    '/api/genres/:id',
    async ({ res, params }) => {
      const db = await get_db();
      const genre = get_genre_or_404(db, params.id!);
      const artist_ids = new Set(db.artists.filter((artist) => artist.genre_id === genre.id).map((artist) => artist.id));
      db.songs = db.songs.filter((song) => !artist_ids.has(song.artist_id));
      db.albums = db.albums.filter((album) => !artist_ids.has(album.artist_id));
      db.artists = db.artists.filter((artist) => !artist_ids.has(artist.id));
      db.genres = db.genres.filter((item) => item.id !== genre.id);
      await save_db();
      send_empty(res);
    },
    admin,
  );

  router.add(
    'POST',
    '/api/artists',
    async ({ res, body }) => {
      const db = await get_db();
      const artist: Artist = { id: randomUUID(), ...parse_artist_fields(db, body) };
      db.artists.push(artist);
      await save_db();
      send_json(res, 201, artist);
    },
    admin,
  );

  router.add(
    'PUT',
    '/api/artists/:id',
    async ({ res, params, body }) => {
      const db = await get_db();
      const artist = get_artist_or_404(db, params.id!);
      Object.assign(artist, parse_artist_fields(db, body));
      await save_db();
      send_json(res, 200, artist);
    },
    admin,
  );

  router.add(
    'DELETE',
    '/api/artists/:id',
    async ({ res, params }) => {
      const db = await get_db();
      const artist = get_artist_or_404(db, params.id!);
      db.songs = db.songs.filter((song) => song.artist_id !== artist.id);
      db.albums = db.albums.filter((album) => album.artist_id !== artist.id);
      db.artists = db.artists.filter((item) => item.id !== artist.id);
      await save_db();
      send_empty(res);
    },
    admin,
  );

  router.add(
    'POST',
    '/api/albums',
    async ({ res, body }) => {
      const db = await get_db();
      const artist = get_artist_ref(db, req_text(body, 'artist_id', 64));
      const album: Album = { id: randomUUID(), artist_id: artist.id, ...parse_album_fields(body) };
      db.albums.push(album);
      await save_db();
      send_json(res, 201, album);
    },
    admin,
  );

  router.add(
    'PUT',
    '/api/albums/:id',
    async ({ res, params, body }) => {
      const db = await get_db();
      const album = get_album_or_404(db, params.id!);
      Object.assign(album, parse_album_fields(body));
      await save_db();
      send_json(res, 200, album);
    },
    admin,
  );

  router.add(
    'DELETE',
    '/api/albums/:id',
    async ({ res, params }) => {
      const db = await get_db();
      const album = get_album_or_404(db, params.id!);
      for (const song of db.songs) {
        if (song.album_id === album.id) song.album_id = null;
      }
      db.albums = db.albums.filter((item) => item.id !== album.id);
      await save_db();
      send_empty(res);
    },
    admin,
  );

  router.add(
    'POST',
    '/api/songs',
    async ({ res, body }) => {
      const db = await get_db();
      const artist = get_artist_ref(db, req_text(body, 'artist_id', 64));
      const song: Song = {
        id: randomUUID(),
        artist_id: artist.id,
        lyrics: '',
        ...parse_song_fields(db, body, artist.id),
      };
      db.songs.push(song);
      await save_db();
      send_json(res, 201, { id: song.id });
    },
    admin,
  );

  router.add(
    'PUT',
    '/api/songs/:id',
    async ({ res, params, body }) => {
      const db = await get_db();
      const song = get_song_or_404(db, params.id!);
      Object.assign(song, parse_song_fields(db, body, song.artist_id));
      await save_db();
      send_json(res, 200, { id: song.id });
    },
    admin,
  );

  router.add(
    'PUT',
    '/api/songs/:id/lyrics',
    async ({ res, params, body }) => {
      const db = await get_db();
      const song = get_song_or_404(db, params.id!);
      song.lyrics = opt_text(body, 'lyrics', 20000);
      await save_db();
      send_json(res, 200, { id: song.id });
    },
    admin,
  );

  router.add(
    'DELETE',
    '/api/songs/:id',
    async ({ res, params }) => {
      const db = await get_db();
      const song = get_song_or_404(db, params.id!);
      db.songs = db.songs.filter((item) => item.id !== song.id);
      await save_db();
      send_empty(res);
    },
    admin,
  );
}
