import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { SearchIcon } from './icons';

export function SearchBox() {
  const navigate = useNavigate();
  const location = useLocation();
  const initial = location.pathname === '/search' ? (new URLSearchParams(location.search).get('q') ?? '') : '';
  const [value, set_value] = useState(initial);
  const input_ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const focus_on_slash = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return;
      event.preventDefault();
      input_ref.current?.focus();
    };
    window.addEventListener('keydown', focus_on_slash);
    return () => window.removeEventListener('keydown', focus_on_slash);
  }, []);

  const handle_submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = value.trim();
    if (query.length < 2) return;
    navigate(`/search?q=${encodeURIComponent(query)}`);
  };

  return (
    <form className="search_box" role="search" onSubmit={handle_submit}>
      <input
        ref={input_ref}
        type="search"
        name="q"
        value={value}
        maxLength={100}
        autoComplete="off"
        placeholder="Search Music"
        aria-label="Search genres, artists, albums and songs"
        aria-keyshortcuts="/"
        onChange={(event) => set_value(event.target.value)}
      />
      <kbd className="search_hint" aria-hidden="true">
        /
      </kbd>
      <button type="submit" className="search_submit" aria-label="Search" disabled={value.trim().length < 2}>
        <SearchIcon />
      </button>
    </form>
  );
}
