import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

export function AboutPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#4F46E5]">
        About YK Blogs
      </p>
      <h1 className="mt-3 font-serif text-3xl font-semibold leading-tight tracking-tight text-[#0F172A] sm:text-5xl">
        A calm publishing home for builders, researchers, and curious minds.
      </h1>

      <div className="mt-10 space-y-6 border-t border-slate-200 pt-10 text-base leading-relaxed text-slate-700">
        <p>
          YK Blogs was designed around a straightforward premise: enduring ideas deserve typography, structure, and a community discussion space free from algorithmic noise.
        </p>
        <p>
          Whether you are documenting a backend architecture lesson, explaining a machine learning evaluation pattern, or reflecting on sustainable creative work, every essay on YK Blogs is formatted for comfortable reading and thoughtful replies.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-6 border-y border-slate-200 py-10 sm:grid-cols-3">
        <div>
          <h2 className="font-serif text-lg font-semibold text-[#0F172A]">01. Focused Writing</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Author essays in clean Markdown with live preview, cover uploads, and draft management before publishing.
          </p>
        </div>
        <div>
          <h2 className="font-serif text-lg font-semibold text-[#0F172A]">02. Open Dialogue</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Readers engage chronologically in dedicated comment threads with inline editing and responsible moderation.
          </p>
        </div>
        <div>
          <h2 className="font-serif text-lg font-semibold text-[#0F172A]">03. Writer Ownership</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Manage your personal archive, drafts, and author bio from a private dashboard protected by JWT authentication.
          </p>
        </div>
      </div>

      <div className="mt-12 flex flex-wrap items-center gap-4">
        <Link
          to={isAuthenticated ? '/editor' : '/register'}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1E293B]"
        >
          {isAuthenticated ? 'Publish an Essay' : 'Create Your Account'}
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          to="/explore"
          className="rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Explore Published Posts
        </Link>
      </div>
    </div>
  );
}
