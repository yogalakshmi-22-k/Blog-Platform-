import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Edit2, Eye, Plus, Shield, Trash2 } from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { adminApi, categoriesApi } from '../services/api.ts';
import type { AdminStats, AdminUserRow, Category, CommentItem, Post } from '../types/index.ts';
import { formatDate } from '../utils/formatters.ts';

type AdminTab = 'posts' | 'comments' | 'users' | 'categories';

export function AdminDashboardPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<AdminTab>('posts');
  const [stats, setStats] = useState<AdminStats>({
    totalUsers: 0,
    totalPosts: 0,
    publishedPosts: 0,
    totalComments: 0,
    totalCategories: 0,
  });
  const [dbMode, setDbMode] = useState('');
  const [posts, setPosts] = useState<Post[]>([]);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Category modal/form state
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [savingCat, setSavingCat] = useState(false);

  // Delete confirmation state
  const [confirmState, setConfirmState] = useState<{
    type: 'post' | 'comment' | 'user' | 'category';
    id: number;
    label: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, postRes, commentRes, userRes, catRes] = await Promise.all([
        adminApi.getDashboard(),
        adminApi.getPosts(),
        adminApi.getComments(),
        adminApi.getUsers(),
        categoriesApi.list(),
      ]);
      setStats(dashRes.stats);
      setDbMode(dashRes.dbMode);
      setPosts(postRes.posts);
      setComments(commentRes.comments);
      setUsers(userRes.users);
      setCategories(catRes.categories);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleRoleChange(targetUser: AdminUserRow, nextRole: 'admin' | 'user') {
    try {
      const res = await adminApi.updateUserRole(targetUser.id, nextRole);
      showToast(res.message);
      await loadAll();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  }

  async function handleCategorySubmit(e: FormEvent) {
    e.preventDefault();
    if (newCatName.trim().length < 2) {
      showToast('Category name must be at least 2 characters.', 'error');
      return;
    }
    setSavingCat(true);
    try {
      if (editingCat) {
        await categoriesApi.update(editingCat.id, {
          category_name: newCatName.trim(),
          description: newCatDesc.trim(),
        });
        showToast('Category updated.');
      } else {
        await categoriesApi.create({
          category_name: newCatName.trim(),
          description: newCatDesc.trim(),
        });
        showToast('Category created.');
      }
      setNewCatName('');
      setNewCatDesc('');
      setEditingCat(null);
      await loadAll();
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSavingCat(false);
    }
  }

  async function handleConfirmDelete() {
    if (!confirmState) return;
    setDeleting(true);
    try {
      if (confirmState.type === 'post') await adminApi.deletePost(confirmState.id);
      else if (confirmState.type === 'comment') await adminApi.deleteComment(confirmState.id);
      else if (confirmState.type === 'user') await adminApi.deleteUser(confirmState.id);
      else if (confirmState.type === 'category') await categoriesApi.delete(confirmState.id);
      showToast('Item removed.');
      setConfirmState(null);
      await loadAll();
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-8 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#4F46E5]">
            <Shield className="h-3.5 w-3.5" />
            Protected Moderation Console
          </div>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-[#0F172A] sm:text-4xl">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor platform activity, moderate posts and comments, and manage users and categories.
          </p>
        </div>
        {dbMode && (
          <span className="font-mono text-xs font-medium text-slate-500">
            Database Engine: {dbMode.toUpperCase()}
          </span>
        )}
      </div>

      {/* Overview KPI Strip */}
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Registered Users</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#0F172A]">
            {stats.totalUsers}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Blog Posts</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#0F172A]">
            {stats.totalPosts}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Published Posts</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#0F172A]">
            {stats.publishedPosts}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Comments</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#0F172A]">
            {stats.totalComments}
          </p>
        </div>
        <div className="col-span-2 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-1">
          <p className="text-xs font-medium text-slate-500">Categories</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#0F172A]">
            {stats.totalCategories}
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-slate-200 pb-4">
        {(
          [
            { key: 'posts', label: `Posts (${posts.length})` },
            { key: 'comments', label: `Comments (${comments.length})` },
            { key: 'users', label: `Users (${users.length})` },
            { key: 'categories', label: `Categories (${categories.length})` },
          ] as const
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`rounded-lg px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              tab === item.key
                ? 'bg-[#0F172A] text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="mt-6 h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : (
        <div className="mt-6">
          {/* Posts Moderation */}
          {tab === 'posts' && (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-[#FAFBFD] text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-5 py-3.5">Title</th>
                    <th className="px-4 py-3.5">Author</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Comments</th>
                    <th className="px-4 py-3.5">Date</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {posts.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="max-w-xs truncate px-5 py-3.5 font-medium text-[#0F172A]">
                        {p.title}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">{p.author_name}</td>
                      <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">{p.category_name}</td>
                      <td className="px-4 py-3.5 capitalize text-slate-600">{p.status}</td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-600">
                        {p.comment_count}
                      </td>
                      <td className="px-4 py-3.5 text-slate-500 whitespace-nowrap">
                        {formatDate(p.created_at)}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            to={`/post/${p.id}`}
                            className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                          >
                            <Eye className="h-3.5 w-3.5" /> View
                          </Link>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({ type: 'post', id: p.id, label: p.title })
                            }
                            className="inline-flex items-center gap-1 rounded border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Comments Moderation */}
          {tab === 'comments' && (
            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              {comments.length === 0 ? (
                <p className="p-10 text-center text-sm text-slate-500">No comments to moderate.</p>
              ) : (
                comments.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-start"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <strong className="text-[#0F172A]">{c.author_name}</strong>
                        <span aria-hidden="true">·</span>
                        <span>on &ldquo;{c.post_title}&rdquo;</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDate(c.created_at)}</span>
                      </div>
                      <p className="mt-2 text-sm text-slate-700">{c.comment_text}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        to={`/post/${c.post_id}`}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                      >
                        Open Thread
                      </Link>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({
                            type: 'comment',
                            id: c.id,
                            label: `comment by ${c.author_name}`,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Users Management */}
          {tab === 'users' && (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-[#FAFBFD] text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-5 py-3.5">Name</th>
                    <th className="px-4 py-3.5">Email</th>
                    <th className="px-4 py-3.5">Role</th>
                    <th className="px-4 py-3.5 text-right">Posts</th>
                    <th className="px-4 py-3.5 text-right">Comments</th>
                    <th className="px-4 py-3.5">Joined</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => {
                    const isSelf = currentUser?.id === u.id;
                    return (
                      <tr key={u.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5 font-medium text-[#0F172A] whitespace-nowrap">
                          {u.name} {isSelf && <span className="text-xs text-[#4F46E5]">(You)</span>}
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">{u.email}</td>
                        <td className="px-4 py-3.5">
                          <select
                            aria-label={`Role for ${u.name}`}
                            disabled={isSelf}
                            value={u.role}
                            onChange={(e) =>
                              handleRoleChange(u, e.target.value === 'admin' ? 'admin' : 'user')
                            }
                            className="rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 disabled:opacity-50"
                          >
                            <option value="user">user</option>
                            <option value="admin">admin</option>
                          </select>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-600">
                          {u.post_count}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-600">
                          {u.comment_count}
                        </td>
                        <td className="px-4 py-3.5 text-slate-500 whitespace-nowrap">
                          {formatDate(u.created_at)}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() =>
                              setConfirmState({ type: 'user', id: u.id, label: u.name })
                            }
                            className="inline-flex items-center gap-1 rounded border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-40"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Remove
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Categories CRUD */}
          {tab === 'categories' && (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <form
                onSubmit={handleCategorySubmit}
                className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 lg:col-span-5 h-fit"
              >
                <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
                  {editingCat ? `Edit "${editingCat.category_name}"` : 'Add Category'}
                </h2>
                <div>
                  <label htmlFor="cat-name" className="block text-xs font-medium text-slate-700">
                    Category Name
                  </label>
                  <input
                    id="cat-name"
                    type="text"
                    required
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="e.g., Systems Design"
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 py-2 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="cat-desc" className="block text-xs font-medium text-slate-700">
                    Description
                  </label>
                  <textarea
                    id="cat-desc"
                    rows={3}
                    value={newCatDesc}
                    onChange={(e) => setNewCatDesc(e.target.value)}
                    placeholder="Short editorial summary of this topic..."
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 py-2 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={savingCat}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-2 text-sm font-medium text-white hover:bg-[#4338CA] disabled:opacity-60"
                  >
                    <Plus className="h-4 w-4" />
                    {savingCat ? 'Saving...' : editingCat ? 'Update Category' : 'Create Category'}
                  </button>
                  {editingCat && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCat(null);
                        setNewCatName('');
                        setNewCatDesc('');
                      }}
                      className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white lg:col-span-7">
                {categories.map((cat) => (
                  <div key={cat.id} className="flex items-start justify-between gap-4 p-5">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-serif text-lg font-semibold text-[#0F172A]">
                          {cat.category_name}
                        </h3>
                        <span className="text-xs font-mono tabular-nums text-slate-400">
                          · {cat.post_count} posts
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {cat.description}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCat(cat);
                          setNewCatName(cat.category_name);
                          setNewCatDesc(cat.description || '');
                        }}
                        aria-label={`Edit ${cat.category_name}`}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({
                            type: 'category',
                            id: cat.id,
                            label: cat.category_name,
                          })
                        }
                        aria-label={`Delete ${cat.category_name}`}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <ConfirmModal
        open={confirmState !== null}
        title="Confirm Removal"
        message={`Are you sure you want to delete "${confirmState?.label || ''}"? This action cannot be undone.`}
        confirmLabel="Remove"
        isBusy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
