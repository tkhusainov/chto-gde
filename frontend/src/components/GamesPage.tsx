import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { loadSession } from '../api/auth';
import { GameItem, UserItem } from '../types';
import { apiGetGames, apiCreateGame, apiUpdateGame, apiDeleteGame, apiExportGame, apiImportGame, readGameFile } from '../api/games';
import { apiGetUsers } from '../api/users';
import { UserRole } from '../enums';
import { ActionsMenu } from './ActionsMenu';

function downloadJson(data: unknown, fileName: string) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

export function GamesPage() {
  const navigate = useNavigate();
  const [games, setGames] = useState<GameItem[]>([]);
  const [usersMap, setUsersMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);
  const [exportingId, setExportingId] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  const session = loadSession();
  const token = session?.token ?? '';
  // Only admins see other people's games, so the owner column is for them alone
  const isAdmin = session?.user.role === UserRole.Admin;

  useEffect(() => {
    Promise.all([apiGetGames(token), isAdmin ? apiGetUsers(token) : Promise.resolve([])])
      .then(([gamesData, usersData]) => {
        setGames(gamesData);
        setUsersMap(Object.fromEntries(usersData.map((u: UserItem) => [u.id, u.name])));
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [token, isAdmin]);

  function startEdit(game: GameItem) {
    setEditingId(game.id);
    setEditName(game.name);
  }

  async function saveEdit(id: string) {
    setSaving(true);
    try {
      const updated = await apiUpdateGame(token, id, editName);
      setGames(prev => prev.map(g => (g.id === id ? updated : g)));
      setEditingId(null);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteGame(id: string) {
    if (!window.confirm('Удалить игру?')) {
      return;
    }
    setDeletingId(id);
    try {
      await apiDeleteGame(token, id);
      setGames(prev => prev.filter(g => g.id !== id));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setDeletingId(null);
    }
  }

  async function createGame() {
    if (!newName.trim()) {
      return;
    }
    setCreating(true);
    try {
      const created = await apiCreateGame(token, newName.trim());
      setGames(prev => [...prev, created]);
      setNewName('');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setCreating(false);
    }
  }

  async function exportGame(game: GameItem) {
    setExportingId(game.id);
    try {
      const data = await apiExportGame(token, game.id);
      const safeName = game.name.replace(/[\\/:*?"<>|]+/g, '_').trim() || 'game';
      downloadJson(data, `${safeName}.chgk.json`);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setExportingId(null);
    }
  }

  async function importGame(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) {
      return;
    }
    setImporting(true);
    setError(null);
    try {
      const created = await apiImportGame(token, await readGameFile(file));
      setGames(prev => [...prev, created]);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="page-content">
      <h2 className="page-title">Игры</h2>

      {error && <p className="users-error">{error}</p>}

      <div className="games-create-row">
        <input
          className="users-input games-create-input"
          placeholder="Название новой игры"
          value={newName}
          onChange={e => setNewName(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && createGame()}
        />
        <button
          className="users-btn users-btn-save"
          onClick={createGame}
          disabled={creating || !newName.trim()}
        >
          Добавить
        </button>
        <button
          className="users-btn users-btn-edit"
          onClick={() => importInputRef.current?.click()}
          disabled={importing}
        >
          {importing ? 'Импорт...' : 'Импорт'}
        </button>
        <input
          ref={importInputRef}
          type="file"
          accept=".json,application/json"
          style={{ display: 'none' }}
          onChange={importGame}
        />
      </div>

      {loading ? (
        <p className="page-placeholder">Загрузка...</p>
      ) : (
        <table className="users-table">
          <thead>
            <tr>
              <th>Название</th>
              {isAdmin && <th>Владелец</th>}
              <th>Code</th>
              <th>Pin</th>
              <th>Сыграно</th>
              <th>Последняя игра</th>
              <th>Действия</th>
            </tr>
          </thead>
          <tbody>
            {games.map(game => (
              <tr key={game.id}>
                <td>
                  {editingId === game.id ? (
                    <input
                      className="users-input"
                      value={editName}
                      onChange={e => setEditName(e.target.value)}
                    />
                  ) : game.name}
                </td>
                {isAdmin && <td>{game.userId ? usersMap[game.userId] ?? '—' : '—'}</td>}
                <td>{game.code}</td>
                <td>{game.pin}</td>
                <td>{game.playCount ?? 0}</td>
                <td>{game.lastPlayedAt ? new Date(game.lastPlayedAt).toLocaleDateString('ru-RU') : '—'}</td>
                <td className="users-actions">
                  {editingId === game.id ? (
                    <>
                      <button
                        className="users-btn users-btn-save"
                        onClick={() => saveEdit(game.id)}
                        disabled={saving}
                      >
                        Сохранить
                      </button>
                      <button className="users-btn users-btn-cancel" onClick={() => setEditingId(null)}>
                        Отмена
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        className="users-btn users-btn-launch"
                        onClick={() => navigate(`/games/${game.id}`)}
                      >
                        Запустить
                      </button>
                      <ActionsMenu
                        items={[
                          { label: 'Вопросы', onClick: () => navigate(`/games/${game.id}/questions`) },
                          { label: 'Изменить', onClick: () => startEdit(game) },
                          { label: 'Экспорт', onClick: () => exportGame(game), disabled: exportingId === game.id },
                          'divider',
                          { label: 'Удалить', onClick: () => deleteGame(game.id), danger: true, disabled: deletingId === game.id },
                        ]}
                      />
                    </>
                  )}
                </td>
              </tr>
            ))}
            {games.length === 0 && (
              <tr>
                <td colSpan={isAdmin ? 7 : 6} style={{ textAlign: 'center', color: 'rgba(255,255,255,0.4)' }}>
                  Игры не найдены
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}
