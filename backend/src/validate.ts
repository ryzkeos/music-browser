import { HttpError, type Body } from './http_utils.js';

export function req_text(body: Body, key: string, max: number): string {
  const value = body[key];
  if (typeof value !== 'string' || value.trim() === '') {
    throw new HttpError(400, `${key} is required`);
  }
  const trimmed = value.trim();
  if (trimmed.length > max) throw new HttpError(400, `${key} must be at most ${max} characters`);
  return trimmed;
}

export function opt_text(body: Body, key: string, max: number): string {
  const value = body[key];
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') throw new HttpError(400, `${key} must be text`);
  const trimmed = value.trim();
  if (trimmed.length > max) throw new HttpError(400, `${key} must be at most ${max} characters`);
  return trimmed;
}

export function opt_int(body: Body, key: string, min: number, max: number): number | null {
  const value = body[key];
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    throw new HttpError(400, `${key} must be a whole number between ${min} and ${max}`);
  }
  return value;
}

export const upload_path_pattern = /^\/uploads\/[a-f0-9-]{36}\.(png|jpg|webp)$/;

export function opt_url(body: Body, key: string): string {
  const value = opt_text(body, key, 2048);
  if (value === '') return '';
  if (upload_path_pattern.test(value)) return value;
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new HttpError(400, `${key} must be a valid http or https link`);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new HttpError(400, `${key} must be a valid http or https link`);
  }
  return parsed.toString();
}
