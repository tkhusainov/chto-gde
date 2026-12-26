import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useNavigate, useBlocker, BlockerFunction } from 'react-router-dom';
import { getToken } from '../api/auth';
import { apiGetQuestions, apiCreateQuestion, apiUpdateQuestion } from '../api/questions';
import { QuestionType, AnswerType, QUESTION_TYPE_LABELS, ANSWER_TYPE_LABELS } from '../enums';
import { QuestionPreview } from './QuestionPreview';
import { Button, useConfirm, useToast } from './ui';
import { useDocumentTitle } from '../hooks';
import { Question } from '../types';
import { ArrowLeft, Eye, Save, Trash2, X } from 'react-feather';

const IMAGE_MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const VIDEO_MAX_BYTES = 7 * 1024 * 1024; // 7 MB

const BLITZ_SUB_TYPES = [QuestionType.Text, QuestionType.Image, QuestionType.Video];

function readMedia(
  e: React.ChangeEvent<HTMLInputElement>,
  maxBytes: number,
  tooLargeMessage: string,
  onLoad: (dataUrl: string) => void,
  onError: (message: string) => void,
) {
  const file = e.target.files?.[0];
  if (!file) {
    return;
  }
  if (file.size > maxBytes) {
    onError(tooLargeMessage);
    e.target.value = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => onLoad(reader.result as string);
  reader.readAsDataURL(file);
}

type MediaFieldProps = {
  kind: 'image' | 'video';
  label: string;
  value: string;
  tooLargeMessage: string;
  onChange: (dataUrl: string) => void;
  onError: (message: string) => void;
  // Blitz sub-question fields use a more compact layout
  nested?: boolean;
};

function MediaField({ kind, label, value, tooLargeMessage, onChange, onError, nested = false }: MediaFieldProps) {
  const maxHeight = nested ? 160 : 200;
  return (
    <div className={nested ? 'auth-field' : 'auth-field question-form-full'} style={nested ? { marginTop: 8 } : undefined}>
      <label>{label}</label>
      <input
        type="file"
        accept={`${kind}/*`}
        className="users-input"
        onChange={e => readMedia(e, kind === 'image' ? IMAGE_MAX_BYTES : VIDEO_MAX_BYTES, tooLargeMessage, onChange, onError)}
      />
      {value && (
        <div style={{ marginTop: 8, display: 'flex', alignItems: 'flex-start', gap: 8 }}>
          {kind === 'image'
            ? <img src={value} alt={nested ? '' : label} style={{ maxWidth: '100%', maxHeight, objectFit: 'contain', borderRadius: 4 }} />
            : <video src={value} controls style={{ maxWidth: '100%', maxHeight, borderRadius: 4 }} />}
          <Button variant="ghost" icon={Trash2} onClick={() => onChange('')}>Удалить</Button>
        </div>
      )}
    </div>
  );
}

type AnswerFields = Pick<BlitzSubForm, 'answerType' | 'answerDescription' | 'answerImage' | 'answerVideo'>;

function toAnswer(s: AnswerFields) {
  return (s.answerDescription || s.answerImage || s.answerVideo)
    ? { type: s.answerType, description: s.answerDescription || undefined, image: s.answerImage || undefined, video: s.answerVideo || undefined }
    : undefined;
}

type BlitzSubForm = {
  type: QuestionType;
  description: string;
  image: string;
  video: string;
  answerType: AnswerType;
  answerDescription: string;
  answerImage: string;
  answerVideo: string;
};

const EMPTY_BLITZ_SUB: BlitzSubForm = {
  type: QuestionType.Text,
  description: '',
  image: '',
  video: '',
  answerType: AnswerType.Text,
  answerDescription: '',
  answerImage: '',
  answerVideo: '',
};

const EMPTY_BLITZ_SUBS: [BlitzSubForm, BlitzSubForm, BlitzSubForm] = [
  { ...EMPTY_BLITZ_SUB },
  { ...EMPTY_BLITZ_SUB },
  { ...EMPTY_BLITZ_SUB },
];

type FormState = {
  type: QuestionType;
  header: string;
  description: string;
  image: string;
  video: string;
  answerType: AnswerType;
  answerImage: string;
  answerVideo: string;
  answerDescription: string;
  authorName: string;
  authorPhoto: string;
  subQuestions: [BlitzSubForm, BlitzSubForm, BlitzSubForm];
};

export function QuestionEditPage() {
  const { id: gameId, questionId } = useParams<{ id: string; questionId: string }>();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const toast = useToast();
  const token = getToken();
  const isNew = !questionId;
  useDocumentTitle(isNew ? 'Новый вопрос' : 'Редактирование вопроса');

  const [rowNumber, setRowNumber] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>({
    type: QuestionType.Text,
    header: '',
    description: '',
    image: '',
    video: '',
    answerType: AnswerType.Text,
    answerImage: '',
    answerVideo: '',
    answerDescription: '',
    authorName: '',
    authorPhoto: '',
    subQuestions: EMPTY_BLITZ_SUBS,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  // Set by every edit; navigating away with it set asks for confirmation
  const [dirty, setDirty] = useState(false);
  // Lets the navigation after a successful save through without asking
  const leavingAfterSave = useRef(false);

  const blocker = useBlocker(useCallback<BlockerFunction>(
    ({ currentLocation, nextLocation }) =>
      dirty && !leavingAfterSave.current && currentLocation.pathname !== nextLocation.pathname,
    [dirty],
  ));

  // The blocker object is new on every render; ask once per blocked navigation, not once per render
  const blockerRef = useRef(blocker);
  blockerRef.current = blocker;
  useEffect(() => {
    if (blocker.state !== 'blocked') {
      return;
    }
    confirm({
      title: 'Уйти без сохранения?',
      message: 'Изменения в вопросе будут потеряны.',
      confirmLabel: 'Уйти',
      cancelLabel: 'Остаться',
      danger: true,
    }).then(ok => (ok ? blockerRef.current.proceed?.() : blockerRef.current.reset?.()));
  }, [blocker.state, confirm]);

  // Closing or reloading the tab: only the browser's own dialog is allowed here
  useEffect(() => {
    if (!dirty) {
      return;
    }
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  const showError = useCallback((message: string) => toast.error(message), [toast]);

  const previewQuestion = useMemo<Question>(() => ({
    id: questionId ?? '',
    type: form.type,
    header: form.header || undefined,
    description: form.description || undefined,
    image: form.image || undefined,
    video: form.video || undefined,
    answer: toAnswer(form),
    author: form.authorName
      ? { name: form.authorName, photo: form.authorPhoto }
      : undefined,
    subQuestions: form.type === QuestionType.Blitz
      ? form.subQuestions.map(sq => ({
          type: sq.type,
          description: sq.description || undefined,
          image: sq.type === QuestionType.Image && sq.image ? sq.image : undefined,
          video: sq.type === QuestionType.Video && sq.video ? sq.video : undefined,
          answer: toAnswer(sq),
        }))
      : undefined,
  }), [questionId, form]);

  useEffect(() => {
    if (!gameId) {
      return;
    }
    apiGetQuestions(token, gameId)
      .then(questions => {
        if (!questionId) {
          setRowNumber(questions.length + 1);
          return;
        }
        const idx = questions.findIndex(q => q.id === questionId);
        if (idx === -1) {
          setError('Вопрос не найден');
          return;
        }
        const q = questions[idx];
        setRowNumber(idx + 1);
        const loadedSubs = q.subQuestions ?? [];
        const subQuestions = [0, 1, 2].map(i => {
          const sub = loadedSubs[i];
          return {
            type: (sub?.type as QuestionType) ?? QuestionType.Text,
            description: sub?.description ?? '',
            image: sub?.image ?? '',
            video: sub?.video ?? '',
            answerType: sub?.answer?.type ?? AnswerType.Text,
            answerDescription: sub?.answer?.description ?? '',
            answerImage: sub?.answer?.image ?? '',
            answerVideo: sub?.answer?.video ?? '',
          };
        }) as [BlitzSubForm, BlitzSubForm, BlitzSubForm];
        setForm({
          type: q.type,
          header: q.header ?? '',
          description: q.description ?? '',
          image: q.image ?? '',
          video: q.video ?? '',
          answerType: q.answer?.type ?? AnswerType.Text,
          answerImage: q.answer?.image ?? '',
          answerVideo: q.answer?.video ?? '',
          answerDescription: q.answer?.description ?? '',
          authorName: q.author?.name ?? '',
          authorPhoto: q.author?.photo ?? '',
          subQuestions,
        });
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [gameId, questionId, token]);

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm(prev => ({ ...prev, [key]: value }));
    setDirty(true);
  }

  function setSubQuestion(index: number, field: keyof BlitzSubForm, value: string) {
    setForm(prev => {
      const subs = prev.subQuestions.map((s, i) => i === index ? { ...s, [field]: value } : s) as [BlitzSubForm, BlitzSubForm, BlitzSubForm];
      return { ...prev, subQuestions: subs };
    });
    setDirty(true);
  }

  async function handleSave() {
    if (!gameId) {
      return;
    }
    setSaving(true);
    try {
      const author = form.authorName
        ? { name: form.authorName, photo: form.authorPhoto || undefined }
        : undefined;
      const isBlitz = form.type === QuestionType.Blitz;
      const data = {
        type: form.type,
        header: form.header || undefined,
        description: form.description || undefined,
        image: !isBlitz && form.image ? form.image : undefined,
        video: !isBlitz && form.video ? form.video : undefined,
        answer: !isBlitz ? toAnswer(form) : undefined,
        subQuestions: isBlitz
          ? form.subQuestions.map(sq => ({
              type: sq.type,
              description: sq.description || undefined,
              image: sq.type === QuestionType.Image && sq.image ? sq.image : undefined,
              video: sq.type === QuestionType.Video && sq.video ? sq.video : undefined,
              answer: toAnswer(sq),
            }))
          : undefined,
        author,
      };
      if (questionId) {
        await apiUpdateQuestion(token, questionId, data);
      } else {
        await apiCreateQuestion(token, gameId, data);
      }
      toast.success(isNew ? 'Вопрос добавлен' : 'Вопрос сохранён');
      leavingAfterSave.current = true;
      navigate(`/games/${gameId}/questions`);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="page-content" aria-busy="true">
        <span className="skeleton skeleton-title" />
        <div className="question-form-panel">
          {[60, 90, 75, 40].map((w, i) => <span key={i} className="skeleton skeleton-line" style={{ width: `${w}%` }} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="page-content">
      <div className="questions-header">
        <h2 className="page-title">{isNew ? 'Новый вопрос' : 'Редактирование вопроса'} #{rowNumber}</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <Button icon={Eye} size="md" onClick={() => setPreviewOpen(true)}>
            Предпросмотр
          </Button>
          <Button variant="ghost" size="md" icon={ArrowLeft} onClick={() => navigate(`/games/${gameId}/questions`)}>
            Назад
          </Button>
        </div>
      </div>

      {previewOpen && (
        <QuestionPreview
          question={previewQuestion}
          index={(rowNumber ?? 1) - 1}
          onClose={() => setPreviewOpen(false)}
        />
      )}

      {error && <p className="users-error">{error}</p>}

      <div className="question-form-panel">
        <div className="question-form-grid">
          <div className="auth-field">
            <label>Тип</label>
            <select className="users-select" value={form.type} onChange={e => setField('type', e.target.value as QuestionType)}>
              {Object.values(QuestionType).map(t => (
                <option key={t} value={t}>{QUESTION_TYPE_LABELS[t]}</option>
              ))}
            </select>
          </div>
          <div className="question-form-full" style={{ display: 'flex', gap: 16, alignItems: 'flex-start', marginBottom: 24 }}>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="auth-field">
                <label>Имя автора</label>
                <input className="users-input" value={form.authorName} onChange={e => setField('authorName', e.target.value)} placeholder="Иван Иванов" />
              </div>
              <div className="auth-field">
                <label>Фото автора</label>
                <input
                  type="file"
                  accept="image/*"
                  className="users-input"
                  onChange={e => readMedia(e, IMAGE_MAX_BYTES, 'Фото автора не должно превышать 5 МБ', v => setField('authorPhoto', v), showError)}
                />
              </div>
            </div>
            {form.authorPhoto && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                <img src={form.authorPhoto} alt="Фото автора" style={{ width: 160, maxHeight: 160, objectFit: 'contain', borderRadius: 4 }} />
                <Button variant="ghost" icon={Trash2} onClick={() => setField('authorPhoto', '')}>
                  Удалить фото
                </Button>
              </div>
            )}
          </div>
          <div className="auth-field question-form-full">
            <label>Заголовок</label>
            <input className="users-input" value={form.header} onChange={e => setField('header', e.target.value)} />
          </div>
          {form.type === QuestionType.Image && (
            <MediaField kind="image" label="Фото вопроса" value={form.image} tooLargeMessage="Фото вопроса не должно превышать 5 МБ"
              onChange={v => setField('image', v)} onError={showError} />
          )}
          {form.type === QuestionType.Video && (
            <MediaField kind="video" label="Видео вопроса" value={form.video} tooLargeMessage="Видео не должно превышать 7 МБ"
              onChange={v => setField('video', v)} onError={showError} />
          )}
          {form.type !== QuestionType.Blitz && (
            <div className="auth-field question-form-full">
              <label>Вопрос</label>
              <textarea className="users-input question-textarea" value={form.description} onChange={e => setField('description', e.target.value)} rows={6} />
            </div>
          )}

          {form.type === QuestionType.Blitz && (
            <div className="question-form-full">
              {form.subQuestions.map((sub, i) => (
                <div key={i} className="question-form-panel" style={{ marginBottom: 12 }}>
                  <div style={{ display: 'flex', gap: 12, marginBottom: 8 }}>
                    <div className="auth-field" style={{ flex: 1 }}>
                      <label>Тип подвопроса {i + 1}</label>
                      <select className="users-select" value={sub.type} onChange={e => setSubQuestion(i, 'type', e.target.value)}>
                        {BLITZ_SUB_TYPES.map(t => (
                          <option key={t} value={t}>{QUESTION_TYPE_LABELS[t]}</option>
                        ))}
                      </select>
                    </div>
                    <div className="auth-field" style={{ flex: 1 }}>
                      <label>Тип ответа {i + 1}</label>
                      <select className="users-select" value={sub.answerType} onChange={e => setSubQuestion(i, 'answerType', e.target.value)}>
                        {Object.values(AnswerType).map(t => (
                          <option key={t} value={t}>{ANSWER_TYPE_LABELS[t]}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="auth-field">
                    <label>Подвопрос {i + 1}</label>
                    <textarea
                      className="users-input question-textarea"
                      value={sub.description}
                      onChange={e => setSubQuestion(i, 'description', e.target.value)}
                      rows={6}
                      placeholder="Текст вопроса"
                    />
                  </div>

                  {sub.type === QuestionType.Image && (
                    <MediaField nested kind="image" label={`Фото подвопроса ${i + 1}`} value={sub.image} tooLargeMessage="Фото не должно превышать 5 МБ"
                      onChange={v => setSubQuestion(i, 'image', v)} onError={showError} />
                  )}
                  {sub.type === QuestionType.Video && (
                    <MediaField nested kind="video" label={`Видео подвопроса ${i + 1}`} value={sub.video} tooLargeMessage="Видео не должно превышать 7 МБ"
                      onChange={v => setSubQuestion(i, 'video', v)} onError={showError} />
                  )}

                  <div className="auth-field" style={{ marginTop: 8 }}>
                    <label>Ответ {i + 1}</label>
                    <textarea
                      className="users-input question-textarea"
                      value={sub.answerDescription}
                      onChange={e => setSubQuestion(i, 'answerDescription', e.target.value)}
                      rows={3}
                      placeholder="Текст ответа"
                    />
                  </div>

                  {sub.answerType === AnswerType.Image && (
                    <MediaField nested kind="image" label={`Фото ответа ${i + 1}`} value={sub.answerImage} tooLargeMessage="Фото ответа не должно превышать 5 МБ"
                      onChange={v => setSubQuestion(i, 'answerImage', v)} onError={showError} />
                  )}
                  {sub.answerType === AnswerType.Video && (
                    <MediaField nested kind="video" label={`Видео ответа ${i + 1}`} value={sub.answerVideo} tooLargeMessage="Видео ответа не должно превышать 7 МБ"
                      onChange={v => setSubQuestion(i, 'answerVideo', v)} onError={showError} />
                  )}
                </div>
              ))}
            </div>
          )}

          {form.type !== QuestionType.Blitz && <>
            <div className="auth-field">
              <label>Тип ответа</label>
              <select className="users-select" value={form.answerType} onChange={e => setField('answerType', e.target.value as AnswerType)}>
                {Object.values(AnswerType).map(t => (
                  <option key={t} value={t}>{ANSWER_TYPE_LABELS[t]}</option>
                ))}
              </select>
            </div>
            <div className="auth-field question-form-full">
              <label>Ответ</label>
              <textarea className="users-input question-textarea" value={form.answerDescription} onChange={e => setField('answerDescription', e.target.value)} rows={3} />
            </div>
            {form.answerType === AnswerType.Image && (
              <MediaField kind="image" label="Фото ответа" value={form.answerImage} tooLargeMessage="Фото ответа не должно превышать 5 МБ"
                onChange={v => setField('answerImage', v)} onError={showError} />
            )}
            {form.answerType === AnswerType.Video && (
              <MediaField kind="video" label="Видео ответа" value={form.answerVideo} tooLargeMessage="Видео ответа не должно превышать 7 МБ"
                onChange={v => setField('answerVideo', v)} onError={showError} />
            )}
          </>}
        </div>
        <div className="users-actions question-form-actions">
          <Button variant="primary" size="md" icon={Save} onClick={handleSave} disabled={saving}>
            {saving ? 'Сохранение...' : 'Сохранить'}
          </Button>
          <Button variant="ghost" size="md" icon={X} onClick={() => navigate(`/games/${gameId}/questions`)}>
            Отмена
          </Button>
          {dirty && <span className="unsaved-hint">Есть несохранённые изменения</span>}
        </div>
      </div>
    </div>
  );
}
