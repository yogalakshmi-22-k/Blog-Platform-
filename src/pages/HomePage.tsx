import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { BlogCard } from '../components/BlogCard.tsx';
import { PostCover } from '../components/PostCover.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { categoriesApi, postsApi } from '../services/api.ts';
import type { Category, Pagination, Post } from '../types/index.ts';
import { estimateReadTime, formatDate, getInitials } from '../utils/formatters.ts';

export function HomePage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [featured, setFeatured] = useState<Post[]>([]);
  const [latest, setLatest] = useState<Post[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    total: 0,
    page: 1,
    limit: 6,
    totalPages: 1,
  });

  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      postsApi.list({ featured: true, limit: 3 }),
      categoriesApi.list(),
    ])
      .then(([featRes, catRes]) => {
        setFeatured(featRes.posts);
        setCategories(catRes.categories);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    postsApi
      .list({
        search: activeSearch || undefined,
        category: selectedCategory || undefined,
        sort,
        page,
        limit: 6,
      })
      .then((res) => {
        if (!active) return;
        setLatest(res.posts);
        setPagination(res.pagination);
      })
      .catch((err) => {
        if (!active) return;
        setError((err as Error).message || 'Unable to load blog posts.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeSearch, selectedCategory, sort, page]);

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    setPage(1);
    setActiveSearch(searchInput.trim());
    const feed = document.getElementById('latest-posts');
    if (feed) feed.scrollIntoView({ behavior: 'smooth' });
  }

  function handleCategorySelect(catId: number | null) {
    setSelectedCategory(catId);
    setPage(1);
  }

  const leadStory = featured[0];
  const secondaryFeatured = featured.slice(1, 3);

  return (
    <div>
      {/* Editorial Split Hero */}
      <section className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-between lg:col-span-7">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#4F46E5]">
                  Independent Editorial Publishing
                </p>
                <h1 className="mt-4 max-w-xl font-serif text-4xl font-semibold leading-[1.1] tracking-tight text-[#0F172A] sm:text-5xl">
                  Share Your Ideas with the World
                </h1>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                  Read deeply researched essays across technology, programming, education, AI, and intentional living—or publish your own writing in a calm editorial space built for conversation.
                </p>

                {/* Hero Search Bar */}
                <form onSubmit={handleSearchSubmit} className="mt-8 flex max-w-lg flex-col gap-2.5 sm:flex-row">
                  <div className="relative flex-1">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder="Search articles, topics, or authors..."
                      aria-label="Search blog posts"
                      className="w-full rounded-lg border border-slate-200 bg-[#FAFBFD] py-2.5 pr-4 pl-10 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#4F46E5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/15"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-lg bg-[#0F172A] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1E293B] whitespace-nowrap shrink-0"
                  >
                    Search
                  </button>
                </form>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4 pt-4">
                <Link
                  to={isAuthenticated ? '/editor' : '/register'}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#4F46E5] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#4338CA] whitespace-nowrap shrink-0"
                >
                  {isAuthenticated ? 'Write an Essay' : 'Start Writing'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/explore"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 transition-colors hover:text-[#0F172A] whitespace-nowrap shrink-0"
                >
                  Browse Full Archive
                </Link>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 lg:col-span-5">
              <img
                src="/src/assets/images/hero_editorial_study_1797000504249.jpg"
                alt="Sunlit writer desk with an open notebook, fountain pen, and laptop"
                referrerPolicy="no-referrer"
                className="h-72 w-full object-cover lg:h-full"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Featured Stories (Editorial 3-Tier Salience) */}
      {leadStory && (
        <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between border-b border-slate-200 pb-4">
            <div>
              <h2 className="font-serif text-2xl font-semibold tracking-tight text-[#0F172A] sm:text-3xl">
                Featured Essays
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Editor-selected dispatches worth reading slowly.
              </p>
            </div>
            <Link
              to="/explore"
              className="hidden text-sm font-medium text-[#4F46E5] hover:text-[#4338CA] sm:inline-flex sm:items-center sm:gap-1"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Lead Featured Article */}
            <article className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-all duration-150 hover:border-slate-300 hover:shadow-md lg:col-span-7">
              <Link to={`/post/${leadStory.id}`} className="aspect-[16/9] overflow-hidden bg-slate-100">
                <PostCover
                  src={leadStory.image}
                  title={leadStory.title}
                  category={leadStory.category_name}
                  className="transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </Link>
              <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                    <span className="text-[#4F46E5]">{leadStory.category_name}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDate(leadStory.created_at)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{estimateReadTime(leadStory.content)}</span>
                  </div>
                  <Link to={`/post/${leadStory.id}`} className="mt-3 block">
                    <h3 className="font-serif text-2xl font-semibold leading-snug text-[#0F172A] transition-colors group-hover:text-[#4F46E5] sm:text-3xl">
                      {leadStory.title}
                    </h3>
                  </Link>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                    {leadStory.description}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0F172A] text-xs font-semibold text-white">
                      {getInitials(leadStory.author_name)}
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-[#0F172A]">{leadStory.author_name}</p>
                      <p className="text-[11px] text-slate-500 line-clamp-1">{leadStory.author_bio}</p>
                    </div>
                  </div>
                  <Link
                    to={`/post/${leadStory.id}`}
                    className="text-xs font-semibold text-[#4F46E5] hover:text-[#4338CA] whitespace-nowrap shrink-0"
                  >
                    Read essay
                  </Link>
                </div>
              </div>
            </article>

            {/* Secondary Featured Pair */}
            <div className="flex flex-col gap-6 lg:col-span-5">
              {secondaryFeatured.map((post) => (
                <article
                  key={post.id}
                  className="group flex flex-1 flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white p-5 transition-all duration-150 hover:border-slate-300 hover:shadow-md sm:flex-row sm:gap-5"
                >
                  <Link
                    to={`/post/${post.id}`}
                    className="aspect-[4/3] w-full shrink-0 overflow-hidden rounded-lg bg-slate-100 sm:w-40"
                  >
                    <PostCover
                      src={post.image}
                      title={post.title}
                      category={post.category_name}
                      className="transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </Link>
                  <div className="mt-4 flex flex-1 flex-col justify-between sm:mt-0">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                        <span className="text-[#4F46E5]">{post.category_name}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDate(post.created_at)}</span>
                      </div>
                      <Link to={`/post/${post.id}`} className="mt-1.5 block">
                        <h3 className="font-serif text-lg font-semibold leading-snug text-[#0F172A] transition-colors group-hover:text-[#4F46E5]">
                          {post.title}
                        </h3>
                      </Link>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                        {post.description}
                      </p>
                    </div>
                    <p className="mt-3 text-xs font-medium text-slate-500">
                      By {post.author_name}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Popular Categories & Latest Blog Posts */}
      <section id="latest-posts" className="mx-auto max-w-6xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-serif text-2xl font-semibold tracking-tight text-[#0F172A] sm:text-3xl">
              Latest Stories
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Filter by topic or sort chronologically across {pagination.total} published essays.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="home-sort" className="text-xs font-medium text-slate-500">
              Sort
            </label>
            <select
              id="home-sort"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value === 'oldest' ? 'oldest' : 'newest');
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 focus:border-[#4F46E5] focus:outline-none"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
        </div>

        {/* Interactive Category Filter Bar */}
        <div className="mt-5 flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter posts by category">
          <button
            type="button"
            onClick={() => handleCategorySelect(null)}
            className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              selectedCategory === null
                ? 'bg-[#0F172A] text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-[#0F172A]'
            }`}
          >
            All Topics
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategorySelect(cat.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === cat.id
                  ? 'bg-[#4F46E5] text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-[#0F172A]'
              }`}
            >
              {cat.category_name}
            </button>
          ))}
          {activeSearch && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setActiveSearch('');
                setPage(1);
              }}
              className="ml-auto text-xs font-medium text-rose-600 hover:underline whitespace-nowrap"
            >
              Clear search &ldquo;{activeSearch}&rdquo;
            </button>
          )}
        </div>

        {/* Posts Grid */}
        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-96 animate-pulse rounded-xl border border-slate-200 bg-white p-6">
                <div className="h-44 rounded-lg bg-slate-100" />
                <div className="mt-5 h-3 w-1/3 rounded bg-slate-100" />
                <div className="mt-3 h-5 w-4/5 rounded bg-slate-100" />
                <div className="mt-2 h-4 w-full rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="mt-8 rounded-xl border border-rose-200 bg-white p-8 text-center">
            <p className="text-sm font-medium text-rose-700">{error}</p>
          </div>
        ) : latest.length === 0 ? (
          <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <h3 className="font-serif text-xl font-semibold text-[#0F172A]">No matching articles found</h3>
            <p className="mt-2 text-sm text-slate-500">
              Try clearing your search query or selecting another category.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setActiveSearch('');
                setSelectedCategory(null);
                setPage(1);
              }}
              className="mt-5 rounded-lg bg-[#0F172A] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E293B]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
            {latest.map((post) => (
              <BlogCard key={post.id} post={post} />
            ))}
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="mt-10 flex items-center justify-between border-t border-slate-200 pt-6">
            <p className="text-xs font-medium tabular-nums text-slate-500">
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} articles)
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Previous
              </button>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Popular Categories Editorial Overview */}
      {categories.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6 lg:px-8">
          <div className="rounded-xl border border-slate-200 bg-white p-8 sm:p-10">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-[#0F172A]">
                  Explore by Topic
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Five curated publications covering engineering, learning, and craft.
                </p>
              </div>
              <Link
                to="/categories"
                className="text-sm font-medium text-[#4F46E5] hover:text-[#4338CA] whitespace-nowrap"
              >
                All Categories
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => navigate(`/explore?category=${cat.id}`)}
                  className="flex flex-col justify-between rounded-lg border border-slate-200/80 bg-[#FAFBFD] p-5 text-left transition-colors hover:border-[#4F46E5]/50 hover:bg-white"
                >
                  <div>
                    <h3 className="font-serif text-base font-semibold text-[#0F172A]">
                      {cat.category_name}
                    </h3>
                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-500">
                      {cat.description}
                    </p>
                  </div>
                  <span className="mt-4 text-xs font-medium tabular-nums text-[#4F46E5]">
                    {cat.post_count} {cat.post_count === 1 ? 'article' : 'articles'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
