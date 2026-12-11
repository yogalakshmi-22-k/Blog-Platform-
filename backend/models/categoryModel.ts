import { execute, query } from '../config/db.ts';

export interface CategoryRecord {
  id: number;
  category_name: string;
  description: string;
  post_count: number;
}

export async function listCategories(): Promise<CategoryRecord[]> {
  return query<CategoryRecord>(`
    SELECT
      c.id,
      c.category_name,
      c.description,
      (SELECT COUNT(*) FROM posts p WHERE p.category_id = c.id AND p.status = 'published') AS post_count
    FROM categories c
    ORDER BY c.category_name ASC
  `);
}

export async function findCategoryById(id: number): Promise<CategoryRecord | null> {
  const rows = await query<CategoryRecord>(
    `SELECT
       c.id,
       c.category_name,
       c.description,
       (SELECT COUNT(*) FROM posts p WHERE p.category_id = c.id AND p.status = 'published') AS post_count
     FROM categories c
     WHERE c.id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

export async function findCategoryByName(name: string): Promise<CategoryRecord | null> {
  const rows = await query<CategoryRecord>(
    'SELECT id, category_name, description, 0 AS post_count FROM categories WHERE LOWER(category_name) = LOWER(?) LIMIT 1',
    [name.trim()]
  );
  return rows[0] || null;
}

export async function createCategory(name: string, description: string): Promise<CategoryRecord> {
  const res = await execute(
    'INSERT INTO categories (category_name, description) VALUES (?, ?)',
    [name.trim(), description.trim()]
  );
  const created = await findCategoryById(res.insertId);
  if (!created) throw new Error('Failed to load created category');
  return created;
}

export async function updateCategory(
  id: number,
  name: string,
  description: string
): Promise<CategoryRecord | null> {
  await execute('UPDATE categories SET category_name = ?, description = ? WHERE id = ?', [
    name.trim(),
    description.trim(),
    id,
  ]);
  return findCategoryById(id);
}

export async function countPostsInCategory(categoryId: number): Promise<number> {
  const rows = await query<{ cnt: number }>(
    'SELECT COUNT(*) AS cnt FROM posts WHERE category_id = ?',
    [categoryId]
  );
  return Number(rows[0]?.cnt || 0);
}

export async function deleteCategoryById(id: number): Promise<boolean> {
  const res = await execute('DELETE FROM categories WHERE id = ?', [id]);
  return res.affectedRows > 0;
}
