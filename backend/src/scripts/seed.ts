import { randomUUID } from 'node:crypto';
import { db, transaction } from '../database.js';
import { count_rows, insert_album, insert_artist, insert_genre, insert_song } from '../queries.js';
import type { Song } from '../types.js';

interface SeedSong {
  title: string;
  track_number?: number;
  duration_seconds: number;
  year: number;
  writers: string;
  producers: string;
  description: string;
  lyrics?: string;
}

interface SeedAlbum {
  title: string;
  year: number;
  songs: SeedSong[];
}

interface SeedArtist {
  name: string;
  bio: string;
  albums: SeedAlbum[];
  singles: SeedSong[];
}

interface SeedGenre {
  name: string;
  description: string;
  artists: SeedArtist[];
}

const seed_data: SeedGenre[] = [
  {
    name: 'Rock',
    description: 'Guitar driven music with strong rhythm and loud energy.',
    artists: [
      {
        name: 'The Paper Lanterns',
        bio: 'A fictional four piece band used as sample data for this app.',
        albums: [
          {
            title: 'Night Bus Home',
            year: 2019,
            songs: [
              {
                title: 'Last Stop Lights',
                track_number: 1,
                duration_seconds: 214,
                year: 2019,
                writers: 'Sample Writer',
                producers: 'Sample Producer',
                description: 'An opening track about riding the last bus of the night.',
                lyrics:
                  'The streetlights hum along with me\nThe window shows a quiet town\nOne more stop and I am free\nNobody here to slow me down',
              },
              {
                title: 'Paper Planes',
                track_number: 2,
                duration_seconds: 187,
                year: 2019,
                writers: 'Sample Writer',
                producers: 'Sample Producer',
                description: 'A fast song about sending small hopes into the wind.',
              },
            ],
          },
        ],
        singles: [],
      },
    ],
  },
  {
    name: 'Jazz',
    description: 'Improvised and swinging music built on rich harmony.',
    artists: [
      {
        name: 'Marlowe Quartet',
        bio: 'A fictional jazz group used as sample data for this app.',
        albums: [
          {
            title: 'Blue Hour Sessions',
            year: 2021,
            songs: [
              {
                title: 'Soft Rain on Fifth',
                track_number: 1,
                duration_seconds: 305,
                year: 2021,
                writers: 'Sample Writer',
                producers: 'Sample Producer',
                description: 'A slow piece led by piano and brushed drums.',
              },
              {
                title: 'Corner Table',
                track_number: 2,
                duration_seconds: 262,
                year: 2021,
                writers: 'Sample Writer',
                producers: 'Sample Producer',
                description: 'A relaxed tune with a walking bass line.',
              },
            ],
          },
        ],
        singles: [],
      },
    ],
  },
  {
    name: 'Electronic',
    description: 'Music made mainly with synthesizers, samples and drum machines.',
    artists: [
      {
        name: 'Neon Harbor',
        bio: 'A fictional electronic duo used as sample data for this app.',
        albums: [
          {
            title: 'Signal Fire',
            year: 2023,
            songs: [
              {
                title: 'Afterglow Drive',
                track_number: 1,
                duration_seconds: 241,
                year: 2023,
                writers: 'Sample Writer',
                producers: 'Sample Producer',
                description: 'A bright synth track made for late night drives.',
                lyrics: 'Lights go by in a long slow line\nI keep the dial on a steady sign\nHold the beat and let it climb\nWe have all the time',
              },
            ],
          },
        ],
        singles: [
          {
            title: 'Static Bloom',
            duration_seconds: 198,
            year: 2024,
            writers: 'Sample Writer',
            producers: 'Sample Producer',
            description: 'A standalone single with a soft pulse and wide pads.',
          },
        ],
      },
    ],
  },
  {
    name: 'Folk',
    description: 'Acoustic storytelling music rooted in tradition.',
    artists: [
      {
        name: 'Willow and Reed',
        bio: 'A fictional acoustic duo used as sample data for this app.',
        albums: [],
        singles: [
          {
            title: 'River Road',
            duration_seconds: 226,
            year: 2022,
            writers: 'Sample Writer',
            producers: 'Sample Producer',
            description: 'A gentle song about walking home along the river.',
            lyrics: 'Follow the water down to the bend\nWhere the old road and the evening blend\nCarry me slow, carry me home\nI will not walk it alone',
          },
        ],
      },
    ],
  },
];

async function run(): Promise<void> {
  const has_data = count_rows('genres') + count_rows('artists') + count_rows('albums') + count_rows('songs') > 0;
  if (has_data && !process.argv.includes('--force')) {
    console.log('database already has data. use --force to replace it with sample data.');
    return;
  }

  const build_song = (seed: SeedSong, artist_id: string, album_id: string | null): Song => ({
    id: randomUUID(),
    artist_id,
    album_id,
    title: seed.title,
    track_number: seed.track_number ?? null,
    duration_seconds: seed.duration_seconds,
    year: seed.year,
    writers: seed.writers,
    producers: seed.producers,
    description: seed.description,
    lyrics: seed.lyrics ?? '',
  });

  transaction(() => {
    db.exec('DELETE FROM genres');
    for (const seed_genre of seed_data) {
      const genre_id = randomUUID();
      insert_genre({ id: genre_id, name: seed_genre.name, description: seed_genre.description });
      for (const seed_artist of seed_genre.artists) {
        const artist_id = randomUUID();
        insert_artist({ id: artist_id, genre_id, name: seed_artist.name, bio: seed_artist.bio, image_url: '' });
        for (const seed_album of seed_artist.albums) {
          const album_id = randomUUID();
          insert_album({ id: album_id, artist_id, title: seed_album.title, year: seed_album.year, cover_url: '' });
          for (const seed_song of seed_album.songs) insert_song(build_song(seed_song, artist_id, album_id));
        }
        for (const seed_song of seed_artist.singles) insert_song(build_song(seed_song, artist_id, null));
      }
    }

  });

  console.log(
    `seeded ${count_rows('genres')} genres, ${count_rows('artists')} artists, ${count_rows('albums')} albums, ${count_rows('songs')} songs`,
  );
}

run().catch((error) => {
  console.error('seed failed', error);
  process.exit(1);
});
