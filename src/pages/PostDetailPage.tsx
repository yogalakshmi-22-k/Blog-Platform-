import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Edit3, Trash2 } from 'lucide-react';
import { CommentSection } from '../components/CommentSection.tsx';
import { ConfirmModal } from '../components/ConfirmModal.tsx';
import { MarkdownRenderer } from '../components/MarkdownRenderer.tsx';
import { PostCover } from '../components/PostCover.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { commentsApi, postsApi } from '../services/api.ts';
import type { CommentItem, Post } from '../types/index.ts';
import { estimateReadTime, formatDate, getInitials } from '../utils/formatters.ts';

export function PostDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadComments = useCallback(async () => {
    if (!id) return;
    const res = await commentsApi.listByPost(id);
    setComments(res.comments);
  }, [id]);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([postsApi.getById(id), commentsApi.listByPost(id)])
      .then(([postRes, commentRes]) => {
        if (!active) return;
        setPost(postRes.post);
        setComments(commentRes.comments);
      })
      .catch((err) => {
        if (!active) return;
        setError((err as Error).message || 'Blog post not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  async function handleDeletePost() {
    if (!post) return;
    setDeleting(true);
    try {
      await postsApi.delete(post.id);
      showToast('Blog post deleted.');
      navigate('/dashboard');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <div className="h-6 w-32 animate-pulse rounded bg-slate-200" />
        <div className="mt-6 h-12 w-4/5 animate-pulse rounded bg-slate-200" />
        <div className="mt-8 aspect-[16/9] animate-pulse rounded-xl bg-slate-200" />
        <div className="mt-8 space-y-4">
          <div className="h-4 w-full animate-pulse rounded bg-slate-200" />
          <div className="h-4 w-11/12 animate-pulse rounded bg-slate-200" />
          <div className="h-4 w-4/5 animate-pulse rounded bg-slate-200" />
        </div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-serif text-3xl font-semibold text-[#0F172A]">Essay Unavailable</h1>
        <p className="mt-3 text-sm text-slate-600">{error || 'This article may have been removed.'}</p>
        <Link
          to="/explore"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-5 py-2.5 text-sm font-medium text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Explore
        </Link>
      </div>
    );
  }

  const isAuthor = user?.id === post.user_id;

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Link
        to="/explore"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-[#0F172A]"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to all stories
      </Link>

      {/* Editorial Header */}
      <header className="mt-6">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
          <Link to={`/explore?category=${post.category_id}`} className="text-[#4F46E5] hover:underline">
            {post.category_name}
          </Link>
          <span aria-hidden="true">·</span>
          <span>{formatDate(post.created_at)}</span>
          <span aria-hidden="true">·</span>
          <span>{estimateReadTime(post.content)}</span>
          {post.status === 'draft' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-amber-700">Draft Preview</span>
            </>
          )}
        </div>

        <h1 className="mt-4 font-serif text-3xl font-semibold leading-[1.15] tracking-tight text-[#0F172A] sm:text-5xl">
          {post.title}
        </h1>

        <p className="mt-4 text-lg leading-relaxed text-slate-600">
          {post.description}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-y border-slate-200 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0F172A] text-xs font-semibold text-white">
              {getInitials(post.author_name)}
            </span>
            <div>
              <p className="text-sm font-semibold text-[#0F172A]">{post.author_name}</p>
              <p className="text-xs text-slate-500">
                Published {formatDate(post.created_at)}
              </p>
            </div>
          </div>

          {isAuthor && (
            <div className="flex items-center gap-2">
              <Link
                to={`/editor/${post.id}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit Post
              </Link>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3.5 py-2 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Feature Cover Visual */}
      <div className="mt-8 aspect-[16/9] overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
        <PostCover src={post.image} title={post.title} category={post.category_name} />
      </div>

      {/* Long-form Markdown Body (65-75ch measure) */}
      <div className="mx-auto mt-10 max-w-2xl">
        <MarkdownRenderer content={post.content} dropCap />

        {/* Author Bio Block */}
        <div className="mt-14 flex items-start gap-4 rounded-xl border border-slate-200 bg-white p-6">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#0F172A] text-sm font-semibold text-white">
            {getInitials(post.author_name)}
          </span>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Written by</p>
            <h2 className="mt-0.5 font-serif text-lg font-semibold text-[#0F172A]">
              {post.author_name}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              {post.author_bio || 'Contributor at YK Blogs.'}
            </p>
          </div>
        </div>

        {/* Chronological Comments */}
        <CommentSection postId={post.id} comments={comments} onRefresh={loadComments} />
      </div>

      <ConfirmModal
        open={confirmDelete}
        title="Delete Blog Post"
        message={`Are you sure you want to permanently delete "${post.title}"? All associated comments will also be removed.`}
        confirmLabel="Delete Post"
        isBusy={deleting}
        onConfirm={handleDeletePost}
        onCancel={() => setConfirmDelete(false)}
      />
    </article>
  );
}
