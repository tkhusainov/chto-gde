import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Download, Edit2, Grid, Link2, List, Play, Plus, Search, Trash2, Upload, X } from 'react-feather';
import { loadSession } from '../api/auth';
import { GameItem, UserItem } from '../types';
import { apiGetGames, apiCreateGame, apiUpdateGame, apiDeleteGame, apiExportGame, apiImportGame, readGameFile } from '../api/games';
import { apiGetUsers } from '../api/users';
import { UserRole } from '../enums';
import { ActionsMenu } from './ActionsMenu';
import { PlayerLinkModal } from './PlayerLinkModal';
import { Button, EmptyState, TableSkeleton, useConfirm, useToast } from './ui';
import { useDocumentTitle } from '../hooks';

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
  const confirm = useConfirm();
  const toast = useToast();
  useDocumentTitle('Игры');

  const [games, setGames] = useState<GameItem[]>([]);
  const [usersMap, setUsersMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);
  const [exportingId, setExportingId] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [linkGame, setLinkGame] = useState<GameItem | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const createInputRef = useRef<HTMLInputElement>(null);

  const session = loadSession();
  const token = session?.token ?? '';
  // Only admins see other people's games, so the owner column is for them alone
  const isAdmin = session?.user.role === UserRole.Admin;
  const columnCount = isAdmin ? 8 : 7;

  useEffect(() => {
    Promise.all([apiGetGames(token), isAdmin ? apiGetUsers(token) : Promise.resolve([])])
      .then(([gamesData, usersData]) => {
        setGames(gamesData);
        setUsersMap(Object.fromEntries(usersData.map((u: UserItem) => [u.id, u.name])));
      })
      .catch(e => setLoadError(e.message))
      .finally(() => setLoading(false));
  }, [token, isAdmin]);

  const visibleGames = useMemo(() => {
    const query = search.trim().toLowerCase();
    return query ? games.filter(g => g.name.toLowerCase().includes(query)) : games;
  }, [games, search]);

  function startEdit(game: GameItem) {
    setEditingId(game.id);
    setEditName(game.name);
  }

  async function saveEdit(id: string) {
    if (!editName.trim()) {
      return;
    }
    setSaving(true);
    try {
      const updated = await apiUpdateGame(token, id, editName.trim());
      // The update response has no question count, keep the one we have
      setGames(prev => prev.map(g => (g.id === id ? { ...updated, questionCount: g.questionCount } : g)));
      setEditingId(null);
      toast.success('Название сохранено');
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteGame(game: GameItem) {
    const count = game.questionCount ?? 0;
    const ok = await confirm({
      title: 'Удалить игру?',
      message: (
        <>
          Игра «{game.name}»{count > 0 ? ` и все её вопросы (${count})` : ''} будут удалены без возможности восстановления.
          {count > 0 && ' Если вопросы могут пригодиться, сначала сделайте экспорт.'}
        </>
      ),
      confirmLabel: 'Удалить',
      danger: true,
    });
    if (!ok) {
      return;
    }
    setDeletingId(game.id);
    try {
      await apiDeleteGame(token, game.id);
      setGames(prev => prev.filter(g => g.id !== game.id));
      toast.success(`Игра «${game.name}» удалена`);
    } catch (e: any) {
      toast.error(e.message);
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
      setGames(prev => [...prev, { ...created, questionCount: 0 }]);
      setNewName('');
      toast.success(`Игра «${created.name}» создана`);
    } catch (e: any) {
      toast.error(e.message);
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
      toast.success('Файл экспорта сохранён');
    } catch (e: any) {
      toast.error(e.message);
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
    try {
      await apiImportGame(token, await readGameFile(file));
      // Reload to get the question count of the imported game
      setGames(await apiGetGames(token));
      toast.success('Игра импортирована');
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="page-content">
      <h2 className="page-title">Игры</h2>

      <div className="games-create-row">
        <input
          ref={createInputRef}
          className="users-input games-create-input"
          placeholder="Название новой игры"
          value={newName}
          onChange={e => setNewName(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && createGame()}
        />
        <Button variant="primary" icon={Plus} onClick={createGame} disabled={creating || !newName.trim()}>
          {creating ? 'Создание...' : 'Добавить'}
        </Button>
        <Button icon={Upload} onClick={() => importInputRef.current?.click()} disabled={importing}>
          {importing ? 'Импорт...' : 'Импорт'}
        </Button>
        <input
          ref={importInputRef}
          type="file"
          accept=".json,application/json"
          style={{ display: 'none' }}
          onChange={importGame}
        />
      </div>

      {games.length > 0 && (
        <div className="table-toolbar">
          <div className="search-input">
            <Search size={14} aria-hidden="true" />
            <input
              className="users-input"
              placeholder="Поиск по названию"
              value={search}
              onChange={e => setSearch(e.target.value)}
              aria-label="Поиск по названию"
            />
          </div>
        </div>
      )}

      {loadError ? (
        <p className="users-error">{loadError}</p>
      ) : !loading && games.length === 0 ? (
        <EmptyState
          icon={Grid}
          title="Игр пока нет"
          text="Создайте первую игру или импортируйте её из файла экспорта."
          action={<Button variant="primary" size="md" icon={Plus} onClick={() => createInputRef.current?.focus()}>Создать первую игру</Button>}
        />
      ) : (
        <table className="users-table responsive-table">
          <thead>
            <tr>
              <th>Название</th>
              {isAdmin && <th>Владелец</th>}
              <th>Вопросов</th>
              <th>Code</th>
              <th>Pin</th>
              <th>Сыграно</th>
              <th>Последняя игра</th>
              <th>Действия</th>
            </tr>
          </thead>
          {loading ? <TableSkeleton columns={columnCount} /> : (
            <tbody>
              {visibleGames.map(game => (
                <tr key={game.id}>
                  <td data-label="Название">
                    {editingId === game.id ? (
                      <input
                        className="users-input"
                        value={editName}
                        onChange={e => setEditName(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            saveEdit(game.id);
                          } else if (e.key === 'Escape') {
                            setEditingId(null);
                          }
                        }}
                        autoFocus
                      />
                    ) : (
                      <button className="link-btn" onClick={() => navigate(`/games/${game.id}/questions`)} title="Открыть вопросы">
                        {game.name}
                      </button>
                    )}
                  </td>
                  {isAdmin && <td data-label="Владелец">{game.userId ? usersMap[game.userId] ?? '—' : '—'}</td>}
                  <td data-label="Вопросов">{game.questionCount ?? '—'}</td>
                  <td data-label="Code">{game.code}</td>
                  <td data-label="Pin">{game.pin}</td>
                  <td data-label="Сыграно">{game.playCount ?? 0}</td>
                  <td data-label="Последняя игра">{game.lastPlayedAt ? new Date(game.lastPlayedAt).toLocaleDateString('ru-RU') : '—'}</td>
                  <td className="users-actions">
                    {editingId === game.id ? (
                      <>
                        <Button variant="primary" icon={Check} onClick={() => saveEdit(game.id)} disabled={saving || !editName.trim()}>
                          Сохранить
                        </Button>
                        <Button variant="ghost" icon={X} onClick={() => setEditingId(null)}>
                          Отмена
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          variant="accent"
                          icon={Play}
                          onClick={() => navigate(`/games/${game.id}`)}
                          disabled={game.questionCount === 0}
                          title={game.questionCount === 0 ? 'Сначала добавьте вопросы' : undefined}
                        >
                          Запустить
                        </Button>
                        <ActionsMenu
                          items={[
                            { label: 'Вопросы', icon: List, onClick: () => navigate(`/games/${game.id}/questions`) },
                            { label: 'Ссылка для игроков', icon: Link2, onClick: () => setLinkGame(game) },
                            { label: 'Изменить название', icon: Edit2, onClick: () => startEdit(game) },
                            { label: 'Экспорт', icon: Download, onClick: () => exportGame(game), disabled: exportingId === game.id },
                            'divider',
                            { label: 'Удалить', icon: Trash2, onClick: () => deleteGame(game), danger: true, disabled: deletingId === game.id },
                          ]}
                        />
                      </>
                    )}
                  </td>
                </tr>
              ))}
              {visibleGames.length === 0 && (
                <tr>
                  <td colSpan={columnCount} className="table-empty">
                    Ничего не найдено по запросу «{search}»
                  </td>
                </tr>
              )}
            </tbody>
          )}
        </table>
      )}

      {linkGame && <PlayerLinkModal game={linkGame} onClose={() => setLinkGame(null)} />}
    </div>
  );
}
