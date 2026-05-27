import { Request, Response, NextFunction } from 'express';
import { HttpError } from '../utils/httpError';
import { isProd } from '../config/env';

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({ error: 'Not found', path: req.originalUrl });
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof HttpError) {
    res.status(err.status).json({
      error: err.message,
      ...(err.details !== undefined ? { details: err.details } : {}),
    });
    return;
  }
  const e = err as Error & { code?: string };
  // Duplicate key (e.g., unique email/username)
  if (e?.code === 'ER_DUP_ENTRY') {
    res.status(409).json({ error: 'Duplicate value', message: e.message });
    return;
  }
  console.error('[error]', err);
  res.status(500).json({
    error: 'Internal server error',
    ...(isProd ? {} : { message: e?.message }),
  });
}
