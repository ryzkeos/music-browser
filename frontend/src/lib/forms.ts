import { format_duration, parse_duration, parse_whole_number } from './format';
import type { Payload } from './api';
import type { Album, Artist, Genre, SongSummary } from './types';

export type FieldType = 'text' | 'textarea' | 'url' | 'number' | 'select';

export interface SelectOption {
  value: string;
  label: string;
}

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  max_length?: number;
  rows?: number;
  options?: SelectOption[];
}

export type FormValues = Record<string, string>;

export const genre_fields: FieldDef[] = [
  { name: 'name', label: 'Genre name', type: 'text', required: true, max_length: 80 },
  { name: 'description', label: 'Description', type: 'textarea', max_length: 1000, rows: 4 },
];

export function genre_initial(genre: Genre | null): FormValues {
  return { name: genre?.name ?? '', description: genre?.description ?? '' };
}

export function genre_payload(values: FormValues): Payload {
  return { name: values.name, description: values.description };
}

export const artist_fields: FieldDef[] = [
  { name: 'name', label: 'Artist name', type: 'text', required: true, max_length: 120 },
  { name: 'bio', label: 'Bio', type: 'textarea', max_length: 4000, rows: 5 },
  { name: 'image_url', label: 'Image link (https)', type: 'url', max_length: 2048 },
];

export function artist_initial(artist: Artist | null): FormValues {
  return { name: artist?.name ?? '', bio: artist?.bio ?? '', image_url: artist?.image_url ?? '' };
}

export function artist_payload(values: FormValues, genre_id: string): Payload {
  return { genre_id, name: values.name, bio: values.bio, image_url: values.image_url };
}

export const album_fields: FieldDef[] = [
  { name: 'title', label: 'Album title', type: 'text', required: true, max_length: 160 },
  { name: 'year', label: 'Year', type: 'number', max_length: 4 },
  { name: 'cover_url', label: 'Cover link (https)', type: 'url', max_length: 2048 },
];

export function album_initial(album: Album | null): FormValues {
  return { title: album?.title ?? '', year: album?.year?.toString() ?? '', cover_url: album?.cover_url ?? '' };
}

export function album_payload(values: FormValues, artist_id: string): Payload {
  return {
    artist_id,
    title: values.title,
    year: parse_whole_number(values.year ?? '', 'year'),
    cover_url: values.cover_url,
  };
}

export function song_fields(albums: Album[] | null): FieldDef[] {
  const fields: FieldDef[] = [
    { name: 'title', label: 'Song title', type: 'text', required: true, max_length: 160 },
  ];
  if (albums) {
    fields.push({
      name: 'album_id',
      label: 'Album',
      type: 'select',
      options: [{ value: '', label: 'No album (single)' }, ...albums.map((album) => ({ value: album.id, label: album.title }))],
    });
  }
  fields.push(
    { name: 'track_number', label: 'Track number', type: 'number', max_length: 3 },
    { name: 'duration', label: 'Duration (m:ss)', type: 'text', max_length: 7 },
    { name: 'year', label: 'Year', type: 'number', max_length: 4 },
    { name: 'writers', label: 'Writers', type: 'text', max_length: 300 },
    { name: 'producers', label: 'Producers', type: 'text', max_length: 300 },
    { name: 'description', label: 'Description', type: 'textarea', max_length: 2000, rows: 4 },
  );
  return fields;
}

export function song_initial(song: SongSummary | null): FormValues {
  return {
    title: song?.title ?? '',
    album_id: song?.album_id ?? '',
    track_number: song?.track_number?.toString() ?? '',
    duration: song?.duration_seconds ? format_duration(song.duration_seconds) : '',
    year: song?.year?.toString() ?? '',
    writers: song?.writers ?? '',
    producers: song?.producers ?? '',
    description: song?.description ?? '',
  };
}

export function song_payload(values: FormValues, artist_id: string, fixed_album_id?: string | null): Payload {
  return {
    artist_id,
    album_id: fixed_album_id !== undefined ? (fixed_album_id ?? '') : (values.album_id ?? ''),
    title: values.title,
    track_number: parse_whole_number(values.track_number ?? '', 'track number'),
    duration_seconds: parse_duration(values.duration ?? ''),
    year: parse_whole_number(values.year ?? '', 'year'),
    writers: values.writers,
    producers: values.producers,
    description: values.description,
  };
}

export const lyrics_fields: FieldDef[] = [
  { name: 'lyrics', label: 'Lyrics', type: 'textarea', max_length: 20000, rows: 14 },
];
