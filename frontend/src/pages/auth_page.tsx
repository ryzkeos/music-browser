import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthField } from '../components/auth_field';
import { EmptyState } from '../components/empty_state';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_document_title } from '../hooks/use_document_title';
import { error_message } from '../lib/api';
import { format_text } from '../lib/text_case';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

interface FieldErrors {
  email?: string;
  password?: string;
  confirm?: string;
}

export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const is_signup = mode === 'signup';
  const { user, is_ready, login, register } = use_auth();
  const { notify } = use_ui();
  const navigate = useNavigate();
  const [email, set_email] = useState('');
  const [password, set_password] = useState('');
  const [confirm, set_confirm] = useState('');
  const [errors, set_errors] = useState<FieldErrors>({});
  const [form_error, set_form_error] = useState<string | null>(null);
  const [is_submitting, set_is_submitting] = useState(false);
  use_document_title(is_signup ? 'Sign Up' : 'Log In');

  const validate = (): FieldErrors => {
    const found: FieldErrors = {};
    if (!email.trim()) found.email = 'Enter your email address.';
    else if (!EMAIL_PATTERN.test(email.trim())) found.email = 'Enter a valid email address.';
    if (!password) found.password = 'Enter your password.';
    else if (is_signup && password.length < MIN_PASSWORD_LENGTH) {
      found.password = `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
    }
    if (is_signup && password && confirm !== password) found.confirm = 'The passwords do not match.';
    return found;
  };

  const handle_submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (is_submitting) return;
    const found = validate();
    set_errors(found);
    set_form_error(null);
    if (Object.keys(found).length > 0) return;

    set_is_submitting(true);
    try {
      if (is_signup) await register(email.trim(), password);
      else await login(email.trim(), password);
      notify(is_signup ? 'Account Created' : 'Logged In', 'success');
      navigate('/browse');
    } catch (failure) {
      set_form_error(error_message(failure));
      set_is_submitting(false);
    }
  };

  if (is_ready && user) {
    return (
      <EmptyState
        title="You Are Logged In"
        message={`You are signed in as ${user.email}.`}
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
      <div className="auth_tabs" role="group" aria-label="Account">
        <Link to="/login" className={`auth_tab${is_signup ? '' : ' auth_tab_active'}`} aria-current={is_signup ? undefined : 'page'}>
          Log In
        </Link>
        <Link to="/signup" className={`auth_tab${is_signup ? ' auth_tab_active' : ''}`} aria-current={is_signup ? 'page' : undefined}>
          Sign Up
        </Link>
      </div>
      <h1 className="auth_title">{is_signup ? 'Create Your Account' : 'Welcome Back'}</h1>
      <p className="page_subtitle">
        {format_text(
          is_signup
            ? 'Sign up with your email and a password. Browsing never needs an account.'
            : 'Log in with your email and password.',
        )}
      </p>
      <AuthField
        label="Email"
        type="email"
        value={email}
        error={errors.email}
        autocomplete="email"
        autofocus
        on_change={set_email}
      />
      <AuthField
        label="Password"
        type="password"
        value={password}
        error={errors.password}
        hint={is_signup ? `At least ${MIN_PASSWORD_LENGTH} characters.` : undefined}
        autocomplete={is_signup ? 'new-password' : 'current-password'}
        on_change={set_password}
      />
      {is_signup && (
        <AuthField
          label="Confirm Password"
          type="password"
          value={confirm}
          error={errors.confirm}
          autocomplete="new-password"
          on_change={set_confirm}
        />
      )}
      {form_error && (
        <p role="alert" className="form_error">
          {form_error}
        </p>
      )}
      <button type="submit" className="button button_primary button_block" disabled={is_submitting}>
        {is_submitting && <span className="spinner" aria-hidden="true" />}
        {is_submitting ? (is_signup ? 'Creating Account…' : 'Logging In…') : is_signup ? 'Create Account' : 'Log In'}
      </button>
      <p className="auth_switch">
        {is_signup ? 'Already have an account?' : 'New here?'}{' '}
        <Link to={is_signup ? '/login' : '/signup'}>{is_signup ? 'Log In' : 'Sign Up'}</Link>
      </p>
    </form>
  );
}
