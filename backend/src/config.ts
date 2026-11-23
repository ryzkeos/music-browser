import './paths.js';

function required_env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`missing required env var ${name}`);
  return value;
}

const session_secret = required_env('SESSION_SECRET');
if (session_secret.length < 32) throw new Error('SESSION_SECRET must be at least 32 characters');

if (required_env('ADMIN_PASSWORD').length < 8) throw new Error('ADMIN_PASSWORD must be at least 8 characters');

export const config = {
  port: Number(process.env.PORT ?? 4000),
  is_production: process.env.NODE_ENV === 'production',
  admin_email: required_env('ADMIN_EMAIL').trim().toLowerCase(),
  admin_password: required_env('ADMIN_PASSWORD'),
  session_secret,
  session_ttl_ms: 1000 * 60 * 60 * 8,
  max_body_bytes: 512 * 1024,
  max_upload_bytes: 2 * 1024 * 1024,
  login_max_attempts: 5,
  login_window_ms: 1000 * 60 * 15,
  register_max_attempts: 10,
  register_window_ms: 1000 * 60 * 60,
};
