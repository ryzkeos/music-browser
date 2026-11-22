import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const root_dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

try {
  process.loadEnvFile(path.join(root_dir, '.env'));
} catch {}

export const data_file = path.resolve(root_dir, process.env.DATA_FILE ?? 'data/db.json');
export const uploads_dir = path.join(path.dirname(data_file), 'uploads');
export const frontend_dist = path.resolve(root_dir, process.env.FRONTEND_DIST ?? '../frontend/dist');
