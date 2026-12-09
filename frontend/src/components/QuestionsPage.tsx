import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getToken } from '../api/auth';
import { apiGetQuestions, apiDeleteQuestion, apiReorderQuestions } from '../api/questions';
import { apiGetGame, apiImportQuestions, readGameFile } from '../api/games';
import { Question } from '../types';
import { QUESTION_TYPE_LABELS } from '../enums';

export function QuestionsPage() {
  const { id: gameId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const token = getToken();

  const [gameName, setGameName] = useState<string>('');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const [importing, setImporting] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!gameId) {
      return;
    }
    Promise.all([apiGetGame(token, gameId), apiGetQuestions(token, gameId)])
      .then(([game, qs]) => {
        setGameName(game.name);
        setQuestions(qs);
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [gameId, token]);

  async function handleDelete(id: string) {
    if (!window.confirm('Удалить вопрос?')) {
      return;
    }
    setDeletingId(id);
    try {
      await apiDeleteQuestion(token, id);
      setQuestions(prev => prev.filter(q => q.id !== id));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setDeletingId(null);
    }
  }

  async function move(index: number, delta: -1 | 1) {
    if (!gameId) {
      return;
    }
    const target = index + delta;
    if (target < 0 || target >= questions.length) {
      return;
    }
    const previous = questions;
    const next = [...questions];
    [next[index], next[target]] = [next[target], next[index]];
    setQuestions(next);
    setReordering(true);
    try {
      setQuestions(await apiReorderQuestions(token, gameId, next.map(q => q.id)));
    } catch (e: any) {
      setQuestions(previous);
      setError(e.message);
    } finally {
      setReordering(false);
    }
  }

  async function importQuestions(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !gameId) {
      return;
    }
    setImporting(true);
    setError(null);
    try {
      await apiImportQuestions(token, gameId, await readGameFile(file));
      setQuestions(await apiGetQuestions(token, gameId));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="page-content">
      <div className="questions-header">
        <h2 className="page-title">Вопросы{gameName ? ` — ${gameName}` : ''}</h2>
        <button className="back-btn questions-back" onClick={() => navigate('/games')}>← Назад</button>
      </div>

      {error && <p className="users-error">{error}</p>}

      <button
        className="users-btn users-btn-save questions-add-btn"
        onClick={() => navigate(`/games/${gameId}/questions/new`)}
      >
        + Добавить вопрос
      </button>
      <button
        className="users-btn users-btn-edit questions-add-btn questions-import-btn"
        onClick={() => importInputRef.current?.click()}
        disabled={importing}
        title="Добавить вопросы из файла экспорта игры"
      >
        {importing ? 'Импорт...' : 'Импорт вопросов'}
      </button>
      <input
        ref={importInputRef}
        type="file"
        accept=".json,application/json"
        style={{ display: 'none' }}
        onChange={importQuestions}
      />

      {loading ? (
        <p className="page-placeholder">Загрузка...</p>
      ) : (
        <table className="users-table">
          <thead>
            <tr>
              <th>№</th>
              <th>Порядок</th>
              <th>Тип</th>
              <th>Автор</th>
              <th>Заголовок</th>
              <th>Вопрос</th>
              <th>Действия</th>
            </tr>
          </thead>
          <tbody>
            {questions.map((q, idx) => (
              <tr key={q.id}>
                <td>{idx + 1}</td>
                <td className="users-actions">
                  <button
                    className="users-btn users-btn-edit"
                    onClick={() => move(idx, -1)}
                    disabled={reordering || idx === 0}
                    title="Выше"
                  >
                    ↑
                  </button>
                  <button
                    className="users-btn users-btn-edit"
                    onClick={() => move(idx, 1)}
                    disabled={reordering || idx === questions.length - 1}
                    title="Ниже"
                  >
                    ↓
                  </button>
                </td>
                <td>{QUESTION_TYPE_LABELS[q.type] ?? q.type}</td>
                <td className="question-cell-truncate">{q.author?.name ?? '—'}</td>
                <td>{q.header ?? '—'}</td>
                <td className="question-cell-truncate">{q.description ?? '—'}</td>
                <td className="users-actions">
                  <button
                    className="users-btn users-btn-edit"
                    onClick={() => navigate(`/games/${gameId}/questions/${q.id}`)}
                  >
                    Изменить
                  </button>
                  <button
                    className="users-btn users-btn-delete"
                    onClick={() => handleDelete(q.id)}
                    disabled={deletingId === q.id}
                  >
                    Удалить
                  </button>
                </td>
              </tr>
            ))}
            {questions.length === 0 && (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', color: 'rgba(255,255,255,0.4)' }}>
                  Вопросы не найдены
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}
