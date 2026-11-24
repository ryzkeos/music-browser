import { fill_missing_artist_images } from '../artist_images.js';
import { is_ai_configured } from '../ai.js';
import { fill_missing_genre_descriptions, generate_description, type DescriptionKind } from '../descriptions.js';
import { HttpError, send_json } from '../http_utils.js';
import type { Router } from '../router.js';

const admin = { admin: true };
const kinds: DescriptionKind[] = ['genre', 'artist', 'song'];

export function register_ai_routes(router: Router): void {
  router.add(
    'POST',
    '/api/ai/describe',
    async ({ res, body }) => {
      const kind = body.kind as DescriptionKind;
      const id = typeof body.id === 'string' ? body.id : '';
      if (!kinds.includes(kind)) throw new HttpError(400, 'kind must be genre, artist or song');
      if (!id) throw new HttpError(400, 'id is required');
      send_json(res, 200, { text: await generate_description(kind, id) });
    },
    admin,
  );

  router.add(
    'POST',
    '/api/ai/genre-descriptions',
    async ({ res }) => {
      if (!is_ai_configured()) throw new HttpError(503, 'ai is not set up. add AI_API_KEY to backend/.env');
      send_json(res, 200, await fill_missing_genre_descriptions());
    },
    { admin: true, body: false },
  );

  router.add(
    'POST',
    '/api/import/artist-images',
    async ({ res }) => {
      send_json(res, 200, await fill_missing_artist_images(40));
    },
    { admin: true, body: false },
  );
}
