import { HttpError } from './http_utils.js';
import type { Album, Artist, Database, Genre, Song, SongSummary } from './types.js';

export function get_genre_or_404(db: Database, id: string): Genre {
  const genre = db.genres.find((item) => item.id === id);
  if (!genre) throw new HttpError(404, 'genre not found');
  return genre;
}

export function get_artist_or_404(db: Database, id: string): Artist {
  const artist = db.artists.find((item) => item.id === id);
  if (!artist) throw new HttpError(404, 'artist not found');
  return artist;
}

export function get_album_or_404(db: Database, id: string): Album {
  const album = db.albums.find((item) => item.id === id);
  if (!album) throw new HttpError(404, 'album not found');
  return album;
}

export function get_song_or_404(db: Database, id: string): Song {
  const song = db.songs.find((item) => item.id === id);
  if (!song) throw new HttpError(404, 'song not found');
  return song;
}

export function compare_text(a: string, b: string): number {
  return a.localeCompare(b, undefined, { sensitivity: 'base' });
}

export function to_song_summary(song: Song): SongSummary {
  const { lyrics, ...rest } = song;
  return { ...rest, has_lyrics: lyrics.trim().length > 0 };
}

export function sort_songs(songs: Song[]): Song[] {
  return [...songs].sort((a, b) => {
    const a_track = a.track_number ?? Number.MAX_SAFE_INTEGER;
    const b_track = b.track_number ?? Number.MAX_SAFE_INTEGER;
    if (a_track !== b_track) return a_track - b_track;
    return compare_text(a.title, b.title);
  });
}
