import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AsyncView } from '../components/async_view';
import { Breadcrumbs } from '../components/breadcrumbs';
import { EmptyState } from '../components/empty_state';
import { FormModal } from '../components/form_modal';
import { EditIcon } from '../components/icons';
import { PageHead } from '../components/page_head';
import { DetailSkeleton } from '../components/skeleton';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_async } from '../hooks/use_async';
import { use_document_title } from '../hooks/use_document_title';
import { api } from '../lib/api';
import { lyrics_fields } from '../lib/forms';

export function LyricsPage() {
  const { song_id = '' } = useParams();
  const { is_admin } = use_auth();
  const { notify } = use_ui();
  const state = use_async(() => api.get_lyrics(song_id), [song_id]);
  const [is_editing, set_is_editing] = useState(false);
  use_document_title(state.data ? `${state.data.song.title} lyrics` : null);

  return (
    <AsyncView state={state} skeleton={<DetailSkeleton />}>
      {({ song, artist, genre, lyrics }) => {
        const actions = is_admin ? (
          <button type="button" className="button button_primary" onClick={() => set_is_editing(true)}>
            <EditIcon />
            {lyrics ? 'Edit lyrics' : 'Add lyrics'}
          </button>
        ) : undefined;

        return (
          <>
            <Breadcrumbs
              crumbs={[
                { label: 'Genres', to: '/browse' },
                { label: genre.name, to: `/genres/${genre.id}` },
                { label: artist.name, to: `/artists/${artist.id}` },
                { label: song.title, to: `/songs/${song.id}` },
                { label: 'Lyrics' },
              ]}
            />
            <PageHead title="Lyrics" subtitle={`${song.title} by ${artist.name}`} actions={actions} />
            {lyrics ? (
              <div className="lyrics_text">{lyrics}</div>
            ) : (
              <EmptyState
                title="No lyrics yet"
                message={is_admin ? 'Add the lyrics for this song.' : 'Lyrics have not been added for this song.'}
                action={
                  <Link to={`/songs/${song.id}`} className="button">
                    Back to song information
                  </Link>
                }
              />
            )}
            {lyrics && (
              <div className="page_actions">
                <Link to={`/songs/${song.id}`} className="button">
                  Back to song information
                </Link>
              </div>
            )}
            {is_editing && (
              <FormModal
                title="Edit lyrics"
                fields={lyrics_fields}
                initial={{ lyrics }}
                submit_label="Save lyrics"
                on_submit={async (values) => {
                  await api.save_lyrics(song.id, values.lyrics ?? '');
                  notify('Lyrics saved', 'success');
                  state.reload();
                }}
                on_close={() => set_is_editing(false)}
              />
            )}
          </>
        );
      }}
    </AsyncView>
  );
}
