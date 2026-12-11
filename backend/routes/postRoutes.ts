import { Router } from 'express';
import {
  createPostHandler,
  deletePostHandler,
  getPostById,
  getPosts,
  updatePostHandler,
} from '../controllers/postController.ts';
import { authenticateToken, optionalAuth } from '../middleware/authMiddleware.ts';

const router = Router();

router.get('/', optionalAuth, getPosts);
router.get('/:id', optionalAuth, getPostById);
router.post('/', authenticateToken, createPostHandler);
router.put('/:id', authenticateToken, updatePostHandler);
router.delete('/:id', authenticateToken, deletePostHandler);

export default router;
