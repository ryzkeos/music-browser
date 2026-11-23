import { HttpError, send_empty, send_json } from '../http_utils.js';
import type { Router } from '../router.js';
import { get_db, save_db } from '../store.js';
import { find_user_by_id, to_public_user } from '../users.js';

const admin = { admin: true };

export function register_user_routes(router: Router): void {
  router.add(
    'GET',
    '/api/users',
    async ({ res }) => {
      const db = await get_db();
      const users = [...db.users]
        .sort((a, b) => a.created_at.localeCompare(b.created_at))
        .map(to_public_user);
      send_json(res, 200, users);
    },
    admin,
  );

  router.add(
    'PUT',
    '/api/users/:id/role',
    async ({ res, params, body }) => {
      if (body.role !== 'admin' && body.role !== 'user') throw new HttpError(400, 'role must be admin or user');
      const db = await get_db();
      const target = find_user_by_id(db, params.id!);
      if (!target) throw new HttpError(404, 'user not found');
      if (target.role === 'admin' && body.role === 'user') {
        const admin_count = db.users.filter((user) => user.role === 'admin').length;
        if (admin_count <= 1) throw new HttpError(409, 'there must be at least one admin');
      }
      target.role = body.role;
      await save_db();
      send_json(res, 200, to_public_user(target));
    },
    admin,
  );

  router.add(
    'DELETE',
    '/api/users/:id',
    async ({ res, params, user }) => {
      const db = await get_db();
      const target = find_user_by_id(db, params.id!);
      if (!target) throw new HttpError(404, 'user not found');
      if (target.id === user?.id) throw new HttpError(409, 'you cannot delete your own account');
      db.users = db.users.filter((item) => item.id !== target.id);
      await save_db();
      send_empty(res);
    },
    admin,
  );
}
