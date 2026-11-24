import { HttpError, send_json } from '../http_utils.js';
import {
  get_job,
  has_running_job,
  mbid_pattern,
  request_stop,
  search_artists,
  start_import,
  start_top_import,
} from '../import_service.js';
import type { Router } from '../router.js';

const admin = { admin: true };

export function register_import_routes(router: Router): void {
  router.add(
    'GET',
    '/api/import/search',
    async ({ req, res }) => {
      const query = (new URL(req.url ?? '/', 'http://localhost').searchParams.get('q') ?? '').trim();
      if (query.length < 2) throw new HttpError(400, 'search text must be at least 2 characters');
      if (query.length > 100) throw new HttpError(400, 'search text must be at most 100 characters');
      send_json(res, 200, await search_artists(query));
    },
    admin,
  );

  router.add(
    'POST',
    '/api/import/artist',
    async ({ res, body }) => {
      const mbid = typeof body.mbid === 'string' ? body.mbid.trim().toLowerCase() : '';
      if (!mbid_pattern.test(mbid)) throw new HttpError(400, 'mbid must be a valid musicbrainz id');
      const genre_id = typeof body.genre_id === 'string' && body.genre_id ? body.genre_id : undefined;
      if (has_running_job()) throw new HttpError(409, 'another import is still running. wait for it to finish.');
      send_json(res, 202, await start_import(mbid, genre_id));
    },
    admin,
  );

  router.add(
    'POST',
    '/api/import/top',
    async ({ res }) => {
      if (has_running_job()) throw new HttpError(409, 'another import is still running. wait for it to finish.');
      send_json(res, 202, await start_top_import());
    },
    { admin: true, body: false },
  );

  router.add(
    'POST',
    '/api/import/jobs/:id/stop',
    async ({ res, params }) => {
      if (!request_stop(params.id!)) throw new HttpError(404, 'no running import with that id');
      send_json(res, 202, get_job(params.id!));
    },
    { admin: true, body: false },
  );

  router.add(
    'GET',
    '/api/import/jobs/:id',
    async ({ res, params }) => {
      const job = get_job(params.id!);
      if (!job) throw new HttpError(404, 'import not found');
      send_json(res, 200, job);
    },
    admin,
  );
}
