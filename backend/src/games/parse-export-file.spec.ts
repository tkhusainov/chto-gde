import { EXPORT_FORMAT, EXPORT_VERSION, parseExportFile } from './games.service';
import { IMAGE_MAX_BYTES } from '../config/constants';

function codeOf(data: unknown): { code: string; params: Record<string, unknown> } | undefined {
  try {
    parseExportFile(data);
  } catch (e: any) {
    const { code, params } = e.getResponse();
    return { code, params };
  }
  return undefined;
}

const file = (questions: unknown[], name = 'Новогодняя игра') => ({
  format: EXPORT_FORMAT,
  version: EXPORT_VERSION,
  game: { name },
  questions,
});

describe('parseExportFile', () => {
  it('reads the game name and keeps only the exported question fields', () => {
    const { name, questions } = parseExportFile(file([
      { type: 'text', header: 'Вопрос', description: 'Текст', _id: 'x', gameId: 'y', order: 4, image: null },
    ], '  Игра  '));
    expect(name).toBe('Игра');
    expect(questions).toEqual([{ type: 'text', header: 'Вопрос', description: 'Текст' }]);
  });

  it('rejects files of another format or version', () => {
    expect(codeOf({ format: 'other' })).toEqual({ code: 'NOT_EXPORT_FILE', params: {} });
    expect(codeOf(null)).toEqual({ code: 'NOT_EXPORT_FILE', params: {} });
    expect(codeOf({ ...file([]), version: 99 })).toEqual({ code: 'UNSUPPORTED_FILE_VERSION', params: { version: '99' } });
  });

  it('needs a list of questions', () => {
    expect(codeOf({ ...file([]), questions: 'nope' })?.code).toBe('NO_QUESTIONS_IN_FILE');
  });

  it('names the question with an unknown type, counting from 1', () => {
    expect(codeOf(file([{ type: 'text' }, { type: 'riddle' }]))).toEqual({ code: 'UNKNOWN_QUESTION_TYPE', params: { question: 2 } });
  });

  it('adds the question number to a media error', () => {
    const big = `data:image/png;base64,${Buffer.alloc(IMAGE_MAX_BYTES + 1).toString('base64')}`;
    expect(codeOf(file([{ type: 'text' }, { type: 'text' }, { type: 'image', image: big }]))).toEqual({
      code: 'MEDIA_TOO_LARGE',
      params: { field: 'image', maxMb: 5, question: 3 },
    });
  });

  it('gives an empty name when the file has none', () => {
    expect(parseExportFile({ ...file([]), game: undefined }).name).toBe('');
  });
});
