import type { ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AsyncView } from '../components/async_view';
import { EmptyState } from '../components/empty_state';
import { HeroBanner } from '../components/hero_banner';
import { CardGridSkeleton } from '../components/skeleton';
import { use_async } from '../hooks/use_async';
import { use_document_title } from '../hooks/use_document_title';
import { api } from '../lib/api';
import type { SearchResults, SearchType } from '../lib/types';

const TYPE_OPTIONS: { value: SearchType | ''; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'genres', label: 'Genres' },
  { value: 'artists', label: 'Artists' },
  { value: 'albums', label: 'Albums' },
  { value: 'songs', label: 'Songs' },
];

function is_search_type(value: string): value is SearchType {
  return TYPE_OPTIONS.some((option) => option.value === value && value !== '');
}

function ResultGroup({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  return (
    <section className="section">
      <h2 className="section_title">
        {title}
        <span className="section_count">{count}</span>
      </h2>
      <ul className="result_list">{children}</ul>
    </section>
  );
}

function Results({ results }: { results: SearchResults }) {
  const total = results.genres.length + results.artists.length + results.albums.length + results.songs.length;
  if (total === 0) {
    return <EmptyState title="No Results" message="Try a different word or remove the filter." />;
  }
  return (
    <>
      {results.genres.length > 0 && (
        <ResultGroup title="Genres" count={results.genres.length}>
          {results.genres.map((genre) => (
            <li key={genre.id}>
              <Link to={`/genres/${genre.id}`}>{genre.name}</Link>
            </li>
          ))}
        </ResultGroup>
      )}
      {results.artists.length > 0 && (
        <ResultGroup title="Artists" count={results.artists.length}>
          {results.artists.map((artist) => (
            <li key={artist.id}>
              <Link to={`/artists/${artist.id}`}>{artist.name}</Link>
              <span className="result_meta">{artist.genre_name}</span>
            </li>
          ))}
        </ResultGroup>
      )}
      {results.albums.length > 0 && (
        <ResultGroup title="Albums" count={results.albums.length}>
          {results.albums.map((album) => (
            <li key={album.id}>
              <Link to={`/albums/${album.id}`}>{album.title}</Link>
              <span className="result_meta">{album.artist_name}</span>
            </li>
          ))}
        </ResultGroup>
      )}
      {results.songs.length > 0 && (
        <ResultGroup title="Songs" count={results.songs.length}>
          {results.songs.map((song) => (
            <li key={song.id}>
              <Link to={`/songs/${song.id}`}>{song.title}</Link>
              <span className="result_meta">{song.artist_name}</span>
            </li>
          ))}
        </ResultGroup>
      )}
    </>
  );
}

export function SearchPage() {
  const [params, set_params] = useSearchParams();
  const query = (params.get('q') ?? '').trim();
  const type_param = params.get('type') ?? '';
  const type: SearchType | '' = is_search_type(type_param) ? type_param : '';
  const is_valid = query.length >= 2;
  const state = use_async(() => (is_valid ? api.search(query, type) : Promise.resolve(null)), [query, type]);
  use_document_title(is_valid ? `Search: ${query}` : 'Search');

  const choose_type = (value: SearchType | '') => {
    const next = new URLSearchParams(params);
    if (value) next.set('type', value);
    else next.delete('type');
    set_params(next);
  };

  return (
    <>
      <HeroBanner
        eyebrow="Find Anything"
        title="Search"
        subtitle={is_valid ? `Results for "${query}"` : 'Type at least 2 characters in the search box.'}
      />
      <div className="filter_row" role="group" aria-label="Filter by type">
        {TYPE_OPTIONS.map((option) => (
          <button
            key={option.value || 'all'}
            type="button"
            className={`button chip${type === option.value ? ' chip_active' : ''}`}
            aria-pressed={type === option.value}
            onClick={() => choose_type(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
      {is_valid && (
        <AsyncView state={state} skeleton={<CardGridSkeleton count={3} />}>
          {(results) => (results ? <Results results={results} /> : null)}
        </AsyncView>
      )}
    </>
  );
}
