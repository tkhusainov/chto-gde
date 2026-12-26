import { useEffect, useState } from 'react';
import { Check, Copy, Edit2, Key, Trash2, X } from 'react-feather';
import { loadSession } from '../api/auth';
import { UserRole, roleLabel } from '../enums';
import { UserItem } from '../types';
import { apiGetUsers, apiUpdateUser, apiDeleteUser, apiResetPassword } from '../api/users';
import { ActionsMenu } from './ActionsMenu';
import { copyText } from './PlayerLinkModal';
import { Button, TableSkeleton, useConfirm, useToast } from './ui';
import { useDocumentTitle } from '../hooks';
import { Trans, useTranslation } from 'react-i18next';

const ALL_ROLES = Object.values(UserRole);

interface EditState {
  name: string;
  email: string;
  role: UserRole;
}

export function UsersPage() {
  const confirm = useConfirm();
  const toast = useToast();
  const { t } = useTranslation();
  useDocumentTitle(t('users.title'));

  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editState, setEditState] = useState<EditState>({ name: '', email: '', role: UserRole.Editor });
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [resetResult, setResetResult] = useState<{ name: string; password: string } | null>(null);

  const session = loadSession();
  const token = session?.token ?? '';
  const currentUserId = session?.user.id;

  useEffect(() => {
    apiGetUsers(token)
      .then(setUsers)
      .catch(e => setLoadError(e.message))
      .finally(() => setLoading(false));
  }, [token]);

  function startEdit(user: UserItem) {
    setEditingId(user.id);
    setEditState({ name: user.name, email: user.email, role: user.role });
  }

  function cancelEdit() {
    setEditingId(null);
  }

  async function saveEdit(id: string) {
    setSaving(true);
    try {
      const updated = await apiUpdateUser(token, id, editState);
      setUsers(prev => prev.map(u => (u.id === id ? updated : u)));
      setEditingId(null);
      toast.success(t('users.saved'));
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function resetPassword(user: UserItem) {
    const ok = await confirm({
      title: t('users.resetConfirm.title'),
      message: t('users.resetConfirm.message', { name: user.name }),
      confirmLabel: t('users.resetPassword'),
      danger: true,
    });
    if (!ok) {
      return;
    }
    try {
      const { password } = await apiResetPassword(token, user.id);
      setResetResult({ name: user.name, password });
    } catch (e: any) {
      toast.error(e.message);
    }
  }

  async function deleteUser(user: UserItem) {
    const ok = await confirm({
      title: t('users.deleteConfirm.title'),
      message: t('users.deleteConfirm.message', { name: user.name, email: user.email }),
      confirmLabel: t('common.delete'),
      danger: true,
    });
    if (!ok) {
      return;
    }
    setDeletingId(user.id);
    try {
      await apiDeleteUser(token, user.id);
      setUsers(prev => prev.filter(u => u.id !== user.id));
      toast.success(t('users.deleted', { name: user.name }));
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setDeletingId(null);
    }
  }

  async function copyPassword(password: string) {
    if (await copyText(password)) {
      toast.success(t('users.passwordCopied'));
    } else {
      toast.error(t('users.copyFailed'));
    }
  }

  return (
    <div className="page-content">
      <h2 className="page-title">{t('users.title')}</h2>

      {resetResult && (
        <div className="users-notice">
          <span>
            <Trans
              i18nKey="users.newPassword"
              values={{ name: resetResult.name, password: resetResult.password }}
              components={{ code: <code className="users-password" /> }}
            />
          </span>
          <Button icon={Copy} onClick={() => copyPassword(resetResult.password)}>
            {t('common.copy')}
          </Button>
          <Button variant="ghost" icon={X} onClick={() => setResetResult(null)}>
            {t('common.close')}
          </Button>
        </div>
      )}

      {loadError ? (
        <p className="users-error">{loadError}</p>
      ) : (
        <table className="users-table responsive-table">
          <thead>
            <tr>
              <th className="users-name-col">{t('users.columns.name')}</th>
              <th>{t('users.columns.email')}</th>
              <th>{t('users.columns.role')}</th>
              <th>{t('common.actions')}</th>
            </tr>
          </thead>
          {loading ? <TableSkeleton columns={4} /> : (
            <tbody>
              {users.map(user => (
                <tr key={user.id}>
                  {editingId === user.id ? (
                    <>
                      <td data-label={t('users.columns.name')}>
                        <input
                          className="users-input"
                          value={editState.name}
                          onChange={e => setEditState(s => ({ ...s, name: e.target.value }))}
                          onKeyDown={e => e.key === 'Escape' && cancelEdit()}
                          autoFocus
                        />
                      </td>
                      <td data-label={t('users.columns.email')}>
                        <input
                          className="users-input"
                          value={editState.email}
                          onChange={e => setEditState(s => ({ ...s, email: e.target.value }))}
                          onKeyDown={e => e.key === 'Escape' && cancelEdit()}
                        />
                      </td>
                      <td data-label={t('users.columns.role')}>
                        <select
                          className="users-select"
                          value={editState.role}
                          disabled={user.id === currentUserId}
                          title={user.id === currentUserId ? t('users.cannotChangeOwnRole') : undefined}
                          onChange={e => setEditState(s => ({ ...s, role: e.target.value as UserRole }))}
                        >
                          {ALL_ROLES.map(r => (
                            <option key={r} value={r}>{roleLabel(r)}</option>
                          ))}
                        </select>
                      </td>
                      <td className="users-actions">
                        <Button variant="primary" icon={Check} onClick={() => saveEdit(user.id)} disabled={saving}>
                          {t('common.save')}
                        </Button>
                        <Button variant="ghost" icon={X} onClick={cancelEdit}>
                          {t('common.cancel')}
                        </Button>
                      </td>
                    </>
                  ) : (
                    <>
                      <td data-label={t('users.columns.name')}>{user.name}</td>
                      <td data-label={t('users.columns.email')}>{user.email}</td>
                      <td data-label={t('users.columns.role')}>
                        <span className={`users-role users-role-${user.role}`}>
                          {roleLabel(user.role)}
                        </span>
                      </td>
                      <td className="users-actions">
                        <Button icon={Edit2} onClick={() => startEdit(user)}>
                          {t('common.edit')}
                        </Button>
                        <ActionsMenu
                          items={[
                            { label: t('users.resetPassword'), icon: Key, onClick: () => resetPassword(user) },
                            ...(user.id === currentUserId ? [] : [
                              'divider' as const,
                              { label: t('common.delete'), icon: Trash2, onClick: () => deleteUser(user), danger: true, disabled: deletingId === user.id },
                            ]),
                          ]}
                        />
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          )}
        </table>
      )}
    </div>
  );
}
