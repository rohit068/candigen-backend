import { Injectable, LoggerService as INestLoggerService } from '@nestjs/common';

@Injectable()
export class AppLoggerService implements INestLoggerService {
  private context?: string;

  setContext(context: string) {
    this.context = context;
  }

  log(message: string, ...optionalParams: unknown[]) {
    this.print('log', message, optionalParams);
  }

  error(message: string, ...optionalParams: unknown[]) {
    this.print('error', message, optionalParams);
  }

  warn(message: string, ...optionalParams: unknown[]) {
    this.print('warn', message, optionalParams);
  }

  debug?(message: string, ...optionalParams: unknown[]) {
    this.print('debug', message, optionalParams);
  }

  verbose?(message: string, ...optionalParams: unknown[]) {
    this.print('verbose', message, optionalParams);
  }

  private print(level: string, message: string, optionalParams: unknown[]) {
    const timestamp = new Date().toISOString();
    const prefix = this.context ? `[${this.context}]` : '';
    const line = `${timestamp} ${level.toUpperCase()} ${prefix} ${message}`;
    switch (level) {
      case 'error':
        console.error(line, ...optionalParams);
        break;
      case 'warn':
        console.warn(line, ...optionalParams);
        break;
      case 'debug':
      case 'verbose':
        if (process.env.NODE_ENV === 'development') {
          console.debug(line, ...optionalParams);
        }
        break;
      default:
        console.log(line, ...optionalParams);
    }
  }
}
