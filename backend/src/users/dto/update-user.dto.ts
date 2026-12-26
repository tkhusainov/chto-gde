import { IsEmail, IsEnum, IsOptional, IsString } from 'class-validator';
import { validationMessage as v } from '../../common/app-exception';
import { UserRole } from '../schemas/user.schema';

export class UpdateUserDto {
  @IsOptional()
  @IsString(v('INVALID_NAME'))
  name?: string;

  @IsOptional()
  @IsEmail({}, v('INVALID_EMAIL'))
  email?: string;

  @IsOptional()
  @IsEnum(UserRole, v('UNKNOWN_ROLE'))
  role?: UserRole;
}
