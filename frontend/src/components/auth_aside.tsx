import type { CSSProperties } from 'react';
import { DiscIcon, MicIcon, MusicIcon } from './icons';
import { LogoMark } from './logo_mark';

const POINTS = [
  { Icon: MusicIcon, text: 'Songs and Lyrics' },
  { Icon: MicIcon, text: 'Artists by Genre' },
  { Icon: DiscIcon, text: 'Albums and Previews' },
];

const BAR_COUNT = 18;

export function AuthAside() {
  return (
    <aside className="auth_aside" aria-hidden="true">
      <span className="auth_aside_brand">
        <LogoMark />
        Music Browser
      </span>
      <div className="auth_aside_copy">
        <p className="auth_aside_title">Your Library, One Tap Away.</p>
        <p className="auth_aside_text">Log in to add and manage music. Browsing never needs an account.</p>
        <ul className="auth_aside_list">
          {POINTS.map(({ Icon, text }) => (
            <li key={text}>
              <Icon />
              {text}
            </li>
          ))}
        </ul>
      </div>
      <div className="auth_aside_bars">
        {Array.from({ length: BAR_COUNT }, (_, index) => (
          <span key={index} style={{ '--bar_index': index, height: `${25 + ((index * 37) % 60)}%` } as CSSProperties} />
        ))}
      </div>
    </aside>
  );
}
