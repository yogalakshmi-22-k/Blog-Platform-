import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <span className="font-mono text-sm font-medium text-[#4F46E5]">404</span>
      <h1 className="mt-3 font-serif text-4xl font-semibold text-[#0F172A]">
        Page Not Found
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
        The essay or page you requested could not be found. It may have moved or been unpublished.
      </p>
      <div className="mt-8 flex items-center gap-4">
        <Link
          to="/"
          className="rounded-lg bg-[#0F172A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1E293B]"
        >
          Go to Homepage
        </Link>
        <Link
          to="/explore"
          className="rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Explore Articles
        </Link>
      </div>
    </div>
  );
}
