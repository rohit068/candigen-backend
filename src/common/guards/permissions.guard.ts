import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/require-permissions.decorator';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredPermissions?.length) return true;

    const { user } = context.switchToHttp().getRequest();
    if (!user) throw new ForbiddenException('Unauthorized');

    let permissions: string[] = (user as { permissions?: string[] }).permissions ?? [];
    const activeRole = (user as { activeRole?: string | null }).activeRole;
    if (activeRole === 'COMPANY_ADMIN' && !permissions.includes('companies:read')) {
      permissions = [...permissions, 'companies:read', 'companies:write'];
    }
    if (activeRole === 'COLLEGE_ADMIN' && !permissions.includes('colleges:read')) {
      permissions = [...permissions, 'colleges:read', 'colleges:write'];
    }
    if (permissions.includes('admin')) return true;
    const hasPermission = requiredPermissions.some((p) => permissions.includes(p));
    if (!hasPermission) {
      throw new ForbiddenException(
        `Forbidden: missing required permission (${requiredPermissions.join(' or ')})`,
      );
    }
    return true;
  }
}
