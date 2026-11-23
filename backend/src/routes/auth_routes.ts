import {
  clear_session_cookie,
  create_token,
  login_limiter,
  register_limiter,
  session_cookie,
} from '../auth.js';
import { HttpError, send_json } from '../http_utils.js';
import type { Router } from '../router.js';
import { get_db } from '../store.js';
import {
  check_credentials,
  check_password_rules,
  create_user,
  find_user_by_email,
  normalize_email,
  to_public_user,
} from '../users.js';

export function register_auth_routes(router: Router): void {
  router.add('GET', '/api/auth/me', async ({ res, user }) => {
    send_json(res, 200, { user });
  });

  router.add('POST', '/api/auth/register', async ({ req, res, body }) => {
    const ip = req.socket.remoteAddress ?? 'unknown';
    if (!register_limiter.is_allowed(ip)) throw new HttpError(429, 'too many sign ups. try again later.');
    register_limiter.record(ip);
    const email = normalize_email(body.email);
    const password = check_password_rules(body.password);
    const db = await get_db();
    if (find_user_by_email(db, email)) throw new HttpError(409, 'an account with this email already exists');
    const created = await create_user(db, email, password, 'user');
    res.setHeader('Set-Cookie', session_cookie(create_token(created.id)));
    send_json(res, 201, { user: to_public_user(created) });
  });

  router.add('POST', '/api/auth/login', async ({ req, res, body }) => {
    const ip = req.socket.remoteAddress ?? 'unknown';
    if (!login_limiter.is_allowed(ip)) throw new HttpError(429, 'too many attempts. try again later.');
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const db = await get_db();
    const matched = email && password ? await check_credentials(db, email, password) : null;
    if (!matched) {
      login_limiter.record(ip);
      throw new HttpError(401, 'invalid email or password');
    }
    login_limiter.clear(ip);
    res.setHeader('Set-Cookie', session_cookie(create_token(matched.id)));
    send_json(res, 200, { user: to_public_user(matched) });
  });

  router.add(
    'POST',
    '/api/auth/logout',
    async ({ res }) => {
      res.setHeader('Set-Cookie', clear_session_cookie());
      send_json(res, 200, { user: null });
    },
    { body: false },
  );
}
