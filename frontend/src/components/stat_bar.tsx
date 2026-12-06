import { format_count } from '../lib/format';

export interface StatItem {
  label: string;
  value: number;
}

export function StatBar({ items }: { items: StatItem[] }) {
  return (
    <dl className="stat_bar">
      {items.map((item) => (
        <div key={item.label} className="stat">
          <dt className="stat_label">{item.label}</dt>
          <dd className="stat_value">{format_count(item.value)}</dd>
        </div>
      ))}
    </dl>
  );
}
