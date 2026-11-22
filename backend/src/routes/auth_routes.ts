import {
  check_password,
  clear_login_attempts,
  clear_session_cookie,
  create_token,
  login_allowed,
  record_failed_login,
  session_cookie,
} from '../auth.js';
import { HttpError, send_json } from '../http_utils.js';
import type { Router } from '../router.js';

export function register_auth_routes(router: Router): void {
  router.add('GET', '/api/auth/me', async ({ res, is_admin }) => {
    send_json(res, 200, { is_admin });
  });

  router.add('POST', '/api/auth/login', async ({ req, res, body }) => {
    const ip = req.socket.remoteAddress ?? 'unknown';
    if (!login_allowed(ip)) throw new HttpError(429, 'too many attempts. try again later.');
    const password = typeof body.password === 'string' ? body.password : '';
    if (!password || !check_password(password)) {
      record_failed_login(ip);
      throw new HttpError(401, 'invalid password');
    }
    clear_login_attempts(ip);
    res.setHeader('Set-Cookie', session_cookie(create_token()));
    send_json(res, 200, { is_admin: true });
  });

  router.add(
    'POST',
    '/api/auth/logout',
    async ({ res }) => {
      res.setHeader('Set-Cookie', clear_session_cookie());
      send_json(res, 200, { is_admin: false });
    },
    { body: false },
  );
}
