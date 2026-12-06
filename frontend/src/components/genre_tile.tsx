import { Link } from 'react-router-dom';
import { hue_style } from '../lib/genre_theme';
import { plural } from '../lib/format';
import { format_text } from '../lib/text_case';
import { ArrowUpRightIcon, EditIcon, MicIcon, TrashIcon } from './icons';

interface GenreTileProps {
  to: string;
  name: string;
  description: string;
  artist_count: number;
  hue: number;
  index: number;
  is_busy?: boolean;
  on_edit?: () => void;
  on_delete?: () => void;
}

export function GenreTile({ to, name, description, artist_count, hue, index, is_busy = false, on_edit, on_delete }: GenreTileProps) {
  const text = format_text(description.trim() || 'Explore the artists in this genre.');

  return (
    <article className="genre_tile" style={hue_style(hue, index)}>
      <span className="genre_tile_letter" aria-hidden="true">
        {name.charAt(0).toUpperCase()}
      </span>
      <div className="genre_tile_body">
        <Link to={to} className="genre_tile_link" title={name}>
          {name}
        </Link>
        <p className="genre_tile_text" title={text}>
          {text}
        </p>
      </div>
      <div className="genre_tile_foot">
        <span className="genre_tile_meta">
          <MicIcon />
          {plural(artist_count, 'artist')}
        </span>
        <ArrowUpRightIcon className="icon genre_tile_arrow" />
      </div>
      {(on_edit || on_delete) && (
        <div className="genre_tile_actions">
          {on_edit && (
            <button type="button" className="icon_button" onClick={on_edit} disabled={is_busy} aria-label={`Edit ${name}`}>
              <EditIcon />
            </button>
          )}
          {on_delete && (
            <button type="button" className="icon_button" onClick={on_delete} disabled={is_busy} aria-label={`Delete ${name}`}>
              <TrashIcon />
            </button>
          )}
        </div>
      )}
    </article>
  );
}
