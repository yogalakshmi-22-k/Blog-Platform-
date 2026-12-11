import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { categoriesApi } from '../services/api.ts';
import type { Category } from '../types/index.ts';

export function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    categoriesApi
      .list()
      .then((res) => setCategories(res.categories))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#4F46E5]">
          Editorial Directory
        </p>
        <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-[#0F172A] sm:text-4xl">
          Categories
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
          Browse every publication track on YK Blogs. Select a discipline to read essays curated by engineers, researchers, and writers.
        </p>
      </div>

      {loading ? (
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="h-48 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat, idx) => (
            <Link
              key={cat.id}
              to={`/explore?category=${cat.id}`}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-7 transition-all duration-150 hover:-translate-y-0.5 hover:border-[#4F46E5]/50 hover:shadow-md"
            >
              <div>
                <span className="font-mono text-xs font-medium tabular-nums text-slate-400">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <h2 className="mt-3 font-serif text-2xl font-semibold text-[#0F172A] transition-colors group-hover:text-[#4F46E5]">
                  {cat.category_name}
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  {cat.description || 'Thoughtful articles and perspectives in this discipline.'}
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs font-medium">
                <span className="tabular-nums text-slate-500">
                  {cat.post_count} published {cat.post_count === 1 ? 'essay' : 'essays'}
                </span>
                <span className="inline-flex items-center gap-1 text-[#4F46E5]">
                  Read topic <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
