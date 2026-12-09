import { IsString, MinLength } from 'class-validator';

export class ChangePasswordDto {
  @IsString({ message: 'Укажите текущий пароль' })
  currentPassword: string;

  @IsString({ message: 'Укажите новый пароль' })
  @MinLength(6, { message: 'Пароль должен быть не короче 6 символов' })
  newPassword: string;
}
