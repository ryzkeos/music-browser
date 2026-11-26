import { db, type Params } from './database.js';
import type { Album, Artist, Genre, PublicUser, Song, SongSummary, User } from './types.js';

type Row = Record<string, unknown>;

function all<T>(sql: string, ...params: Params): T[] {
  return db.prepare(sql).all(...params) as unknown as T[];
}

function one<T>(sql: string, ...params: Params): T | undefined {
  return db.prepare(sql).get(...params) as unknown as T | undefined;
}

function exec(sql: string, ...params: Params): void {
  db.prepare(sql).run(...params);
}

const genre_cols = 'id, name, description';
const artist_cols = 'id, genre_id, name, bio, image_url';
const album_cols = 'id, artist_id, title, year, cover_url';
const song_summary_cols =
  'id, artist_id, album_id, title, track_number, duration_seconds, year, writers, producers, description, description_source, youtube_id, (length(trim(lyrics)) > 0) AS has_lyrics, (deezer_id IS NOT NULL) AS has_preview';

function to_summary(row: Row): SongSummary {
  return { ...(row as unknown as SongSummary), has_lyrics: Boolean(row.has_lyrics), has_preview: Boolean(row.has_preview) };
}

export type GenreListItem = Genre & { artist_count: number };
export type ArtistListItem = Artist & { album_count: number; song_count: number };
export type AlbumListItem = Album & { song_count: number };

export function list_genres(): GenreListItem[] {
  return all(
    `SELECT g.id, g.name, g.description, (SELECT COUNT(*) FROM artists a WHERE a.genre_id = g.id) AS artist_count
     FROM genres g ORDER BY g.name COLLATE NOCASE`,
  );
}

export function get_genre(id: string): Genre | undefined {
  return one(`SELECT ${genre_cols} FROM genres WHERE id = ?`, id);
}

export function find_genre_by_name(name: string): Genre | undefined {
  return one(`SELECT ${genre_cols} FROM genres WHERE name = ?`, name);
}

export function insert_genre(genre: Genre): void {
  exec('INSERT INTO genres (id, name, description) VALUES (?, ?, ?)', genre.id, genre.name, genre.description);
}

export function update_genre(id: string, name: string, description: string): void {
  exec('UPDATE genres SET name = ?, description = ? WHERE id = ?', name, description, id);
}

export function delete_genre(id: string): void {
  exec('DELETE FROM genres WHERE id = ?', id);
}

export function list_artists_in_genre(genre_id: string): ArtistListItem[] {
  return all(
    `SELECT ${artist_cols},
       (SELECT COUNT(*) FROM albums b WHERE b.artist_id = artists.id) AS album_count,
       (SELECT COUNT(*) FROM songs s WHERE s.artist_id = artists.id) AS song_count
     FROM artists WHERE genre_id = ? ORDER BY name COLLATE NOCASE`,
    genre_id,
  );
}

export function get_artist(id: string): Artist | undefined {
  return one(`SELECT ${artist_cols} FROM artists WHERE id = ?`, id);
}

export function set_artist_image(id: string, image_url: string): void {
  exec('UPDATE artists SET image_url = ? WHERE id = ?', image_url, id);
}

export function list_artists_missing_image(): { id: string; name: string; mbid: string | null }[] {
  return all("SELECT id, name, mbid FROM artists WHERE image_url = '' ORDER BY name COLLATE NOCASE");
}

export function list_all_genres(): Genre[] {
  return all(`SELECT ${genre_cols} FROM genres ORDER BY name COLLATE NOCASE`);
}

export function list_genres_missing_description(): Genre[] {
  return all(`SELECT ${genre_cols} FROM genres WHERE length(trim(description)) = 0 ORDER BY name COLLATE NOCASE`);
}

export function set_genre_description(id: string, description: string): void {
  exec('UPDATE genres SET description = ? WHERE id = ?', description, id);
}

export function get_song_for_description(id: string):
  | { title: string; year: number | null; writers: string; producers: string; artist_name: string; album_title: string | null }
  | undefined {
  return one(
    `SELECT s.title, s.year, s.writers, s.producers, a.name AS artist_name, b.title AS album_title
     FROM songs s JOIN artists a ON a.id = s.artist_id LEFT JOIN albums b ON b.id = s.album_id WHERE s.id = ?`,
    id,
  );
}

