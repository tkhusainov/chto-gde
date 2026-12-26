import { HttpStatus, Injectable } from '@nestjs/common';
import { AppException } from '../common/app-exception';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, isValidObjectId } from 'mongoose';
import { Game, GameDocument } from './schemas/game.schema';
import { Question, QuestionDocument, QUESTION_SORT } from '../questions/schemas/question.schema';
import { UserRole } from '../users/schemas/user.schema';
import { MAX_GAMES_PER_USER, MAX_QUESTIONS_PER_GAME } from '../config/constants';
import { rand4 } from '../common/rand4';
import { QuestionType } from '../questions/enums/question-type.enum';
import { validateQuestionMedia } from '../questions/question-media';

export const EXPORT_FORMAT = 'chto-gde-game';
export const EXPORT_VERSION = 1;

// Fields of a question that travel in an export file; ids and ownership are reassigned on import
const EXPORTED_QUESTION_FIELDS = ['type', 'image', 'video', 'header', 'description', 'answer', 'author', 'subQuestions'] as const;

export function isGameOwner(game: Game, userId: string): boolean {
  return game.userId?.toString() === userId;
}

function assertGameAccess(game: Game, userId: string, role: UserRole): void {
  if (role !== UserRole.Admin && !isGameOwner(game, userId)) {
    throw new AppException(HttpStatus.FORBIDDEN, 'GAME_NO_ACCESS');
  }
}

function isDuplicateKeyError(e: any): boolean {
  return e?.code === 11000;
}

// Exported for tests
export function parseExportFile(data: any): { name: string; questions: Record<string, any>[] } {
  if (data?.format !== EXPORT_FORMAT) {
    throw new AppException(HttpStatus.BAD_REQUEST, 'NOT_EXPORT_FILE');
  }
  if (data.version !== EXPORT_VERSION) {
    throw new AppException(HttpStatus.BAD_REQUEST, 'UNSUPPORTED_FILE_VERSION', { version: String(data.version) });
  }
  if (!Array.isArray(data.questions)) {
    throw new AppException(HttpStatus.BAD_REQUEST, 'NO_QUESTIONS_IN_FILE');
  }
  const validTypes = Object.values(QuestionType) as string[];
  const questions = data.questions.map((q: any, i: number) => {
    if (!q || typeof q !== 'object' || !validTypes.includes(q.type)) {
      throw new AppException(HttpStatus.BAD_REQUEST, 'UNKNOWN_QUESTION_TYPE', { question: i + 1 });
    }
    const fields = pickQuestionFields(q);
    try {
      validateQuestionMedia(fields);
    } catch (e) {
      throw e instanceof AppException ? e.withParams({ question: i + 1 }) : e;
    }
    return fields;
  });
  const name = typeof data.game?.name === 'string' ? data.game.name.trim() : '';
  return { name, questions };
}

function pickQuestionFields(q: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = {};
  for (const key of EXPORTED_QUESTION_FIELDS) {
    if (q[key] !== undefined && q[key] !== null) {
      out[key] = q[key];
    }
  }
  return out;
}

@Injectable()
export class GamesService {
  constructor(
    @InjectModel(Game.name) private gameModel: Model<GameDocument>,
    @InjectModel(Question.name) private questionModel: Model<QuestionDocument>,
  ) {}

  async findAll(requestingUserId: string, requestingUserRole: UserRole): Promise<Record<string, any>[]> {
    const filter = requestingUserRole === UserRole.Admin ? {} : { userId: new Types.ObjectId(requestingUserId) };
    const games = await this.gameModel.find(filter).exec();
    const counts: { _id: Types.ObjectId; count: number }[] = await this.questionModel.aggregate([
      { $match: { gameId: { $in: games.map(g => g._id) } } },
      { $group: { _id: '$gameId', count: { $sum: 1 } } },
    ]);
    const countByGame = new Map(counts.map(c => [c._id.toString(), c.count]));
    return games.map(g => ({ ...g.toJSON(), questionCount: countByGame.get(g._id.toString()) ?? 0 }));
  }

  async findAccessible(id: string, requestingUserId: string, requestingUserRole: UserRole): Promise<GameDocument> {
    const game = await this.findById(id);
    assertGameAccess(game, requestingUserId, requestingUserRole);
    return game;
  }

  private async generateUniqueCode(): Promise<string> {
    for (let i = 0; i < 100; i++) {
      const code = rand4();
      const exists = await this.gameModel.exists({ code });
      if (!exists) {
        return code;
      }
    }
    throw new Error('Не удалось сгенерировать уникальный код игры');
  }

  async create(name: string, userId?: string): Promise<GameDocument> {
    if (userId) {
      const count = await this.gameModel.countDocuments({ userId: new Types.ObjectId(userId) });
      if (count >= MAX_GAMES_PER_USER) {
        throw new AppException(HttpStatus.BAD_REQUEST, 'MAX_GAMES', { max: MAX_GAMES_PER_USER });
      }
    }
    const code = await this.generateUniqueCode();
    const pin = rand4();
    const data: any = { name: this.validName(name), code, pin };
    if (userId) {
      data.userId = new Types.ObjectId(userId);
    }
    try {
      return await new this.gameModel(data).save();
    } catch (e) {
      if (isDuplicateKeyError(e)) {
        throw new AppException(HttpStatus.CONFLICT, 'GAME_NAME_TAKEN');
      }
      throw e;
    }
  }

  async update(id: string, name: string, requestingUserId: string, requestingUserRole: UserRole): Promise<GameDocument> {
    await this.findAccessible(id, requestingUserId, requestingUserRole);
    try {
      return await this.gameModel.findByIdAndUpdate(id, { name: this.validName(name) }, { new: true }).exec();
    } catch (e) {
      if (isDuplicateKeyError(e)) {
        throw new AppException(HttpStatus.CONFLICT, 'GAME_NAME_TAKEN');
      }
      throw e;
    }
  }

