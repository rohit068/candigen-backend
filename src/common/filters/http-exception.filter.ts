import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { ApiErrorResponse } from '../interfaces/api-response.interface';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const { statusCode, message, error, retryAfterSeconds } = this.normalizeException(exception);
    const path = request.url;

    this.logger.error(
      `${request.method} ${path} ${statusCode} - ${message}`,
      exception instanceof Error ? exception.stack : undefined,
    );

    if (statusCode === 429 && retryAfterSeconds != null) {
      response.setHeader('Retry-After', String(retryAfterSeconds));
    }

    const body: ApiErrorResponse = {
      success: false,
      statusCode,
      message,
      error: error ?? undefined,
      timestamp: new Date().toISOString(),
      path,
    };

    response.status(statusCode).json(body);
  }

  private normalizeException(exception: unknown): {
    statusCode: number;
    message: string;
    error?: string;
    retryAfterSeconds?: number;
  } {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const res = exception.getResponse();
      const message =
        typeof res === 'object' && res !== null && 'message' in res
          ? (Array.isArray((res as { message: unknown }).message)
              ? (res as { message: string[] }).message.join(', ')
              : (res as { message: string }).message)
          : exception.message;
      const retryAfterSeconds =
        typeof res === 'object' && res !== null && 'retryAfterSeconds' in res
          ? (res as { retryAfterSeconds?: number }).retryAfterSeconds
          : undefined;
      return {
        statusCode: status,
        message,
        error: exception.name,
        retryAfterSeconds,
      };
    }

    if (exception instanceof Error) {
      return {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: exception.message || 'Internal server error',
        error: 'Internal Server Error',
      };
    }

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Internal server error',
      error: 'Internal Server Error',
    };
  }
}
