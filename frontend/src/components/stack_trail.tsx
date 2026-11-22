import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeftIcon, ChevronRightIcon } from './icons';

export interface StackLevel {
  label: string;
  to?: string;
}

export const MAX_STACK_LEVELS = 5;

export function StackTrail({ levels }: { levels: StackLevel[] }) {
  const scroller_ref = useRef<HTMLDivElement>(null);
  const [has_more_left, set_has_more_left] = useState(false);
  const [has_more_right, set_has_more_right] = useState(false);
  const levels_key = levels.map((level) => level.label).join('|');
  const parent = levels.length > 1 ? levels[levels.length - 2] : undefined;

  const update_edges = useCallback(() => {
    const scroller = scroller_ref.current;
    if (!scroller) return;
    set_has_more_left(scroller.scrollLeft > 1);
    set_has_more_right(scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 1);
  }, []);

  useEffect(() => {
    const scroller = scroller_ref.current;
    if (!scroller) return;
    scroller.scrollLeft = scroller.scrollWidth;
    update_edges();
    const observer = new ResizeObserver(() => {
      scroller.scrollLeft = scroller.scrollWidth;
      update_edges();
    });
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [levels_key, update_edges]);

  const handle_key_down = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const links = Array.from(scroller_ref.current?.querySelectorAll<HTMLAnchorElement>('a[href]') ?? []);
    const index = links.findIndex((link) => link === document.activeElement);
    if (index === -1) return;
    const next = links[index + (event.key === 'ArrowRight' ? 1 : -1)];
    if (!next) return;
    event.preventDefault();
    next.focus();
  };

  const scroller_classes = ['stack_scroller'];
  if (has_more_left) scroller_classes.push('stack_fade_left');
  if (has_more_right) scroller_classes.push('stack_fade_right');

  return (
    <nav className="stack_trail" aria-label="Browsing path" onKeyDown={handle_key_down}>
      <div className="stack_row">
        {parent?.to ? (
          <Link to={parent.to} className="stack_back" aria-label={`Back to ${parent.label}`} title={`Back to ${parent.label}`}>
            <ChevronLeftIcon />
          </Link>
        ) : null}
        <div ref={scroller_ref} className={scroller_classes.join(' ')} onScroll={update_edges}>
          <ol className="stack_list">
            {levels.map((level, index) => {
              const is_last = index === levels.length - 1;
              return (
                <li key={`${level.label}-${index}`} className="stack_item">
                  {level.to && !is_last ? (
                    <Link to={level.to} className="stack_chip" title={level.label}>
                      {level.label}
                    </Link>
                  ) : (
                    <span className="stack_chip stack_chip_current" title={level.label} aria-current="page">
                      {level.label}
                    </span>
                  )}
                  {!is_last && <ChevronRightIcon className="icon stack_separator" />}
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      <p className={`stack_level${parent?.to ? '' : ' stack_level_root'}`}>
        Level {levels.length} of {MAX_STACK_LEVELS}
      </p>
    </nav>
  );
}
