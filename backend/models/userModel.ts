import { execute, query } from '../config/db.ts';

export interface UserRow {
  id: number;
  name: string;
  email: string;
  password: string;
  role: 'admin' | 'user';
  bio: string;
  created_at: string;
}

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'user';
  bio: string;
  created_at: string;
}

export interface UserWithStats extends PublicUser {
  post_count: number;
  comment_count: number;
}

export async function findUserByEmail(email: string): Promise<UserRow | null> {
  const rows = await query<UserRow>(
    'SELECT id, name, email, password, role, bio, created_at FROM users WHERE email = ? LIMIT 1',
    [email.toLowerCase().trim()]
  );
  return rows[0] || null;
}

export async function findUserById(id: number): Promise<PublicUser | null> {
  const rows = await query<PublicUser>(
    'SELECT id, name, email, role, bio, created_at FROM users WHERE id = ? LIMIT 1',
    [id]
  );
  return rows[0] || null;
}

export async function createUser(
  name: string,
  email: string,
  hashedPassword: string,
  role: 'admin' | 'user' = 'user',
  bio = ''
): Promise<PublicUser> {
  const result = await execute(
    'INSERT INTO users (name, email, password, role, bio) VALUES (?, ?, ?, ?, ?)',
    [name.trim(), email.toLowerCase().trim(), hashedPassword, role, bio.trim()]
  );
  const created = await findUserById(result.insertId);
  if (!created) throw new Error('Failed to retrieve created user');
  return created;
}

export async function updateUserProfile(
  userId: number,
  name: string,
  bio: string
): Promise<PublicUser | null> {
  await execute('UPDATE users SET name = ?, bio = ? WHERE id = ?', [
    name.trim(),
    bio.trim(),
    userId,
  ]);
  return findUserById(userId);
}

export async function countAdmins(): Promise<number> {
  const rows = await query<{ cnt: number }>(
    "SELECT COUNT(*) AS cnt FROM users WHERE role = 'admin'"
  );
  return Number(rows[0]?.cnt || 0);
}

export async function promoteOrCreateAdmin(
  name: string,
  email: string,
  hashedPassword: string
): Promise<PublicUser> {
  const existing = await findUserByEmail(email);
  if (existing) {
    await execute(
      "UPDATE users SET name = ?, password = ?, role = 'admin' WHERE id = ?",
      [name.trim(), hashedPassword, existing.id]
    );
    const updated = await findUserById(existing.id);
    if (!updated) throw new Error('Failed to load admin profile');
    return updated;
  }
  return createUser(name, email, hashedPassword, 'admin', 'Platform Administrator & Editor');
}

export async function listAllUsers(): Promise<UserWithStats[]> {
  return query<UserWithStats>(`
    SELECT
      u.id,
      u.name,
      u.email,
      u.role,
      u.bio,
      u.created_at,
      (SELECT COUNT(*) FROM posts p WHERE p.user_id = u.id) AS post_count,
      (SELECT COUNT(*) FROM comments c WHERE c.user_id = u.id) AS comment_count
    FROM users u
    ORDER BY u.created_at DESC, u.id DESC
  `);
}

export async function updateUserRole(id: number, role: 'admin' | 'user'): Promise<boolean> {
  const res = await execute('UPDATE users SET role = ? WHERE id = ?', [role, id]);
  return res.affectedRows > 0;
}

export async function deleteUserById(id: number): Promise<boolean> {
  const res = await execute('DELETE FROM users WHERE id = ?', [id]);
  return res.affectedRows > 0;
}
