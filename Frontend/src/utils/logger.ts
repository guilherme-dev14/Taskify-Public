/**
 * Logger utility for the application
 * In development, logs to console
 * In production, console.logs are removed by Vite build process
 *
 * Usage:
 * import { logger } from '@/utils/logger';
 * logger.log('Something happened');
 * logger.error('Error occurred', error);
 */

type LogLevel = 'log' | 'info' | 'warn' | 'error' | 'debug';

const isDevelopment = import.meta.env.DEV;

class Logger {
  private logToConsole(level: LogLevel, ...args: any[]): void {
    if (isDevelopment) {
      console[level](...args);
    }
  }

  log(...args: any[]): void {
    this.logToConsole('log', ...args);
  }

  info(...args: any[]): void {
    this.logToConsole('info', ...args);
  }

  warn(...args: any[]): void {
    this.logToConsole('warn', ...args);
  }

  error(...args: any[]): void {
    // Sempre loga erros, mesmo em produção
    // Em produção, você pode integrar com serviços como Sentry, LogRocket, etc
    if (isDevelopment) {
      console.error(...args);
    } else {
      // TODO: Integrar com serviço de logging em produção (Sentry, LogRocket, etc)
      console.error(...args);
    }
  }

  debug(...args: any[]): void {
    if (isDevelopment) {
      this.logToConsole('debug', ...args);
    }
  }

  /**
   * Grupo de logs colapsável (útil para debugging)
   */
  group(label: string, ...args: any[]): void {
    if (isDevelopment) {
      console.group(label);
      args.forEach(arg => console.log(arg));
      console.groupEnd();
    }
  }

  /**
   * Timer para medir performance
   */
  time(label: string): void {
    if (isDevelopment) {
      console.time(label);
    }
  }

  timeEnd(label: string): void {
    if (isDevelopment) {
      console.timeEnd(label);
    }
  }

  /**
   * Tabela para visualizar dados estruturados
   */
  table(data: any): void {
    if (isDevelopment) {
      console.table(data);
    }
  }
}

export const logger = new Logger();
