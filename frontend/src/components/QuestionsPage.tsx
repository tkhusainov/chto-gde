import { ChangeEvent, DragEvent, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit2, Eye, FileText, Menu, Play, Plus, Trash2, Upload } from 'react-feather';
import { getToken } from '../api/auth';
import { apiGetQuestions, apiDeleteQuestion, apiReorderQuestions } from '../api/questions';
import { apiGetGame, apiImportQuestions, readGameFile } from '../api/games';
import { Question } from '../types';
import { QUESTION_TYPE_LABELS, QuestionType } from '../enums';
import { QuestionPreview } from './QuestionPreview';
import { Button, EmptyState, TableSkeleton, useConfirm, useToast } from './ui';
import { useDocumentTitle } from '../hooks';

const ALL_TYPES = '';

function questionTitle(q: Question): string {
  return q.header || q.description || QUESTION_TYPE_LABELS[q.type] || 'Вопрос';
}

export function QuestionsPage() {
  const { id: gameId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const toast = useToast();
  const token = getToken();

  const [gameName, setGameName] = useState<string>('');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<string>(ALL_TYPES);

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const [importing, setImporting] = useState(false);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  useDocumentTitle(gameName ? `Вопросы — ${gameName}` : 'Вопросы');

  useEffect(() => {
    if (!gameId) {
      return;
    }
    Promise.all([apiGetGame(token, gameId), apiGetQuestions(token, gameId)])
      .then(([game, qs]) => {
        setGameName(game.name);
        setQuestions(qs);
      })
      .catch(e => setLoadError(e.message))
      .finally(() => setLoading(false));
  }, [gameId, token]);

  // Keep each question's position in the full list: numbering and reordering use it
  const rows = useMemo(
    () => questions.map((q, index) => ({ q, index })).filter(({ q }) => !typeFilter || q.type === typeFilter),
    [questions, typeFilter],
  );
  const filtered = typeFilter !== ALL_TYPES;
  const canReorder = !filtered && !reordering && questions.length > 1;

  async function handleDelete(q: Question, index: number) {
    const ok = await confirm({
      title: 'Удалить вопрос?',
      message: <>Вопрос №{index + 1} «{questionTitle(q)}» будет удалён без возможности восстановления.</>,
      confirmLabel: 'Удалить',
      danger: true,
    });
    if (!ok) {
      return;
    }
    setDeletingId(q.id);
    try {
      await apiDeleteQuestion(token, q.id);
      setQuestions(prev => prev.filter(x => x.id !== q.id));
      toast.success('Вопрос удалён');
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setDeletingId(null);
    }
  }

  async function moveTo(from: number, to: number) {
    if (!gameId || from === to || to < 0 || to >= questions.length) {
      return;
    }
    const previous = questions;
    const next = [...questions];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setQuestions(next);
    setReordering(true);
    try {
      setQuestions(await apiReorderQuestions(token, gameId, next.map(q => q.id)));
    } catch (e: any) {
      setQuestions(previous);
      toast.error(e.message);
    } finally {
      setReordering(false);
    }
  }

  function onDragStart(e: DragEvent<HTMLTableRowElement>, index: number) {
    setDragIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  }

  function onDragOver(e: DragEvent<HTMLTableRowElement>, index: number) {
    if (dragIndex === null) {
      return;
    }
    e.preventDefault();
    setDropIndex(index);
  }

  function onDrop(e: DragEvent<HTMLTableRowElement>, index: number) {
    e.preventDefault();
    if (dragIndex !== null) {
      moveTo(dragIndex, index);
    }
    setDragIndex(null);
    setDropIndex(null);
  }

  function onDragEnd() {
    setDragIndex(null);
    setDropIndex(null);
  }

  async function importQuestions(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !gameId) {
      return;
    }
    setImporting(true);
    try {
      const { imported } = await apiImportQuestions(token, gameId, await readGameFile(file));
      setQuestions(await apiGetQuestions(token, gameId));
      toast.success(`Импортировано вопросов: ${imported}`);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setImporting(false);
    }
  }

  const addQuestion = () => navigate(`/games/${gameId}/questions/new`);

  return (
    <div className="page-content">
      <div className="questions-header">
        <h2 className="page-title">Вопросы{gameName ? ` — ${gameName}` : ''}</h2>
        <div className="questions-header-actions">
          <Button
            variant="accent"
            size="md"
            icon={Play}
            onClick={() => navigate(`/games/${gameId}`)}
            disabled={questions.length === 0}
          >
            Запустить игру
          </Button>
          <Button variant="ghost" size="md" icon={ArrowLeft} onClick={() => navigate('/games')}>Назад</Button>
        </div>
      </div>

      <div className="table-toolbar">
        <Button variant="primary" icon={Plus} onClick={addQuestion}>Добавить вопрос</Button>
        <Button
          icon={Upload}
          onClick={() => importInputRef.current?.click()}
          disabled={importing}
          title="Добавить вопросы из файла экспорта игры"
        >
          {importing ? 'Импорт...' : 'Импорт вопросов'}
        </Button>
        <input
          ref={importInputRef}
          type="file"
          accept=".json,application/json"
          style={{ display: 'none' }}
          onChange={importQuestions}
        />
        {questions.length > 0 && (
          <select
            className="users-select table-toolbar-end"
            value={typeFilter}
            onChange={e => setTypeFilter(e.target.value)}
            aria-label="Фильтр по типу"
          >
            <option value={ALL_TYPES}>Все типы</option>
            {Object.values(QuestionType).map(t => (
              <option key={t} value={t}>{QUESTION_TYPE_LABELS[t]}</option>
            ))}
          </select>
        )}
      </div>

      {filtered && <p className="table-hint">Чтобы менять порядок вопросов, сбросьте фильтр.</p>}

      {loadError ? (
        <p className="users-error">{loadError}</p>
      ) : !loading && questions.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="В игре пока нет вопросов"
          text="Добавьте вопрос вручную или импортируйте вопросы из файла экспорта другой игры."
          action={<Button variant="primary" size="md" icon={Plus} onClick={addQuestion}>Добавить первый вопрос</Button>}
        />
      ) : (
        <table className="users-table responsive-table questions-table">
          <thead>
            <tr>
              <th aria-label="Порядок" />
              <th>№</th>
              <th>Тип</th>
              <th>Автор</th>
              <th>Заголовок</th>
              <th>Вопрос</th>
              <th>Действия</th>
            </tr>
          </thead>
          {loading ? <TableSkeleton columns={7} /> : (
            <tbody>
              {rows.map(({ q, index }) => (
                <tr
                  key={q.id}
                  draggable={canReorder}
                  onDragStart={e => onDragStart(e, index)}
                  onDragOver={e => onDragOver(e, index)}
                  onDrop={e => onDrop(e, index)}
                  onDragEnd={onDragEnd}
                  className={[
                    dragIndex === index ? 'row-dragging' : '',
                    dropIndex === index && dragIndex !== null && dragIndex !== index
                      ? (dragIndex < index ? 'row-drop-below' : 'row-drop-above')
                      : '',
                  ].join(' ')}
                >
                  <td className="drag-cell">
                    <button
                      className="drag-handle"
                      disabled={!canReorder}
                      title={canReorder ? 'Перетащите, чтобы поменять порядок (или ↑/↓)' : undefined}
                      aria-label={`Переместить вопрос ${index + 1}: стрелки вверх и вниз`}
                      onKeyDown={e => {
                        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                          e.preventDefault();
                          moveTo(index, index + (e.key === 'ArrowUp' ? -1 : 1));
                        }
                      }}
                    >
                      <Menu size={16} />
                    </button>
                  </td>
                  <td data-label="№">{index + 1}</td>
                  <td data-label="Тип">{QUESTION_TYPE_LABELS[q.type] ?? q.type}</td>
                  <td data-label="Автор" className="question-cell-truncate">{q.author?.name ?? '—'}</td>
                  <td data-label="Заголовок">{q.header ?? '—'}</td>
                  <td data-label="Вопрос" className="question-cell-truncate">{q.description ?? '—'}</td>
                  <td className="users-actions">
                    <Button icon={Eye} onClick={() => setPreviewIndex(index)} title="Предпросмотр" aria-label="Предпросмотр" />
                    <Button icon={Edit2} onClick={() => navigate(`/games/${gameId}/questions/${q.id}`)}>
                      Изменить
                    </Button>
                    <Button variant="danger" icon={Trash2} onClick={() => handleDelete(q, index)} disabled={deletingId === q.id}>
                      Удалить
                    </Button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="table-empty">Вопросов этого типа нет</td>
                </tr>
              )}
            </tbody>
          )}
        </table>
      )}

      {previewIndex !== null && questions[previewIndex] && (
        <QuestionPreview
          question={questions[previewIndex]}
          index={previewIndex}
          onClose={() => setPreviewIndex(null)}
        />
      )}
    </div>
  );
}
