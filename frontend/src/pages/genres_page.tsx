import { useState } from 'react';
import { AsyncView } from '../components/async_view';
import { EmptyState } from '../components/empty_state';
import { FormModal } from '../components/form_modal';
import { GenreTile } from '../components/genre_tile';
import { HeroBanner } from '../components/hero_banner';
import { PlusIcon } from '../components/icons';
import { ListToolbar, type SortOption } from '../components/list_toolbar';
import { HeroSkeleton, TileGridSkeleton } from '../components/skeleton';
import { StackTrail } from '../components/stack_trail';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_async } from '../hooks/use_async';
import { use_delete } from '../hooks/use_delete';
import { use_document_title } from '../hooks/use_document_title';
import { api } from '../lib/api';
import { genre_fields, genre_initial, genre_payload } from '../lib/forms';
import { plural } from '../lib/format';
import { genre_hue } from '../lib/genre_theme';
import type { GenreListItem } from '../lib/types';

type GenreSort = 'name' | 'artists';

const sort_options: SortOption<GenreSort>[] = [
  { value: 'name', label: 'A To Z' },
  { value: 'artists', label: 'Most Artists' },
];

function visible_genres(genres: GenreListItem[], query: string, sort: GenreSort): GenreListItem[] {
  const needle = query.trim().toLowerCase();
  const matches = needle
    ? genres.filter((genre) => genre.name.toLowerCase().includes(needle) || genre.description.toLowerCase().includes(needle))
    : [...genres];
  return matches.sort((first, second) =>
    sort === 'artists' && second.artist_count !== first.artist_count
      ? second.artist_count - first.artist_count
      : first.name.localeCompare(second.name),
  );
}

export function GenresPage() {
  const { is_admin } = use_auth();
  const { notify } = use_ui();
  const state = use_async(() => api.list_genres(), []);
  const { request_delete, is_busy } = use_delete(state.reload);
  const [dialog, set_dialog] = useState<{ genre: GenreListItem | null } | null>(null);
  const [query, set_query] = useState('');
  const [sort, set_sort] = useState<GenreSort>('name');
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
      <AsyncView
        state={state}
        skeleton={
          <>
            <HeroSkeleton />
            <TileGridSkeleton />
          </>
        }
      >
        {(genres) => {
          const shown = visible_genres(genres, query, sort);
          const artist_total = genres.reduce((total, genre) => total + genre.artist_count, 0);
          const result_text =
            shown.length === genres.length ? plural(genres.length, 'genre') : `${shown.length} of ${plural(genres.length, 'genre')}`;

          return (
            <>
              <HeroBanner
                eyebrow="Browse The Library"
                title="Genres"
                subtitle="Pick a genre to see its artists."
                stats={[
                  { label: 'Genres', value: genres.length },
                  { label: 'Artists', value: artist_total },
                ]}
                actions={add_button}
              />
              {genres.length === 0 ? (
                <EmptyState
                  title="No Genres Yet"
                  message={is_admin ? 'Add the first genre to get started.' : 'Nothing has been added yet. Please check back later.'}
                  action={add_button}
                />
              ) : (
                <>
                  <ListToolbar
                    query={query}
                    on_query={set_query}
                    label="Filter genres"
                    placeholder="Filter Genres"
                    sort={sort}
                    sort_options={sort_options}
                    on_sort={set_sort}
                    result_text={result_text}
                  />
                  {shown.length === 0 ? (
                    <EmptyState
                      title="No Matches"
                      message={`Nothing matches "${query.trim()}". Try a different word.`}
                      action={
                        <button type="button" className="button" onClick={() => set_query('')}>
                          Clear Filter
                        </button>
                      }
                    />
                  ) : (
                    <ul className="genre_grid">
                      {shown.map((genre, index) => (
                        <li key={genre.id}>
                          <GenreTile
                            to={`/genres/${genre.id}`}
                            name={genre.name}
                            description={genre.description}
                            artist_count={genre.artist_count}
                            hue={genre_hue(genre.name)}
                            index={index}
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
                  )}
                </>
              )}
            </>
          );
        }}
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
