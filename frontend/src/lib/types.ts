export interface Genre {
  id: string;
  name: string;
  description: string;
}

export interface Artist {
  id: string;
  genre_id: string;
  name: string;
  bio: string;
  image_url: string;
}

export interface Album {
  id: string;
  artist_id: string;
  title: string;
  year: number | null;
  cover_url: string;
}

export interface SongSummary {
  id: string;
  artist_id: string;
  album_id: string | null;
  title: string;
  track_number: number | null;
  duration_seconds: number | null;
  year: number | null;
  writers: string;
  producers: string;
  description: string;
  has_lyrics: boolean;
  has_preview: boolean;
  description_source: string | null;
  youtube_id: string | null;
}

export type GenreListItem = Genre & { artist_count: number };
export type ArtistListItem = Artist & { album_count: number; song_count: number };
export type AlbumListItem = Album & { song_count: number };

export interface GenreDetail {
  genre: Genre;
  artists: ArtistListItem[];
}

export interface ArtistDetail {
  artist: Artist;
  genre: Genre;
  albums: AlbumListItem[];
  songs: SongSummary[];
}

export interface AlbumDetail {
  album: Album;
  artist: Artist;
  genre: Genre;
  songs: SongSummary[];
}

export interface SongDetail {
  song: SongSummary;
  artist: Artist;
  genre: Genre;
  album: Album | null;
  artist_albums: Album[];
}

export type LyricsImportResult =
  | { status: 'found'; lyrics: string; truncated: boolean }
  | { status: 'instrumental' }
  | { status: 'not_found' };

export interface LyricsDetail {
  song: SongSummary;
  artist: Artist;
  genre: Genre;
  lyrics: string;
}

export interface SearchSong {
  id: string;
  title: string;
  artist_id: string;
  artist_name: string;
  album_id: string | null;
}

export interface SearchResults {
  query: string;
  genres: Genre[];
  artists: (Artist & { genre_name: string })[];
  albums: (Album & { artist_name: string })[];
  songs: SearchSong[];
}

export type SearchType = 'genres' | 'artists' | 'albums' | 'songs';

export type UserRole = 'admin' | 'user';

export interface AppUser {
  id: string;
  email: string;
  name: string;
  avatar_url: string;
  role: UserRole;
  created_at: string;
}

export interface ArtistCandidate {
  mbid: string;
  name: string;
  type: string;
  country: string;
  disambiguation: string;
  years: string;
  tags: string[];
  score: number;
}

export interface ImportJob {
  id: string;
  status: 'running' | 'done' | 'error' | 'stopped';
  step: string;
  done: number;
  total: number;
  artist_id: string | null;
  artist_name: string;
  artists_total: number;
  artists_done: number;
  added_albums: number;
  added_songs: number;
  skipped_albums: number;
  warnings: string[];
  error: string | null;
}
