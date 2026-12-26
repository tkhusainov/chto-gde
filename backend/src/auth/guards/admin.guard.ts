import { CanActivate, ExecutionContext, HttpStatus, Injectable } from '@nestjs/common';
import { AppException } from '../../common/app-exception';
import { UserRole } from '../../users/schemas/user.schema';

// Use after JwtAuthGuard: relies on req.user loaded from the database
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const user = context.switchToHttp().getRequest().user;
    if (user?.role !== UserRole.Admin) {
      throw new AppException(HttpStatus.FORBIDDEN, 'ADMIN_ONLY');
    }
    return true;
  }
}
