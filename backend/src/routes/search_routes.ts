import { HttpError, send_json } from '../http_utils.js';
import { compare_text } from '../lookup.js';
import type { Router } from '../router.js';
import { get_db } from '../store.js';

const max_query_length = 100;
const max_results_per_type = 20;
const search_types = ['genres', 'artists', 'albums', 'songs'] as const;
type SearchType = (typeof search_types)[number];

function matches(query: string, ...fields: string[]): boolean {
  return fields.some((field) => field.toLowerCase().includes(query));
}

export function register_search_routes(router: Router): void {
  router.add('GET', '/api/search', async ({ req, res }) => {
    const params = new URL(req.url ?? '/', 'http://localhost').searchParams;
    const query = (params.get('q') ?? '').trim().toLowerCase();
    if (query.length < 2) throw new HttpError(400, 'search text must be at least 2 characters');
    if (query.length > max_query_length) throw new HttpError(400, `search text must be at most ${max_query_length} characters`);

    const type_param = params.get('type');
    if (type_param && !search_types.includes(type_param as SearchType)) {
      throw new HttpError(400, 'type must be genres, artists, albums or songs');
    }
    const genre_id = params.get('genre_id');
    const wants = (type: SearchType) => !type_param || type_param === type;

    const db = await get_db();
    if (genre_id && !db.genres.some((genre) => genre.id === genre_id)) throw new HttpError(404, 'genre not found');

    const artist_by_id = new Map(db.artists.map((artist) => [artist.id, artist]));
    const in_genre = (artist_id: string) => !genre_id || artist_by_id.get(artist_id)?.genre_id === genre_id;
    const limit = <T>(items: T[]) => items.slice(0, max_results_per_type);

    const genres = wants('genres') && !genre_id
      ? db.genres.filter((genre) => matches(query, genre.name, genre.description))
      : [];
    const artists = wants('artists')
      ? db.artists.filter(
          (artist) => (!genre_id || artist.genre_id === genre_id) && matches(query, artist.name, artist.bio),
        )
      : [];
    const albums = wants('albums')
      ? db.albums.filter((album) => in_genre(album.artist_id) && matches(query, album.title))
      : [];
    const songs = wants('songs')
      ? db.songs.filter((song) => in_genre(song.artist_id) && matches(query, song.title, song.writers, song.producers))
      : [];

    send_json(res, 200, {
      query,
      genres: limit(genres.sort((a, b) => compare_text(a.name, b.name))),
      artists: limit(artists.sort((a, b) => compare_text(a.name, b.name))).map((artist) => ({
        ...artist,
        genre_name: db.genres.find((genre) => genre.id === artist.genre_id)?.name ?? '',
      })),
      albums: limit(albums.sort((a, b) => compare_text(a.title, b.title))).map((album) => ({
        ...album,
        artist_name: artist_by_id.get(album.artist_id)?.name ?? '',
      })),
      songs: limit(songs.sort((a, b) => compare_text(a.title, b.title))).map((song) => ({
        id: song.id,
        title: song.title,
        artist_id: song.artist_id,
        artist_name: artist_by_id.get(song.artist_id)?.name ?? '',
        album_id: song.album_id,
      })),
    });
  });
}
