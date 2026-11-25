import { Link } from 'react-router-dom';
import { AsyncView } from '../components/async_view';
import { EmptyState } from '../components/empty_state';
import { TrashIcon } from '../components/icons';
import { PageHead } from '../components/page_head';
import { CardGridSkeleton } from '../components/skeleton';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_async } from '../hooks/use_async';
import { use_busy } from '../hooks/use_busy';
import { use_delete } from '../hooks/use_delete';
import { use_document_title } from '../hooks/use_document_title';
import { api, error_message } from '../lib/api';
import { format_date, plural, show } from '../lib/format';
import type { AppUser } from '../lib/types';

export function UsersPage() {
  const { user, is_admin, is_ready } = use_auth();
  const { notify } = use_ui();
  const state = use_async(() => (is_admin ? api.list_users() : Promise.resolve([] as AppUser[])), [is_admin]);
  const { request_delete, is_busy: is_deleting } = use_delete(state.reload);
  const { run, is_busy: is_saving } = use_busy();
  const is_busy = is_deleting || is_saving;
  use_document_title('Users');

  if (!is_ready) return <CardGridSkeleton count={2} />;

  if (!is_admin) {
    return (
      <EmptyState
        title="Admin Access Only"
        message="Only admins can manage users."
        action={
          <Link to={user ? '/browse' : '/login'} className="button button_primary">
            {user ? 'Go to Genres' : 'Log In'}
          </Link>
        }
      />
    );
  }

  const change_role = (target: AppUser) =>
    run(async () => {
      const next_role = target.role === 'admin' ? 'user' : 'admin';
      try {
        await api.set_user_role(target.id, next_role);
        notify('Role Updated', 'success');
        state.reload();
      } catch (error) {
        notify(error_message(error), 'error');
      }
    });

  return (
    <>
      <PageHead title="Users" subtitle="Everyone with an account. Admins can add and change information." />
      <AsyncView state={state} skeleton={<CardGridSkeleton count={2} />}>
        {(users) => (
          <section className="section" aria-label="User list">
            <p className="card_meta">{plural(users.length, 'account')}</p>
            <div className="table_wrap">
              <table className="data_table">
                <thead>
                  <tr>
                    <th scope="col">Name</th>
                    <th scope="col">Email</th>
                    <th scope="col">Role</th>
                    <th scope="col">Joined</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((row) => {
                    const is_self = row.id === user?.id;
                    return (
                      <tr key={row.id}>
                        <td className="cell_truncate" title={row.name}>
                          {show(row.name)}
                          {is_self && <span className="badge badge_small">You</span>}
                        </td>
                        <td className="cell_truncate" title={row.email}>
                          {row.email}
                        </td>
                        <td>
                          <span className={row.role === 'admin' ? 'badge' : 'badge badge_muted'}>{row.role === 'admin' ? 'Admin' : 'User'}</span>
                        </td>
                        <td>{format_date(row.created_at)}</td>
                        <td>
                          <div className="table_actions table_actions_end">
                            <button type="button" className="button" disabled={is_busy} onClick={() => change_role(row)}>
                              {row.role === 'admin' ? 'Make User' : 'Make Admin'}
                            </button>
                            <button
                              type="button"
                              className="icon_button"
                              disabled={is_busy || is_self}
                              aria-label={`Delete ${row.email}`}
                              title={is_self ? 'You cannot delete your own account' : `Delete ${row.email}`}
                              onClick={() =>
                                request_delete({
                                  resource: 'users',
                                  id: row.id,
                                  title: 'Delete User',
                                  message: `Delete the account for "${row.email}"? They will be logged out.`,
                                  success: 'User Deleted',
                                })
                              }
                            >
                              <TrashIcon />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </AsyncView>
    </>
  );
}
