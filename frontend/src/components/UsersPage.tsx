import { useEffect, useState } from 'react';
import { Check, Copy, Edit2, Key, Trash2, X } from 'react-feather';
import { loadSession } from '../api/auth';
import { UserRole, ROLE_LABELS } from '../enums';
import { UserItem } from '../types';
import { apiGetUsers, apiUpdateUser, apiDeleteUser, apiResetPassword } from '../api/users';
import { ActionsMenu } from './ActionsMenu';
import { copyText } from './PlayerLinkModal';
import { Button, TableSkeleton, useConfirm, useToast } from './ui';
import { useDocumentTitle } from '../hooks';

const ALL_ROLES = Object.values(UserRole);

interface EditState {
  name: string;
  email: string;
  role: UserRole;
}

export function UsersPage() {
  const confirm = useConfirm();
  const toast = useToast();
  useDocumentTitle('Пользователи');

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
      toast.success('Пользователь сохранён');
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function resetPassword(user: UserItem) {
    const ok = await confirm({
      title: 'Сбросить пароль?',
      message: `Пользователь ${user.name} получит новый пароль, старый перестанет работать.`,
      confirmLabel: 'Сбросить пароль',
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
      title: 'Удалить пользователя?',
      message: `${user.name} (${user.email}) больше не сможет войти. Это действие нельзя отменить.`,
      confirmLabel: 'Удалить',
      danger: true,
    });
    if (!ok) {
      return;
    }
    setDeletingId(user.id);
    try {
      await apiDeleteUser(token, user.id);
      setUsers(prev => prev.filter(u => u.id !== user.id));
      toast.success(`Пользователь ${user.name} удалён`);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setDeletingId(null);
    }
  }

  async function copyPassword(password: string) {
    if (await copyText(password)) {
      toast.success('Пароль скопирован');
    } else {
      toast.error('Не удалось скопировать, выделите пароль вручную');
    }
  }

  return (
    <div className="page-content">
      <h2 className="page-title">Пользователи</h2>

      {resetResult && (
        <div className="users-notice">
          <span>
            Новый пароль для {resetResult.name}: <code className="users-password">{resetResult.password}</code>
            {' '}— передайте его пользователю, повторно он показан не будет.
          </span>
          <Button icon={Copy} onClick={() => copyPassword(resetResult.password)}>
            Копировать
          </Button>
          <Button variant="ghost" icon={X} onClick={() => setResetResult(null)}>
            Закрыть
          </Button>
        </div>
      )}

      {loadError ? (
        <p className="users-error">{loadError}</p>
      ) : (
        <table className="users-table responsive-table">
          <thead>
            <tr>
              <th>Имя</th>
              <th>Email</th>
              <th>Роль</th>
              <th>Действия</th>
            </tr>
          </thead>
          {loading ? <TableSkeleton columns={4} /> : (
            <tbody>
              {users.map(user => (
                <tr key={user.id}>
                  {editingId === user.id ? (
                    <>
                      <td data-label="Имя">
                        <input
                          className="users-input"
                          value={editState.name}
                          onChange={e => setEditState(s => ({ ...s, name: e.target.value }))}
                          onKeyDown={e => e.key === 'Escape' && cancelEdit()}
                          autoFocus
                        />
                      </td>
                      <td data-label="Email">
                        <input
                          className="users-input"
                          value={editState.email}
                          onChange={e => setEditState(s => ({ ...s, email: e.target.value }))}
                          onKeyDown={e => e.key === 'Escape' && cancelEdit()}
                        />
                      </td>
                      <td data-label="Роль">
                        <select
                          className="users-select"
                          value={editState.role}
                          disabled={user.id === currentUserId}
                          title={user.id === currentUserId ? 'Нельзя менять роль самому себе' : undefined}
                          onChange={e => setEditState(s => ({ ...s, role: e.target.value as UserRole }))}
                        >
                          {ALL_ROLES.map(r => (
                            <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                          ))}
                        </select>
                      </td>
                      <td className="users-actions">
                        <Button variant="primary" icon={Check} onClick={() => saveEdit(user.id)} disabled={saving}>
                          Сохранить
                        </Button>
                        <Button variant="ghost" icon={X} onClick={cancelEdit}>
                          Отмена
                        </Button>
                      </td>
                    </>
                  ) : (
                    <>
                      <td data-label="Имя">{user.name}</td>
                      <td data-label="Email">{user.email}</td>
                      <td data-label="Роль">
                        <span className={`users-role users-role-${user.role}`}>
                          {ROLE_LABELS[user.role] ?? user.role}
                        </span>
                      </td>
                      <td className="users-actions">
                        <Button icon={Edit2} onClick={() => startEdit(user)}>
                          Изменить
                        </Button>
                        <ActionsMenu
                          items={[
                            { label: 'Сбросить пароль', icon: Key, onClick: () => resetPassword(user) },
                            ...(user.id === currentUserId ? [] : [
                              'divider' as const,
                              { label: 'Удалить', icon: Trash2, onClick: () => deleteUser(user), danger: true, disabled: deletingId === user.id },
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
