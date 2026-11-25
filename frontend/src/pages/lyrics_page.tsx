import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AsyncView } from '../components/async_view';
import { StackTrail } from '../components/stack_trail';
import { EmptyState } from '../components/empty_state';
import { PreviewPlayer } from '../components/preview_player';
import { YoutubeEmbed } from '../components/youtube_embed';
import { FormModal } from '../components/form_modal';
import { EditIcon } from '../components/icons';
import { PageHead } from '../components/page_head';
import { DetailSkeleton } from '../components/skeleton';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_async } from '../hooks/use_async';
import { use_document_title } from '../hooks/use_document_title';
import { use_busy } from '../hooks/use_busy';
import { api, error_message } from '../lib/api';
import { lyrics_fields } from '../lib/forms';

export function LyricsPage() {
  const { song_id = '' } = useParams();
  const { is_admin } = use_auth();
  const { notify } = use_ui();
  const state = use_async(() => api.get_lyrics(song_id), [song_id]);
  const [is_editing, set_is_editing] = useState(false);
  const [imported, set_imported] = useState<string | null>(null);
  const { run, is_busy } = use_busy();

  const close_editor = () => {
    set_is_editing(false);
    set_imported(null);
  };

  const import_lyrics = () =>
    run(async () => {
      try {
        const result = await api.import_lyrics(song_id);
        if (result.status === 'found') {
          set_imported(result.lyrics);
          set_is_editing(true);
          if (result.truncated) notify('Lyrics Were Too Long And Were Shortened', 'info');
        } else if (result.status === 'instrumental') {
          notify('This Song Is Listed As Instrumental', 'info');
        } else {
          notify('No Lyrics Found For This Song', 'info');
        }
      } catch (error) {
        notify(error_message(error), 'error');
      }
    });
  use_document_title(state.data ? `${state.data.song.title} Lyrics` : null);

  return (
    <AsyncView state={state} skeleton={<DetailSkeleton />}>
      {({ song, artist, genre, lyrics }) => {
        const actions = is_admin ? (
          <>
            <button type="button" className="button" onClick={import_lyrics} disabled={is_busy}>
              {is_busy ? 'Searching…' : 'Import Lyrics'}
            </button>
            <button type="button" className="button button_primary" onClick={() => set_is_editing(true)}>
              <EditIcon />
              {lyrics ? 'Edit Lyrics' : 'Add Lyrics'}
            </button>
          </>
        ) : undefined;

        return (
          <>
            <StackTrail
              levels={[
                { label: 'Genres', to: '/browse' },
                { label: genre.name, to: `/genres/${genre.id}` },
                { label: artist.name, to: `/artists/${artist.id}` },
                { label: song.title, to: `/songs/${song.id}` },
                { label: 'Lyrics' },
              ]}
            />
            <PageHead title="Lyrics" subtitle={`${song.title} by ${artist.name}`} actions={actions} />
            {(song.youtube_id || song.has_preview) && (
              <div className="media_stack">
                {song.youtube_id && <YoutubeEmbed video_id={song.youtube_id} title={song.title} />}
                {song.has_preview && <PreviewPlayer key={song.id} song_id={song.id} />}
              </div>
            )}
            {lyrics ? (
              <div className="lyrics_text">{lyrics}</div>
            ) : (
              <EmptyState
                title="No Lyrics Yet"
                message={is_admin ? 'Add the lyrics for this song.' : 'Lyrics have not been added for this song.'}
                action={
                  <Link to={`/songs/${song.id}`} className="button">
                    Back to Song Information
                  </Link>
                }
              />
            )}
            {lyrics && (
              <div className="page_actions">
                <Link to={`/songs/${song.id}`} className="button">
                  Back to Song Information
                </Link>
              </div>
            )}
            {is_editing && (
              <FormModal
                title={imported === null ? 'Edit Lyrics' : 'Review Imported Lyrics'}
                fields={lyrics_fields}
                initial={{ lyrics: imported ?? lyrics }}
                submit_label="Save Lyrics"
                on_submit={async (values) => {
                  await api.save_lyrics(song.id, values.lyrics ?? '');
                  notify('Lyrics Saved', 'success');
                  state.reload();
                }}
                on_close={close_editor}
              />
            )}
          </>
        );
      }}
    </AsyncView>
  );
}
