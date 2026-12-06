import type { ReactNode } from 'react';
import { hue_style } from '../lib/genre_theme';
import { format_text } from '../lib/text_case';
import { StatBar, type StatItem } from './stat_bar';

interface HeroBannerProps {
  title: string;
  eyebrow?: string;
  subtitle?: string;
  hue?: number;
  stats?: StatItem[];
  actions?: ReactNode;
}

export function HeroBanner({ title, eyebrow, subtitle, hue, stats, actions }: HeroBannerProps) {
  return (
    <section className="hero" style={hue_style(hue ?? null)}>
      <div className="hero_glow" aria-hidden="true" />
      <div className="hero_body">
        {eyebrow && <p className="hero_eyebrow">{eyebrow}</p>}
        <h1 className="hero_title">{title}</h1>
        {subtitle && (
          <p className="hero_subtitle" title={format_text(subtitle)}>
            {format_text(subtitle)}
          </p>
        )}
        {stats && stats.length > 0 && <StatBar items={stats} />}
      </div>
      {actions && <div className="hero_actions">{actions}</div>}
    </section>
  );
}
