import { execute, query } from '../config/db.ts';

export interface PostRecord {
  id: number;
  user_id: number;
  title: string;
  description: string;
  content: string;
  image: string;
  category_id: number;
  status: 'published' | 'draft';
  is_featured: number;
  created_at: string;
  updated_at: string;
  author_name: string;
  author_bio: string;
  category_name: string;
  comment_count: number;
}

export interface ListPostsOptions {
  search?: string;
  categoryId?: number;
  sort?: 'newest' | 'oldest';
  page?: number;
  limit?: number;
  featuredOnly?: boolean;
  userIdOnly?: number;
  includeDrafts?: boolean;
}

export async function listPosts(options: ListPostsOptions = {}) {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (!options.includeDrafts) {
    conditions.push("p.status = 'published'");
  }
  if (options.userIdOnly) {
    conditions.push('p.user_id = ?');
    params.push(options.userIdOnly);
  }
  if (options.categoryId) {
    conditions.push('p.category_id = ?');
    params.push(options.categoryId);
  }
  if (options.featuredOnly) {
    conditions.push('p.is_featured = 1');
  }
  if (options.search && options.search.trim()) {
    const q = `%${options.search.trim()}%`;
    conditions.push('(p.title LIKE ? OR p.description LIKE ? OR p.content LIKE ? OR u.name LIKE ?)');
    params.push(q, q, q, q);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const orderDir = options.sort === 'oldest' ? 'ASC' : 'DESC';

  const countRows = await query<{ cnt: number }>(
    `SELECT COUNT(*) AS cnt
     FROM posts p
     JOIN users u ON u.id = p.user_id
     ${whereClause}`,
    params
  );
  const total = Number(countRows[0]?.cnt || 0);

  const page = Math.max(1, Number(options.page || 1));
  const limit = Math.min(50, Math.max(1, Number(options.limit || 9)));
  const offset = (page - 1) * limit;

  const rows = await query<PostRecord>(
    `SELECT
       p.id,
       p.user_id,
       p.title,
       p.description,
       p.content,
       p.image,
       p.category_id,
       p.status,
       p.is_featured,
       p.created_at,
       p.updated_at,
       u.name AS author_name,
       u.bio AS author_bio,
       c.category_name AS category_name,
       (SELECT COUNT(*) FROM comments cm WHERE cm.post_id = p.id) AS comment_count
     FROM posts p
     JOIN users u ON u.id = p.user_id
     JOIN categories c ON c.id = p.category_id
     ${whereClause}
     ORDER BY p.created_at ${orderDir}, p.id ${orderDir}
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return {
    posts: rows,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function findPostById(id: number): Promise<PostRecord | null> {
  const rows = await query<PostRecord>(
    `SELECT
       p.id,
       p.user_id,
       p.title,
       p.description,
       p.content,
       p.image,
       p.category_id,
       p.status,
       p.is_featured,
       p.created_at,
       p.updated_at,
       u.name AS author_name,
       u.bio AS author_bio,
       c.category_name AS category_name,
       (SELECT COUNT(*) FROM comments cm WHERE cm.post_id = p.id) AS comment_count
     FROM posts p
     JOIN users u ON u.id = p.user_id
     JOIN categories c ON c.id = p.category_id
     WHERE p.id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

export async function createPost(data: {
  userId: number;
  title: string;
  description: string;
  content: string;
  image: string;
  categoryId: number;
  status: 'published' | 'draft';
}): Promise<PostRecord> {
  const result = await execute(
    `INSERT INTO posts (user_id, title, description, content, image, category_id, status)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      data.userId,
      data.title.trim(),
      data.description.trim(),
      data.content.trim(),
      data.image.trim(),
      data.categoryId,
      data.status,
    ]
  );
  const created = await findPostById(result.insertId);
  if (!created) throw new Error('Failed to load created post');
  return created;
}

export async function updatePost(
  id: number,
  data: {
    title: string;
    description: string;
    content: string;
    image: string;
    categoryId: number;
    status: 'published' | 'draft';
  }
): Promise<PostRecord | null> {
  await execute(
    `UPDATE posts
     SET title = ?, description = ?, content = ?, image = ?, category_id = ?, status = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [
      data.title.trim(),
      data.description.trim(),
      data.content.trim(),
      data.image.trim(),
      data.categoryId,
      data.status,
      id,
    ]
  );
  return findPostById(id);
}

export async function deletePostById(id: number): Promise<boolean> {
  const res = await execute('DELETE FROM posts WHERE id = ?', [id]);
  return res.affectedRows > 0;
}

export async function listAllPostsAdmin(): Promise<PostRecord[]> {
  return query<PostRecord>(
    `SELECT
       p.id,
       p.user_id,
       p.title,
       p.description,
       p.content,
       p.image,
       p.category_id,
       p.status,
       p.is_featured,
       p.created_at,
       p.updated_at,
       u.name AS author_name,
       u.bio AS author_bio,
       c.category_name AS category_name,
       (SELECT COUNT(*) FROM comments cm WHERE cm.post_id = p.id) AS comment_count
     FROM posts p
     JOIN users u ON u.id = p.user_id
     JOIN categories c ON c.id = p.category_id
     ORDER BY p.created_at DESC, p.id DESC`
  );
}
