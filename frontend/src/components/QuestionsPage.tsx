import { ChangeEvent, DragEvent, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit2, Eye, FileText, Menu, Play, Plus, Trash2, Upload } from 'react-feather';
import { getToken } from '../api/auth';
import { apiGetQuestion, apiGetQuestionSummaries, apiDeleteQuestion, apiReorderQuestions } from '../api/questions';
import { apiGetGame, apiImportQuestions, readGameFile } from '../api/games';
import { Question } from '../types';
import { questionTypeLabel, QuestionType } from '../enums';
import { QuestionPreview } from './QuestionPreview';
import { BusyOverlay, Button, EmptyState, TableSkeleton, useConfirm, useToast } from './ui';
import { useDocumentTitle } from '../hooks';
import i18n from '../i18n';
import { useTranslation } from 'react-i18next';

const ALL_TYPES = '';

function questionTitle(q: Question): string {
  return q.header || q.description || questionTypeLabel(q.type) || i18n.t('questions.fallbackTitle');
}

export function QuestionsPage() {
  const { id: gameId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const toast = useToast();
  const { t } = useTranslation();
  const token = getToken();

  const [gameName, setGameName] = useState<string>('');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<string>(ALL_TYPES);

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const [importing, setImporting] = useState(false);
  // The list has no media, so the preview loads its question in full
  const [preview, setPreview] = useState<{ question: Question; index: number } | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  useDocumentTitle(gameName ? t('questions.titleWithGame', { name: gameName }) : t('questions.title'));

  useEffect(() => {
    if (!gameId) {
      return;
    }
    Promise.all([apiGetGame(token, gameId), apiGetQuestionSummaries(token, gameId)])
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
      title: t('questions.deleteConfirm.title'),
      message: t('questions.deleteConfirm.message', { number: index + 1, title: questionTitle(q) }),
      confirmLabel: t('common.delete'),
      danger: true,
    });
    if (!ok) {
      return;
    }
    setDeletingId(q.id);
    try {
      await apiDeleteQuestion(token, q.id);
      setQuestions(prev => prev.filter(x => x.id !== q.id));
      toast.success(t('questions.deleted'));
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
      setQuestions(await apiGetQuestionSummaries(token, gameId));
      toast.success(t('questions.imported', { imported }));
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setImporting(false);
    }
  }

  async function openPreview(q: Question, index: number) {
    setLoadingPreview(true);
    try {
      setPreview({ question: await apiGetQuestion(token, q.id), index });
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setLoadingPreview(false);
    }
  }

  const addQuestion = () => navigate(`/games/${gameId}/questions/new`);

  return (
    <div className="page-content">
      {importing && <BusyOverlay message={t('questions.importingQuestions')} />}
      <div className="questions-header">
        <h2 className="page-title">{gameName ? t('questions.titleWithGame', { name: gameName }) : t('questions.title')}</h2>
        <div className="questions-header-actions">
          <Button
            variant="accent"
            size="md"
            icon={Play}
            onClick={() => navigate(`/games/${gameId}`)}
            disabled={questions.length === 0}
          >
            {t('questions.launchGame')}
          </Button>
          <Button variant="ghost" size="md" icon={ArrowLeft} onClick={() => navigate('/games')}>{t('common.back')}</Button>
        </div>
      </div>

      <div className="table-toolbar">
        <Button variant="primary" icon={Plus} onClick={addQuestion}>{t('questions.add')}</Button>
        <Button
          icon={Upload}
          onClick={() => importInputRef.current?.click()}
          loading={importing}
          title={t('questions.importHint')}
        >
          {importing ? t('common.importing') : t('questions.import')}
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
            aria-label={t('questions.filterByType')}
          >
            <option value={ALL_TYPES}>{t('questions.allTypes')}</option>
            {Object.values(QuestionType).map(type => (
              <option key={type} value={type}>{questionTypeLabel(type)}</option>
            ))}
          </select>
        )}
      </div>

      {filtered && <p className="table-hint">{t('questions.filterHint')}</p>}

      {loadError ? (
        <p className="users-error">{loadError}</p>
      ) : !loading && questions.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={t('questions.empty.title')}
          text={t('questions.empty.text')}
          action={<Button variant="primary" size="md" icon={Plus} onClick={addQuestion}>{t('questions.empty.action')}</Button>}
        />
      ) : (
        <table className="users-table responsive-table questions-table">
          <thead>
            <tr>
              <th aria-label={t('questions.columns.order')} />
              <th>{t('questions.columns.number')}</th>
              <th>{t('questions.columns.type')}</th>
              <th>{t('questions.columns.author')}</th>
              <th>{t('questions.columns.header')}</th>
              <th>{t('questions.columns.question')}</th>
              <th>{t('common.actions')}</th>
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
                      title={canReorder ? t('questions.dragHint') : undefined}
                      aria-label={t('questions.moveLabel', { number: index + 1 })}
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
                  <td data-label={t('questions.columns.number')}>{index + 1}</td>
                  <td data-label={t('questions.columns.type')}>{questionTypeLabel(q.type)}</td>
                  <td data-label={t('questions.columns.author')} className="question-cell-truncate">{q.author?.name ?? '—'}</td>
                  <td data-label={t('questions.columns.header')}>{q.header ?? '—'}</td>
                  <td data-label={t('questions.columns.question')} className="question-cell-truncate">{q.description ?? '—'}</td>
                  <td className="users-actions">
                    <Button icon={Eye} onClick={() => openPreview(q, index)} title={t('common.preview')} aria-label={t('common.preview')} />
                    <Button icon={Edit2} onClick={() => navigate(`/games/${gameId}/questions/${q.id}`)}>
                      {t('common.edit')}
                    </Button>
                    <Button variant="danger" icon={Trash2} onClick={() => handleDelete(q, index)} disabled={deletingId === q.id}>
                      {t('common.delete')}
                    </Button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="table-empty">{t('questions.noneOfType')}</td>
                </tr>
              )}
            </tbody>
          )}
        </table>
      )}

      {loadingPreview && <BusyOverlay message={t('questions.loadingPreview')} />}
      {preview && (
        <QuestionPreview
          question={preview.question}
          index={preview.index}
          onClose={() => setPreview(null)}
        />
      )}
    </div>
  );
}
