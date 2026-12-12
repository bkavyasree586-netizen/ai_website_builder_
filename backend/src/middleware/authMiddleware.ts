import type { Request, Response, NextFunction } from 'express';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import { ApiError } from './errorMiddleware.js';

export interface AuthRequest extends Request {
  user?: {
    id: string;
  };
}

export const requireAuth = (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) {
    return next(new ApiError(401, 'AUTH_REQUIRED', 'Authentication required. Please sign in.'));
  }

  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    console.error('JWT_SECRET must be configured with at least 32 characters');
    return next(
      new ApiError(503, 'AUTH_UNAVAILABLE', 'Sign-in is temporarily unavailable. Please try again.')
    );
  }

  let payload: string | JwtPayload;
  try {
    payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
  } catch {
    return next(new ApiError(401, 'AUTH_EXPIRED', 'Your session has expired. Please sign in again.'));
  }

  if (typeof payload === 'string' || typeof payload.id !== 'string') {
    return next(new ApiError(401, 'AUTH_INVALID', 'Your session is invalid. Please sign in again.'));
  }
  req.user = { id: payload.id };
  return next();
};
