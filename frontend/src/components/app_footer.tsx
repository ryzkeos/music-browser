import { Link } from 'react-router-dom';
import { LogoMark } from './logo_mark';

export function AppFooter() {
  return (
    <footer className="app_footer">
      <div className="app_footer_inner">
        <span className="app_footer_brand">
          <LogoMark />
          Music Browser
        </span>
        <nav className="app_footer_nav" aria-label="Footer">
          <Link to="/browse">Genres</Link>
          <Link to="/search">Search</Link>
        </nav>
      </div>
    </footer>
  );
}
