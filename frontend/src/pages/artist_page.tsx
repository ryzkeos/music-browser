import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { AsyncView } from '../components/async_view';
import { StackTrail } from '../components/stack_trail';
import { EmptyState } from '../components/empty_state';
import { EntityCard } from '../components/entity_card';
import { FormModal } from '../components/form_modal';
import { PlusIcon } from '../components/icons';
import { HeroBanner } from '../components/hero_banner';
import { CardGridSkeleton, HeroSkeleton } from '../components/skeleton';
import { SongRow } from '../components/song_row';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_async } from '../hooks/use_async';
import { use_delete } from '../hooks/use_delete';
import { use_document_title } from '../hooks/use_document_title';
import { api } from '../lib/api';
import {
  album_fields,
  album_initial,
  album_payload,
  song_fields,
  song_initial,
  song_payload,
} from '../lib/forms';
import { plural } from '../lib/format';
import { genre_hue } from '../lib/genre_theme';
import type { AlbumListItem, SongSummary } from '../lib/types';

type Dialog = { kind: 'album'; album: AlbumListItem | null } | { kind: 'song'; song: SongSummary | null } | null;

export function ArtistPage() {
  const { artist_id = '' } = useParams();
  const { is_admin } = use_auth();
  const { notify } = use_ui();
  const state = use_async(() => api.get_artist(artist_id), [artist_id]);
  const { request_delete, is_busy } = use_delete(state.reload);
  const [dialog, set_dialog] = useState<Dialog>(null);
  use_document_title(state.data?.artist.name ?? null);

  return (
    <AsyncView
      state={state}
      skeleton={
        <>
          <HeroSkeleton />
          <CardGridSkeleton count={3} />
        </>
      }
    >
      {({ artist, genre, albums, songs }) => {
        const album_titles = new Map(albums.map((album) => [album.id, album.title]));
        const actions = is_admin ? (
          <>
            <button type="button" className="button" onClick={() => set_dialog({ kind: 'album', album: null })}>
              <PlusIcon />
              Add Album
            </button>
            <button type="button" className="button button_primary" onClick={() => set_dialog({ kind: 'song', song: null })}>
              <PlusIcon />
              Add Song
            </button>
          </>
        ) : undefined;

        return (
          <>
            <StackTrail
              levels={[
                { label: 'Genres', to: '/browse' },
                { label: genre.name, to: `/genres/${genre.id}` },
                { label: artist.name },
              ]}
            />
            <HeroBanner
              eyebrow="Artist"
              title={artist.name}
              subtitle={artist.bio || undefined}
              hue={genre_hue(genre.name)}
              image_url={artist.image_url}
              image_shape="round"
              stats={[
                { label: 'Albums', value: albums.length },
                { label: 'Songs', value: songs.length },
              ]}
              actions={actions}
            />

            <section className="section" aria-labelledby="albums_heading">
              <h2 id="albums_heading" className="section_title">
                Albums
                <span className="section_count">{albums.length}</span>
              </h2>
              {albums.length === 0 ? (
                <EmptyState title="No Albums Yet" message="This artist has no albums listed." />
              ) : (
                <ul className="card_grid">
                  {albums.map((album) => (
                    <li key={album.id}>
                      <EntityCard
                        to={`/albums/${album.id}`}
                        title={album.title}
                        subtitle={album.year ? String(album.year) : undefined}
                        meta={plural(album.song_count, 'song')}
                        image_url={album.cover_url}
                        with_media
                        is_busy={is_busy}
                        on_edit={is_admin ? () => set_dialog({ kind: 'album', album }) : undefined}
                        on_delete={
                          is_admin
                            ? () =>
                                request_delete({
                                  resource: 'albums',
                                  id: album.id,
                                  title: 'Delete Album',
                                  message: `Delete "${album.title}"? Its songs stay with this artist as singles.`,
                                  success: 'Album Deleted',
                                })
                            : undefined
                        }
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="section" aria-labelledby="songs_heading">
              <h2 id="songs_heading" className="section_title">
                Songs
                <span className="section_count">{songs.length}</span>
              </h2>
              {songs.length === 0 ? (
                <EmptyState title="No Songs Yet" message="This artist has no songs listed." />
              ) : (
                <ul className="song_list">
                  {songs.map((song) => (
                    <SongRow
                      key={song.id}
                      song={song}
                      subtitle={song.album_id ? (album_titles.get(song.album_id) ?? 'Album') : 'Single'}
                      is_busy={is_busy}
                      on_edit={is_admin ? () => set_dialog({ kind: 'song', song }) : undefined}
                      on_delete={
                        is_admin
                          ? () =>
                              request_delete({
                                resource: 'songs',
                                id: song.id,
                                title: 'Delete Song',
                                message: `Delete "${song.title}" and its lyrics? This cannot be undone.`,
                                success: 'Song Deleted',
                              })
                          : undefined
                      }
                    />
                  ))}
                </ul>
              )}
            </section>

            {dialog?.kind === 'album' && (
              <FormModal
                title={dialog.album ? 'Edit Album' : 'Add Album'}
                fields={album_fields}
                initial={album_initial(dialog.album)}
                submit_label={dialog.album ? 'Save Changes' : 'Add Album'}
                on_submit={async (values) => {
                  await api.save('albums', dialog.album?.id ?? null, album_payload(values, artist.id));
                  notify(dialog.album ? 'Album Updated' : 'Album Added', 'success');
                  state.reload();
                }}
                on_close={() => set_dialog(null)}
              />
            )}
            {dialog?.kind === 'song' && (
              <FormModal
                title={dialog.song ? 'Edit Song' : 'Add Song'}
                fields={song_fields(albums)}
                initial={song_initial(dialog.song)}
                submit_label={dialog.song ? 'Save Changes' : 'Add Song'}
                on_submit={async (values) => {
                  await api.save('songs', dialog.song?.id ?? null, song_payload(values, artist.id));
                  notify(dialog.song ? 'Song Updated' : 'Song Added', 'success');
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
