import { useState } from 'react';
import { api, error_message } from '../lib/api';
import { PlayIcon } from './icons';

interface PreviewPlayerProps {
  song_id: string;
}

export function PreviewPlayer({ song_id }: PreviewPlayerProps) {
  const [url, set_url] = useState<string | null>(null);
  const [is_loading, set_is_loading] = useState(false);
  const [error, set_error] = useState<string | null>(null);

  const load = async () => {
    if (is_loading) return;
    set_is_loading(true);
    set_error(null);
    try {
      set_url((await api.get_preview(song_id)).url);
    } catch (failure) {
      set_error(error_message(failure));
    } finally {
      set_is_loading(false);
    }
  };

  return (
    <div className="preview_player">
      {url ? (
        <audio
          controls
          autoPlay
          src={url}
          aria-label="30 second song preview"
          onError={() => {
            set_url(null);
            set_error('The preview could not be played. Please try again.');
          }}
        />
      ) : (
        <button type="button" className="button button_large" onClick={() => void load()} disabled={is_loading}>
          {is_loading ? <span className="spinner" aria-hidden="true" /> : <PlayIcon />}
          {is_loading ? 'Loading…' : 'Play 30 Second Preview'}
        </button>
      )}
      <p className="field_hint">Preview from Deezer.</p>
      {error && (
        <p role="alert" className="form_error">
          {error}
        </p>
      )}
    </div>
  );
}
