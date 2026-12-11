import { execute, query } from '../config/db.ts';

export interface CommentRecord {
  id: number;
  post_id: number;
  user_id: number;
  comment_text: string;
  created_at: string;
  updated_at: string;
  author_name: string;
  author_role: 'admin' | 'user';
  post_title?: string;
}

export async function listCommentsByPostId(postId: number): Promise<CommentRecord[]> {
  return query<CommentRecord>(
    `SELECT
       cm.id,
       cm.post_id,
       cm.user_id,
       cm.comment_text,
       cm.created_at,
       cm.updated_at,
       u.name AS author_name,
       u.role AS author_role
     FROM comments cm
     JOIN users u ON u.id = cm.user_id
     WHERE cm.post_id = ?
     ORDER BY cm.created_at ASC, cm.id ASC`,
    [postId]
  );
}

export async function findCommentById(id: number): Promise<CommentRecord | null> {
  const rows = await query<CommentRecord>(
    `SELECT
       cm.id,
       cm.post_id,
       cm.user_id,
       cm.comment_text,
       cm.created_at,
       cm.updated_at,
       u.name AS author_name,
       u.role AS author_role
     FROM comments cm
     JOIN users u ON u.id = cm.user_id
     WHERE cm.id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

export async function createComment(
  postId: number,
  userId: number,
  commentText: string
): Promise<CommentRecord> {
  const res = await execute(
    'INSERT INTO comments (post_id, user_id, comment_text) VALUES (?, ?, ?)',
    [postId, userId, commentText.trim()]
  );
  const created = await findCommentById(res.insertId);
  if (!created) throw new Error('Failed to load created comment');
  return created;
}

export async function updateComment(id: number, commentText: string): Promise<CommentRecord | null> {
  await execute(
    'UPDATE comments SET comment_text = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [commentText.trim(), id]
  );
  return findCommentById(id);
}

export async function deleteCommentById(id: number): Promise<boolean> {
  const res = await execute('DELETE FROM comments WHERE id = ?', [id]);
  return res.affectedRows > 0;
}

export async function listAllCommentsAdmin(): Promise<CommentRecord[]> {
  return query<CommentRecord>(
    `SELECT
       cm.id,
       cm.post_id,
       cm.user_id,
       cm.comment_text,
       cm.created_at,
       cm.updated_at,
       u.name AS author_name,
       u.role AS author_role,
       p.title AS post_title
     FROM comments cm
     JOIN users u ON u.id = cm.user_id
     JOIN posts p ON p.id = cm.post_id
     ORDER BY cm.created_at DESC, cm.id DESC`
  );
}
