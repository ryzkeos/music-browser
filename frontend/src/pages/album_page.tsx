import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AsyncView } from '../components/async_view';
import { StackTrail } from '../components/stack_trail';
import { EmptyState } from '../components/empty_state';
import { FormModal } from '../components/form_modal';
import { PlusIcon } from '../components/icons';
import { HeroBanner } from '../components/hero_banner';
import { HeroSkeleton } from '../components/skeleton';
import { SongRow } from '../components/song_row';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_async } from '../hooks/use_async';
import { use_delete } from '../hooks/use_delete';
import { use_document_title } from '../hooks/use_document_title';
import { api } from '../lib/api';
import { song_fields, song_initial, song_payload } from '../lib/forms';
import { format_duration } from '../lib/format';
import { genre_hue } from '../lib/genre_theme';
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
    <AsyncView state={state} skeleton={<HeroSkeleton />}>
      {({ album, artist, genre, songs }) => {
        const add_button = is_admin ? (
          <button type="button" className="button button_primary" onClick={() => set_dialog({ song: null })}>
            <PlusIcon />
            Add Song
          </button>
        ) : undefined;
        const total_seconds = songs.reduce((total, song) => total + (song.duration_seconds ?? 0), 0);
        const stats = [
          { label: 'Songs', value: songs.length },
          ...(total_seconds > 0 ? [{ label: 'Length', value: format_duration(total_seconds) }] : []),
          ...(album.year ? [{ label: 'Year', value: String(album.year) }] : []),
        ];

        return (
          <>
            <StackTrail
              levels={[
                { label: 'Genres', to: '/browse' },
                { label: genre.name, to: `/genres/${genre.id}` },
                { label: artist.name, to: `/artists/${artist.id}` },
                { label: album.title },
              ]}
            />
            <HeroBanner
              eyebrow="Album"
              title={album.title}
              byline={
                <>
                  By <Link to={`/artists/${artist.id}`}>{artist.name}</Link>
                </>
              }
              hue={genre_hue(genre.name)}
              image_url={album.cover_url}
              stats={stats}
              actions={add_button}
            />
            {songs.length === 0 ? (
              <EmptyState
                title="No Songs Yet"
                message={is_admin ? 'Add the first song on this album.' : 'No songs have been added to this album yet.'}
                action={add_button}
              />
            ) : (
              <ul className="song_list">
                {songs.map((song) => (
                  <SongRow
                    key={song.id}
                    song={song}
                    subtitle={song.has_lyrics ? 'Lyrics Available' : 'No Lyrics Yet'}
                    is_busy={is_busy}
                    on_edit={is_admin ? () => set_dialog({ song }) : undefined}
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
            {dialog && (
              <FormModal
                title={dialog.song ? 'Edit Song' : 'Add Song'}
                fields={song_fields(null)}
                initial={song_initial(dialog.song)}
                submit_label={dialog.song ? 'Save Changes' : 'Add Song'}
                on_submit={async (values) => {
                  await api.save('songs', dialog.song?.id ?? null, song_payload(values, artist.id, album.id));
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
