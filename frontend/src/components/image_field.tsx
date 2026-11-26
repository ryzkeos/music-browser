import { useEffect, useId, useRef, useState } from 'react';
import { api, error_message } from '../lib/api';

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_BYTES = 2 * 1024 * 1024;

interface ImageFieldProps {
  label: string;
  value: string;
  on_change: (value: string) => void;
  on_busy_change: (is_busy: boolean) => void;
}

export function ImageField({ label, value, on_change, on_busy_change }: ImageFieldProps) {
  const id = useId();
  const input_ref = useRef<HTMLInputElement>(null);
  const [is_uploading, set_is_uploading] = useState(false);
  const [error, set_error] = useState<string | null>(null);
  const [has_preview_error, set_has_preview_error] = useState(false);

  useEffect(() => {
    set_has_preview_error(false);
  }, [value]);

  const handle_file = async (file: File | undefined) => {
    if (!file) return;
    set_error(null);
    if (!ALLOWED_TYPES.includes(file.type)) {
      set_error('Choose a png, jpg or webp image.');
      return;
    }
    if (file.size > MAX_BYTES) {
      set_error('The image must be 2 MB or smaller.');
      return;
    }
    set_is_uploading(true);
    on_busy_change(true);
    try {
      const result = await api.upload_image(file);
      set_has_preview_error(false);
      on_change(result.url);
    } catch (failure) {
      set_error(error_message(failure));
    } finally {
      set_is_uploading(false);
      on_busy_change(false);
      if (input_ref.current) input_ref.current.value = '';
    }
  };

  return (
    <div className="image_field">
      <span className="image_field_label" id={`${id}-label`}>
        {label}
      </span>
      <div className="image_field_row">
        <div className="image_field_preview">
          {value && !has_preview_error ? (
            <img src={value} alt="" referrerPolicy="no-referrer" onError={() => set_has_preview_error(true)} />
          ) : (
            <span className="card_placeholder" aria-hidden="true">
              ?
            </span>
          )}
        </div>
        <div className="image_field_actions">
          <input
            ref={input_ref}
            id={id}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="visually_hidden"
            tabIndex={-1}
            aria-hidden="true"
            disabled={is_uploading}
            onChange={(event) => void handle_file(event.target.files?.[0])}
          />
          <button
            type="button"
            className="button"
            disabled={is_uploading}
            aria-describedby={error ? `${id}-error` : undefined}
            onClick={() => input_ref.current?.click()}
          >
            {is_uploading && <span className="spinner" aria-hidden="true" />}
            {is_uploading ? 'Uploading…' : value ? 'Replace Image' : 'Choose Image'}
          </button>
          {value && !is_uploading && (
            <button type="button" className="button" onClick={() => on_change('')}>
              Remove
            </button>
          )}
        </div>
      </div>
      {error && (
        <p id={`${id}-error`} className="field_error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
