import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { database_file } from './paths.js';

const migrations: string[] = [
  `
  CREATE TABLE genres (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE COLLATE NOCASE,
    description TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE artists (
    id TEXT PRIMARY KEY,
    genre_id TEXT NOT NULL REFERENCES genres(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    bio TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT '',
    mbid TEXT
  );
  CREATE TABLE albums (
    id TEXT PRIMARY KEY,
    artist_id TEXT NOT NULL REFERENCES artists(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    year INTEGER,
    cover_url TEXT NOT NULL DEFAULT '',
    mbid TEXT
  );
  CREATE TABLE songs (
    id TEXT PRIMARY KEY,
    artist_id TEXT NOT NULL REFERENCES artists(id) ON DELETE CASCADE,
    album_id TEXT REFERENCES albums(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    track_number INTEGER,
    duration_seconds INTEGER,
    year INTEGER,
    writers TEXT NOT NULL DEFAULT '',
    producers TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    lyrics TEXT NOT NULL DEFAULT '',
    mbid TEXT
  );
  CREATE TABLE users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('admin', 'user')),
    created_at TEXT NOT NULL
  );
  CREATE INDEX idx_artists_genre ON artists(genre_id);
  CREATE INDEX idx_albums_artist ON albums(artist_id);
  CREATE INDEX idx_songs_artist ON songs(artist_id);
  CREATE INDEX idx_songs_album ON songs(album_id);
  CREATE UNIQUE INDEX idx_artists_mbid ON artists(mbid) WHERE mbid IS NOT NULL;
  CREATE UNIQUE INDEX idx_albums_artist_mbid ON albums(artist_id, mbid) WHERE mbid IS NOT NULL;
  `,
  `ALTER TABLE songs ADD COLUMN lyrics_checked_at TEXT;`,
  `ALTER TABLE songs ADD COLUMN description_checked_at TEXT;`,
  `ALTER TABLE songs ADD COLUMN deezer_id TEXT; ALTER TABLE songs ADD COLUMN deezer_checked_at TEXT;`,
  `ALTER TABLE songs ADD COLUMN description_source TEXT; ALTER TABLE songs ADD COLUMN wiki_checked_at TEXT; ALTER TABLE songs ADD COLUMN youtube_id TEXT; ALTER TABLE songs ADD COLUMN youtube_checked_at TEXT;`,
  `ALTER TABLE users ADD COLUMN name TEXT NOT NULL DEFAULT ''; UPDATE users SET name = substr(email, 1, instr(email, '@') - 1);`,
  `ALTER TABLE users ADD COLUMN avatar_url TEXT NOT NULL DEFAULT '';`,
];

mkdirSync(path.dirname(database_file), { recursive: true });

export const db = new DatabaseSync(database_file);
db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');
db.exec('PRAGMA busy_timeout = 5000');
db.function('ulower', { deterministic: true }, (value) => (value === null ? null : String(value).toLowerCase()));

export type Params = SQLInputValue[];

export function transaction<T>(work: () => T): T {
  db.exec('BEGIN');
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function run_migrations(): void {
  const row = db.prepare('PRAGMA user_version').get() as { user_version: number };
  for (let version = row.user_version; version < migrations.length; version += 1) {
    transaction(() => {
      db.exec(migrations[version]!);
      db.exec(`PRAGMA user_version = ${version + 1}`);
    });
  }
}

run_migrations();

export function close_database(): void {
  db.close();
}
