import { Injectable, ConflictException, NotFoundException, OnModuleInit, Logger, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { User, UserDocument, UserRole } from './schemas/user.schema';
import { GamesService } from '../games/games.service';
import { ADMIN_EMAIL, ADMIN_NAME, ADMIN_PASSWORD, MAX_USERS } from '../config/constants';
import { generatePassword } from '../common/generate-password';

const BCRYPT_ROUNDS = 12;

export function toUserDto(user: UserDocument) {
  return { id: user._id, name: user.name, email: user.email, role: user.role };
}

@Injectable()
export class UsersService implements OnModuleInit {
  private readonly logger = new Logger(UsersService.name);
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private readonly gamesService: GamesService,
  ) {}

  async onModuleInit() {
    const exists = await this.userModel.exists({ email: ADMIN_EMAIL }).exec();
    if (!exists) {
      await this.create(ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD, UserRole.Admin);
      this.logger.log(`Admin user created: ${ADMIN_EMAIL}${process.env.ADMIN_PASSWORD ? '' : ` / ${ADMIN_PASSWORD} (сгенерирован)`}`);
    }
    // The "viewer" role was removed; such users become editors
    const { modifiedCount } = await this.userModel
      .updateMany({ role: { $nin: Object.values(UserRole) } }, { role: UserRole.Editor })
      .exec();
    if (modifiedCount) {
      this.logger.log(`Users migrated to editor role: ${modifiedCount}`);
    }
  }

  async create(name: string, email: string, password: string, role?: UserRole) {
    const existing = await this.userModel.findOne({ email }).exec();
    if (existing) {
      throw new ConflictException('Пользователь с таким email уже существует');
    }
    const count = await this.userModel.countDocuments();
    if (count >= MAX_USERS) {
      throw new BadRequestException(`Максимум ${MAX_USERS} пользователей`);
    }
    const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = new this.userModel({ name, email, password: hash, role: role || UserRole.Editor });
    const saved = await user.save();
    return toUserDto(saved);
  }

  async findAll() {
    const users = await this.userModel.find().select('-password').exec();
    return users.map(toUserDto);
  }

  async update(id: string, data: { name?: string; email?: string; role?: UserRole }, requestingUserId: string) {
    // Guard against an admin locking everyone (including themselves) out of user management
    if (id === requestingUserId && data.role && data.role !== UserRole.Admin) {
      throw new BadRequestException('Нельзя снять роль администратора с самого себя');
    }
    if (data.email) {
      const taken = await this.userModel.exists({ email: data.email, _id: { $ne: id } }).exec();
      if (taken) {
        throw new ConflictException('Пользователь с таким email уже существует');
      }
    }
    const user = await this.userModel
      .findByIdAndUpdate(id, data, { new: true })
      .select('-password')
      .exec();
    if (!user) {
      throw new NotFoundException('Пользователь не найден');
    }
    return toUserDto(user);
  }

  async resetPassword(id: string): Promise<{ password: string }> {
    const password = generatePassword();
    const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = await this.userModel.findByIdAndUpdate(id, { password: hash }).exec();
    if (!user) {
      throw new NotFoundException('Пользователь не найден');
    }
    return { password };
  }

  async changePassword(id: string, currentPassword: string, newPassword: string): Promise<void> {
    const user = await this.userModel.findById(id).select('+password').exec();
    if (!user) {
      throw new NotFoundException('Пользователь не найден');
    }
    if (!(await bcrypt.compare(currentPassword, user.password))) {
      throw new BadRequestException('Текущий пароль указан неверно');
    }
    user.password = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await user.save();
  }

  async remove(id: string, requestingUserId: string) {
    if (id === requestingUserId) {
      throw new BadRequestException('Нельзя удалить самого себя');
    }
    const user = await this.userModel.findByIdAndDelete(id).exec();
    if (!user) {
      throw new NotFoundException('Пользователь не найден');
    }
    await this.gamesService.removeByUserId(id);
    return { success: true };
  }

  async findByEmailWithPassword(email: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ email }).select('+password').exec();
  }

  async findById(id: string): Promise<UserDocument | null> {
    return this.userModel.findById(id).exec();
  }
}
