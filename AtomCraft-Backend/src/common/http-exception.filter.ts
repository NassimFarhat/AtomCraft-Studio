import { Catch, HttpException, Logger } from '@nestjs/common';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';

/**
 * One error shape for the whole API: { statusCode, code, message, details? }.
 * Unexpected errors become a generic 500: their details go to the log, never to the client.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Errors');

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const object =
        typeof body === 'string'
          ? { message: body }
          : (body as Record<string, unknown>);
      const message = Array.isArray(object.message)
        ? object.message.join('; ')
        : (object.message as string | undefined);
      response.status(status).json({
        statusCode: status,
        code: (object.code as string | undefined) ?? defaultCode(status),
        message: message ?? exception.message,
        ...(object.details !== undefined ? { details: object.details } : {}),
      });
      return;
    }
    this.logger.error(
      exception instanceof Error
        ? (exception.stack ?? exception.message)
        : String(exception),
    );
    response
      .status(500)
      .json({
        statusCode: 500,
        code: 'INTERNAL',
        message: 'Something went wrong on our side.',
      });
  }
}

function defaultCode(status: number): string {
  if (status === 400) return 'VALIDATION';
  if (status === 401) return 'UNAUTHENTICATED';
  if (status === 403) return 'FORBIDDEN';
  if (status === 404) return 'NOT_FOUND';
  if (status === 429) return 'RATE_LIMITED';
  return 'ERROR';
}
