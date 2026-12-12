import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const TOKEN_TTL = '7d';
const PASSWORD_MIN_LENGTH = 8;

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must be configured with at least 32 characters');
  }
  return secret;
}

function createToken(userId: string): string {
  return jwt.sign({ id: userId }, getJwtSecret(), { expiresIn: TOKEN_TTL });
}

function toPublicUser(user: {
  _id: unknown;
  name: string;
  email: string;
  credits: number;
  totalCreations: number;
}) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    credits: user.credits,
    totalCreations: user.totalCreations,
  };
}

export async function register(req: Request, res: Response) {
  try {
    getJwtSecret();
  } catch (error) {
    console.error('Authentication configuration error:', error);
    return res.status(503).json({
      success: false,
      code: 'AUTH_UNAVAILABLE',
      message: 'Sign-in is temporarily unavailable. Please try again later.',
    });
  }

  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: 'Enter a valid name and email address.' });
  }
  if (password.length < PASSWORD_MIN_LENGTH) {
    return res.status(400).json({ message: 'Password must be at least 8 characters long.' });
  }
  if (Buffer.byteLength(password, 'utf8') > 72) {
    return res.status(400).json({ message: 'Password must be 72 bytes or fewer.' });
  }

  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, password: passwordHash });
    const token = createToken(String(user._id));

    return res.status(201).json({ token, user: toPublicUser(user) });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 11000) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }
    console.error('Registration failed:', error);
    return res.status(500).json({ message: 'Unable to create your account right now.' });
  }
}

export async function login(req: Request, res: Response) {
  try {
    getJwtSecret();
  } catch (error) {
    console.error('Authentication configuration error:', error);
    return res.status(503).json({
      success: false,
      code: 'AUTH_UNAVAILABLE',
      message: 'Sign-in is temporarily unavailable. Please try again later.',
    });
  }

  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  try {
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = createToken(String(user._id));
    return res.json({ token, user: toPublicUser(user) });
  } catch (error) {
    console.error('Login failed:', error);
    return res.status(500).json({
      success: false,
      code: 'LOGIN_FAILED',
      message: 'Unable to sign in right now. Please try again.',
    });
  }
}
