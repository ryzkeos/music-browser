import { useEffect, useId, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { BackButton } from '../components/back_button';
import { Marquee } from '../components/marquee';
import { ChevronDownIcon } from '../components/icons';
import { EmptyState } from '../components/empty_state';
import { HeroBanner } from '../components/hero_banner';
import { CardGridSkeleton } from '../components/skeleton';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_async } from '../hooks/use_async';
import { use_document_title } from '../hooks/use_document_title';
import { api, error_message } from '../lib/api';
import { plural } from '../lib/format';
import type { ArtistCandidate, ImportJob } from '../lib/types';
import { format_text } from '../lib/text_case';

const POLL_MS = 1500;

function JobPanel({ job, on_stop, is_stopping }: { job: ImportJob; on_stop: () => void; is_stopping: boolean }) {
  const percent = job.total > 0 ? Math.round((job.done / job.total) * 100) : 0;
  return (
    <section className="job_panel" aria-live="polite" aria-label="Import progress">
      <h2 className="section_title">{job.status === 'done' ? 'Import Finished' : job.status === 'running' ? 'Importing' : 'Import Stopped'}: {job.artist_name}</h2>
      {job.status === 'running' && (
        <>
          <progress className="job_progress" value={job.total > 0 ? job.done : undefined} max={job.total > 0 ? job.total : undefined} aria-label="Import progress">
            {percent}%
          </progress>
          <p className="card_meta">
            {job.artists_total > 0 ? `Artist ${Math.min(job.artists_done + 1, job.artists_total)} of ${job.artists_total}. ` : ''}
            {job.step}
            {job.total > 0 ? ` (${job.done} of ${job.total} albums)` : ''}
          </p>
          <button type="button" className="button" onClick={on_stop} disabled={is_stopping}>
            {is_stopping ? 'Stopping…' : 'Stop Import'}
          </button>
        </>
      )}
      <p className="card_meta">
        {plural(job.added_albums, 'album')} and {plural(job.added_songs, 'song')} added
        {job.skipped_albums > 0 ? `, ${plural(job.skipped_albums, 'album')} already existed` : ''}.
      </p>
      {job.error && (
        <p role="alert" className="form_error">
          {format_text(job.error)}
        </p>
      )}
      {job.warnings.length > 0 && (
        <ul className="warning_list">
          {job.warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      )}
      {job.status !== 'running' && job.artist_id && (
        <Link to={`/artists/${job.artist_id}`} className="button button_primary">
          View Artist
        </Link>
      )}
    </section>
  );
}

export function ImportPage() {
  const { user, is_admin, is_ready } = use_auth();
  const { notify, confirm } = use_ui();
  const genres = use_async(() => (is_admin ? api.list_genres() : Promise.resolve([])), [is_admin]);
  const [query, set_query] = useState('');
  const [results, set_results] = useState<ArtistCandidate[] | null>(null);
  const [is_searching, set_is_searching] = useState(false);
  const [search_error, set_search_error] = useState<string | null>(null);
  const [genre_id, set_genre_id] = useState('');
  const [job, set_job] = useState<ImportJob | null>(null);
  const [is_starting, set_is_starting] = useState(false);
  const [is_stopping, set_is_stopping] = useState(false);
  const [tool, set_tool] = useState<'images' | 'genres' | 'rewrite' | null>(null);
  const select_id = useId();
  use_document_title('Import Music Informations');

  const job_id = job?.id ?? null;
  const is_running = job?.status === 'running';

  useEffect(() => {
    if (!job_id || !is_running) return;
    let is_current = true;
    const timer = window.setInterval(() => {
      api
        .get_import_job(job_id)
        .then((next) => {
          if (is_current) set_job(next);
        })
        .catch((error: unknown) => {
          if (!is_current) return;
          notify(error_message(error), 'error');
          set_job((current) => (current ? { ...current, status: 'error', error: 'lost contact with the server' } : current));
        });
    }, POLL_MS);
    return () => {
      is_current = false;
      window.clearInterval(timer);
    };
  }, [job_id, is_running, notify]);

  if (!is_ready) return <CardGridSkeleton count={2} />;

  if (!is_admin) {
    return (
      <EmptyState
        title="Admin Access Only"
        message="Only admins can import music information."
        action={
          <Link to={user ? '/browse' : '/login'} className="button button_primary">
            {user ? 'Go to Genres' : 'Log In'}
          </Link>
        }
      />
    );
  }

  const handle_search = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = query.trim();
    if (is_searching) return;
    if (text.length < 2) {
      set_search_error('Type at least 2 characters.');
      return;
    }
    set_is_searching(true);
    set_search_error(null);
    try {
      set_results(await api.import_search(text));
    } catch (error) {
      set_search_error(error_message(error));
    } finally {
      set_is_searching(false);
    }
  };

  const handle_import = async (candidate: ArtistCandidate) => {
    if (is_starting || is_running) return;
    set_is_starting(true);
    try {
      set_job(await api.start_import(candidate.mbid, genre_id));
    } catch (error) {
      notify(error_message(error), 'error');
    } finally {
      set_is_starting(false);
    }
  };

  const handle_top = async () => {
    if (is_starting || is_running) return;
    set_is_starting(true);
    try {
      set_job(await api.start_top_import());
    } catch (error) {
      notify(error_message(error), 'error');
    } finally {
      set_is_starting(false);
    }
  };

  const handle_images = async () => {
    if (tool) return;
    set_tool('images');
    try {
      const result = await api.fill_artist_images();
      const more = result.remaining > 0 ? ` ${plural(result.remaining, 'artist')} left, press again.` : '';
      notify(`Found ${plural(result.filled, 'image')} for ${plural(result.checked, 'artist')}.${more}`, result.filled > 0 ? 'success' : 'info');
    } catch (error) {
      notify(error_message(error), 'error');
    } finally {
      set_tool(null);
    }
  };

  const handle_genres = async (overwrite: boolean) => {
    if (tool) return;
    if (overwrite) {
      const accepted = await confirm({
        title: 'Rewrite All Genre Taglines',
        message: 'This replaces the description of every genre, including ones you wrote yourself, with a new short line. Continue?',
        confirm_label: 'Rewrite All',
      });
      if (!accepted) return;
    }
    set_tool(overwrite ? 'rewrite' : 'genres');
    try {
      const result = await api.fill_genre_descriptions(overwrite);
      const failed = result.failed > 0 ? ` ${plural(result.failed, 'genre')} failed.` : '';
      notify(`Wrote ${plural(result.filled, 'genre tagline')}.${failed}`, result.filled > 0 ? 'success' : 'info');
    } catch (error) {
      notify(error_message(error), 'error');
    } finally {
      set_tool(null);
    }
  };

  const handle_stop = async () => {
    if (!job || is_stopping) return;
    set_is_stopping(true);
    try {
      await api.stop_import_job(job.id);
    } catch (error) {
      notify(error_message(error), 'error');
    } finally {
      set_is_stopping(false);
    }
  };

  return (
    <>
      <HeroBanner
        eyebrow="Admin"
        title="Import Music Informations"
        actions={<BackButton />}
        subtitle="Search an artist, then import their genre, albums, songs and credits. Lyrics are fetched automatically the first time someone opens a song."
      />

      <section className="panel" aria-labelledby="top_heading">
        <div className="panel_head">
          <h2 id="top_heading" className="section_title">
            Top Artists And Tools
          </h2>
          <p className="card_meta">
            {format_text(
              'Adds the 20 most listened artists that are not saved yet, with their albums and songs. Popularity comes from ListenBrainz. This can take an hour or more, and you can stop it at any time.',
            )}
          </p>
        </div>
        <div className="tool_grid">
          <button type="button" className="button button_primary" disabled={is_starting || is_running} onClick={() => void handle_top()}>
            {is_starting && <span className="spinner" aria-hidden="true" />}
            <Marquee>Import Top 20 Artists</Marquee>
          </button>
          <button type="button" className="button" disabled={tool !== null} onClick={() => void handle_images()}>
            {tool === 'images' && <span className="spinner" aria-hidden="true" />}
            <Marquee>Fetch Missing Artist Images</Marquee>
          </button>
          <button type="button" className="button" disabled={tool !== null} onClick={() => void handle_genres(false)}>
            {tool === 'genres' && <span className="spinner" aria-hidden="true" />}
            <Marquee>Write Missing Genre Taglines</Marquee>
          </button>
          <button type="button" className="button" disabled={tool !== null} onClick={() => void handle_genres(true)}>
            {tool === 'rewrite' && <span className="spinner" aria-hidden="true" />}
            <Marquee>Rewrite All Genre Taglines</Marquee>
          </button>
        </div>
      </section>

      <section className="panel" aria-labelledby="search_heading">
        <div className="panel_head">
          <h2 id="search_heading" className="section_title">
            Search One Artist
          </h2>
          <p className="card_meta">{format_text('Find an artist on MusicBrainz, pick a genre or leave it on auto, then import.')}</p>
        </div>
        <form className="import_search" role="search" onSubmit={handle_search}>
          <input
            type="search"
            value={query}
            maxLength={100}
            autoComplete="off"
            placeholder="Search Artist Name"
            aria-label="Search for an artist on MusicBrainz"
            onChange={(event) => set_query(event.target.value)}
          />
          <div className="field field_select import_genre">
            <select id={select_id} value={genre_id} onChange={(event) => set_genre_id(event.target.value)}>
              <option value="">Auto (From MusicBrainz)</option>
              {(genres.data ?? []).map((genre) => (
                <option key={genre.id} value={genre.id}>
                  {genre.name}
                </option>
              ))}
            </select>
            <label htmlFor={select_id}>Genre</label>
            <ChevronDownIcon className="field_chevron" />
          </div>
          <button type="submit" className="button button_primary" disabled={is_searching}>
            {is_searching && <span className="spinner" aria-hidden="true" />}
            {is_searching ? 'Searching…' : 'Search'}
          </button>
        </form>
        {search_error && (
          <p role="alert" className="form_error">
            {search_error}
          </p>
        )}
      </section>

      {job && <JobPanel job={job} on_stop={() => void handle_stop()} is_stopping={is_stopping} />}

      {is_searching && <CardGridSkeleton count={3} />}
      {!is_searching && results && results.length === 0 && (
        <EmptyState title="No Matches" message="MusicBrainz found no artists for that search. Try another spelling." />
      )}
      {!is_searching && results && results.length > 0 && (
        <ul className="candidate_list">
          {results.map((candidate) => {
            const details = [candidate.type, candidate.country, candidate.years].filter(Boolean).join(' · ');
            return (
              <li key={candidate.mbid} className="candidate">
                <div className="candidate_main">
                  <p className="candidate_name" title={candidate.name}>
                    {candidate.name}
                  </p>
                  {details && <p className="card_meta">{details}</p>}
                  {candidate.disambiguation && <p className="card_meta">{candidate.disambiguation}</p>}
                  {candidate.tags.length > 0 && <p className="card_meta">{candidate.tags.join(', ')}</p>}
                </div>
                <button
                  type="button"
                  className="button"
                  disabled={is_starting || is_running}
                  onClick={() => void handle_import(candidate)}
                  aria-label={`Import ${candidate.name}`}
                >
                  Import
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <p className="card_meta">{format_text('Data from MusicBrainz and ListenBrainz. Cover images from the Cover Art Archive.')}</p>
    </>
  );
}
