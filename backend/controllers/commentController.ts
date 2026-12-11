import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import {
  createComment,
  deleteCommentById,
  findCommentById,
  listCommentsByPostId,
  updateComment,
} from '../models/commentModel.ts';
import { findPostById } from '../models/postModel.ts';

export async function getCommentsByPost(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const postId = Number(req.params.postId);
    if (!Number.isInteger(postId) || postId <= 0) {
      res.status(400).json({ error: 'Invalid post identifier.' });
      return;
    }

    const post = await findPostById(postId);
    if (!post) {
      res.status(404).json({ error: 'Blog post not found.' });
      return;
    }
    if (
      post.status === 'draft' &&
      (!req.user || (req.user.id !== post.user_id && req.user.role !== 'admin'))
    ) {
      res.status(404).json({ error: 'Blog post not found.' });
      return;
    }

    const comments = await listCommentsByPostId(postId);
    res.json({ comments, total: comments.length });
  } catch (err) {
    console.error('List comments error:', err);
    res.status(500).json({ error: 'Failed to load comments.' });
  }
}

export async function createCommentHandler(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Please sign in to post a comment.' });
      return;
    }

    const { post_id, comment_text } = req.body || {};
    const postId = Number(post_id);
    if (!Number.isInteger(postId) || postId <= 0) {
      res.status(400).json({ error: 'Invalid post identifier.' });
      return;
    }
    if (typeof comment_text !== 'string' || !comment_text.trim()) {
      res.status(400).json({ error: 'Comment text cannot be empty.' });
      return;
    }
    if (comment_text.trim().length > 2000) {
      res.status(400).json({ error: 'Comment cannot exceed 2,000 characters.' });
      return;
    }

    const post = await findPostById(postId);
    if (!post || post.status !== 'published') {
      res.status(404).json({ error: 'Published blog post not found.' });
      return;
    }

    const comment = await createComment(postId, req.user.id, comment_text);
    res.status(201).json({ message: 'Comment added successfully.', comment });
  } catch (err) {
    console.error('Create comment error:', err);
    res.status(500).json({ error: 'Unable to save comment.' });
  }
}

export async function updateCommentHandler(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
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
    if (existing.user_id !== req.user.id) {
      res.status(403).json({ error: 'You can only edit your own comments.' });
      return;
    }

    const { comment_text } = req.body || {};
    if (typeof comment_text !== 'string' || !comment_text.trim()) {
      res.status(400).json({ error: 'Comment text cannot be empty.' });
      return;
    }
    if (comment_text.trim().length > 2000) {
      res.status(400).json({ error: 'Comment cannot exceed 2,000 characters.' });
      return;
    }

    const updated = await updateComment(id, comment_text);
    res.json({ message: 'Comment updated successfully.', comment: updated });
  } catch (err) {
    console.error('Update comment error:', err);
    res.status(500).json({ error: 'Unable to update comment.' });
  }
}

export async function deleteCommentHandler(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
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
    if (existing.user_id !== req.user.id && req.user.role !== 'admin') {
      res.status(403).json({ error: 'You can only delete your own comments.' });
      return;
    }

    await deleteCommentById(id);
    res.json({ message: 'Comment deleted successfully.' });
  } catch (err) {
    console.error('Delete comment error:', err);
    res.status(500).json({ error: 'Unable to delete comment.' });
  }
}
