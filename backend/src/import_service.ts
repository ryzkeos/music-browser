import { randomUUID } from 'node:crypto';
import { config } from './config.js';
import { HttpError } from './http_utils.js';
import {
  mb_get,
  type MbArtist,
  type MbRelation,
  type MbRelease,
  type MbReleaseGroup,
  type MbTag,
  type MbTrack,
} from './musicbrainz.js';
import { transaction } from './database.js';
import { is_ai_configured } from './ai.js';
import { find_artist_image } from './artist_images.js';
import { generate_description } from './descriptions.js';
import { fetch_top_artists } from './listenbrainz.js';
import {
  find_album_for_import,
  find_artist_by_mbid,
  find_genre_by_name,
  get_genre,
  insert_album,
  insert_artist,
  insert_genre,
  insert_song,
  set_genre_description,
} from './queries.js';
import type { Album, Artist, Genre, Song } from './types.js';

export const mbid_pattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const search_cache = new Map<string, { expires_at: number; data: ArtistCandidate[] }>();
const search_cache_ms = 10 * 60 * 1000;
const max_jobs_kept = 20;
const max_consecutive_failures = 3;

export interface ArtistCandidate {
  mbid: string;
  name: string;
  type: string;
  country: string;
  disambiguation: string;
  years: string;
  tags: string[];
  score: number;
}

export interface ImportJob {
  id: string;
  status: 'running' | 'done' | 'error' | 'stopped';
  step: string;
  done: number;
  total: number;
  artist_id: string | null;
  artist_name: string;
  artists_total: number;
  artists_done: number;
  added_albums: number;
  added_songs: number;
  skipped_albums: number;
  warnings: string[];
  error: string | null;
}

const jobs = new Map<string, ImportJob>();
const stop_requested = new Set<string>();

class StoppedError extends Error {}

function check_stop(job: ImportJob): void {
  if (stop_requested.has(job.id)) throw new StoppedError('stopped');
}

function title_case(text: string): string {
  const small = new Set(['a', 'an', 'the', 'and', 'of', 'to', 'in', 'on', 'for', 'or', 'at', 'by']);
  return text
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word, index) => (index > 0 && small.has(word) ? word : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(' ');
}

function clip(text: string, max: number): string {
  return text.length > max ? text.slice(0, max).trim() : text;
}

function year_of(date: string | undefined): number | null {
  const match = /^(\d{4})/.exec(date ?? '');
  return match ? Number(match[1]) : null;
}

function top_names(tags: MbTag[] | undefined, count: number): string[] {
  return [...(tags ?? [])]
    .sort((a, b) => (b.count ?? 0) - (a.count ?? 0))
    .map((tag) => tag.name)
    .slice(0, count);
}

