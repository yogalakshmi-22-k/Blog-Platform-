import type { Response } from 'express';
import bcrypt from 'bcryptjs';
import { getDbMode, query } from '../config/db.ts';
import { signToken } from '../config/jwt.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import { deleteCommentById, findCommentById, listAllCommentsAdmin } from '../models/commentModel.ts';
import { deletePostById, findPostById, listAllPostsAdmin } from '../models/postModel.ts';
import {
  countAdmins,
  deleteUserById,
  findUserById,
  listAllUsers,
  promoteOrCreateAdmin,
  updateUserRole,
} from '../models/userModel.ts';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function getAdminStatus(_req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const adminCount = await countAdmins();
    const envConfigured = Boolean(
      (process.env.ADMIN_EMAIL || '').trim() && (process.env.ADMIN_PASSWORD || '').trim()
    );
    res.json({
      hasAdmin: adminCount > 0,
      envConfigured,
      canClaim: adminCount === 0 && !envConfigured,
    });
  } catch (err) {
    console.error('Admin status error:', err);
    res.status(500).json({ error: 'Unable to check admin status.' });
  }
}

export async function claimAdmin(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const envConfigured = Boolean(
      (process.env.ADMIN_EMAIL || '').trim() && (process.env.ADMIN_PASSWORD || '').trim()
    );
    if (envConfigured) {
      res.status(403).json({
        error: 'Admin credentials are configured in server environment variables. Please sign in normally.',
      });
      return;
    }

    const adminCount = await countAdmins();
    if (adminCount > 0) {
      res.status(409).json({
        error: 'An administrator account already exists. Please sign in with your admin credentials.',
      });
      return;
    }

    const { name, email, password, confirmPassword } = req.body || {};
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 120) {
      res.status(400).json({ error: 'Full name must be between 2 and 120 characters.' });
      return;
    }
    if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 8) {
      res.status(400).json({ error: 'Admin password must be at least 8 characters long.' });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match.' });
      return;
    }

    const hashed = await bcrypt.hash(password, 10);
    const adminUser = await promoteOrCreateAdmin(name, email, hashed);
    const token = signToken({
      userId: adminUser.id,
      email: adminUser.email,
      role: adminUser.role,
    });

    res.status(201).json({
      message: 'Admin account created and claimed successfully.',
      token,
      user: adminUser,
    });
  } catch (err) {
    console.error('Claim admin error:', err);
    res.status(500).json({ error: 'Unable to claim admin account.' });
  }
}

export async function getAdminDashboard(_req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const [userCnt, postCnt, publishedCnt, commentCnt, categoryCnt] = await Promise.all([
      query<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM users'),
      query<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM posts'),
      query<{ cnt: number }>("SELECT COUNT(*) AS cnt FROM posts WHERE status = 'published'"),
      query<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM comments'),
      query<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM categories'),
    ]);

    res.json({
      stats: {
        totalUsers: Number(userCnt[0]?.cnt || 0),
        totalPosts: Number(postCnt[0]?.cnt || 0),
        publishedPosts: Number(publishedCnt[0]?.cnt || 0),
        totalComments: Number(commentCnt[0]?.cnt || 0),
        totalCategories: Number(categoryCnt[0]?.cnt || 0),
      },
      dbMode: getDbMode(),
    });
  } catch (err) {
    console.error('Admin dashboard error:', err);
    res.status(500).json({ error: 'Unable to load admin metrics.' });
  }
}

export async function getAdminUsers(_req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const users = await listAllUsers();
    res.json({ users });
  } catch (err) {
    console.error('Admin list users error:', err);
    res.status(500).json({ error: 'Unable to load users.' });
  }
}

export async function updateAdminUserRole(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid user identifier.' });
      return;
    }
    if (req.user && req.user.id === id) {
      res.status(400).json({ error: 'You cannot change your own active admin role.' });
      return;
    }
    const { role } = req.body || {};
    if (role !== 'admin' && role !== 'user') {
      res.status(400).json({ error: 'Role must be either admin or user.' });
      return;
    }
    const target = await findUserById(id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    await updateUserRole(id, role);
    res.json({ message: `Updated ${target.name} to ${role}.` });
  } catch (err) {
    console.error('Update user role error:', err);
    res.status(500).json({ error: 'Unable to update user role.' });
  }
}

export async function deleteAdminUser(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid user identifier.' });
      return;
    }
    if (req.user && req.user.id === id) {
      res.status(400).json({ error: 'You cannot delete your own active admin account.' });
      return;
    }
    const target = await findUserById(id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    await deleteUserById(id);
    res.json({ message: 'User removed successfully.' });
  } catch (err) {
    console.error('Admin delete user error:', err);
    res.status(500).json({ error: 'Unable to delete user.' });
  }
}

export async function getAdminPosts(_req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const posts = await listAllPostsAdmin();
    res.json({ posts });
  } catch (err) {
    console.error('Admin list posts error:', err);
    res.status(500).json({ error: 'Unable to load posts.' });
  }
}

export async function deleteAdminPost(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid post identifier.' });
      return;
    }
    const existing = await findPostById(id);
    if (!existing) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    await deletePostById(id);
    res.json({ message: 'Post deleted by moderator.' });
  } catch (err) {
    console.error('Admin delete post error:', err);
    res.status(500).json({ error: 'Unable to delete post.' });
  }
}

export async function getAdminComments(_req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const comments = await listAllCommentsAdmin();
    res.json({ comments });
  } catch (err) {
    console.error('Admin list comments error:', err);
    res.status(500).json({ error: 'Unable to load comments.' });
  }
}

export async function deleteAdminComment(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid comment identifier.' });
      return;
    }
    const existing = await findCommentById(id);
    if (!existing) {
      res.status(404).json({ error: 'Comment not found.' });
      return;
    }
    await deleteCommentById(id);
    res.json({ message: 'Comment deleted by moderator.' });
  } catch (err) {
    console.error('Admin delete comment error:', err);
    res.status(500).json({ error: 'Unable to delete comment.' });
  }
}
