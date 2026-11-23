import { Link } from 'react-router-dom';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_busy } from '../hooks/use_busy';
import { error_message } from '../lib/api';
import { LogoutIcon } from './icons';
import { SearchBox } from './search_box';

export function AppHeader() {
  const { user, is_admin, is_ready, logout } = use_auth();
  const { notify } = use_ui();
  const { run, is_busy } = use_busy();

  const handle_logout = () =>
    run(async () => {
      try {
        await logout();
        notify('Logged Out', 'success');
      } catch (error) {
        notify(error_message(error), 'error');
      }
    });

  return (
    <header className="app_header">
      <div className="app_header_inner">
        <Link to="/browse" className="app_title">
          Music Browser
        </Link>
        <SearchBox />
        <div className="header_actions">
          {user && (
            <>
              <span className="header_email" title={user.email}>
                {user.email}
              </span>
              <span className="badge">{is_admin ? 'Admin' : 'User'}</span>
              {is_admin && (
                <>
                  <Link to="/import" className="button">
                    Import
                  </Link>
                  <Link to="/users" className="button">
                    Users
                  </Link>
                </>
              )}
              <button type="button" className="button" onClick={handle_logout} disabled={is_busy}>
                <LogoutIcon />
                {is_busy ? 'Logging Out…' : 'Log Out'}
              </button>
            </>
          )}
          {!user && is_ready && (
            <>
              <Link to="/login" className="button">
                Log In
              </Link>
              <Link to="/signup" className="button button_primary">
                Sign Up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
