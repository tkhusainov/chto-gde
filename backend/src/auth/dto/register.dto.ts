import { IsString, MinLength, IsEmail, IsNotEmpty } from 'class-validator';
import { validationMessage as v } from '../../common/app-exception';

// No role here: everyone who signs up is an editor, roles are granted by an admin
export class RegisterDto {
  @IsString(v('NAME_REQUIRED'))
  @IsNotEmpty(v('NAME_REQUIRED'))
  name: string;

  @IsEmail({}, v('INVALID_EMAIL'))
  email: string;

  @IsString(v('PASSWORD_REQUIRED'))
  @MinLength(6, v('PASSWORD_TOO_SHORT'))
  password: string;
}
