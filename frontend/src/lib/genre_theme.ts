import type { CSSProperties } from 'react';

export function genre_hue(name: string): number {
  let hash = 2166136261;
  for (let index = 0; index < name.length; index += 1) {
    hash ^= name.toLowerCase().charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % 360;
}

export function hue_style(hue: number | null, index = 0): CSSProperties {
  const style: Record<string, string | number> = { '--delay': `${Math.min(index, 14) * 45}ms` };
  if (hue !== null) style['--hue'] = hue;
  return style as CSSProperties;
}
