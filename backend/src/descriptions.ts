import { generate_text } from './ai.js';
import { HttpError } from './http_utils.js';
import {
  get_artist,
  get_genre,
  get_song_for_description,
  list_albums_of_artist,
  list_artists_in_genre,
  set_genre_description,
  list_genres_missing_description,
} from './queries.js';

export type DescriptionKind = 'genre' | 'artist' | 'song';

const system_prompt = [
  'You write short descriptions for a music information website.',
  'Use simple, plain English that is easy to read. Avoid rare words and avoid em dashes.',
  'Only state facts you are confident about. If you are unsure about a detail, leave it out and keep the text general.',
  'Never invent awards, chart positions, dates, quotes or names.',
  'Return only the description as plain text, with no title, no list and no markdown.',
].join(' ');

function clean(text: string, max: number): string {
  const plain = text
    .replace(/[*_`#]/g, '')
    .replace(/\s*[—–]\s*/g, ', ')
    .replace(/\s+\n/g, '\n')
    .trim();
  return plain.length > max ? plain.slice(0, max).replace(/\s+\S*$/, '').trim() : plain;
}

function describe_genre(id: string): { prompt: string; max: number } {
  const genre = get_genre(id);
  if (!genre) throw new HttpError(404, 'genre not found');
  const artists = list_artists_in_genre(id).slice(0, 8).map((artist) => artist.name);
  return {
    prompt: `Write 2 or 3 sentences describing the music genre "${genre.name}": its style, sound and where it comes from.${artists.length ? ` Artists saved under it on this site: ${artists.join(', ')}.` : ''}`,
    max: 1000,
  };
}

function describe_artist(id: string): { prompt: string; max: number } {
  const artist = get_artist(id);
  if (!artist) throw new HttpError(404, 'artist not found');
  const genre = get_genre(artist.genre_id);
  const albums = list_albums_of_artist(id).slice(0, 10).map((album) => (album.year ? `${album.title} (${album.year})` : album.title));
  return {
    prompt: [
      `Write a short biography of the music artist "${artist.name}" in 3 or 4 sentences.`,
      genre ? `Genre on this site: ${genre.name}.` : '',
      artist.bio ? `Known facts from our database: ${artist.bio}` : '',
      albums.length ? `Albums saved on this site: ${albums.join(', ')}.` : '',
    ]
      .filter(Boolean)
      .join(' '),
    max: 4000,
  };
}

function describe_song(id: string): { prompt: string; max: number } {
  const song = get_song_for_description(id);
  if (!song) throw new HttpError(404, 'song not found');
  const details = [
    song.album_title ? `Album: ${song.album_title}.` : '',
    song.year ? `Year: ${song.year}.` : '',
    song.writers ? `Writers: ${song.writers}.` : '',
    song.producers ? `Producers: ${song.producers}.` : '',
  ]
    .filter(Boolean)
    .join(' ');
  return {
    prompt: `Write 2 or 3 sentences about the song "${song.title}" by ${song.artist_name}: what it sounds like and what it is about, if you know. ${details} Do not describe the lyrics line by line.`,
    max: 2000,
  };
}

export async function generate_description(kind: DescriptionKind, id: string): Promise<string> {
  const { prompt, max } = kind === 'genre' ? describe_genre(id) : kind === 'artist' ? describe_artist(id) : describe_song(id);
  const text = clean(await generate_text(system_prompt, prompt), max);
  if (!text) throw new HttpError(502, 'the ai service returned no usable text. try again.');
  return text;
}

export async function fill_missing_genre_descriptions(): Promise<{ filled: number; failed: number }> {
  let filled = 0;
  let failed = 0;
  for (const genre of list_genres_missing_description()) {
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

