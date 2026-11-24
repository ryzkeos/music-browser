import { useEffect, useMemo, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AppHeader } from './app_header';
import { WallBackground } from './wall_background';

function stack_depth(pathname: string): number {
  if (pathname === '/browse') return 1;
  if (/^\/genres\/[^/]+$/.test(pathname)) return 2;
  if (/^\/artists\/[^/]+$/.test(pathname)) return 3;
  if (/^\/(albums|songs)\/[^/]+$/.test(pathname)) return 4;
  if (/^\/songs\/[^/]+\/lyrics$/.test(pathname)) return 5;
  return 0;
}

export function BrowseLayout() {
  const { pathname } = useLocation();
  const previous_depth = useRef(0);

  const direction = useMemo(() => {
    const depth = stack_depth(pathname);
    const previous = previous_depth.current;
    if (depth === 0 || previous === 0 || depth === previous) return 'none';
    return depth > previous ? 'forward' : 'back';
  }, [pathname]);

  useEffect(() => {
    previous_depth.current = stack_depth(pathname);
  }, [pathname]);

  return (
    <div className="app_shell">
      <WallBackground />
      <a className="skip_link" href="#main">
        Skip to Content
      </a>
      <AppHeader />
      <main id="main" key={pathname} className={`page page_enter_${direction}`}>
        <Outlet />
      </main>
    </div>
  );
}
