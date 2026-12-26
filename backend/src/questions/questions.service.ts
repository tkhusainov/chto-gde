import { HttpStatus, Injectable } from '@nestjs/common';
import { AppException } from '../common/app-exception';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, isValidObjectId } from 'mongoose';
import { Question, QuestionDocument, QUESTION_SORT } from './schemas/question.schema';
import { GamesService } from '../games/games.service';
import { UserRole } from '../users/schemas/user.schema';
import { MAX_QUESTIONS_PER_GAME } from '../config/constants';
import { validateQuestionMedia } from './question-media';

// Media is stored inline as data URLs and makes up nearly all of a question's size (a game can weigh 10+ MB).
// Lists that only show text leave it out
export const MEDIA_PROJECTION = [
  'image', 'video', 'answer.image', 'answer.video', 'author.photo',
  'subQuestions.image', 'subQuestions.video', 'subQuestions.answer.image', 'subQuestions.answer.video',
].map(field => `-${field}`).join(' ');

@Injectable()
export class QuestionsService {
  constructor(
    @InjectModel(Question.name) private questionModel: Model<QuestionDocument>,
    private readonly gamesService: GamesService,
  ) {}

  async findAll(gameId: string | undefined, requestingUserId: string, requestingUserRole: UserRole, summary = false): Promise<QuestionDocument[]> {
    const projection = summary ? MEDIA_PROJECTION : '';
    if (!gameId) {
      if (requestingUserRole !== UserRole.Admin) {
        throw new AppException(HttpStatus.FORBIDDEN, 'NO_ACCESS');
      }
      return this.questionModel.find().select(projection).sort(QUESTION_SORT).exec();
    }
    const game = await this.gamesService.findAccessible(gameId, requestingUserId, requestingUserRole);
    return this.questionModel.find({ gameId: game._id }).select(projection).sort(QUESTION_SORT).exec();
  }

  // One question with its media, for the editor and the preview
  findOne(mongoId: string, requestingUserId: string, requestingUserRole: UserRole): Promise<QuestionDocument> {
    return this.findAccessibleQuestion(mongoId, requestingUserId, requestingUserRole);
  }

  private async findAccessibleQuestion(mongoId: string, requestingUserId: string, requestingUserRole: UserRole): Promise<QuestionDocument> {
    const question = isValidObjectId(mongoId) ? await this.questionModel.findById(mongoId).exec() : null;
    if (!question) {
      throw new AppException(HttpStatus.NOT_FOUND, 'QUESTION_NOT_FOUND');
    }
    await this.gamesService.findAccessible(question.gameId!.toString(), requestingUserId, requestingUserRole);
    return question;
  }

  async create(gameId: string, data: Record<string, any>, requestingUserId: string, requestingUserRole: UserRole): Promise<QuestionDocument> {
    const game = await this.gamesService.findAccessible(gameId, requestingUserId, requestingUserRole);
    const count = await this.questionModel.countDocuments({ gameId: game._id });
    if (count >= MAX_QUESTIONS_PER_GAME) {
      throw new AppException(HttpStatus.BAD_REQUEST, 'MAX_QUESTIONS', { max: MAX_QUESTIONS_PER_GAME });
    }
    validateQuestionMedia(data);
    const order = await this.gamesService.nextQuestionOrder(game._id);
    return new this.questionModel({ ...data, gameId: game._id, order }).save();
  }

  async update(mongoId: string, data: Record<string, any>, requestingUserId: string, requestingUserRole: UserRole): Promise<QuestionDocument> {
    await this.findAccessibleQuestion(mongoId, requestingUserId, requestingUserRole);
    // A question must not be moved to another (possibly foreign) game via update; order changes go through reorder
    const { _id, gameId, userId, order, ...fields } = data;
    validateQuestionMedia(fields);
    const q = await this.questionModel.findByIdAndUpdate(mongoId, { $set: fields }, { new: true }).exec();
    if (!q) {
      throw new AppException(HttpStatus.NOT_FOUND, 'QUESTION_NOT_FOUND');
    }
    return q;
  }

  async reorder(gameId: string, ids: unknown, requestingUserId: string, requestingUserRole: UserRole): Promise<QuestionDocument[]> {
    const game = await this.gamesService.findAccessible(gameId, requestingUserId, requestingUserRole);
    const current = await this.questionModel.find({ gameId: game._id }).select('_id').exec();
    const currentIds = new Set(current.map(q => q._id.toString()));
    const valid = Array.isArray(ids)
      && ids.length === currentIds.size
      && new Set(ids).size === ids.length
      && ids.every(id => currentIds.has(String(id)));
    if (!valid) {
      throw new AppException(HttpStatus.BAD_REQUEST, 'QUESTIONS_OUTDATED');
    }
    await this.questionModel.bulkWrite(
      (ids as string[]).map((id, order) => ({
        updateOne: { filter: { _id: new Types.ObjectId(id) }, update: { $set: { order } } },
      })),
    );
    // Only the list page reorders, and it shows no media
    return this.questionModel.find({ gameId: game._id }).select(MEDIA_PROJECTION).sort(QUESTION_SORT).exec();
  }

  async remove(mongoId: string, requestingUserId: string, requestingUserRole: UserRole): Promise<void> {
    const question = await this.findAccessibleQuestion(mongoId, requestingUserId, requestingUserRole);
    await question.deleteOne();
  }

  async findPublic(gameId: string, pin: string): Promise<QuestionDocument[]> {
    // join validates code+pin; here we validate by gameId+pin
    const game = await this.gamesService.findById(gameId);
    if (game.pin !== pin) {
      throw new AppException(HttpStatus.UNAUTHORIZED, 'INVALID_PIN');
    }
    return this.questionModel.find({ gameId: game._id }).sort(QUESTION_SORT).exec();
  }
}
