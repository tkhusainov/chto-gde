import { IsEmail, IsString } from 'class-validator';
import { validationMessage as v } from '../../common/app-exception';

export class LoginDto {
  @IsEmail({}, v('INVALID_EMAIL'))
  email: string;

  @IsString(v('PASSWORD_REQUIRED'))
  password: string;
}