export function find_artist_by_mbid(mbid: string): Artist | undefined {
  return one(`SELECT ${artist_cols} FROM artists WHERE mbid = ?`, mbid);
}

export function insert_artist(artist: Artist & { mbid?: string }): void {
  exec(
    'INSERT INTO artists (id, genre_id, name, bio, image_url, mbid) VALUES (?, ?, ?, ?, ?, ?)',
    artist.id,
    artist.genre_id,
    artist.name,
    artist.bio,
    artist.image_url,
    artist.mbid ?? null,
  );
}

export function update_artist(id: string, fields: Omit<Artist, 'id'>): void {
  exec('UPDATE artists SET genre_id = ?, name = ?, bio = ?, image_url = ? WHERE id = ?', fields.genre_id, fields.name, fields.bio, fields.image_url, id);
}

export function delete_artist(id: string): void {
  exec('DELETE FROM artists WHERE id = ?', id);
}

export function list_albums_of_artist(artist_id: string): AlbumListItem[] {
  return all(
    `SELECT ${album_cols}, (SELECT COUNT(*) FROM songs s WHERE s.album_id = albums.id) AS song_count
     FROM albums WHERE artist_id = ? ORDER BY COALESCE(year, 0) DESC, title COLLATE NOCASE`,
    artist_id,
  );
}

export function list_albums_by_title(artist_id: string): Album[] {
  return all(`SELECT ${album_cols} FROM albums WHERE artist_id = ? ORDER BY title COLLATE NOCASE`, artist_id);
}

export function get_album(id: string): Album | undefined {
  return one(`SELECT ${album_cols} FROM albums WHERE id = ?`, id);
}

export function find_album_for_import(artist_id: string, mbid: string, title: string): Album | undefined {
  return one(`SELECT ${album_cols} FROM albums WHERE artist_id = ? AND (mbid = ? OR title = ? COLLATE NOCASE)`, artist_id, mbid, title);
}

export function insert_album(album: Album & { mbid?: string }): void {
  exec(
    'INSERT INTO albums (id, artist_id, title, year, cover_url, mbid) VALUES (?, ?, ?, ?, ?, ?)',
    album.id,
    album.artist_id,
    album.title,
    album.year,
    album.cover_url,
    album.mbid ?? null,
  );
}

export function update_album(id: string, fields: Pick<Album, 'title' | 'year' | 'cover_url'>): void {
  exec('UPDATE albums SET title = ?, year = ?, cover_url = ? WHERE id = ?', fields.title, fields.year, fields.cover_url, id);
}

export function delete_album(id: string): void {
  exec('DELETE FROM albums WHERE id = ?', id);
}

export function list_songs_of_artist(artist_id: string): SongSummary[] {
  return all<Row>(`SELECT ${song_summary_cols} FROM songs WHERE artist_id = ? ORDER BY title COLLATE NOCASE`, artist_id).map(to_summary);
}

export function list_songs_of_album(album_id: string): SongSummary[] {
  return all<Row>(
    `SELECT ${song_summary_cols} FROM songs WHERE album_id = ?
     ORDER BY track_number IS NULL, track_number, title COLLATE NOCASE`,
    album_id,
  ).map(to_summary);
}

export function get_song_summary(id: string): SongSummary | undefined {
  const row = one<Row>(`SELECT ${song_summary_cols} FROM songs WHERE id = ?`, id);
  return row ? to_summary(row) : undefined;
}

export function get_song_lyrics(id: string): string | undefined {
  return one<{ lyrics: string }>('SELECT lyrics FROM songs WHERE id = ?', id)?.lyrics;
}

