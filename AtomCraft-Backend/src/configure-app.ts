import { Logger, StandardSchemaValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import type { NextFunction, Request, Response } from 'express';
import { AllExceptionsFilter } from './common/http-exception.filter.js';
import { loadConfig } from './config/app-config.js';

/**
 * Everything `main.ts` sets up, in one place, so the e2e tests run the same app.
 * Create the app with `{ bodyParser: false }`: the JSON limit is set here.
 */
export function configureApp(app: NestExpressApplication): void {
  const config = loadConfig();
  const logger = new Logger('HTTP');

  app.useBodyParser('json', { limit: '256kb' });
  app.use(cookieParser());
  app.use((req: Request, res: Response, next: NextFunction) => {
    const started = Date.now();
    // Method, path and status only: never headers, query strings or bodies (they hold tokens and prompts).
    res.on('finish', () =>
      logger.log(
        `${req.method} ${req.path} ${res.statusCode} ${Date.now() - started}ms`,
      ),
    );
    next();
  });
  app.enableCors({
    origin: config.FRONTEND_ORIGIN,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  });
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.useGlobalFilters(new AllExceptionsFilter());
}
