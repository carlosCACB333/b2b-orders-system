import { HttpException } from '@/exceptions/HttpException';
import { logger } from '@/utils/logger';
import { NextFunction, Request, Response } from 'express';

// ...existing code...
export const ErrorMiddleware = (error: Error, req: Request, res: Response, next: NextFunction) => {
  try {
    // Maneja HttpException
    if (error instanceof HttpException) {
      const statusCode: number = error.status;
      const message: string = error.message;

      logger.error(`[${req.method}] ${req.path} >> StatusCode:: ${statusCode}, Message:: ${message}`);
      return res.status(statusCode).json({ statusCode, message });
    }

    // Maneja otros tipos de errores
    const statusCode = 500;
    const message = error.message || 'Something went wrong';

    logger.error(`[${req.method}] ${req.path} >> StatusCode:: ${statusCode}, Message:: ${message}`, {
      stack: error.stack,
    });

    res.status(statusCode).json({
      statusCode,
      message: process.env.NODE_ENV === 'production' ? 'Internal server error' : message,
    });
  } catch (err) {
    next(err);
  }
};
