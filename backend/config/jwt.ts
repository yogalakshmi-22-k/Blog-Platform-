import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function getJwtSecret(): string {
  const configured = (process.env.JWT_SECRET || '').trim();
  return configured || EPHEMERAL_FALLBACK_SECRET;
}

export interface JwtPayload {
  userId: number;
  email: string;
  role: 'admin' | 'user';
}

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '7d' });
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, getJwtSecret()) as JwtPayload;
}
