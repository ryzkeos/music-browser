import { generate_text } from './ai.js';
import { HttpError } from './http_utils.js';
import {
  get_artist,
  get_genre,
  get_song_for_description,
  list_albums_of_artist,
  list_artists_in_genre,
  set_genre_description,
  list_all_genres,
  list_genres_missing_description,
} from './queries.js';

export type DescriptionKind = 'genre' | 'artist' | 'song';

const system_prompt = [
  'You write very short, iconic taglines for a music information website.',
  'A tagline is one punchy line of at most 12 words that captures the feel or spirit of the subject.',
  'It is not a definition, not a summary and not an explanation. Do not describe what the subject is or means.',
  'Use simple, plain English. Avoid rare words and avoid em dashes.',
  'Do not state facts, dates, awards or names you are not sure about. Evoke the mood instead.',
  'Return only the tagline, as plain text on one line, with no quotes, no title, no list and no markdown.',
].join(' ');

const song_system_prompt = [
  'You write professional reference descriptions of songs for a music information website.',
  'Write two short paragraphs, about 90 to 140 words in total, in a neutral encyclopedic tone.',
  'Cover the musical style, mood and theme of the song, and its place in the artist catalog when you are sure of it.',
  'Use simple, plain English. Avoid rare words and avoid em dashes.',
  'Do not invent facts, chart positions, dates, awards or names. If you are unsure, stay general.',
  'Return only plain text, with no title, no list and no markdown.',
].join(' ');

const tagline_max = 120;
const song_description_max = 1500;

function clean_long(text: string): string {
  const plain = text
    .split('\n')
    .map((line) => line.replace(/[*_`#]/g, '').replace(/\s*[\u2014\u2013]\s*/g, ', ').trim())
    .filter(Boolean)
    .join('\n\n');
  return plain.length > song_description_max ? plain.slice(0, song_description_max).replace(/\s+\S*$/, '').trim() : plain;
}

function clean(text: string): string {
  const first_line = text.split('\n').map((line) => line.trim()).find(Boolean) ?? '';
  const plain = first_line
    .replace(/[*_`#]/g, '')
    .replace(/\s*[\u2014\u2013]\s*/g, ', ')
    .replace(/^["'\u201c\u2018]+|["'\u201d\u2019]+$/g, '')
    .trim();
  return plain.length > tagline_max ? plain.slice(0, tagline_max).replace(/\s+\S*$/, '').trim() : plain;
}

function describe_genre(id: string): string {
  const genre = get_genre(id);
  if (!genre) throw new HttpError(404, 'genre not found');
  const artists = list_artists_in_genre(id).slice(0, 6).map((artist) => artist.name);
  return `Write an iconic tagline for the music genre "${genre.name}".${artists.length ? ` Artists on this site in that genre: ${artists.join(', ')}.` : ''}`;
}

function describe_artist(id: string): string {
  const artist = get_artist(id);
  if (!artist) throw new HttpError(404, 'artist not found');
  const genre = get_genre(artist.genre_id);
  return `Write an iconic tagline for the music artist "${artist.name}".${genre ? ` Their genre on this site: ${genre.name}.` : ''}`;
}

function describe_song(id: string): string {
  const song = get_song_for_description(id);
  if (!song) throw new HttpError(404, 'song not found');
  return `Write a professional description of the song "${song.title}" by ${song.artist_name}.${song.album_title ? ` Album: ${song.album_title}.` : ''}${song.year ? ` Year: ${song.year}.` : ''}`;
}

export async function generate_description(kind: DescriptionKind, id: string): Promise<string> {
  const prompt = kind === 'genre' ? describe_genre(id) : kind === 'artist' ? describe_artist(id) : describe_song(id);
  const text = kind === 'song' ? clean_long(await generate_text(song_system_prompt, prompt)) : clean(await generate_text(system_prompt, prompt));
  if (!text) throw new HttpError(502, 'the ai service returned no usable text. try again.');
  return text;
}

export async function fill_genre_descriptions(overwrite: boolean): Promise<{ filled: number; failed: number }> {
  let filled = 0;
  let failed = 0;
  for (const genre of overwrite ? list_all_genres() : list_genres_missing_description()) {
    try {
      set_genre_description(genre.id, await generate_description('genre', genre.id));
      filled += 1;
    } catch (error) {
      failed += 1;
      if (error instanceof HttpError && (error.status === 503 || error.status === 429)) throw error;
    }
  }
  return { filled, failed };
}

