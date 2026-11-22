import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AsyncView } from '../components/async_view';
import { Breadcrumbs } from '../components/breadcrumbs';
import { EmptyState } from '../components/empty_state';
import { FormModal } from '../components/form_modal';
import { PlusIcon } from '../components/icons';
import { PageHead } from '../components/page_head';
import { DetailSkeleton } from '../components/skeleton';
import { SongRow } from '../components/song_row';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_async } from '../hooks/use_async';
import { use_delete } from '../hooks/use_delete';
import { use_document_title } from '../hooks/use_document_title';
import { api } from '../lib/api';
import { song_fields, song_initial, song_payload } from '../lib/forms';
import { plural } from '../lib/format';
import type { SongSummary } from '../lib/types';

export function AlbumPage() {
  const { album_id = '' } = useParams();
  const { is_admin } = use_auth();
  const { notify } = use_ui();
  const state = use_async(() => api.get_album(album_id), [album_id]);
  const { request_delete, is_busy } = use_delete(state.reload);
  const [dialog, set_dialog] = useState<{ song: SongSummary | null } | null>(null);
  use_document_title(state.data?.album.title ?? null);

  return (
    <AsyncView state={state} skeleton={<DetailSkeleton />}>
      {({ album, artist, genre, songs }) => {
        const add_button = is_admin ? (
          <button type="button" className="button button_primary" onClick={() => set_dialog({ song: null })}>
            <PlusIcon />
            Add song
          </button>
        ) : undefined;
        const details = [album.year ? String(album.year) : null, plural(songs.length, 'song')].filter(Boolean).join(' · ');

        return (
          <>
            <Breadcrumbs
              crumbs={[
                { label: 'Genres', to: '/browse' },
                { label: genre.name, to: `/genres/${genre.id}` },
                { label: artist.name, to: `/artists/${artist.id}` },
                { label: album.title },
              ]}
            />
            <PageHead title={album.title} subtitle={details} image_url={album.cover_url} actions={add_button} />
            <p className="page_byline">
              By <Link to={`/artists/${artist.id}`}>{artist.name}</Link>
            </p>
            {songs.length === 0 ? (
              <EmptyState
                title="No songs yet"
                message={is_admin ? 'Add the first song on this album.' : 'No songs have been added to this album yet.'}
                action={add_button}
              />
            ) : (
              <ul className="song_list">
                {songs.map((song) => (
                  <SongRow
                    key={song.id}
                    song={song}
                    subtitle={song.has_lyrics ? 'Lyrics available' : 'No lyrics yet'}
                    is_busy={is_busy}
                    on_edit={is_admin ? () => set_dialog({ song }) : undefined}
                    on_delete={
                      is_admin
                        ? () =>
                            request_delete({
                              resource: 'songs',
                              id: song.id,
                              title: 'Delete song',
                              message: `Delete "${song.title}" and its lyrics? This cannot be undone.`,
                              success: 'Song deleted',
                            })
                        : undefined
                    }
                  />
                ))}
              </ul>
            )}
            {dialog && (
              <FormModal
                title={dialog.song ? 'Edit song' : 'Add song'}
                fields={song_fields(null)}
                initial={song_initial(dialog.song)}
                submit_label={dialog.song ? 'Save changes' : 'Add song'}
                on_submit={async (values) => {
                  await api.save('songs', dialog.song?.id ?? null, song_payload(values, artist.id, album.id));
                  notify(dialog.song ? 'Song updated' : 'Song added', 'success');
                  state.reload();
                }}
                on_close={() => set_dialog(null)}
              />
            )}
          </>
        );
      }}
    </AsyncView>
  );
}
