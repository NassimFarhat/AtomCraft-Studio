import { SetMetadata, createParamDecorator } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import type { PlanId } from '@atomcraft-studio/shared';

export const IS_PUBLIC = 'isPublic';

/** Opens a route to anonymous callers. Every other route requires a valid access token. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** The signed-in user, as loaded by the auth guard on this request. */
export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  plan: PlanId;
  createdAt: string;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthUser => {
    const request = context.switchToHttp().getRequest<{ user: AuthUser }>();
    return request.user;
  },
);
