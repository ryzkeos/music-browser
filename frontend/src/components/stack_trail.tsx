import { useEffect, useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { use_stack, type StackLevel } from '../context/stack_context';
import { ChevronRightIcon } from './icons';

export type { StackLevel };

export function StackTrail({ levels }: { levels: StackLevel[] }) {
  const { set_levels } = use_stack();
  const levels_key = levels.map((level) => `${level.label}|${level.to ?? ''}`).join('>');

  useLayoutEffect(() => {
    set_levels(levels);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levels_key, set_levels]);

  return null;
}

export function StackBar() {
  const { levels, is_active } = use_stack();
  const scroller_ref = useRef<HTMLDivElement>(null);
  const levels_key = levels.map((level) => level.label).join('|');

  useEffect(() => {
    const scroller = scroller_ref.current;
    if (!scroller) return;
    const show_current = () => {
      scroller.scrollLeft = scroller.scrollWidth;
    };
    show_current();
    const observer = new ResizeObserver(show_current);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [levels_key, is_active]);

  if (!is_active || levels.length === 0) return null;

  return (
    <nav className="stack_bar" aria-label="Browsing path">
      <div ref={scroller_ref} className="stack_scroller">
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
    </nav>
  );
}
