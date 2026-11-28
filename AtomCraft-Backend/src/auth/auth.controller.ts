import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  NotImplementedException,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { APP_CONFIG } from '../config/config.module.js';
import type { AppConfig } from '../config/app-config.js';
import { Public } from '../common/public.decorator.js';
import { AuthService } from './auth.service.js';
import type { IssuedSession, Session } from './auth.service.js';

/** Read at request time so deployments and tests can tune it (AUTH_THROTTLE_LIMIT). */
const authLimit = () => Number(process.env.AUTH_THROTTLE_LIMIT ?? 10);

export const REFRESH_COOKIE = 'atomcraft_refresh';

const registerSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(200),
  displayName: z.string().trim().min(2).max(60),
});
const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(200),
});

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Public()
  @Throttle({ default: { limit: authLimit, ttl: 60_000 } })
  @Post('register')
  async register(
    @Body({ schema: registerSchema }) body: z.infer<typeof registerSchema>,
    @Res({ passthrough: true }) res: Response,
  ): Promise<Session> {
    return this.respond(res, await this.auth.register(body));
  }

  @Public()
  @Throttle({ default: { limit: authLimit, ttl: 60_000 } })
  @Post('login')
  @HttpCode(200)
  async login(
    @Body({ schema: loginSchema }) body: z.infer<typeof loginSchema>,
    @Res({ passthrough: true }) res: Response,
  ): Promise<Session> {
    return this.respond(res, await this.auth.login(body));
  }

  /** Silent sign-in: trades the httpOnly refresh cookie for a new access token. */
  @Public()
  @Post('refresh')
  @HttpCode(200)
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<Session> {
    try {
      return this.respond(res, await this.auth.refresh(this.cookie(req)));
    } catch (error) {
      // After a race the winning request has set a fresh cookie; clearing it here would sign the user out.
      if (
        (error as { getResponse?: () => { code?: string } }).getResponse?.()
          .code !== 'SESSION_RACE'
      ) {
        res.clearCookie(REFRESH_COOKIE, this.cookieOptions());
      }
      throw error;
    }
  }

  @Public()
  @Post('logout')
  @HttpCode(204)
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.auth.logout(this.cookie(req));
    res.clearCookie(REFRESH_COOKIE, this.cookieOptions());
  }

  /** Documented stub: Google sign-in needs an OAuth client that this project does not configure. */
  @Public()
  @Get('google')
  google(): never {
    throw new NotImplementedException({
      code: 'GOOGLE_NOT_CONFIGURED',
      message: 'Google sign-in is not configured. See docs/AUTH.md.',
    });
  }

  private cookie(req: Request): string | undefined {
    return (req.cookies as Record<string, string> | undefined)?.[
      REFRESH_COOKIE
    ];
  }

  private cookieOptions() {
    return {
      httpOnly: true,
      sameSite: 'lax' as const,
      secure: this.config.NODE_ENV === 'production',
      path: '/auth',
    };
  }

  private respond(res: Response, issued: IssuedSession): Session {
    res.cookie(REFRESH_COOKIE, issued.refreshToken, {
      ...this.cookieOptions(),
      maxAge: this.config.REFRESH_TOKEN_TTL_DAYS * 86_400_000,
    });
    const { refreshToken: _refreshToken, ...session } = issued;
    return session;
  }
}
