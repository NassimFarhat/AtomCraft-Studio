import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC } from '../common/public.decorator.js';
import type { AuthUser } from '../common/public.decorator.js';
import { UsersService, toAuthUser } from '../users/users.service.js';
import { AuthService } from './auth.service.js';

/** Global guard: every route needs a valid Bearer token unless it is marked @Public(). */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService,
    private readonly users: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (
      this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
        context.getHandler(),
        context.getClass(),
      ])
    )
      return true;
    const request = context
      .switchToHttp()
      .getRequest<{
        headers: Record<string, string | undefined>;
        user?: AuthUser;
      }>();
    const [scheme, token] = (request.headers.authorization ?? '').split(' ');
    const unauthorized = () =>
      new UnauthorizedException({
        code: 'UNAUTHENTICATED',
        message: 'Sign in to continue.',
      });
    if (scheme !== 'Bearer' || !token) throw unauthorized();
    const userId = await this.auth.verifyAccessToken(token);
    // The user is loaded on every request, so a changed plan or a deleted account takes effect at once.
    const user = userId ? await this.users.findById(userId) : undefined;
    if (!user) throw unauthorized();
    request.user = toAuthUser(user);
    return true;
  }
}
