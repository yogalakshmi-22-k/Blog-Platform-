import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Image as ImageIcon, Upload } from 'lucide-react';
import { MarkdownRenderer } from '../components/MarkdownRenderer.tsx';
import { PostCover } from '../components/PostCover.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { categoriesApi, postsApi } from '../services/api.ts';
import type { Category } from '../types/index.ts';

const PRESET_COVERS = [
  { label: 'Editorial Study', url: '/src/assets/images/hero_editorial_study_1797000504249.jpg' },
  { label: 'AI & Systems', url: '/src/assets/images/thumb_ai_systems_1797000503414.jpg' },
  { label: 'Programming Craft', url: '/src/assets/images/thumb_programming_craft_1797000503693.jpg' },
  { label: 'Education Archive', url: '/src/assets/images/thumb_education_archive_1797000503101.jpg' },
  { label: 'Lifestyle & Focus', url: '/src/assets/images/thumb_lifestyle_focus_1797000502739.jpg' },
  { label: 'Hardware & Design', url: '/src/assets/images/thumb_tech_design_1797000503951.jpg' },
];

export function PostEditorPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<number>(0);
  const [image, setImage] = useState('');
  const [content, setContent] = useState('');
  const [tab, setTab] = useState<'write' | 'preview'>('write');

  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const catRes = await categoriesApi.list();
        if (!active) return;
        setCategories(catRes.categories);
        if (catRes.categories.length > 0 && !isEditing) {
          setCategoryId(catRes.categories[0].id);
        }

        if (id) {
          const postRes = await postsApi.getById(id);
          if (!active) return;
          const p = postRes.post;
          if (user && p.user_id !== user.id) {
            showToast('You can only edit your own blog posts.', 'error');
            navigate('/dashboard', { replace: true });
            return;
          }
          setTitle(p.title);
          setDescription(p.description);
          setCategoryId(p.category_id);
          setImage(p.image || '');
          setContent(p.content);
        }
      } catch (err) {
        if (!active) return;
        setError((err as Error).message || 'Unable to load editor data.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id, isEditing, navigate, showToast, user]);

  async function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await postsApi.uploadImage(file);
      setImage(res.url);
      showToast('Cover image uploaded.');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  function insertMarkdown(snippet: string) {
    setContent((prev) => (prev ? `${prev}\n\n${snippet}` : snippet));
  }

  async function submitPost(targetStatus: 'published' | 'draft', e?: FormEvent) {
    if (e) e.preventDefault();
    setError('');

    if (title.trim().length < 4) {
      setError('Title must be at least 4 characters.');
      return;
    }
    if (description.trim().length < 10) {
      setError('Description must be at least 10 characters.');
      return;
    }
    if (content.trim().length < 20) {
      setError('Article content must be at least 20 characters.');
      return;
    }
    if (!categoryId) {
      setError('Please select a category.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        content: content.trim(),
        image: image.trim(),
        category_id: categoryId,
        status: targetStatus,
      };
      if (isEditing && id) {
        const res = await postsApi.update(id, payload);
        showToast(targetStatus === 'published' ? 'Post updated and published.' : 'Draft saved.');
        navigate(`/post/${res.post.id}`);
      } else {
        const res = await postsApi.create(payload);
        showToast(targetStatus === 'published' ? 'Blog post published!' : 'Draft saved.');
        navigate(`/post/${res.post.id}`);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <div className="h-10 w-64 animate-pulse rounded bg-slate-200" />
        <div className="mt-6 h-96 animate-pulse rounded-xl bg-slate-200" />
      </div>
    );
  }

  const activeCategoryName =
    categories.find((c) => c.id === categoryId)?.category_name || 'Editorial';

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between border-b border-slate-200 pb-6">
        <div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#0F172A]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Dashboard
          </Link>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-[#0F172A]">
            {isEditing ? 'Edit Blog Post' : 'Write a New Essay'}
          </h1>
        </div>
      </div>

      <form onSubmit={(e) => submitPost('published', e)} className="mt-8 space-y-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <div>
            <label htmlFor="post-title" className="block text-xs font-medium text-slate-700">
              Blog Title
            </label>
            <input
              id="post-title"
              type="text"
              required
              maxLength={255}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="A clear, compelling headline for your essay"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3.5 py-2.5 font-serif text-lg font-medium text-[#0F172A] focus:border-[#4F46E5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/15"
            />
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="post-category" className="block text-xs font-medium text-slate-700">
                Category
              </label>
              <select
                id="post-category"
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:bg-white focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.category_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="post-image-url" className="block text-xs font-medium text-slate-700">
                Cover Thumbnail (Upload or URL)
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="post-image-url"
                  type="text"
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  placeholder="Optional image URL or upload"
                  className="flex-1 rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 py-2 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0">
                  <Upload className="h-3.5 w-3.5" />
                  {uploading ? 'Uploading...' : 'Upload'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileUpload}
                    className="sr-only"
                    disabled={uploading}
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Preset Editorial Cover Picker */}
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <ImageIcon className="h-3.5 w-3.5" /> Quick Cover Presets (or leave blank for typographic cover)
              </span>
              {image && (
                <button
                  type="button"
                  onClick={() => setImage('')}
                  className="text-xs font-medium text-rose-600 hover:underline"
                >
                  Clear image
                </button>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {PRESET_COVERS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setImage(preset.url)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                    image === preset.url
                      ? 'border-[#4F46E5] bg-indigo-50 text-[#4F46E5]'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Cover Preview */}
          <div className="aspect-[16/7] overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
            <PostCover
              src={image}
              title={title || 'Untitled Essay Preview'}
              category={activeCategoryName}
            />
          </div>

          <div>
            <label htmlFor="post-desc" className="block text-xs font-medium text-slate-700">
              Short Summary / Excerpt
            </label>
            <textarea
              id="post-desc"
              rows={2}
              required
              maxLength={600}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="A 1–2 sentence summary shown on blog cards and previews..."
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/15"
            />
          </div>
        </div>

        {/* Markdown Editor */}
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-[#FAFBFD] px-4 py-3">
            <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
              <button
                type="button"
                onClick={() => setTab('write')}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  tab === 'write' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600'
                }`}
              >
                Write Markdown
              </button>
              <button
                type="button"
                onClick={() => setTab('preview')}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  tab === 'preview' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600'
                }`}
              >
                Live Preview
              </button>
            </div>

            {tab === 'write' && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => insertMarkdown('## Section Heading')}
                  className="rounded border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
                >
                  H2
                </button>
                <button
                  type="button"
                  onClick={() => insertMarkdown('**bold emphasis**')}
                  className="rounded border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Bold
                </button>
                <button
                  type="button"
                  onClick={() => insertMarkdown('> Pull quote or key insight')}
                  className="rounded border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
                >
                  Quote
                </button>
                <button
                  type="button"
                  onClick={() => insertMarkdown('- Bullet item')}
                  className="rounded border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
                >
                  List
                </button>
                <button
                  type="button"
                  onClick={() => insertMarkdown('```ts\n// code example\n```')}
                  className="rounded border border-slate-200 bg-white px-2.5 py-1 font-mono font-medium text-slate-700 hover:bg-slate-50"
                >
                  Code
                </button>
              </div>
            )}
          </div>

          <div className="p-6">
            {tab === 'write' ? (
              <textarea
                rows={15}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write your essay using Markdown headings (##), bold (**text**), blockquotes (>), lists (-), and code blocks (```)..."
                aria-label="Blog content in Markdown"
                className="w-full resize-y border-0 bg-transparent font-mono text-sm leading-relaxed text-[#0F172A] placeholder:font-sans placeholder:text-slate-400 focus:outline-none"
              />
            ) : content.trim() ? (
              <div className="mx-auto max-w-2xl py-2">
                <MarkdownRenderer content={content} dropCap />
              </div>
            ) : (
              <p className="py-12 text-center text-sm text-slate-400">
                Start writing in the editor tab to see your formatted preview.
              </p>
            )}
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={() => submitPost('draft')}
            className="rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
          >
            Save as Draft
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#4F46E5] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#4338CA] disabled:opacity-60"
          >
            {saving ? 'Saving...' : isEditing ? 'Update & Publish' : 'Publish Blog'}
          </button>
        </div>
      </form>
    </div>
  );
}
