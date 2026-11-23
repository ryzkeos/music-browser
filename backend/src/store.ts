import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { data_file } from './paths.js';
import type { Database } from './types.js';

let cache: Database | null = null;
let write_chain: Promise<void> = Promise.resolve();

function empty_db(): Database {
  return { genres: [], artists: [], albums: [], songs: [], users: [] };
}

export async function get_db(): Promise<Database> {
  if (cache) return cache;
  try {
    const parsed = JSON.parse(await readFile(data_file, 'utf8')) as Partial<Database>;
    cache = { ...empty_db(), ...parsed };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    cache = empty_db();
  }
  return cache;
}

export function save_db(): Promise<void> {
  const db = cache;
  if (!db) return write_chain;
  write_chain = write_chain
    .catch(() => undefined)
    .then(async () => {
      await mkdir(path.dirname(data_file), { recursive: true });
      const temp_file = `${data_file}.tmp`;
      await writeFile(temp_file, JSON.stringify(db, null, 2));
      await rename(temp_file, data_file);
    });
  return write_chain;
}
