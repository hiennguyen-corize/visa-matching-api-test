import * as winston from 'winston';
import 'winston-daily-rotate-file';

const customFormat = winston.format.printf(({ level, message, timestamp }) => {
  return `[${timestamp}] ${level.toUpperCase()} - ${message}`;
});

const logErrorTransports = [
  new winston.transports.DailyRotateFile({
    filename: 'src/logs/error-%DATE%.log',
    datePattern: 'YYYY-MM-DD',
    zippedArchive: true,
    maxSize: '2m',
    maxFiles: '3d',
    level: 'error',
    format: winston.format.combine(
      winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
      customFormat,
    ),
  }),
];

const logInfoTransports = [
  new winston.transports.DailyRotateFile({
    filename: 'src/logs/info-%DATE%.log',
    datePattern: 'YYYY-MM-DD',
    zippedArchive: true,
    maxSize: '2m',
    maxFiles: '3d',
    level: 'info',
    format: winston.format.combine(
      winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
      customFormat,
    ),
  }),
];

export const logger = winston.createLogger({
  level: 'error',
  transports: [
    ...logInfoTransports,
    ...logErrorTransports,
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple(),
      ),
    }),
  ],
});
