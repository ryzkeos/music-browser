import { useState, type ReactNode } from 'react';
import { hue_style } from '../lib/genre_theme';
import { format_text } from '../lib/text_case';
import { StatBar, type StatItem } from './stat_bar';

interface HeroBannerProps {
  title: string;
  eyebrow?: string;
  subtitle?: string;
  byline?: ReactNode;
  hue?: number;
  image_url?: string;
  image_shape?: 'square' | 'round';
  stats?: StatItem[];
  actions?: ReactNode;
}

function HeroMedia({ title, image_url, shape }: { title: string; image_url: string; shape: 'square' | 'round' }) {
  const [has_error, set_has_error] = useState(false);
  const show_image = Boolean(image_url) && !has_error;

  return (
    <div className={`hero_media${shape === 'round' ? ' hero_media_round' : ''}`}>
      {show_image ? (
        <img src={image_url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => set_has_error(true)} />
      ) : (
        <span className="card_placeholder" aria-hidden="true">
          {title.charAt(0).toUpperCase()}
        </span>
      )}
    </div>
  );
}

export function HeroBanner({ title, eyebrow, subtitle, byline, hue, image_url, image_shape = 'square', stats, actions }: HeroBannerProps) {
  return (
    <section className="hero" style={hue_style(hue ?? null)}>
      <div className="hero_glow" aria-hidden="true" />
      <div className="hero_main">
        {image_url !== undefined && <HeroMedia title={title} image_url={image_url} shape={image_shape} />}
        <div className="hero_body">
          {eyebrow && <p className="hero_eyebrow">{eyebrow}</p>}
          <h1 className="hero_title">{title}</h1>
          {byline && <p className="hero_byline">{byline}</p>}
          {subtitle && (
            <p className="hero_subtitle" title={format_text(subtitle)}>
              {format_text(subtitle)}
            </p>
          )}
          {stats && stats.length > 0 && <StatBar items={stats} />}
        </div>
      </div>
      {actions && <div className="hero_actions">{actions}</div>}
    </section>
  );
}
