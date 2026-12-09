import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { UserRole } from '../../users/schemas/user.schema';

// Use after JwtAuthGuard: relies on req.user loaded from the database
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const user = context.switchToHttp().getRequest().user;
    if (user?.role !== UserRole.Admin) {
      throw new ForbiddenException('Доступно только администратору');
    }
    return true;
  }
}
