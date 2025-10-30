import { randomUUID } from 'crypto';
import { NextFunction, Request, Response } from 'express';

// Extend Express Request type to include correlationId
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      correlationId?: string;
    }
  }
}

/**
 * Middleware to handle X-Correlation-Id header
 * If the header is present in the request, it will be used
 * Otherwise, a new UUID will be generated
 */
export const CorrelationIdMiddleware = (req: Request, res: Response, next: NextFunction) => {
  // Get correlation ID from header or generate a new one
  const correlationId = (req.headers['x-correlation-id'] as string) || randomUUID();

  // Store it in the request object for logging
  req.correlationId = correlationId;

  // Add it to the response headers
  res.setHeader('X-Correlation-Id', correlationId);

  next();
};
