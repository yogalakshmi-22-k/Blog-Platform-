import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import {
  countPostsInCategory,
  createCategory,
  deleteCategoryById,
  findCategoryById,
  findCategoryByName,
  listCategories,
  updateCategory,
} from '../models/categoryModel.ts';

export async function getCategories(_req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const categories = await listCategories();
    res.json({ categories });
  } catch (err) {
    console.error('Get categories error:', err);
    res.status(500).json({ error: 'Failed to load categories.' });
  }
}

export async function createCategoryHandler(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const { category_name, description = '' } = req.body || {};
    if (typeof category_name !== 'string' || category_name.trim().length < 2 || category_name.trim().length > 100) {
      res.status(400).json({ error: 'Category name must be between 2 and 100 characters.' });
      return;
    }
    const dup = await findCategoryByName(category_name);
    if (dup) {
      res.status(409).json({ error: 'A category with this name already exists.' });
      return;
    }
    const cleanDesc = typeof description === 'string' ? description.trim().slice(0, 500) : '';
    const category = await createCategory(category_name, cleanDesc);
    res.status(201).json({ message: 'Category created successfully.', category });
  } catch (err) {
    console.error('Create category error:', err);
    res.status(500).json({ error: 'Unable to create category.' });
  }
}

export async function updateCategoryHandler(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid category identifier.' });
      return;
    }
    const existing = await findCategoryById(id);
    if (!existing) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    const { category_name, description = '' } = req.body || {};
    if (typeof category_name !== 'string' || category_name.trim().length < 2 || category_name.trim().length > 100) {
      res.status(400).json({ error: 'Category name must be between 2 and 100 characters.' });
      return;
    }
    const dup = await findCategoryByName(category_name);
    if (dup && dup.id !== id) {
      res.status(409).json({ error: 'Another category already uses that name.' });
      return;
    }
    const cleanDesc = typeof description === 'string' ? description.trim().slice(0, 500) : '';
    const updated = await updateCategory(id, category_name, cleanDesc);
    res.json({ message: 'Category updated successfully.', category: updated });
  } catch (err) {
    console.error('Update category error:', err);
    res.status(500).json({ error: 'Unable to update category.' });
  }
}

export async function deleteCategoryHandler(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid category identifier.' });
      return;
    }
    const existing = await findCategoryById(id);
    if (!existing) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    const postCount = await countPostsInCategory(id);
    if (postCount > 0) {
      res.status(409).json({
        error: `Cannot delete "${existing.category_name}" while ${postCount} post(s) belong to it.`,
      });
      return;
    }
    await deleteCategoryById(id);
    res.json({ message: 'Category deleted successfully.' });
  } catch (err) {
    console.error('Delete category error:', err);
    res.status(500).json({ error: 'Unable to delete category.' });
  }
}
