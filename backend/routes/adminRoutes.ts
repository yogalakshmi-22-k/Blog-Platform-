import { Router } from 'express';
import {
  claimAdmin,
  deleteAdminComment,
  deleteAdminPost,
  deleteAdminUser,
  getAdminComments,
  getAdminDashboard,
  getAdminPosts,
  getAdminStatus,
  getAdminUsers,
  updateAdminUserRole,
} from '../controllers/adminController.ts';
import { authenticateToken, requireAdmin } from '../middleware/authMiddleware.ts';

const router = Router();

// Public bootstrap status & one-time claim endpoint
router.get('/status', getAdminStatus);
router.post('/claim', claimAdmin);

// Protected Admin endpoints
router.get('/dashboard', authenticateToken, requireAdmin, getAdminDashboard);
router.get('/users', authenticateToken, requireAdmin, getAdminUsers);
router.patch('/users/:id/role', authenticateToken, requireAdmin, updateAdminUserRole);
router.delete('/users/:id', authenticateToken, requireAdmin, deleteAdminUser);
router.get('/posts', authenticateToken, requireAdmin, getAdminPosts);
router.delete('/posts/:id', authenticateToken, requireAdmin, deleteAdminPost);
router.get('/comments', authenticateToken, requireAdmin, getAdminComments);
router.delete('/comments/:id', authenticateToken, requireAdmin, deleteAdminComment);

export default router;
