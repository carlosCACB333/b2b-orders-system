import { config } from '@/config';
import { ForbiddenException, UnauthorizedException } from '@/exceptions/HttpException';
import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

export function authenticateJWT(req: Request, res: Response, next: NextFunction): void {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('No token provided');
    }

    const token = authHeader.substring(7);
    jwt.verify(token, config.jwt.secret) as any;

    // req.user = {
    //   id: decoded.id,
    //   email: decoded.email,
    //   role: decoded.role,
    // };

    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      next(new UnauthorizedException('Invalid token'));
    } else {
      next(error);
    }
  }
}

export function authenticateService(req: Request, res: Response, next: NextFunction): void {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('No token provided');
    }

    const token = authHeader.substring(7);

    if (token !== config.customerService.token) {
      throw new ForbiddenException('Invalid service token');
    }

    next();
  } catch (error) {
    next(error);
  }
}
