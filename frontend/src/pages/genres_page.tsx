import { useState } from 'react';
import { AsyncView } from '../components/async_view';
import { EmptyState } from '../components/empty_state';
import { EntityCard } from '../components/entity_card';
import { FormModal } from '../components/form_modal';
import { PlusIcon } from '../components/icons';
import { PageHead } from '../components/page_head';
import { StackTrail } from '../components/stack_trail';
import { CardGridSkeleton } from '../components/skeleton';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_async } from '../hooks/use_async';
import { use_delete } from '../hooks/use_delete';
import { use_document_title } from '../hooks/use_document_title';
import { api } from '../lib/api';
import { genre_fields, genre_initial, genre_payload } from '../lib/forms';
import { plural } from '../lib/format';
import type { GenreListItem } from '../lib/types';

export function GenresPage() {
  const { is_admin } = use_auth();
  const { notify } = use_ui();
  const state = use_async(() => api.list_genres(), []);
  const { request_delete, is_busy } = use_delete(state.reload);
  const [dialog, set_dialog] = useState<{ genre: GenreListItem | null } | null>(null);
  use_document_title('Genres');

  const add_button = is_admin ? (
    <button type="button" className="button button_primary" onClick={() => set_dialog({ genre: null })}>
      <PlusIcon />
      Add Genre
    </button>
  ) : undefined;

  return (
    <>
      <StackTrail levels={[{ label: 'Genres' }]} />
      <PageHead title="Genres" subtitle="Pick a genre to see its artists." actions={add_button} />
      <AsyncView state={state} skeleton={<CardGridSkeleton />}>
        {(genres) =>
          genres.length === 0 ? (
            <EmptyState
              title="No Genres Yet"
              message={is_admin ? 'Add the first genre to get started.' : 'Nothing has been added yet. Please check back later.'}
              action={add_button}
            />
          ) : (
            <ul className="card_grid">
              {genres.map((genre) => (
                <li key={genre.id}>
                  <EntityCard
                    to={`/genres/${genre.id}`}
                    title={genre.name}
                    text={genre.description}
                    meta={plural(genre.artist_count, 'artist')}
                    is_busy={is_busy}
                    on_edit={is_admin ? () => set_dialog({ genre }) : undefined}
                    on_delete={
                      is_admin
                        ? () =>
                            request_delete({
                              resource: 'genres',
                              id: genre.id,
                              title: 'Delete Genre',
                              message: `Delete "${genre.name}" and all of its artists, albums and songs? This cannot be undone.`,
                              success: 'Genre Deleted',
                            })
                        : undefined
                    }
                  />
                </li>
              ))}
            </ul>
          )
        }
      </AsyncView>
      {dialog && (
        <FormModal
          title={dialog.genre ? 'Edit Genre' : 'Add Genre'}
          fields={genre_fields}
          initial={genre_initial(dialog.genre)}
          submit_label={dialog.genre ? 'Save Changes' : 'Add Genre'}
          on_submit={async (values) => {
            await api.save('genres', dialog.genre?.id ?? null, genre_payload(values));
            notify(dialog.genre ? 'Genre Updated' : 'Genre Added', 'success');
            state.reload();
          }}
          on_close={() => set_dialog(null)}
          generate={
            dialog.genre ? { field: 'description', run: async () => (await api.describe_with_ai('genre', dialog.genre!.id)).text } : undefined
          }
        />
      )}
    </>
  );
}
