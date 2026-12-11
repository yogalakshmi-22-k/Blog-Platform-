import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { BlogCard } from '../components/BlogCard.tsx';
import { categoriesApi, postsApi } from '../services/api.ts';
import type { Category, Pagination, Post } from '../types/index.ts';

export function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCat = searchParams.get('category') ? Number(searchParams.get('category')) : null;
  const initialQuery = searchParams.get('q') || '';

  const [posts, setPosts] = useState<Post[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    total: 0,
    page: 1,
    limit: 9,
    totalPages: 1,
  });

  const [searchInput, setSearchInput] = useState(initialQuery);
  const [activeSearch, setActiveSearch] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(initialCat);
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    categoriesApi.list().then((r) => setCategories(r.categories)).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    postsApi
      .list({
        search: activeSearch || undefined,
        category: selectedCategory || undefined,
        sort,
        page,
        limit: 9,
      })
      .then((res) => {
        if (!active) return;
        setPosts(res.posts);
        setPagination(res.pagination);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeSearch, selectedCategory, sort, page]);

  function applySearch(e: FormEvent) {
    e.preventDefault();
    setPage(1);
    setActiveSearch(searchInput.trim());
    const next = new URLSearchParams(searchParams);
    if (searchInput.trim()) next.set('q', searchInput.trim());
    else next.delete('q');
    setSearchParams(next, { replace: true });
  }

  function pickCategory(catId: number | null) {
    setSelectedCategory(catId);
    setPage(1);
    const next = new URLSearchParams(searchParams);
    if (catId) next.set('category', String(catId));
    else next.delete('category');
    setSearchParams(next, { replace: true });
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-8">
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#0F172A] sm:text-4xl">
          Explore Articles
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
          Search across every published essay on YK Blogs, filter by discipline, and sort chronologically.
        </p>

        <div className="mt-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <form onSubmit={applySearch} className="flex flex-1 max-w-lg gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by keyword, title, or writer..."
                className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pr-3 pl-10 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/15"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1E293B] whitespace-nowrap shrink-0"
            >
              Search
            </button>
          </form>

          <div className="flex items-center gap-3">
            <label htmlFor="explore-sort" className="text-xs font-medium text-slate-500">
              Sort order
            </label>
            <select
              id="explore-sort"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value === 'oldest' ? 'oldest' : 'newest');
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 focus:border-[#4F46E5] focus:outline-none"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => pickCategory(null)}
            className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              selectedCategory === null
                ? 'bg-[#0F172A] text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            All Categories
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => pickCategory(c.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                selectedCategory === c.id
                  ? 'bg-[#4F46E5] text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              {c.category_name} ({c.post_count})
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="mt-10 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-96 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="mt-12 rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <h2 className="font-serif text-2xl font-semibold text-[#0F172A]">No essays match your filters</h2>
          <p className="mt-2 text-sm text-slate-500">
            Adjust your search term or clear category filters to view all published essays.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchInput('');
              setActiveSearch('');
              pickCategory(null);
            }}
            className="mt-6 rounded-lg bg-[#0F172A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1E293B]"
          >
            Show All Articles
          </button>
        </div>
      ) : (
        <>
          <div className="mt-10 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <BlogCard key={post.id} post={post} />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="mt-10 flex items-center justify-between border-t border-slate-200 pt-6">
              <span className="text-xs font-medium tabular-nums text-slate-500">
                Page {pagination.page} of {pagination.totalPages} · {pagination.total} results
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
