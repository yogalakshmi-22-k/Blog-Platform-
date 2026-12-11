import { Link } from 'react-router-dom';
import { MessageSquare } from 'lucide-react';
import type { Post } from '../types/index.ts';
import { estimateReadTime, formatDate, getInitials } from '../utils/formatters.ts';
import { PostCover } from './PostCover.tsx';

export function BlogCard({ post, featured = false }: { post: Post; featured?: boolean }) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white transition-all duration-150 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
      <Link
        to={`/post/${post.id}`}
        className={`block overflow-hidden bg-slate-100 ${featured ? 'aspect-[16/10]' : 'aspect-[4/3]'}`}
      >
        <PostCover
          src={post.image}
          title={post.title}
          category={post.category_name}
          className="transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </Link>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
          <span className="text-[#4F46E5]">{post.category_name}</span>
          <span aria-hidden="true">·</span>
          <span>{formatDate(post.created_at)}</span>
          <span aria-hidden="true">·</span>
          <span>{estimateReadTime(post.content)}</span>
        </div>

        <Link to={`/post/${post.id}`} className="mt-2.5 block">
          <h3 className="font-serif text-xl font-semibold leading-snug text-[#0F172A] transition-colors group-hover:text-[#4F46E5]">
            {post.title}
          </h3>
        </Link>

        <p className="mt-2.5 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-600">
          {post.description}
        </p>

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0F172A] text-[11px] font-semibold text-white">
              {getInitials(post.author_name)}
            </span>
            <span className="truncate text-xs font-medium text-slate-700">{post.author_name}</span>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium tabular-nums text-slate-500">
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            {post.comment_count}
          </span>
        </div>
      </div>
    </article>
  );
}
