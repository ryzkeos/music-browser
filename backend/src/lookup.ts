import { HttpError } from './http_utils.js';
import { get_album, get_artist, get_genre, get_song_summary } from './queries.js';
import type { Album, Artist, Genre, SongSummary } from './types.js';

export function get_genre_or_404(id: string): Genre {
  const genre = get_genre(id);
  if (!genre) throw new HttpError(404, 'genre not found');
  return genre;
}

export function get_artist_or_404(id: string): Artist {
  const artist = get_artist(id);
  if (!artist) throw new HttpError(404, 'artist not found');
  return artist;
}

export function get_album_or_404(id: string): Album {
  const album = get_album(id);
  if (!album) throw new HttpError(404, 'album not found');
  return album;
}

export function get_song_or_404(id: string): SongSummary {
  const song = get_song_summary(id);
  if (!song) throw new HttpError(404, 'song not found');
  return song;
}
