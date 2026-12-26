import { IsString, MinLength } from 'class-validator';
import { validationMessage as v } from '../../common/app-exception';

export class ChangePasswordDto {
  @IsString(v('CURRENT_PASSWORD_REQUIRED'))
  currentPassword: string;

  @IsString(v('NEW_PASSWORD_REQUIRED'))
  @MinLength(6, v('PASSWORD_TOO_SHORT'))
  newPassword: string;
}
