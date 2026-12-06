import { format_count } from '../lib/format';

export interface StatItem {
  label: string;
  value: number | string;
}

export function StatBar({ items }: { items: StatItem[] }) {
  return (
    <dl className="stat_bar">
      {items.map((item) => (
        <div key={item.label} className="stat">
          <dt className="stat_label">{item.label}</dt>
          <dd className="stat_value">{typeof item.value === 'number' ? format_count(item.value) : item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
