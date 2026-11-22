import { Outlet } from 'react-router-dom';
import { AppHeader } from './app_header';

export function BrowseLayout() {
  return (
    <div className="app_shell">
      <a className="skip_link" href="#main">
        Skip to content
      </a>
      <AppHeader />
      <main id="main" className="page">
        <Outlet />
      </main>
    </div>
  );
}
