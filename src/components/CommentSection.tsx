import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Edit2, MessageSquare, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { commentsApi } from '../services/api.ts';
import type { CommentItem } from '../types/index.ts';
import { formatDate, getInitials } from '../utils/formatters.ts';
import { ConfirmModal } from './ConfirmModal.tsx';

interface CommentSectionProps {
  postId: number;
  comments: CommentItem[];
  onRefresh: () => Promise<void>;
}

export function CommentSection({ postId, comments, onRefresh }: CommentSectionProps) {
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { showToast } = useToast();

  const [newText, setNewText] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editText, setEditText] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = newText.trim();
    if (!trimmed) {
      setFormError('Please write a comment before submitting.');
      return;
    }
    setFormError('');
    setSubmitting(true);
    try {
      await commentsApi.create({ post_id: postId, comment_text: trimmed });
      setNewText('');
      showToast('Comment posted.');
      await onRefresh();
    } catch (err) {
      const msg = (err as Error).message;
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveEdit(commentId: number) {
    const trimmed = editText.trim();
    if (!trimmed) {
      showToast('Comment cannot be empty.', 'error');
      return;
    }
    setSavingEdit(true);
    try {
      await commentsApi.update(commentId, { comment_text: trimmed });
      setEditingId(null);
      setEditText('');
      showToast('Comment updated.');
      await onRefresh();
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTargetId) return;
    setDeleting(true);
    try {
      await commentsApi.delete(deleteTargetId);
      setDeleteTargetId(null);
      showToast('Comment deleted.');
      await onRefresh();
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section aria-labelledby="comments-heading" className="mt-14 border-t border-slate-200 pt-10">
      <div className="flex items-center justify-between">
        <h2 id="comments-heading" className="font-serif text-2xl font-semibold text-[#0F172A]">
          Discussion <span className="font-sans text-base font-medium tabular-nums text-slate-500">({comments.length})</span>
        </h2>
      </div>

      {isAuthenticated ? (
        <form onSubmit={handleSubmit} className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
          <label htmlFor="new-comment" className="block text-sm font-medium text-[#0F172A]">
            Add your perspective as {user?.name}
          </label>
          <textarea
            id="new-comment"
            rows={3}
            value={newText}
            onChange={(e) => {
              setNewText(e.target.value);
              if (formError) setFormError('');
            }}
            placeholder="Share a thoughtful reply, question, or counterexample..."
            className="mt-2.5 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#4F46E5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/15"
          />
          {formError && <p className="mt-2 text-xs font-medium text-rose-600">{formError}</p>}
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs tabular-nums text-slate-400">{newText.length}/2000</span>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#0F172A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1E293B] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {submitting ? 'Posting...' : 'Post Comment'}
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-[#0F172A]">Join the conversation</p>
            <p className="mt-0.5 text-xs text-slate-500">
              Sign in or create an account to leave comments on this essay.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/login"
              className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="rounded-lg bg-[#4F46E5] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#4338CA] whitespace-nowrap"
            >
              Register
            </Link>
          </div>
        </div>
      )}

      {comments.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-slate-200 bg-white/60 py-10 text-center">
          <MessageSquare className="mx-auto h-6 w-6 text-slate-400" />
          <p className="mt-2.5 text-sm font-medium text-slate-700">No comments yet</p>
          <p className="mt-1 text-xs text-slate-500">Be the first reader to start the discussion.</p>
        </div>
      ) : (
        <div className="mt-8 divide-y divide-slate-200/80 rounded-xl border border-slate-200 bg-white">
          {comments.map((comment) => {
            const isOwner = user?.id === comment.user_id;
            const canDelete = isOwner || isAdmin;
            const isEditing = editingId === comment.id;

            return (
              <div key={comment.id} className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-[#0F172A]">
                      {getInitials(comment.author_name)}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-[#0F172A]">{comment.author_name}</span>
                        {comment.author_role === 'admin' && (
                          <>
                            <span aria-hidden="true" className="text-slate-300">·</span>
                            <span className="font-medium text-[#4F46E5]">Moderator</span>
                          </>
                        )}
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span className="text-slate-500">{formatDate(comment.created_at)}</span>
                        {comment.updated_at && comment.updated_at !== comment.created_at && (
                          <>
                            <span aria-hidden="true" className="text-slate-300">·</span>
                            <span className="text-slate-400">Edited</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {!isEditing && (isOwner || canDelete) && (
                    <div className="flex items-center gap-1">
                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(comment.id);
                            setEditText(comment.comment_text);
                          }}
                          aria-label="Edit comment"
                          className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => setDeleteTargetId(comment.id)}
                          aria-label="Delete comment"
                          className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {isEditing ? (
                  <div className="mt-3 space-y-2.5 pl-11">
                    <textarea
                      rows={3}
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/15"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={savingEdit}
                        onClick={() => handleSaveEdit(comment.id)}
                        className="rounded-lg bg-[#0F172A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1E293B] disabled:opacity-60"
                      >
                        {savingEdit ? 'Saving...' : 'Save Changes'}
                      </button>
                      <button
                        type="button"
                        disabled={savingEdit}
                        onClick={() => setEditingId(null)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="mt-2.5 whitespace-pre-wrap pl-11 text-sm leading-relaxed text-slate-700">
                    {comment.comment_text}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={deleteTargetId !== null}
        title="Delete Comment"
        message="Are you sure you want to remove this comment? This action cannot be undone."
        confirmLabel="Delete Comment"
        isBusy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTargetId(null)}
      />
    </section>
  );
}
