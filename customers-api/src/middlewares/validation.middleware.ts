import { HttpException, InternalServerErrorException } from '@/exceptions/HttpException';
import { logger } from '@/utils/logger';
import { plainToInstance } from 'class-transformer';
import { validateOrReject, ValidationError } from 'class-validator';
import { NextFunction, Request, Response } from 'express';

type ValidationSource = 'body' | 'query' | 'params' | 'headers';

interface ValidationOptions {
  skipMissingProperties?: boolean;
  whitelist?: boolean;
  forbidNonWhitelisted?: boolean;
  source?: ValidationSource;
}

export const ValidationMiddleware = (type: any, options: ValidationOptions = {}) => {
  const { skipMissingProperties = false, whitelist = false, forbidNonWhitelisted = false, source = 'body' } = options;

  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const dataToValidate = req[source];

      const dto = plainToInstance(type, dataToValidate);
      validateOrReject(dto, {
        skipMissingProperties,
        whitelist,
        forbidNonWhitelisted,
      })
        .then(() => {
          if (source === 'body' || source === 'headers') {
            req[source] = dto;
          }
          next();
        })
        .catch((errors: ValidationError[]) => {
          const message = errors.map((error: ValidationError) => Object.values(error.constraints || {})).join(', ');
          next(new HttpException(400, message));
        });
    } catch (error) {
      logger.error('Validation Middleware Error:', error);
      next(new InternalServerErrorException('Internal server error'));
    }
  };
};
