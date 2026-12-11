import type { Response } from 'express';
import bcrypt from 'bcryptjs';
import { signToken } from '../config/jwt.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import {
  createUser,
  findUserByEmail,
  promoteOrCreateAdmin,
  updateUserProfile,
} from '../models/userModel.ts';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function register(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const { name, email, password, confirmPassword } = req.body || {};

    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 120) {
      res.status(400).json({ error: 'Full name must be between 2 and 120 characters.' });
      return;
    }
    if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters long.' });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match.' });
      return;
    }

    const existing = await findUserByEmail(email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email address already exists.' });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await createUser(name, email, hashedPassword, 'user');
    const token = signToken({ userId: user.id, email: user.email, role: user.role });

    res.status(201).json({
      message: 'Account registered successfully.',
      token,
      user,
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Unable to complete registration right now.' });
  }
}

export async function login(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const { email, password } = req.body || {};

    if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (typeof password !== 'string' || !password) {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }

    const normalizedEmail = email.toLowerCase().trim();
    const envAdminEmail = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
    const envAdminPass = process.env.ADMIN_PASSWORD || '';

    // Server-side configured admin credentials take precedence when defined in environment
    if (envAdminEmail && envAdminPass && normalizedEmail === envAdminEmail && password === envAdminPass) {
      const hashed = await bcrypt.hash(password, 10);
      const adminUser = await promoteOrCreateAdmin('YK Admin', normalizedEmail, hashed);
      const token = signToken({
        userId: adminUser.id,
        email: adminUser.email,
        role: adminUser.role,
      });
      res.json({ message: 'Signed in successfully.', token, user: adminUser });
      return;
    }

    const userRow = await findUserByEmail(normalizedEmail);
    if (!userRow || !userRow.password) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const matches = await bcrypt.compare(password, userRow.password);
    if (!matches) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const publicUser = {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      role: userRow.role,
      bio: userRow.bio,
      created_at: userRow.created_at,
    };

    const token = signToken({
      userId: publicUser.id,
      email: publicUser.email,
      role: publicUser.role,
    });

    res.json({
      message: 'Signed in successfully.',
      token,
      user: publicUser,
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Unable to sign in right now.' });
  }
}

export async function getProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  res.json({ user: req.user });
}

export async function updateProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const { name, bio } = req.body || {};
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 120) {
      res.status(400).json({ error: 'Name must be between 2 and 120 characters.' });
      return;
    }
    const cleanBio = typeof bio === 'string' ? bio.trim().slice(0, 500) : '';
    const updated = await updateUserProfile(req.user.id, name, cleanBio);
    res.json({ message: 'Profile updated successfully.', user: updated });
  } catch (err) {
    console.error('Profile update error:', err);
    res.status(500).json({ error: 'Unable to update profile.' });
  }
}
