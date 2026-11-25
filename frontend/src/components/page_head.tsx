import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { use_stack_parent } from '../context/stack_context';
import { format_text } from '../lib/text_case';
import { ArrowLeftIcon } from './icons';

interface PageHeadProps {
  title: string;
  subtitle?: string;
  image_url?: string;
  actions?: ReactNode;
}

export function PageHead({ title, subtitle, image_url, actions }: PageHeadProps) {
  const [has_image_error, set_has_image_error] = useState(false);
  const show_image = Boolean(image_url) && !has_image_error;
  const parent = use_stack_parent();

  return (
    <div className="page_head">
      <div className="page_head_main">
        {image_url !== undefined && (
          <div className="page_head_media">
            {show_image ? (
              <img src={image_url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => set_has_image_error(true)} />
            ) : (
              <span className="card_placeholder" aria-hidden="true">
                {title.charAt(0).toUpperCase()}
              </span>
            )}
          </div>
        )}
        <div className="page_head_text">
          <div className="page_title_row">
            {parent?.to && (
              <Link to={parent.to} className="page_back" aria-label={`Back to ${parent.label}`} title={`Back to ${parent.label}`}>
                <ArrowLeftIcon />
              </Link>
            )}
            <h1>{title}</h1>
          </div>
          {subtitle && (
            <p className="page_subtitle" title={format_text(subtitle)}>
              {format_text(subtitle)}
            </p>
          )}
        </div>
      </div>
      {actions && <div className="page_actions">{actions}</div>}
    </div>
  );
}
