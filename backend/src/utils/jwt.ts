import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';

export type Role = 'student' | 'instructor' | 'admin';

export interface JwtPayload {
  sub: string;
  role: Role;
  email: string;
}

export function signToken(payload: JwtPayload): string {
  const opts: SignOptions = { expiresIn: env.auth.jwtExpiresIn as SignOptions['expiresIn'] };
  return jwt.sign(payload, env.auth.jwtSecret, opts);
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, env.auth.jwtSecret) as JwtPayload;
}
