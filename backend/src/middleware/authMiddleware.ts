import type { Request, Response, NextFunction } from 'express';

// Extend Express Request type to attach user ID
export interface AuthRequest extends Request {
  user?: {
    id: string;
  };
}

// Authentication middleware to extract user session or authorization header
export const requireAuth = (req: AuthRequest, res: Response, next: NextFunction) => {
  // Read user ID from authorization header or request session
  const userId = req.headers['x-user-id'] as string || (req as any).session?.user?.id;

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized: Please log in first' });
  }

  // Attach user ID to request object for use in controllers
  req.user = { id: userId };
  next();
};