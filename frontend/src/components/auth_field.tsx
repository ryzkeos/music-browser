import { useId, useState } from 'react';
import { EyeIcon, EyeOffIcon } from './icons';
import { format_text } from '../lib/text_case';

interface AuthFieldProps {
  label: string;
  type: 'email' | 'password';
  value: string;
  error?: string;
  hint?: string;
  autocomplete: string;
  autofocus?: boolean;
  on_change: (value: string) => void;
}

export function AuthField({ label, type, value, error, hint, autocomplete, autofocus, on_change }: AuthFieldProps) {
  const id = useId();
  const [is_visible, set_is_visible] = useState(false);
  const is_password = type === 'password';
  const described_by = [error ? `${id}-error` : null, hint ? `${id}-hint` : null].filter(Boolean).join(' ');

  const class_names = ['field'];
  if (error) class_names.push('field_has_error');

  return (
    <div className={class_names.join(' ')}>
      <input
        id={id}
        name={type}
        type={is_password && is_visible ? 'text' : type}
        value={value}
        placeholder=" "
        autoComplete={autocomplete}
        autoCapitalize="none"
        spellCheck={false}
        maxLength={is_password ? 128 : 254}
        aria-invalid={error ? true : undefined}
        aria-describedby={described_by || undefined}
        className={is_password ? 'field_input_toggle' : undefined}
        data-autofocus={autofocus ? '' : undefined}
        onChange={(event) => on_change(event.target.value)}
      />
      <label htmlFor={id}>{label}</label>
      {is_password && (
        <button
          type="button"
          className="icon_button icon_button_plain field_toggle"
          onClick={() => set_is_visible((current) => !current)}
          aria-label={is_visible ? 'Hide password' : 'Show password'}
          aria-pressed={is_visible}
        >
          {is_visible ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      )}
      {error && (
        <p id={`${id}-error`} className="field_error" role="alert">
          {error}
        </p>
      )}
      {hint && !error && (
        <p id={`${id}-hint`} className="field_hint">
          {format_text(hint)}
        </p>
      )}
    </div>
  );
}
