import type {
  AdminStats,
  AdminUserRow,
  Category,
  CommentItem,
  Pagination,
  Post,
  User,
} from '../types/index.ts';

let memoryToken: string | null = null;

export function setAuthToken(token: string | null) {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.error || `Request failed with status ${res.status}`);
  }
  return payload as T;
}

// Auth API
export const authApi = {
  register: (body: {
    name: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) =>
    request<{ message: string; token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  login: (body: { email: string; password: string }) =>
    request<{ message: string; token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getProfile: () => request<{ user: User }>('/api/auth/profile'),

  updateProfile: (body: { name: string; bio: string }) =>
    request<{ message: string; user: User }>('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
};

// Posts API
export const postsApi = {
  list: (params: {
    search?: string;
    category?: number | string;
    sort?: 'newest' | 'oldest';
    page?: number;
    limit?: number;
    featured?: boolean;
    mine?: boolean;
  } = {}) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.category) qs.set('category', String(params.category));
    if (params.sort) qs.set('sort', params.sort);
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.featured) qs.set('featured', '1');
    if (params.mine) qs.set('mine', '1');
    const query = qs.toString();
    return request<{ posts: Post[]; pagination: Pagination }>(
      `/api/posts${query ? `?${query}` : ''}`
    );
  },

  getById: (id: number | string) => request<{ post: Post }>(`/api/posts/${id}`),

  create: (body: {
    title: string;
    description: string;
    content: string;
    image: string;
    category_id: number;
    status: 'published' | 'draft';
  }) =>
    request<{ message: string; post: Post }>('/api/posts', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  update: (
    id: number | string,
    body: {
      title: string;
      description: string;
      content: string;
      image: string;
      category_id: number;
      status: 'published' | 'draft';
    }
  ) =>
    request<{ message: string; post: Post }>(`/api/posts/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  delete: (id: number | string) =>
    request<{ message: string }>(`/api/posts/${id}`, { method: 'DELETE' }),

  uploadImage: (file: File) => {
    const form = new FormData();
    form.append('image', file);
    return request<{ url: string; filename: string }>('/api/upload', {
      method: 'POST',
      body: form,
    });
  },
};

// Comments API
export const commentsApi = {
  listByPost: (postId: number | string) =>
    request<{ comments: CommentItem[]; total: number }>(`/api/comments/post/${postId}`),

  create: (body: { post_id: number; comment_text: string }) =>
    request<{ message: string; comment: CommentItem }>('/api/comments', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  update: (id: number, body: { comment_text: string }) =>
    request<{ message: string; comment: CommentItem }>(`/api/comments/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  delete: (id: number) =>
    request<{ message: string }>(`/api/comments/${id}`, { method: 'DELETE' }),
};

// Categories API
export const categoriesApi = {
  list: () => request<{ categories: Category[] }>('/api/categories'),

  create: (body: { category_name: string; description: string }) =>
    request<{ message: string; category: Category }>('/api/categories', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  update: (id: number, body: { category_name: string; description: string }) =>
    request<{ message: string; category: Category }>(`/api/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  delete: (id: number) =>
    request<{ message: string }>(`/api/categories/${id}`, { method: 'DELETE' }),
};

// Admin API
export const adminApi = {
  getStatus: () =>
    request<{ hasAdmin: boolean; envConfigured: boolean; canClaim: boolean }>(
      '/api/admin/status'
    ),

  claimAdmin: (body: {
    name: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) =>
    request<{ message: string; token: string; user: User }>('/api/admin/claim', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getDashboard: () =>
    request<{ stats: AdminStats; dbMode: string }>('/api/admin/dashboard'),

  getUsers: () => request<{ users: AdminUserRow[] }>('/api/admin/users'),

  updateUserRole: (id: number, role: 'admin' | 'user') =>
    request<{ message: string }>(`/api/admin/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),

  deleteUser: (id: number) =>
    request<{ message: string }>(`/api/admin/users/${id}`, { method: 'DELETE' }),

  getPosts: () => request<{ posts: Post[] }>('/api/admin/posts'),

  deletePost: (id: number) =>
    request<{ message: string }>(`/api/admin/posts/${id}`, { method: 'DELETE' }),

  getComments: () => request<{ comments: CommentItem[] }>('/api/admin/comments'),

  deleteComment: (id: number) =>
    request<{ message: string }>(`/api/admin/comments/${id}`, { method: 'DELETE' }),
};
