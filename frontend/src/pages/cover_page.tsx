import { Link, useNavigate } from 'react-router-dom';
import { ArrowRightIcon } from '../components/icons';
import { CoverCanvas } from '../components/cover_canvas';
import { use_async } from '../hooks/use_async';
import { use_document_title } from '../hooks/use_document_title';
import { api } from '../lib/api';
import { plural } from '../lib/format';
import { genre_hue, hue_style } from '../lib/genre_theme';
import { format_text } from '../lib/text_case';
import type { GenreListItem } from '../lib/types';

const QUICK_GENRE_LIMIT = 8;

function top_genres(genres: GenreListItem[]): GenreListItem[] {
  return [...genres]
    .sort((first, second) => second.artist_count - first.artist_count || first.name.localeCompare(second.name))
    .slice(0, QUICK_GENRE_LIMIT);
}

function CoverGenres({ genres, is_loading }: { genres: GenreListItem[]; is_loading: boolean }) {
  if (is_loading) {
    return (
      <ul className="cover_genres" role="status" aria-label="Loading genres" aria-busy="true">
        {Array.from({ length: 5 }, (_, index) => (
          <li key={index}>
            <span className="skeleton cover_chip_skeleton" />
          </li>
        ))}
      </ul>
    );
  }
  if (genres.length === 0) return null;

  const artist_total = genres.reduce((total, genre) => total + genre.artist_count, 0);

  return (
    <nav className="cover_nav" aria-label="Popular genres">
      <p className="cover_nav_label">Jump Into A Genre</p>
      <ul className="cover_genres">
        {top_genres(genres).map((genre, index) => (
          <li key={genre.id}>
            <Link to={`/genres/${genre.id}`} className="cover_chip" style={hue_style(genre_hue(genre.name), index)}>
              <span className="cover_chip_dot" aria-hidden="true" />
              {genre.name}
            </Link>
          </li>
        ))}
      </ul>
      <p className="cover_stats">{`${plural(genres.length, 'genre')} and ${plural(artist_total, 'artist')} to explore`}</p>
    </nav>
  );
}

export function CoverPage() {
  const navigate = useNavigate();
  const state = use_async(() => api.list_genres(), []);
  use_document_title(null);

  return (
    <main className="cover_page">
      <CoverCanvas />
      <div className="cover_shade" aria-hidden="true" />
      <div className="cover_content">
        <p className="cover_eyebrow">
          <span className="cover_pulse" aria-hidden="true" />
          Open Music Library
        </p>
        <h1 className="cover_title">Music Browser</h1>
        <p className="cover_tagline">{format_text('Explore genres, artists, albums, songs and lyrics.')}</p>
        <button type="button" className="button button_primary button_large cover_start" onClick={() => navigate('/browse')}>
          Start Browsing
          <ArrowRightIcon />
        </button>
        <CoverGenres genres={state.data ?? []} is_loading={state.data === null && state.error === null} />
      </div>
    </main>
  );
}
