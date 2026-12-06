import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AsyncView } from '../components/async_view';
import { StackTrail } from '../components/stack_trail';
import { FormModal } from '../components/form_modal';
import { Marquee } from '../components/marquee';
import { EditIcon, TrashIcon } from '../components/icons';
import { HeroBanner } from '../components/hero_banner';
import { HeroSkeleton } from '../components/skeleton';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_async } from '../hooks/use_async';
import { use_delete } from '../hooks/use_delete';
import { use_document_title } from '../hooks/use_document_title';
import { api } from '../lib/api';
import { song_fields, song_initial, song_payload } from '../lib/forms';
import { format_duration, show } from '../lib/format';
import { genre_hue } from '../lib/genre_theme';
import { format_text } from '../lib/text_case';

function InfoItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="info_item">
      <dt>{label}</dt>
      <dd>
        <Marquee>{children}</Marquee>
      </dd>
    </div>
  );
}

export function SongPage() {
  const { song_id = '' } = useParams();
  const navigate = useNavigate();
  const { is_admin } = use_auth();
  const { notify } = use_ui();
  const state = use_async(() => api.get_song(song_id), [song_id]);
  const [is_editing, set_is_editing] = useState(false);
  const go_to_artist = () => navigate(state.data ? `/artists/${state.data.artist.id}` : '/browse');
  const { request_delete, is_busy } = use_delete(go_to_artist);
  use_document_title(state.data?.song.title ?? null);

  return (
    <AsyncView state={state} skeleton={<HeroSkeleton />}>
      {({ song, artist, genre, album, artist_albums }) => {
        const actions = is_admin ? (
          <>
            <button type="button" className="button" onClick={() => set_is_editing(true)} disabled={is_busy}>
              <EditIcon />
              Edit Info
            </button>
            <button
              type="button"
              className="button button_danger"
              disabled={is_busy}
              onClick={() =>
                request_delete({
                  resource: 'songs',
                  id: song.id,
                  title: 'Delete Song',
                  message: `Delete "${song.title}" and its lyrics? This cannot be undone.`,
                  success: 'Song Deleted',
                })
              }
            >
              <TrashIcon />
              Delete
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
                { label: song.title },
              ]}
            />
            <HeroBanner
              eyebrow="Song"
              title={song.title}
              byline={
                <>
                  By <Link to={`/artists/${artist.id}`}>{artist.name}</Link>
                </>
              }
              hue={genre_hue(genre.name)}
              stats={[
                ...(song.duration_seconds !== null ? [{ label: 'Length', value: format_duration(song.duration_seconds) }] : []),
                ...(song.year ? [{ label: 'Year', value: String(song.year) }] : []),
                ...(song.track_number ? [{ label: 'Track', value: song.track_number }] : []),
              ]}
              actions={actions}
            />

            <section className="section" aria-labelledby="info_heading">
              <h2 id="info_heading" className="section_title">
                Information
              </h2>
              <dl className="info_grid">
                <InfoItem label="Artist">
                  <Link to={`/artists/${artist.id}`}>{artist.name}</Link>
                </InfoItem>
                <InfoItem label="Album">
                  {album ? <Link to={`/albums/${album.id}`}>{album.title}</Link> : 'Single'}
                </InfoItem>
                <InfoItem label="Genre">
                  <Link to={`/genres/${genre.id}`}>{genre.name}</Link>
                </InfoItem>
                <InfoItem label="Year">{show(song.year)}</InfoItem>
                <InfoItem label="Duration">{format_duration(song.duration_seconds)}</InfoItem>
                <InfoItem label="Track Number">{show(song.track_number)}</InfoItem>
                <InfoItem label="Writers">{show(song.writers)}</InfoItem>
                <InfoItem label="Producers">{show(song.producers)}</InfoItem>
              </dl>
              {song.description && (
                <div className="song_description">
                  <p>{format_text(song.description)}</p>
                  {song.description_source && (
                    <p className="field_hint">
                      Source:{' '}
                      <a href={song.description_source} target="_blank" rel="noopener noreferrer">
                        Wikipedia
                      </a>
                    </p>
                  )}
                </div>
              )}
            </section>

            <div className="lyrics_action">
              {song.has_lyrics || is_admin ? (
                <Link to={`/songs/${song.id}/lyrics`} className="button button_primary button_large button_wide">
                  {song.has_lyrics ? 'Lyrics' : 'Add Lyrics'}
                </Link>
              ) : (
                <span className="button button_large button_wide" aria-disabled="true">
                  No Lyrics Yet
                </span>
              )}
            </div>

            {is_editing && (
              <FormModal
                title="Edit Song"
                fields={song_fields(artist_albums)}
                initial={song_initial(song)}
                submit_label="Save Changes"
                on_submit={async (values) => {
                  await api.save('songs', song.id, song_payload(values, artist.id));
                  notify('Song Updated', 'success');
                  state.reload();
                }}
                on_close={() => set_is_editing(false)}
                generate={{ field: 'description', run: async () => (await api.describe_with_ai('song', song.id)).text }}
              />
            )}
          </>
        );
      }}
    </AsyncView>
  );
}
