import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Edit3, Eye, LogOut, Plus, Trash2 } from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { authApi, postsApi } from '../services/api.ts';
import type { Post } from '../types/index.ts';
import { formatDate, getInitials } from '../utils/formatters.ts';

export function UserDashboardPage() {
  const { user, updateUser, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  const [profileName, setProfileName] = useState(user?.name || '');
  const [profileBio, setProfileBio] = useState(user?.bio || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Post | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadMyPosts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await postsApi.list({ mine: true, limit: 50 });
      setPosts(res.posts);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadMyPosts();
  }, [loadMyPosts]);

  useEffect(() => {
    if (user) {
      setProfileName(user.name);
      setProfileBio(user.bio || '');
    }
  }, [user]);

  async function handleProfileSave(e: FormEvent) {
    e.preventDefault();
    if (profileName.trim().length < 2) {
      showToast('Name must be at least 2 characters.', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      const res = await authApi.updateProfile({
        name: profileName.trim(),
        bio: profileBio.trim(),
      });
      updateUser(res.user);
      showToast('Profile updated.');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await postsApi.delete(deleteTarget.id);
      setDeleteTarget(null);
      showToast('Blog post deleted.');
      await loadMyPosts();
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setDeleting(false);
    }
  }

  const publishedCount = posts.filter((p) => p.status === 'published').length;
  const draftCount = posts.filter((p) => p.status === 'draft').length;
  const totalComments = posts.reduce((acc, p) => acc + Number(p.comment_count || 0), 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-8 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#4F46E5]">
            Writer Workspace
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-[#0F172A] sm:text-4xl">
            Welcome back, {user?.name}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your published articles, drafts, and author profile.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            to="/editor"
            className="inline-flex items-center gap-2 rounded-lg bg-[#4F46E5] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#4338CA] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Create New Blog
          </Link>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Blogs Created</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#0F172A]">
            {posts.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Published Blogs</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#0F172A]">
            {publishedCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Saved Drafts</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#0F172A]">
            {draftCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Comments Received</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#0F172A]">
            {totalComments}
          </p>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Personal Articles List */}
        <section className="lg:col-span-8">
          <h2 className="font-serif text-2xl font-semibold text-[#0F172A]">Your Blog Posts</h2>

          {loading ? (
            <div className="mt-4 space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white" />
              ))}
            </div>
          ) : posts.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
              <h3 className="font-serif text-xl font-semibold text-[#0F172A]">
                You have not written any posts yet
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                Draft your first article and share your perspective with readers on YK Blogs.
              </p>
              <Link
                to="/editor"
                className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1E293B]"
              >
                <Plus className="h-4 w-4" /> Create Your First Post
              </Link>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
              {posts.map((post) => (
                <div
                  key={post.id}
                  className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                      <span className="text-[#4F46E5]">{post.category_name}</span>
                      <span aria-hidden="true">·</span>
                      <span>{post.status === 'published' ? 'Published' : 'Draft'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDate(post.created_at)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{post.comment_count} comments</span>
                    </div>
                    <Link
                      to={`/post/${post.id}`}
                      className="mt-1.5 block truncate font-serif text-lg font-semibold text-[#0F172A] hover:text-[#4F46E5]"
                    >
                      {post.title}
                    </Link>
                    <p className="mt-1 line-clamp-1 text-xs text-slate-500">{post.description}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      to={`/post/${post.id}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    >
                      <Eye className="h-3.5 w-3.5" /> View
                    </Link>
                    <Link
                      to={`/editor/${post.id}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(post)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* User Profile Panel */}
        <aside className="lg:col-span-4">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-3.5">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#0F172A] text-sm font-semibold text-white">
                {getInitials(user?.name || 'YK')}
              </span>
              <div className="min-w-0">
                <h2 className="truncate font-serif text-lg font-semibold text-[#0F172A]">
                  {user?.name}
                </h2>
                <p className="truncate text-xs text-slate-500">{user?.email}</p>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 border-y border-slate-100 py-3 text-xs text-slate-500">
              <span>Role: <strong className="text-[#0F172A] capitalize">{user?.role}</strong></span>
              <span aria-hidden="true">·</span>
              <span>Joined {formatDate(user?.created_at || '')}</span>
            </div>

            <form onSubmit={handleProfileSave} className="mt-5 space-y-4">
              <div>
                <label htmlFor="profile-name" className="block text-xs font-medium text-slate-700">
                  Display Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 py-2 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="profile-bio" className="block text-xs font-medium text-slate-700">
                  Author Bio
                </label>
                <textarea
                  id="profile-bio"
                  rows={3}
                  maxLength={500}
                  value={profileBio}
                  onChange={(e) => setProfileBio(e.target.value)}
                  placeholder="Share a short bio displayed below your articles..."
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 py-2 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="w-full rounded-lg bg-[#0F172A] py-2 text-sm font-medium text-white transition-colors hover:bg-[#1E293B] disabled:opacity-60"
              >
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </form>
          </div>
        </aside>
      </div>

      <ConfirmModal
        open={deleteTarget !== null}
        title="Delete Blog Post"
        message={`Are you sure you want to delete "${deleteTarget?.title || ''}"? This cannot be undone.`}
        confirmLabel="Delete Post"
        isBusy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
