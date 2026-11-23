import { existsSync, readFileSync, renameSync } from 'node:fs';
import { transaction } from './database.js';
import { legacy_json_file } from './paths.js';
import { count_rows, insert_album, insert_artist, insert_genre, insert_song, insert_user } from './queries.js';
import type { Album, Artist, Genre, Song, User } from './types.js';

interface LegacyData {
  genres?: Genre[];
  artists?: Artist[];
  albums?: Album[];
  songs?: Song[];
  users?: User[];
}

export function import_legacy_json(): void {
  if (!existsSync(legacy_json_file)) return;
  const is_empty = ['genres', 'artists', 'albums', 'songs', 'users'].every((table) =>
    count_rows(table as 'genres') === 0,
  );
  if (!is_empty) return;

  const data = JSON.parse(readFileSync(legacy_json_file, 'utf8')) as LegacyData;
  let skipped = 0;
  const attempt = (insert: () => void) => {
    try {
      insert();
    } catch {
      skipped += 1;
    }
  };

  transaction(() => {
    for (const genre of data.genres ?? []) attempt(() => insert_genre(genre));
    for (const artist of data.artists ?? []) attempt(() => insert_artist(artist));
    for (const album of data.albums ?? []) attempt(() => insert_album({ ...album, year: album.year ?? null }));
    for (const song of data.songs ?? []) attempt(() => insert_song(song));
    for (const user of data.users ?? []) attempt(() => insert_user(user));
  });

  renameSync(legacy_json_file, `${legacy_json_file}.migrated`);
  console.log(
    `moved data from ${legacy_json_file} into sqlite (${data.genres?.length ?? 0} genres, ${data.artists?.length ?? 0} artists, ${data.albums?.length ?? 0} albums, ${data.songs?.length ?? 0} songs, ${data.users?.length ?? 0} users, ${skipped} skipped)`,
  );
}