  private validName(name: unknown): string {
    const trimmed = typeof name === 'string' ? name.trim() : '';
    if (!trimmed) {
      throw new AppException(HttpStatus.BAD_REQUEST, 'GAME_NAME_REQUIRED');
    }
    return trimmed;
  }

  async findById(id: string): Promise<GameDocument> {
    const game = isValidObjectId(id) ? await this.gameModel.findById(id).exec() : null;
    if (!game) {
      throw new AppException(HttpStatus.NOT_FOUND, 'GAME_NOT_FOUND');
    }
    return game;
  }

  // Next free position at the end of a game's question list
  async nextQuestionOrder(gameId: Types.ObjectId): Promise<number> {
    const [last] = await this.questionModel
      .find({ gameId })
      .sort({ order: -1, _id: -1 })
      .limit(1)
      .select('order')
      .lean()
      .exec();
    if (!last) {
      return 0;
    }
    return last.order ?? (await this.questionModel.countDocuments({ gameId }));
  }

  async join(code: string, pin: string): Promise<{ id: string; name: string; code: string }> {
    const game = await this.gameModel.findOne({ code }).exec();
    if (!game) {
      throw new AppException(HttpStatus.NOT_FOUND, 'GAME_NOT_FOUND');
    }
    if (game.pin !== pin) {
      throw new AppException(HttpStatus.UNAUTHORIZED, 'INVALID_PIN');
    }
    return { id: String(game._id), name: game.name, code: game.code };
  }

  async remove(id: string, requestingUserId: string, requestingUserRole: UserRole): Promise<void> {
    const game = await this.findAccessible(id, requestingUserId, requestingUserRole);
    await game.deleteOne();
    await this.questionModel.deleteMany({ gameId: new Types.ObjectId(id) }).exec();
  }

  async exportGame(id: string, requestingUserId: string, requestingUserRole: UserRole) {
    const game = await this.findAccessible(id, requestingUserId, requestingUserRole);
    const questions = await this.questionModel
      .find({ gameId: game._id })
      .sort(QUESTION_SORT)
      .lean()
      .exec();
    return {
      format: EXPORT_FORMAT,
      version: EXPORT_VERSION,
      exportedAt: new Date().toISOString(),
      game: { name: game.name },
      questions: questions.map(pickQuestionFields),
    };
  }

  async importGame(data: any, userId: string): Promise<GameDocument> {
    const { name, questions } = parseExportFile(data);
    if (!name) {
      throw new AppException(HttpStatus.BAD_REQUEST, 'NO_GAME_NAME_IN_FILE');
    }
    if (questions.length > MAX_QUESTIONS_PER_GAME) {
      throw new AppException(HttpStatus.BAD_REQUEST, 'IMPORT_TOO_MANY_QUESTIONS', {
        max: MAX_QUESTIONS_PER_GAME,
        inFile: questions.length,
      });
    }
    const game = await this.create(await this.uniqueName(name), userId);
    try {
      await this.insertQuestions(game._id, questions, 0);
    } catch (e) {
      await game.deleteOne();
      throw e;
    }
    return game;
  }

  async importQuestions(id: string, data: any, requestingUserId: string, requestingUserRole: UserRole): Promise<{ imported: number }> {
    const game = await this.findAccessible(id, requestingUserId, requestingUserRole);
    const { questions } = parseExportFile(data);
    const existing = await this.questionModel.countDocuments({ gameId: game._id });
    if (existing + questions.length > MAX_QUESTIONS_PER_GAME) {
      throw new AppException(HttpStatus.BAD_REQUEST, 'IMPORT_QUESTIONS_LIMIT', {
        max: MAX_QUESTIONS_PER_GAME,
        existing,
        inFile: questions.length,
      });
    }
    await this.insertQuestions(game._id, questions, await this.nextQuestionOrder(game._id));
    return { imported: questions.length };
  }

  private async insertQuestions(gameId: Types.ObjectId, questions: Record<string, any>[], firstOrder: number): Promise<void> {
    if (questions.length === 0) {
      return;
    }
    // Ids are assigned up front so a partial insert can be undone (no transactions on standalone Mongo)
    const docs = questions.map((q, i) => ({ ...q, _id: new Types.ObjectId(), gameId, order: firstOrder + i }));
    try {
      await this.questionModel.insertMany(docs);
    } catch (e: any) {
      await this.questionModel.deleteMany({ _id: { $in: docs.map(d => d._id) } }).exec();
      throw new AppException(HttpStatus.BAD_REQUEST, 'IMPORT_FAILED', { details: String(e.message) });
    }
  }

  private async uniqueName(base: string): Promise<string> {
    if (!(await this.gameModel.exists({ name: base }))) {
      return base;
    }
    for (let i = 2; ; i++) {
      const candidate = `${base} (${i})`;
      if (!(await this.gameModel.exists({ name: candidate }))) {
        return candidate;
      }
    }
  }

  async finish(id: string): Promise<void> {
    await this.gameModel.findByIdAndUpdate(id, {
      $inc: { playCount: 1 },
      lastPlayedAt: new Date(),
    }).exec();
  }

  async removeByUserId(userId: string): Promise<void> {
    const games = await this.gameModel.find({ userId: new Types.ObjectId(userId) }).select('_id').exec();
    const gameIds = games.map(g => g._id);
    if (gameIds.length === 0) {
      return;
    }
    await this.questionModel.deleteMany({ gameId: { $in: gameIds } }).exec();
    await this.gameModel.deleteMany({ _id: { $in: gameIds } }).exec();
  }
}
