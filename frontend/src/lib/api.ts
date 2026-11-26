import type {
  AlbumDetail,
  AppUser,
  ArtistCandidate,
  ArtistDetail,
  GenreDetail,
  GenreListItem,
  ImportJob,
  LyricsDetail,
  LyricsImportResult,
  SearchResults,
  SearchType,
  SongDetail,
  UserRole,
} from './types';
import { format_text } from './text_case';

export type Resource = 'genres' | 'artists' | 'albums' | 'songs' | 'users';
export type Payload = Record<string, unknown>;

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const API_BASE = `${(import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')}/api`;

const FALLBACK_MESSAGE = 'something went wrong. please try again.';
const NETWORK_MESSAGE = 'cannot reach the server. check your connection and try again.';

let on_unauthorized: (() => void) | null = null;

export function set_unauthorized_handler(handler: (() => void) | null): void {
  on_unauthorized = handler;
}

export function error_message(error: unknown): string {
  const text = error instanceof Error ? error.message : FALLBACK_MESSAGE;
  return format_text(text);
}

async function request<T>(method: string, path: string, body?: unknown, file?: File): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      credentials: 'include',
      headers: file ? { 'Content-Type': file.type } : body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: file ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });
  } catch {
    throw new ApiError(0, NETWORK_MESSAGE);
  }

  if (response.status === 204) return undefined as T;

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    if (response.status === 401 && path !== '/auth/login' && path !== '/auth/register') on_unauthorized?.();
    const message =
      typeof payload === 'object' && payload !== null && 'error' in payload && typeof payload.error === 'string'
        ? payload.error
        : FALLBACK_MESSAGE;
    throw new ApiError(response.status, message);
  }

  return payload as T;
}

function encode(id: string): string {
  return encodeURIComponent(id);
}

export const api = {
  get_session: () => request<{ user: AppUser | null }>('GET', '/auth/me'),
  login: (email: string, password: string) => request<{ user: AppUser }>('POST', '/auth/login', { email, password }),
  register: (name: string, email: string, password: string) =>
    request<{ user: AppUser }>('POST', '/auth/register', { name, email, password }),
  update_profile: (payload: { name: string; email: string; current_password?: string; new_password?: string }) =>
    request<{ user: AppUser }>('PUT', '/auth/profile', payload),
  logout: () => request<{ user: null }>('POST', '/auth/logout'),

  import_search: (query: string) => request<ArtistCandidate[]>('GET', `/import/search?q=${encodeURIComponent(query)}`),
  start_import: (mbid: string, genre_id: string) =>
    request<ImportJob>('POST', '/import/artist', genre_id ? { mbid, genre_id } : { mbid }),
  start_top_import: () => request<ImportJob>('POST', '/import/top'),
  stop_import_job: (id: string) => request<ImportJob>('POST', `/import/jobs/${encode(id)}/stop`),
  get_import_job: (id: string) => request<ImportJob>('GET', `/import/jobs/${encode(id)}`),

  list_users: () => request<AppUser[]>('GET', '/users'),
  update_user: (id: string, name: string, email: string) => request<AppUser>('PUT', `/users/${encode(id)}`, { name, email }),
  set_user_role: (id: string, role: UserRole) => request<AppUser>('PUT', `/users/${encode(id)}/role`, { role }),

  list_genres: () => request<GenreListItem[]>('GET', '/genres'),
  get_genre: (id: string) => request<GenreDetail>('GET', `/genres/${encode(id)}`),
  get_artist: (id: string) => request<ArtistDetail>('GET', `/artists/${encode(id)}`),
  get_album: (id: string) => request<AlbumDetail>('GET', `/albums/${encode(id)}`),
  get_song: (id: string) => request<SongDetail>('GET', `/songs/${encode(id)}`),
  get_preview: (id: string) => request<{ url: string }>('GET', `/songs/${encode(id)}/preview`),
  get_lyrics: (id: string) => request<LyricsDetail>('GET', `/songs/${encode(id)}/lyrics`),

  search: (query: string, type: SearchType | '') => {
    const params = new URLSearchParams({ q: query });
    if (type) params.set('type', type);
    return request<SearchResults>('GET', `/search?${params.toString()}`);
  },

  upload_avatar: (file: File) => request<{ user: AppUser }>('POST', '/profile/avatar', undefined, file),
  remove_avatar: () => request<{ user: AppUser }>('DELETE', '/profile/avatar'),
  upload_image: (file: File) => request<{ url: string }>('POST', '/uploads', undefined, file),

  save: (resource: Resource, id: string | null, payload: Payload) =>
    id
      ? request<{ id: string }>('PUT', `/${resource}/${encode(id)}`, payload)
      : request<{ id: string }>('POST', `/${resource}`, payload),
  import_lyrics: (id: string) => request<LyricsImportResult>('POST', `/songs/${encode(id)}/lyrics/import`),
  describe_with_ai: (kind: 'genre' | 'artist' | 'song', id: string) =>
    request<{ text: string }>('POST', '/ai/describe', { kind, id }),
  fill_genre_descriptions: (overwrite: boolean) =>
    request<{ filled: number; failed: number }>('POST', '/ai/genre-descriptions', { overwrite }),
  fill_artist_images: () =>
    request<{ checked: number; filled: number; remaining: number }>('POST', '/import/artist-images'),
  save_lyrics: (id: string, lyrics: string) => request<{ id: string }>('PUT', `/songs/${encode(id)}/lyrics`, { lyrics }),
  remove: (resource: Resource, id: string) => request<void>('DELETE', `/${resource}/${encode(id)}`),
};
