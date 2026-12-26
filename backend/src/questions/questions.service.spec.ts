import { QuestionsService, MEDIA_PROJECTION } from './questions.service';
import { UserRole } from '../users/schemas/user.schema';

// A mongoose query chain that records the projection it was given
function queryReturning(result: unknown) {
  const query: any = {};
  query.select = jest.fn(() => query);
  query.sort = jest.fn(() => query);
  query.exec = jest.fn(async () => result);
  return query;
}

describe('QuestionsService', () => {
  const game = { _id: 'g1' };
  const gamesService = { findAccessible: jest.fn(async () => game) };
  let query: any;
  const questionModel = { find: jest.fn(() => query), findById: jest.fn(() => query) };
  const service = new QuestionsService(questionModel as any, gamesService as any);

  beforeEach(() => {
    jest.clearAllMocks();
    query = queryReturning([]);
  });

  it('leaves every media field out of the summary list', async () => {
    await service.findAll('g1', 'u1', UserRole.Editor, true);
    expect(questionModel.find).toHaveBeenCalledWith({ gameId: 'g1' });
    expect(query.select).toHaveBeenCalledWith(MEDIA_PROJECTION);
    for (const field of ['image', 'video', 'answer.image', 'answer.video', 'author.photo',
      'subQuestions.image', 'subQuestions.video', 'subQuestions.answer.image', 'subQuestions.answer.video']) {
      expect(MEDIA_PROJECTION.split(' ')).toContain(`-${field}`);
    }
  });

  it('keeps the media in the full list, which the game needs', async () => {
    await service.findAll('g1', 'u1', UserRole.Editor);
    expect(query.select).toHaveBeenCalledWith('');
  });

  it('checks access to the game of a single question', async () => {
    const question = { _id: 'q1', gameId: { toString: () => 'g1' } };
    query = queryReturning(question);
    await expect(service.findOne('64b000000000000000000001', 'u1', UserRole.Editor)).resolves.toBe(question);
    expect(gamesService.findAccessible).toHaveBeenCalledWith('g1', 'u1', UserRole.Editor);
  });

  it('answers QUESTION_NOT_FOUND for a missing or malformed id', async () => {
    query = queryReturning(null);
    const missing = await service.findOne('64b000000000000000000001', 'u1', UserRole.Editor).catch((e) => e);
    expect(missing.getResponse().code).toBe('QUESTION_NOT_FOUND');
    const malformed = await service.findOne('not-an-id', 'u1', UserRole.Editor).catch((e) => e);
    expect(malformed.getResponse().code).toBe('QUESTION_NOT_FOUND');
    expect(questionModel.findById).toHaveBeenCalledTimes(1);
  });
});
