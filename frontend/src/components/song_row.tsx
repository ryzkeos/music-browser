import { Link } from 'react-router-dom';
import { format_duration } from '../lib/format';
import type { SongSummary } from '../lib/types';
import { EditIcon, TrashIcon } from './icons';

interface SongRowProps {
  song: SongSummary;
  subtitle: string;
  is_busy?: boolean;
  on_edit?: () => void;
  on_delete?: () => void;
}

export function SongRow({ song, subtitle, is_busy = false, on_edit, on_delete }: SongRowProps) {
  return (
    <li className="song_row">
      <span className="song_number">{song.track_number ?? '·'}</span>
      <div className="song_main">
        <Link to={`/songs/${song.id}`} className="song_title" title={song.title}>
          {song.title}
        </Link>
        <p className="song_sub" title={subtitle}>
          {subtitle}
        </p>
      </div>
      <div className="song_side">
        <span>{format_duration(song.duration_seconds)}</span>
        {on_edit && (
          <button type="button" className="icon_button" onClick={on_edit} disabled={is_busy} aria-label={`Edit ${song.title}`}>
            <EditIcon />
          </button>
        )}
        {on_delete && (
          <button type="button" className="icon_button" onClick={on_delete} disabled={is_busy} aria-label={`Delete ${song.title}`}>
            <TrashIcon />
          </button>
        )}
      </div>
    </li>
  );
}
