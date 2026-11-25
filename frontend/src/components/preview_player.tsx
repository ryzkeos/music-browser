import { useCallback, useEffect, useState } from 'react';
import { api, error_message } from '../lib/api';

interface PreviewPlayerProps {
  song_id: string;
}

export function PreviewPlayer({ song_id }: PreviewPlayerProps) {
  const [url, set_url] = useState<string | null>(null);
  const [is_loading, set_is_loading] = useState(true);
  const [error, set_error] = useState<string | null>(null);

  const load = useCallback(async (is_current: () => boolean) => {
    set_is_loading(true);
    set_error(null);
    try {
      const result = await api.get_preview(song_id);
      if (is_current()) set_url(result.url);
    } catch (failure) {
      if (is_current()) set_error(error_message(failure));
    } finally {
      if (is_current()) set_is_loading(false);
    }
  }, [song_id]);

  useEffect(() => {
    let current = true;
    void load(() => current);
    return () => {
      current = false;
    };
  }, [load]);

  return (
    <div className="preview_player">
      {url ? (
        <audio
          controls
          preload="metadata"
          src={url}
          aria-label="30 second song preview"
          onError={() => {
            set_url(null);
            set_error('The preview could not be played.');
          }}
        />
      ) : is_loading ? (
        <div className="preview_loading" aria-busy="true">
          <span className="spinner" aria-hidden="true" />
          Loading Preview…
        </div>
      ) : (
        <button type="button" className="button" onClick={() => void load(() => true)}>
          Retry Preview
        </button>
      )}
      <p className="field_hint">Preview From Deezer.</p>
      {error && (
        <p role="alert" className="form_error">
          {error}
        </p>
      )}
    </div>
  );
}
