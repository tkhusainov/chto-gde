import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getToken } from '../api/auth';
import { apiGetQuestions, apiDeleteQuestion } from '../api/questions';
import { apiGetGame } from '../api/games';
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

  useEffect(() => {
    if (!gameId) {return;}
    Promise.all([apiGetGame(token, gameId), apiGetQuestions(token, gameId)])
      .then(([game, qs]) => { setGameName(game.name); setQuestions(qs); })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [gameId, token]);

  async function handleDelete(id: string) {
    if (!window.confirm('Удалить вопрос?')) {return;}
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

      {loading ? (
        <p className="page-placeholder">Загрузка...</p>
      ) : (
        <table className="users-table">
          <thead>
            <tr>
              <th>№</th>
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
                <td colSpan={6} style={{ textAlign: 'center', color: 'rgba(255,255,255,0.4)' }}>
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
