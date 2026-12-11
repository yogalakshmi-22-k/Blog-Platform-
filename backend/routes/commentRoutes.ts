import { Router } from 'express';
import {
  createCommentHandler,
  deleteCommentHandler,
  getCommentsByPost,
  updateCommentHandler,
} from '../controllers/commentController.ts';
import { authenticateToken, optionalAuth } from '../middleware/authMiddleware.ts';

const router = Router();

router.get('/post/:postId', optionalAuth, getCommentsByPost);
router.post('/', authenticateToken, createCommentHandler);
router.put('/:id', authenticateToken, updateCommentHandler);
router.delete('/:id', authenticateToken, deleteCommentHandler);

export default router;
