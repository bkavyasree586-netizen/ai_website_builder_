import type { ErrorRequestHandler, RequestHandler } from 'express';
import mongoose from 'mongoose';

export class ApiError extends Error {
  constructor(
    readonly statusCode: number,
    readonly code: string,
    message: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({
    success: false,
    code: 'NOT_FOUND',
    message: 'The requested resource was not found.',
  });
};

export const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  console.error('API request failed:', error);

  if (error instanceof ApiError) {
    res.status(error.statusCode).json({
      success: false,
      code: error.code,
      message: error.message,
    });
    return;
  }

  if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) {
    res.status(400).json({
      success: false,
      code: 'INVALID_REQUEST',
      message: 'Please check the information you submitted.',
    });
    return;
  }

  if (
    error &&
    typeof error === 'object' &&
    'code' in error &&
    error.code === 11000
  ) {
    res.status(409).json({
      success: false,
      code: 'ALREADY_EXISTS',
      message: 'An account with those details already exists.',
    });
    return;
  }

  res.status(500).json({
    success: false,
    code: 'INTERNAL_ERROR',
    message: 'Something went wrong on our end. Please try again.',
  });
};
