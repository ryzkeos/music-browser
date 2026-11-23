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
  mbid?: string;
}

export interface Album {
  id: string;
  artist_id: string;
  title: string;
  year: number | null;
  cover_url: string;
  mbid?: string;
}

export interface Song {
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
  lyrics: string;
  mbid?: string;
}

export type UserRole = 'admin' | 'user';

export interface User {
  id: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

export type PublicUser = Omit<User, 'password_hash'>;

export interface Database {
  genres: Genre[];
  artists: Artist[];
  albums: Album[];
  songs: Song[];
  users: User[];
}

export type SongSummary = Omit<Song, 'lyrics'> & { has_lyrics: boolean };