function lucene_escape(text: string): string {
  return text.replace(/([+\-&|!(){}[\]^"~*?:\\/])/g, '\\$1');
}

export async function search_artists(query: string): Promise<ArtistCandidate[]> {
  const key = query.toLowerCase();
  const cached = search_cache.get(key);
  if (cached && cached.expires_at > Date.now()) return cached.data;
  const result = await mb_get<{ artists?: MbArtist[] }>('/artist', { query: lucene_escape(query), limit: '8' });
  const data = (result.artists ?? []).map((artist) => {
    const begin = year_of(artist['life-span']?.begin);
    const end = year_of(artist['life-span']?.end);
    return {
      mbid: artist.id,
      name: artist.name,
      type: artist.type ?? '',
      country: artist.country ?? '',
      disambiguation: artist.disambiguation ?? '',
      years: begin ? `${begin} to ${artist['life-span']?.ended && end ? end : 'present'}` : '',
      tags: top_names(artist.genres?.length ? artist.genres : artist.tags, 3),
      score: artist.score ?? 0,
    };
  });
  search_cache.set(key, { expires_at: Date.now() + search_cache_ms, data });
  return data;
}

function build_bio(artist: MbArtist): string {
  const parts: string[] = [];
  if (artist.disambiguation) parts.push(`${artist.disambiguation.charAt(0).toUpperCase()}${artist.disambiguation.slice(1)}.`);
  const where = artist.area?.name ?? artist.country;
  parts.push(`${artist.type ?? 'Artist'}${where ? ` from ${where}` : ''}.`);
  const begin = year_of(artist['life-span']?.begin);
  const end = year_of(artist['life-span']?.end);
  if (begin) parts.push(artist['life-span']?.ended && end ? `Active ${begin} to ${end}.` : `Active since ${begin}.`);
  return clip(parts.join(' '), 4000);
}

function resolve_genre(artist: MbArtist, genre_id: string | undefined): { genre: Genre; created: boolean } {
  if (genre_id) {
    const chosen = get_genre(genre_id);
    if (!chosen) throw new HttpError(400, 'genre not found');
    return { genre: chosen, created: false };
  }
  const name = top_names(artist.genres?.length ? artist.genres : artist.tags, 1)[0];
  if (!name) throw new HttpError(422, 'musicbrainz has no genre for this artist. choose a genre and try again.');
  const wanted = clip(title_case(name), 80);
  const existing = find_genre_by_name(wanted);
  if (existing) return { genre: existing, created: false };
  const genre: Genre = { id: randomUUID(), name: wanted, description: '' };
  return { genre, created: true };
}

function relation_names(relations: MbRelation[] | undefined, types: string[]): string[] {
  const names: string[] = [];
  for (const relation of relations ?? []) {
    if (relation.type && types.includes(relation.type) && relation.artist?.name) names.push(relation.artist.name);
  }
  return names;
}

function unique_join(names: string[], max: number): string {
  return clip([...new Set(names)].join(', '), max);
}

function writers_of(track: MbTrack): string {
  const names: string[] = [];
  for (const relation of track.recording?.relations ?? []) {
    if (relation.work) names.push(...relation_names(relation.work.relations, ['writer', 'composer', 'lyricist']));
  }
  return unique_join(names, 300);
}

function seconds_of(track: MbTrack): number | null {
  const ms = track.length ?? track.recording?.length;
  if (typeof ms !== 'number' || ms <= 0) return null;
  const seconds = Math.round(ms / 1000);
  return seconds >= 1 && seconds <= 86400 ? seconds : null;
}

function pick_release(group: MbReleaseGroup): MbRelease | undefined {
  const releases = group.releases ?? [];
  const official = releases.filter((release) => release.status === 'Official');
  const pool = official.length > 0 ? official : releases;
  return [...pool].sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'))[0];
}

function new_job(artist_name: string): ImportJob {
  const job: ImportJob = {
    id: randomUUID(),
    status: 'running',
    step: 'Starting',
    done: 0,
    total: 0,
    artist_id: null,
    artist_name,
    artists_total: 0,
    artists_done: 0,
    added_albums: 0,
    added_songs: 0,
    skipped_albums: 0,
    warnings: [],
    error: null,
  };
  jobs.set(job.id, job);
  while (jobs.size > max_jobs_kept) jobs.delete(jobs.keys().next().value as string);
  return job;
}

export function get_job(id: string): ImportJob | undefined {
  return jobs.get(id);
}

export function request_stop(id: string): boolean {
  const job = jobs.get(id);
  if (!job || job.status !== 'running') return false;
  stop_requested.add(id);
  return true;
}

export function has_running_job(): boolean {
  return [...jobs.values()].some((job) => job.status === 'running');
}

async function list_albums(artist_mbid: string): Promise<MbReleaseGroup[]> {
  const found: MbReleaseGroup[] = [];
  for (let offset = 0; offset < 300; offset += 100) {
    const page = await mb_get<{ 'release-groups'?: MbReleaseGroup[] }>('/release-group', {
      artist: artist_mbid,
      type: 'album',
      limit: '100',
      offset: String(offset),
    });
    const groups = page['release-groups'] ?? [];
    found.push(...groups);
    if (groups.length < 100) break;
  }
  return found
    .filter((group) => group['primary-type'] === 'Album' && (group['secondary-types'] ?? []).length === 0)
    .sort((a, b) => (a['first-release-date'] || '9999').localeCompare(b['first-release-date'] || '9999'))
    .slice(0, config.import_max_albums);
}

async function import_album(artist: Artist, group: MbReleaseGroup, job: ImportJob): Promise<void> {
  const detail = await mb_get<MbReleaseGroup>(`/release-group/${group.id}`, { inc: 'releases' });
  const chosen = pick_release(detail);
  if (!chosen) throw new Error(`no release found for "${group.title}"`);
  const release = await mb_get<MbRelease>(`/release/${chosen.id}`, {
    inc: 'recordings+artist-rels+recording-level-rels+work-rels+work-level-rels',
  });

  const year = year_of(group['first-release-date']) ?? year_of(chosen.date);
  const album: Album = {
    id: randomUUID(),
    artist_id: artist.id,
    title: clip(group.title, 160),
    year,
    cover_url: `${config.cover_art_base_url}/release-group/${group.id}/front-500`,
    mbid: group.id,
  };

  const songs: Song[] = [];
  let position = 0;
  for (const medium of release.media ?? []) {
    for (const track of medium.tracks ?? []) {
      const title = clip((track.title ?? track.recording?.title ?? '').trim(), 160);
      if (!title) continue;
      position += 1;
      songs.push({
        id: randomUUID(),
        artist_id: artist.id,
        album_id: album.id,
        title,
        track_number: position <= 999 ? position : null,
        duration_seconds: seconds_of(track),
        year,
        writers: writers_of(track),
        producers: unique_join(relation_names(track.recording?.relations, ['producer']), 300),
        description: '',
        lyrics: '',
        mbid: track.recording?.id,
      });
    }
  }

  transaction(() => {
    insert_album(album);
    for (const song of songs) insert_song(song);
  });
  job.added_albums += 1;
  job.added_songs += songs.length;
}

async function import_albums(job: ImportJob, artist: Artist, mbid: string): Promise<void> {
  job.step = 'Finding albums';
  const groups = await list_albums(mbid);
  job.done = 0;
  job.total = groups.length;
  let failures = 0;
  for (const group of groups) {
    check_stop(job);
    job.step = `Importing ${group.title}`;
    if (find_album_for_import(artist.id, group.id, group.title)) {
      job.skipped_albums += 1;
    } else {
      try {
        await import_album(artist, group, job);
        failures = 0;
      } catch (error) {
        failures += 1;
        const reason = error instanceof Error ? error.message : 'unknown error';
        job.warnings.push(`Skipped "${group.title}": ${reason}`);
        if (failures >= max_consecutive_failures) throw new Error('too many albums failed in a row. stopped.');
      }
    }
    job.done += 1;
  }
}

function finish_job(job: ImportJob, error: unknown): void {
  stop_requested.delete(job.id);
  if (!error) {
    job.status = 'done';
    job.step = 'Finished';
  } else if (error instanceof StoppedError) {
    job.status = 'stopped';
    job.step = 'Stopped';
  } else {
    job.status = 'error';
    job.error = error instanceof Error ? error.message : 'the import failed';
    job.step = 'Stopped';
  }
}

async function run_import(job: ImportJob, artist: Artist, mbid: string): Promise<void> {
  try {
    await import_albums(job, artist, mbid);
    finish_job(job, null);
  } catch (error) {
    finish_job(job, error);
  }
}

async function ensure_artist(mbid: string, genre_id: string | undefined): Promise<Artist> {
  const mb_artist = await mb_get<MbArtist>(`/artist/${mbid}`, { inc: 'genres+tags' });
  const existing = find_artist_by_mbid(mbid);
  if (existing) return existing;
  const { genre, created } = resolve_genre(mb_artist, genre_id);
  const artist: Artist = {
    id: randomUUID(),
    genre_id: genre.id,
    name: clip(mb_artist.name, 120),
    bio: build_bio(mb_artist),
    image_url: (await find_artist_image(clip(mb_artist.name, 120), mbid)) ?? '',
    mbid,
  };
  transaction(() => {
    if (created) insert_genre(genre);
    insert_artist(artist);
  });
  if (created && is_ai_configured()) {
    try {
      set_genre_description(genre.id, await generate_description('genre', genre.id));
    } catch (error) {
      console.error('genre description failed:', error instanceof Error ? error.message : error);
    }
  }
  return artist;
}

async function run_top_import(job: ImportJob, mbids: { mbid: string; name: string }[]): Promise<void> {
  let failed_in_a_row = 0;
  try {
    for (const item of mbids) {
      check_stop(job);
      job.artist_name = item.name;
      job.step = 'Adding artist';
      try {
        const artist = await ensure_artist(item.mbid, undefined);
        job.artist_id = artist.id;
        await import_albums(job, artist, item.mbid);
        failed_in_a_row = 0;
      } catch (error) {
        if (error instanceof StoppedError) throw error;
        failed_in_a_row += 1;
        job.warnings.push(`Skipped ${item.name}: ${error instanceof Error ? error.message : 'unknown error'}`);
        if (failed_in_a_row >= max_consecutive_failures) throw new Error('too many artists failed in a row. stopped.');
      }
      job.artists_done += 1;
    }
    finish_job(job, null);
  } catch (error) {
    finish_job(job, error);
  }
}

export async function start_top_import(): Promise<ImportJob> {
  const top = await fetch_top_artists(config.top_artists_pool);
  const fresh = top.filter((item) => !find_artist_by_mbid(item.mbid)).slice(0, config.top_artists_count);
  if (fresh.length === 0) throw new HttpError(409, 'all of the top artists are already saved');
  const job = new_job('Top Artists');
  job.artists_total = fresh.length;
  void run_top_import(job, fresh);
  return job;
}

export async function start_import(mbid: string, genre_id: string | undefined): Promise<ImportJob> {
  const artist = await ensure_artist(mbid, genre_id);

  const job = new_job(artist.name);
  job.artist_id = artist.id;
  void run_import(job, artist, mbid);
  return job;
}
