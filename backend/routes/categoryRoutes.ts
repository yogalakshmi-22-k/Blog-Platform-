import { Router } from 'express';
import {
  createCategoryHandler,
  deleteCategoryHandler,
  getCategories,
  updateCategoryHandler,
} from '../controllers/categoryController.ts';
import { authenticateToken, requireAdmin } from '../middleware/authMiddleware.ts';

const router = Router();

router.get('/', getCategories);
router.post('/', authenticateToken, requireAdmin, createCategoryHandler);
router.put('/:id', authenticateToken, requireAdmin, updateCategoryHandler);
router.delete('/:id', authenticateToken, requireAdmin, deleteCategoryHandler);

export default router;
