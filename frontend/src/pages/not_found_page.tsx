import { Link } from 'react-router-dom';
import { ArrowLeftIcon } from '../components/icons';
import { use_document_title } from '../hooks/use_document_title';

export function NotFoundPage() {
  use_document_title('Page Not Found');

  return (
    <section className="not_found">
      <p className="not_found_code" aria-hidden="true">
        404
      </p>
      <h1 className="state_title">Page Not Found</h1>
      <p className="state_text">This page does not exist or was moved.</p>
      <Link to="/browse" className="button button_primary">
        <ArrowLeftIcon />
        Go to Genres
      </Link>
    </section>
  );
}
