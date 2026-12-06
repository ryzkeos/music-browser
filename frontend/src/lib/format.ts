export const EMPTY_VALUE = '—';

export function show(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return EMPTY_VALUE;
  return String(value);
}

export function plural(count: number, noun: string): string {
  return `${count} ${count === 1 ? noun : `${noun}s`}`;
}

export function format_count(value: number): string {
  return new Intl.NumberFormat().format(value);
}

export function format_duration(seconds: number | null): string {
  if (seconds === null || seconds === undefined) return EMPTY_VALUE;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

export function parse_duration(text: string): number | null {
  const value = text.trim();
  if (!value) return null;
  const match = /^(\d{1,3}):([0-5]\d)$/.exec(value);
  if (!match) throw new Error('duration must look like 3:45');
  return Number(match[1]) * 60 + Number(match[2]);
}

export function parse_whole_number(text: string, label: string): number | null {
  const value = text.trim();
  if (!value) return null;
  if (!/^\d{1,4}$/.test(value)) throw new Error(`${label} must be a whole number`);
  return Number(value);
}

export function format_date(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return EMPTY_VALUE;
  return new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' }).format(date);
}
