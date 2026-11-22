import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { config } from './config.js';

export const cookie_name = 'mb_session';

const login_attempts = new Map<string, { count: number; reset_at: number }>();

function sign(value: string): string {
  return createHmac('sha256', config.session_secret).update(value).digest('base64url');
}

function digest(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}

export function check_password(input: string): boolean {
  return timingSafeEqual(digest(input), digest(config.admin_password));
}

export function create_token(): string {
  const expires_at = String(Date.now() + config.session_ttl_ms);
  return `${expires_at}.${sign(expires_at)}`;
}

export function verify_token(token: string | undefined): boolean {
  if (!token) return false;
  const [expires_at, signature] = token.split('.');
  if (!expires_at || !signature) return false;
  const expected = Buffer.from(sign(expires_at));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return false;
  return Number(expires_at) > Date.now();
}

export function session_cookie(token: string): string {
  const max_age = Math.floor(config.session_ttl_ms / 1000);
  const parts = [`${cookie_name}=${token}`, 'Path=/', 'HttpOnly', 'SameSite=Strict', `Max-Age=${max_age}`];
  if (config.is_production) parts.push('Secure');
  return parts.join('; ');
}

export function clear_session_cookie(): string {
  const parts = [`${cookie_name}=`, 'Path=/', 'HttpOnly', 'SameSite=Strict', 'Max-Age=0'];
  if (config.is_production) parts.push('Secure');
  return parts.join('; ');
}

export function login_allowed(ip: string): boolean {
  const entry = login_attempts.get(ip);
  if (!entry) return true;
  if (entry.reset_at <= Date.now()) {
    login_attempts.delete(ip);
    return true;
  }
  return entry.count < config.login_max_attempts;
}

export function record_failed_login(ip: string): void {
  const entry = login_attempts.get(ip);
  if (!entry || entry.reset_at <= Date.now()) {
    login_attempts.set(ip, { count: 1, reset_at: Date.now() + config.login_window_ms });
    return;
  }
  entry.count += 1;
}

export function clear_login_attempts(ip: string): void {
  login_attempts.delete(ip);
}
