import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import { findCategoryById } from '../models/categoryModel.ts';
import {
  createPost,
  deletePostById,
  findPostById,
  listPosts,
  updatePost,
} from '../models/postModel.ts';

function isSafeImagePath(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/src/assets/images/') || trimmed.startsWith('/uploads/')) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export async function getPosts(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const categoryParam = typeof req.query.category === 'string' ? Number(req.query.category) : undefined;
    const sortParam = req.query.sort === 'oldest' ? 'oldest' : 'newest';
    const page = typeof req.query.page === 'string' ? Number(req.query.page) : 1;
    const limit = typeof req.query.limit === 'string' ? Number(req.query.limit) : 9;
    const featuredOnly = req.query.featured === '1' || req.query.featured === 'true';
    const mine = req.query.mine === '1' || req.query.mine === 'true';

    if (mine && !req.user) {
      res.status(401).json({ error: 'Sign in required to view your personal posts.' });
      return;
    }

    const data = await listPosts({
      search,
      categoryId: categoryParam && Number.isInteger(categoryParam) && categoryParam > 0 ? categoryParam : undefined,
      sort: sortParam,
      page: Number.isFinite(page) ? page : 1,
      limit: Number.isFinite(limit) ? limit : 9,
      featuredOnly,
      userIdOnly: mine && req.user ? req.user.id : undefined,
      includeDrafts: mine && !!req.user,
    });

    res.json(data);
  } catch (err) {
    console.error('List posts error:', err);
    res.status(500).json({ error: 'Failed to load blog posts.' });
  }
}

export async function getPostById(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid post identifier.' });
      return;
    }

    const post = await findPostById(id);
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

    res.json({ post });
  } catch (err) {
    console.error('Get post error:', err);
    res.status(500).json({ error: 'Failed to retrieve blog post.' });
  }
}

export async function createPostHandler(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const { title, description, content, image = '', category_id, status = 'published' } = req.body || {};

    if (typeof title !== 'string' || title.trim().length < 4 || title.trim().length > 255) {
      res.status(400).json({ error: 'Title must be between 4 and 255 characters.' });
      return;
    }
    if (typeof description !== 'string' || description.trim().length < 10 || description.trim().length > 600) {
      res.status(400).json({ error: 'Description must be between 10 and 600 characters.' });
      return;
    }
    if (typeof content !== 'string' || content.trim().length < 20) {
      res.status(400).json({ error: 'Article content must be at least 20 characters.' });
      return;
    }
    const categoryIdNum = Number(category_id);
    if (!Number.isInteger(categoryIdNum) || categoryIdNum <= 0) {
      res.status(400).json({ error: 'Please select a valid category.' });
      return;
    }
    const category = await findCategoryById(categoryIdNum);
    if (!category) {
      res.status(400).json({ error: 'Selected category does not exist.' });
      return;
    }
    if (typeof image !== 'string' || !isSafeImagePath(image)) {
      res.status(400).json({ error: 'Cover image must be a valid HTTP(S) URL or uploaded image path.' });
      return;
    }
    const safeStatus = status === 'draft' ? 'draft' : 'published';

    const post = await createPost({
      userId: req.user.id,
      title,
      description,
      content,
      image,
      categoryId: categoryIdNum,
      status: safeStatus,
    });

    res.status(201).json({ message: 'Blog post created successfully.', post });
  } catch (err) {
    console.error('Create post error:', err);
    res.status(500).json({ error: 'Unable to publish blog post.' });
  }
}

export async function updatePostHandler(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid post identifier.' });
      return;
    }

    const existing = await findPostById(id);
    if (!existing) {
      res.status(404).json({ error: 'Blog post not found.' });
      return;
    }
    if (existing.user_id !== req.user.id) {
      res.status(403).json({ error: 'You can only edit your own blog posts.' });
      return;
    }

    const { title, description, content, image = '', category_id, status = 'published' } = req.body || {};

    if (typeof title !== 'string' || title.trim().length < 4 || title.trim().length > 255) {
      res.status(400).json({ error: 'Title must be between 4 and 255 characters.' });
      return;
    }
    if (typeof description !== 'string' || description.trim().length < 10 || description.trim().length > 600) {
      res.status(400).json({ error: 'Description must be between 10 and 600 characters.' });
      return;
    }
    if (typeof content !== 'string' || content.trim().length < 20) {
      res.status(400).json({ error: 'Article content must be at least 20 characters.' });
      return;
    }
    const categoryIdNum = Number(category_id);
    if (!Number.isInteger(categoryIdNum) || categoryIdNum <= 0) {
      res.status(400).json({ error: 'Please select a valid category.' });
      return;
    }
    const category = await findCategoryById(categoryIdNum);
    if (!category) {
      res.status(400).json({ error: 'Selected category does not exist.' });
      return;
    }
    if (typeof image !== 'string' || !isSafeImagePath(image)) {
      res.status(400).json({ error: 'Cover image must be a valid HTTP(S) URL or uploaded image path.' });
      return;
    }
    const safeStatus = status === 'draft' ? 'draft' : 'published';

    const updated = await updatePost(id, {
      title,
      description,
      content,
      image,
      categoryId: categoryIdNum,
      status: safeStatus,
    });

    res.json({ message: 'Blog post updated successfully.', post: updated });
  } catch (err) {
    console.error('Update post error:', err);
    res.status(500).json({ error: 'Unable to update blog post.' });
  }
}

export async function deletePostHandler(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid post identifier.' });
      return;
    }

    const existing = await findPostById(id);
    if (!existing) {
      res.status(404).json({ error: 'Blog post not found.' });
      return;
    }
    if (existing.user_id !== req.user.id) {
      res.status(403).json({ error: 'You can only delete your own blog posts.' });
      return;
    }

    await deletePostById(id);
    res.json({ message: 'Blog post deleted successfully.' });
  } catch (err) {
    console.error('Delete post error:', err);
    res.status(500).json({ error: 'Unable to delete blog post.' });
  }
}
