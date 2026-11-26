import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { AsyncView } from '../components/async_view';
import { StackTrail } from '../components/stack_trail';
import { EmptyState } from '../components/empty_state';
import { EntityCard } from '../components/entity_card';
import { FormModal } from '../components/form_modal';
import { PlusIcon } from '../components/icons';
import { PageHead } from '../components/page_head';
import { CardGridSkeleton, DetailSkeleton } from '../components/skeleton';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_async } from '../hooks/use_async';
import { use_delete } from '../hooks/use_delete';
import { use_document_title } from '../hooks/use_document_title';
import { api } from '../lib/api';
import { artist_fields, artist_initial, artist_payload } from '../lib/forms';
import { plural } from '../lib/format';
import type { ArtistListItem } from '../lib/types';

export function ArtistsPage() {
  const { genre_id = '' } = useParams();
  const { is_admin } = use_auth();
  const { notify } = use_ui();
  const state = use_async(() => api.get_genre(genre_id), [genre_id]);
  const { request_delete, is_busy } = use_delete(state.reload);
  const [dialog, set_dialog] = useState<{ artist: ArtistListItem | null } | null>(null);
  use_document_title(state.data?.genre.name ?? null);

  return (
    <AsyncView
      state={state}
      skeleton={
        <>
          <DetailSkeleton />
          <CardGridSkeleton />
        </>
      }
    >
      {({ genre, artists }) => {
        const add_button = is_admin ? (
          <button type="button" className="button button_primary" onClick={() => set_dialog({ artist: null })}>
            <PlusIcon />
            Add Artist
          </button>
        ) : undefined;

        return (
          <>
            <StackTrail levels={[{ label: 'Genres', to: '/browse' }, { label: genre.name }]} />
            <PageHead title={genre.name} subtitle={genre.description || 'Pick an artist to see their songs and albums.'} actions={add_button} />
            {artists.length === 0 ? (
              <EmptyState
                title="No Artists Yet"
                message={is_admin ? 'Add the first artist in this genre.' : 'No artists have been added to this genre yet.'}
                action={add_button}
              />
            ) : (
              <ul className="card_grid">
                {artists.map((artist) => (
                  <li key={artist.id}>
                    <EntityCard
                      to={`/artists/${artist.id}`}
                      title={artist.name}
                      text={artist.bio}
                      meta={`${plural(artist.album_count, 'album')} · ${plural(artist.song_count, 'song')}`}
                      image_url={artist.image_url}
                      with_media
                      is_busy={is_busy}
                      on_edit={is_admin ? () => set_dialog({ artist }) : undefined}
                      on_delete={
                        is_admin
                          ? () =>
                              request_delete({
                                resource: 'artists',
                                id: artist.id,
                                title: 'Delete Artist',
                                message: `Delete "${artist.name}" with all of their albums and songs? This cannot be undone.`,
                                success: 'Artist Deleted',
                              })
                          : undefined
                      }
                    />
                  </li>
                ))}
              </ul>
            )}
            {dialog && (
              <FormModal
                title={dialog.artist ? 'Edit Artist' : 'Add Artist'}
                fields={artist_fields}
                initial={artist_initial(dialog.artist)}
                submit_label={dialog.artist ? 'Save Changes' : 'Add Artist'}
                on_submit={async (values) => {
                  await api.save('artists', dialog.artist?.id ?? null, artist_payload(values, genre.id));
                  notify(dialog.artist ? 'Artist Updated' : 'Artist Added', 'success');
                  state.reload();
                }}
                on_close={() => set_dialog(null)}
                generate={
                  dialog.artist ? { field: 'bio', run: async () => (await api.describe_with_ai('artist', dialog.artist!.id)).text } : undefined
                }
              />
            )}
          </>
        );
      }}
    </AsyncView>
  );
}
