import { useId, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EmptyState } from '../components/empty_state';
import { EyeIcon, EyeOffIcon } from '../components/icons';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_document_title } from '../hooks/use_document_title';
import { error_message } from '../lib/api';

export function AdminLoginPage() {
  const { is_admin, is_ready, login } = use_auth();
  const { notify } = use_ui();
  const navigate = useNavigate();
  const [password, set_password] = useState('');
  const [is_visible, set_is_visible] = useState(false);
  const [error, set_error] = useState<string | null>(null);
  const [is_submitting, set_is_submitting] = useState(false);
  const field_id = useId();
  use_document_title('Admin Login');

  const handle_submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (is_submitting) return;
    if (!password) {
      set_error('Enter your admin password.');
      return;
    }
    set_is_submitting(true);
    set_error(null);
    try {
      await login(password);
      notify('Logged In as Admin', 'success');
      navigate('/browse');
    } catch (failure) {
      set_error(error_message(failure));
      set_is_submitting(false);
    }
  };

  if (is_ready && is_admin) {
    return (
      <EmptyState
        title="You Are Logged In"
        message="Admin tools are shown on every page while you are logged in."
        action={
          <Link to="/browse" className="button button_primary">
            Go to Genres
          </Link>
        }
      />
    );
  }

  return (
    <form className="auth_card" noValidate onSubmit={handle_submit} aria-busy={is_submitting}>
      <h1 className="auth_title">Admin Login</h1>
      <p className="page_subtitle">Only admins can add or change information. Browsing does not need a login.</p>
      <div className="field">
        <input
          id={field_id}
          name="password"
          type={is_visible ? 'text' : 'password'}
          value={password}
          placeholder=" "
          autoComplete="current-password"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${field_id}-error` : undefined}
          className="field_input_toggle"
          data-autofocus
          autoFocus
          onChange={(event) => set_password(event.target.value)}
        />
        <label htmlFor={field_id}>Password</label>
        <button
          type="button"
          className="icon_button icon_button_plain field_toggle"
          onClick={() => set_is_visible((current) => !current)}
          aria-label={is_visible ? 'Hide password' : 'Show password'}
          aria-pressed={is_visible}
        >
          {is_visible ? <EyeOffIcon /> : <EyeIcon />}
        </button>
        {error && (
          <p id={`${field_id}-error`} className="field_error" role="alert">
            {error}
          </p>
        )}
      </div>
      <button type="submit" className="button button_primary button_block" disabled={is_submitting}>
        {is_submitting && <span className="spinner" aria-hidden="true" />}
        {is_submitting ? 'Logging In…' : 'Log In'}
      </button>
    </form>
  );
}
