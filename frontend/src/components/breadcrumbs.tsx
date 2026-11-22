import { Link } from 'react-router-dom';
import { ChevronRightIcon } from './icons';

export interface Crumb {
  label: string;
  to?: string;
}

export function Breadcrumbs({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      <ol>
        {crumbs.map((crumb, index) => {
          const is_last = index === crumbs.length - 1;
          return (
            <li key={`${crumb.label}-${index}`}>
              {crumb.to && !is_last ? (
                <Link to={crumb.to} title={crumb.label}>
                  <span className="crumb_label">{crumb.label}</span>
                </Link>
              ) : (
                <span className="crumb_label" title={crumb.label} aria-current={is_last ? 'page' : undefined}>
                  {crumb.label}
                </span>
              )}
              {!is_last && <ChevronRightIcon className="icon crumb_separator" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
