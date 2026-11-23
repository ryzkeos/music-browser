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
import { get_db, save_db } from './store.js';
import type { Album, Artist, Database, Genre, Song } from './types.js';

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
  status: 'running' | 'done' | 'error';
  step: string;
  done: number;
  total: number;
  artist_id: string | null;
  artist_name: string;
  added_albums: number;
  added_songs: number;
  skipped_albums: number;
  warnings: string[];
  error: string | null;
}

const jobs = new Map<string, ImportJob>();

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

function resolve_genre(db: Database, artist: MbArtist, genre_id: string | undefined): { genre: Genre; created: boolean } {
  if (genre_id) {
    const chosen = db.genres.find((genre) => genre.id === genre_id);
    if (!chosen) throw new HttpError(400, 'genre not found');
    return { genre: chosen, created: false };
  }
  const name = top_names(artist.genres?.length ? artist.genres : artist.tags, 1)[0];
  if (!name) throw new HttpError(422, 'musicbrainz has no genre for this artist. choose a genre and try again.');
  const wanted = clip(title_case(name), 80);
  const existing = db.genres.find((genre) => genre.name.toLowerCase() === wanted.toLowerCase());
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

async function import_album(db: Database, artist: Artist, group: MbReleaseGroup, job: ImportJob): Promise<void> {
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

  db.albums.push(album);
  db.songs.push(...songs);
  await save_db();
  job.added_albums += 1;
  job.added_songs += songs.length;
}

async function run_import(job: ImportJob, db: Database, artist: Artist, mbid: string): Promise<void> {
  try {
    job.step = 'Finding albums';
    const groups = await list_albums(mbid);
    job.total = groups.length;
    let failures = 0;
    for (const group of groups) {
      job.step = `Importing ${group.title}`;
      const exists = db.albums.some(
        (album) => album.artist_id === artist.id && (album.mbid === group.id || album.title.toLowerCase() === group.title.toLowerCase()),
      );
      if (exists) {
        job.skipped_albums += 1;
      } else {
        try {
          await import_album(db, artist, group, job);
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
    job.step = 'Finished';
    job.status = 'done';
  } catch (error) {
    job.status = 'error';
    job.error = error instanceof Error ? error.message : 'the import failed';
    job.step = 'Stopped';
  }
}

export async function start_import(mbid: string, genre_id: string | undefined): Promise<ImportJob> {
  const mb_artist = await mb_get<MbArtist>(`/artist/${mbid}`, { inc: 'genres+tags' });
  const db = await get_db();
  const { genre, created } = resolve_genre(db, mb_artist, genre_id);

  let artist = db.artists.find((item) => item.mbid === mbid);
  if (!artist) {
    artist = {
      id: randomUUID(),
      genre_id: genre.id,
      name: clip(mb_artist.name, 120),
      bio: build_bio(mb_artist),
      image_url: '',
      mbid,
    };
    if (created) db.genres.push(genre);
    db.artists.push(artist);
    await save_db();
  }

  const job = new_job(artist.name);
  job.artist_id = artist.id;
  void run_import(job, db, artist, mbid);
  return job;
}
