import { randomUUID } from 'node:crypto';
import { config } from './config.js';
import { HttpError } from './http_utils.js';
import { hash_password, verify_password } from './passwords.js';
import { get_db, save_db } from './store.js';
import type { Database, PublicUser, User, UserRole } from './types.js';

const email_pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const min_password_length = 8;
export const max_password_length = 128;

let dummy_hash: Promise<string> | null = null;

export function normalize_email(value: unknown): string {
  if (typeof value !== 'string') throw new HttpError(400, 'email is required');
  const email = value.trim().toLowerCase();
  if (!email) throw new HttpError(400, 'email is required');
  if (email.length > 254 || !email_pattern.test(email)) throw new HttpError(400, 'enter a valid email address');
  return email;
}

export function check_password_rules(value: unknown): string {
  if (typeof value !== 'string' || value.length === 0) throw new HttpError(400, 'password is required');
  if (value.length < min_password_length) {
    throw new HttpError(400, `password must be at least ${min_password_length} characters`);
  }
  if (value.length > max_password_length) {
    throw new HttpError(400, `password must be at most ${max_password_length} characters`);
  }
  return value;
}

export function to_public_user(user: User): PublicUser {
  const { password_hash, ...rest } = user;
  return rest;
}

export function find_user_by_email(db: Database, email: string): User | undefined {
  return db.users.find((user) => user.email === email);
}

export function find_user_by_id(db: Database, id: string): User | undefined {
  return db.users.find((user) => user.id === id);
}

export async function create_user(db: Database, email: string, password: string, role: UserRole): Promise<User> {
  const user: User = {
    id: randomUUID(),
    email,
    password_hash: await hash_password(password),
    role,
    created_at: new Date().toISOString(),
  };
  db.users.push(user);
  await save_db();
  return user;
}

export async function check_credentials(db: Database, email: string, password: string): Promise<User | null> {
  const user = find_user_by_email(db, email);
  if (!user) {
    dummy_hash ??= hash_password('not_a_real_password');
    await verify_password(password, await dummy_hash);
    return null;
  }
  return (await verify_password(password, user.password_hash)) ? user : null;
}

export async function ensure_admin(): Promise<void> {
  const db = await get_db();
  const existing = find_user_by_email(db, config.admin_email);
  if (!existing) {
    await create_user(db, config.admin_email, config.admin_password, 'admin');
    console.log(`created admin account for ${config.admin_email}`);
    return;
  }
  if (existing.role !== 'admin') {
    existing.role = 'admin';
    await save_db();
    console.log(`promoted ${config.admin_email} to admin`);
  }
}
