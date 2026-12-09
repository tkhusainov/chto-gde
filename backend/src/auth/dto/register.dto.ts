import { IsString, MinLength, IsEmail, IsNotEmpty } from 'class-validator';

// No role here: everyone who signs up is an editor, roles are granted by an admin
export class RegisterDto {
  @IsString({ message: 'Укажите имя' })
  @IsNotEmpty({ message: 'Укажите имя' })
  name: string;

  @IsEmail({}, { message: 'Некорректный email' })
  email: string;

  @IsString({ message: 'Укажите пароль' })
  @MinLength(6, { message: 'Пароль должен быть не короче 6 символов' })
  password: string;
}
