export interface User {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'user';
  bio: string;
  created_at: string;
}

export interface AdminUserRow extends User {
  post_count: number;
  comment_count: number;
}

export interface Category {
  id: number;
  category_name: string;
  description: string;
  post_count: number;
}

export interface Post {
  id: number;
  user_id: number;
  title: string;
  description: string;
  content: string;
  image: string;
  category_id: number;
  status: 'published' | 'draft';
  is_featured: number;
  created_at: string;
  updated_at: string;
  author_name: string;
  author_bio: string;
  category_name: string;
  comment_count: number;
}

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CommentItem {
  id: number;
  post_id: number;
  user_id: number;
  comment_text: string;
  created_at: string;
  updated_at: string;
  author_name: string;
  author_role: 'admin' | 'user';
  post_title?: string;
}

export interface AdminStats {
  totalUsers: number;
  totalPosts: number;
  publishedPosts: number;
  totalComments: number;
  totalCategories: number;
}
