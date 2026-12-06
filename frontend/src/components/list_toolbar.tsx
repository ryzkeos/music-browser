import { CloseIcon, SearchIcon } from './icons';

export interface SortOption<T extends string> {
  value: T;
  label: string;
}

interface ListToolbarProps<T extends string> {
  query: string;
  on_query: (value: string) => void;
  label: string;
  placeholder: string;
  sort: T;
  sort_options: SortOption<T>[];
  on_sort: (value: T) => void;
  result_text: string;
}

export function ListToolbar<T extends string>({
  query,
  on_query,
  label,
  placeholder,
  sort,
  sort_options,
  on_sort,
  result_text,
}: ListToolbarProps<T>) {
  return (
    <div className="list_toolbar">
      <div className="filter_field">
        <SearchIcon className="icon filter_icon" />
        <input
          type="search"
          value={query}
          maxLength={100}
          autoComplete="off"
          placeholder={placeholder}
          aria-label={label}
          onChange={(event) => on_query(event.target.value)}
        />
        {query && (
          <button type="button" className="filter_clear" aria-label="Clear Filter" onClick={() => on_query('')}>
            <CloseIcon />
          </button>
        )}
      </div>
      <div className="filter_row" role="group" aria-label="Sort By">
        {sort_options.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`button chip${sort === option.value ? ' chip_active' : ''}`}
            aria-pressed={sort === option.value}
            onClick={() => on_sort(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
      <p className="result_count" role="status" aria-live="polite">
        {result_text}
      </p>
    </div>
  );
}