export function insert_song(song: Song): void {
  exec(
    `INSERT INTO songs (id, artist_id, album_id, title, track_number, duration_seconds, year, writers, producers, description, lyrics, mbid)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    song.id,
    song.artist_id,
    song.album_id,
    song.title,
    song.track_number,
    song.duration_seconds,
    song.year,
    song.writers,
    song.producers,
    song.description,
    song.lyrics,
    song.mbid ?? null,
  );
}

export function update_song(id: string, fields: Omit<Song, 'id' | 'artist_id' | 'lyrics' | 'mbid'>): void {
  exec(
    `UPDATE songs SET album_id = ?, title = ?, track_number = ?, duration_seconds = ?, year = ?, writers = ?, producers = ?, description = ?,
       description_checked_at = ?,
       wiki_checked_at = ?,
       description_source = CASE WHEN description = ? THEN description_source ELSE NULL END,
       deezer_id = CASE WHEN title = ? THEN deezer_id ELSE NULL END,
       deezer_checked_at = CASE WHEN title = ? THEN deezer_checked_at ELSE NULL END
     WHERE id = ?`,
    fields.album_id,
    fields.title,
    fields.track_number,
    fields.duration_seconds,
    fields.year,
    fields.writers,
    fields.producers,
    fields.description,
    new Date().toISOString(),
    new Date().toISOString(),
    fields.description,
    fields.title,
    fields.title,
    id,
  );
}

export function needs_preview_lookup(id: string): boolean {
  const row = one<{ needs: number }>('SELECT (deezer_checked_at IS NULL) AS needs FROM songs WHERE id = ?', id);
  return Boolean(row?.needs);
}

export function set_song_deezer_id(id: string, deezer_id: string | null): void {
  exec('UPDATE songs SET deezer_id = ?, deezer_checked_at = ? WHERE id = ?', deezer_id, new Date().toISOString(), id);
}

export function get_song_deezer_id(id: string): string | null {
  return one<{ deezer_id: string | null }>('SELECT deezer_id FROM songs WHERE id = ?', id)?.deezer_id ?? null;
}

export function set_song_description(id: string, description: string): void {
  exec('UPDATE songs SET description = ?, description_checked_at = ? WHERE id = ?', description, new Date().toISOString(), id);
}

export function needs_description_lookup(id: string): boolean {
  const row = one<{ needs: number }>(
    'SELECT (length(trim(description)) = 0 AND description_checked_at IS NULL) AS needs FROM songs WHERE id = ?',
    id,
  );
  return Boolean(row?.needs);
}

export function set_song_lyrics(id: string, lyrics: string): void {
  exec('UPDATE songs SET lyrics = ?, lyrics_checked_at = ? WHERE id = ?', lyrics, new Date().toISOString(), id);
}

export function mark_lyrics_checked(id: string): void {
  exec('UPDATE songs SET lyrics_checked_at = ? WHERE id = ?', new Date().toISOString(), id);
}

export function needs_lyrics_lookup(id: string): boolean {
  const row = one<{ needs: number }>(
    'SELECT (length(trim(lyrics)) = 0 AND lyrics_checked_at IS NULL) AS needs FROM songs WHERE id = ?',
    id,
  );
  return Boolean(row?.needs);
}

export function get_song_for_lookup(id: string): { title: string; duration_seconds: number | null; artist_name: string; album_title: string | null } | undefined {
  return one(
    `SELECT s.title, s.duration_seconds, a.name AS artist_name, b.title AS album_title
     FROM songs s JOIN artists a ON a.id = s.artist_id LEFT JOIN albums b ON b.id = s.album_id WHERE s.id = ?`,
    id,
  );
}

export function delete_song(id: string): void {
  exec('DELETE FROM songs WHERE id = ?', id);
}

function like_pattern(query: string): string {
  return `%${query.replace(/[\\%_]/g, '\\$&')}%`;
}

export interface SearchOptions {
  query: string;
  type: string | null;
  genre_id: string | null;
  limit: number;
}

export function search_all(options: SearchOptions) {
  const pattern = like_pattern(options.query.toLowerCase());
  const wants = (type: string) => !options.type || options.type === type;
  const genre = options.genre_id;

  const genres = wants('genres') && !genre
    ? all<Genre>(
        `SELECT ${genre_cols} FROM genres
         WHERE ulower(name) LIKE ? ESCAPE '\\' OR ulower(description) LIKE ? ESCAPE '\\'
         ORDER BY name COLLATE NOCASE LIMIT ?`,
        pattern,
        pattern,
        options.limit,
      )
    : [];

  const artists = wants('artists')
    ? all<Artist & { genre_name: string }>(
        `SELECT a.id, a.genre_id, a.name, a.bio, a.image_url, g.name AS genre_name
         FROM artists a JOIN genres g ON g.id = a.genre_id
         WHERE (? IS NULL OR a.genre_id = ?) AND (ulower(a.name) LIKE ? ESCAPE '\\' OR ulower(a.bio) LIKE ? ESCAPE '\\')
         ORDER BY a.name COLLATE NOCASE LIMIT ?`,
        genre,
        genre,
        pattern,
        pattern,
        options.limit,
      )
    : [];

  const albums = wants('albums')
    ? all<Album & { artist_name: string }>(
        `SELECT b.id, b.artist_id, b.title, b.year, b.cover_url, a.name AS artist_name
         FROM albums b JOIN artists a ON a.id = b.artist_id
         WHERE (? IS NULL OR a.genre_id = ?) AND ulower(b.title) LIKE ? ESCAPE '\\'
         ORDER BY b.title COLLATE NOCASE LIMIT ?`,
        genre,
        genre,
        pattern,
        options.limit,
      )
    : [];

  const songs = wants('songs')
    ? all<{ id: string; title: string; artist_id: string; artist_name: string; album_id: string | null }>(
        `SELECT s.id, s.title, s.artist_id, a.name AS artist_name, s.album_id
         FROM songs s JOIN artists a ON a.id = s.artist_id
         WHERE (? IS NULL OR a.genre_id = ?)
           AND (ulower(s.title) LIKE ? ESCAPE '\\' OR ulower(s.writers) LIKE ? ESCAPE '\\' OR ulower(s.producers) LIKE ? ESCAPE '\\')
         ORDER BY s.title COLLATE NOCASE LIMIT ?`,
        genre,
        genre,
        pattern,
        pattern,
        pattern,
        options.limit,
      )
    : [];

  return { genres, artists, albums, songs };
}

export function list_users(): PublicUser[] {
  return all('SELECT id, email, name, avatar_url, role, created_at FROM users ORDER BY created_at, email');
}

export function find_user_by_email(email: string): User | undefined {
  return one('SELECT id, email, name, avatar_url, password_hash, role, created_at FROM users WHERE email = ?', email);
}

export function find_user_by_id(id: string): User | undefined {
  return one('SELECT id, email, name, avatar_url, password_hash, role, created_at FROM users WHERE id = ?', id);
}

export function insert_user(user: User): void {
  exec(
    'INSERT INTO users (id, email, name, avatar_url, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    user.id,
    user.email,
    user.name ?? '',
    user.avatar_url ?? '',
    user.password_hash,
    user.role,
    user.created_at,
  );
}

export function update_user_info(id: string, name: string, email: string): void {
  exec('UPDATE users SET name = ?, email = ? WHERE id = ?', name, email, id);
}

export function set_user_avatar(id: string, avatar_url: string): void {
  exec('UPDATE users SET avatar_url = ? WHERE id = ?', avatar_url, id);
}

export function set_user_password(id: string, password_hash: string): void {
  exec('UPDATE users SET password_hash = ? WHERE id = ?', password_hash, id);
}

export function set_user_role(id: string, role: string): void {
  exec('UPDATE users SET role = ? WHERE id = ?', role, id);
}

export function delete_user(id: string): void {
  exec('DELETE FROM users WHERE id = ?', id);
}

export function count_admins(): number {
  return one<{ total: number }>("SELECT COUNT(*) AS total FROM users WHERE role = 'admin'")?.total ?? 0;
}

export function count_rows(table: 'genres' | 'artists' | 'albums' | 'songs' | 'users'): number {
  return one<{ total: number }>(`SELECT COUNT(*) AS total FROM ${table}`)?.total ?? 0;
}

export function needs_wiki_lookup(id: string): boolean {
  const row = one<{ needs: number }>('SELECT (wiki_checked_at IS NULL) AS needs FROM songs WHERE id = ?', id);
  return Boolean(row?.needs);
}

export function set_song_wikipedia(id: string, description: string, source: string): void {
  exec(
    'UPDATE songs SET description = ?, description_source = ?, description_checked_at = ?, wiki_checked_at = ? WHERE id = ?',
    description,
    source,
    new Date().toISOString(),
    new Date().toISOString(),
    id,
  );
}

export function mark_wiki_checked(id: string): void {
  exec('UPDATE songs SET wiki_checked_at = ? WHERE id = ?', new Date().toISOString(), id);
}

export function needs_youtube_lookup(id: string): boolean {
  const row = one<{ needs: number }>('SELECT (youtube_checked_at IS NULL) AS needs FROM songs WHERE id = ?', id);
  return Boolean(row?.needs);
}

export function set_song_youtube_id(id: string, youtube_id: string | null): void {
  exec('UPDATE songs SET youtube_id = ?, youtube_checked_at = ? WHERE id = ?', youtube_id, new Date().toISOString(), id);
}
