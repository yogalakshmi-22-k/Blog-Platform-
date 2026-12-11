#WEB LINK https://blog-platform-pearl-ten.vercel.app/
# YK Blogs — Full-Stack Editorial Blogging Platform

**YK Blogs** is a full-stack, responsive blogging platform built with **React**, **TypeScript**, **Tailwind CSS**, **Express.js**, **JWT + bcrypt** authentication, and **MySQL** (`mysql2`) with an automatic built-in SQLite fallback for instant local or preview execution when no MySQL host is configured.

---

## Project Structure

```text
├── backend/
│   ├── config/
│   │   ├── db.ts              # MySQL2 connection pool + automatic SQLite fallback & seeding
│   │   └── jwt.ts             # JWT token signing & verification
│   ├── controllers/           # Auth, Posts, Comments, Categories, and Admin controllers
│   ├── middleware/
│   │   └── authMiddleware.ts  # Bearer JWT authentication & Admin role enforcement
│   ├── models/                # Parameterized SQL data models (Users, Posts, Comments, Categories)
│   ├── routes/                # Express REST API routers + multer image upload route
│   └── uploads/               # Uploaded blog cover images
├── database/
│   └── blog_platform.sql      # Complete MySQL schema (blog_platform_db) + 5 categories + 10 sample posts
├── src/
│   ├── assets/images/         # Generated editorial cover photography
│   ├── components/            # BlogCard, CommentSection, MarkdownRenderer, PostCover, ConfirmModal
│   ├── context/               # AuthContext (in-memory Bearer JWT) & ToastContext
│   ├── layouts/               # MainLayout (3-zone top bar & editorial footer)
│   ├── pages/                 # Home, Explore, Categories, About, PostDetail, Editor, Dashboards, Auth, 404
│   ├── services/api.ts        # Typed REST API client
│   └── App.tsx                # React Router routes
├── server.ts                  # Express + Vite server entry point (Port 3000)
├── .env.example               # Environment variable template
└── package.json
```

---

## Setup Instructions

### 1. Install Node.js Dependencies
Make sure Node.js (v20+ or v22+) and npm are installed, then install packages:
```bash
npm install
```

### 2. Install & Configure MySQL (Optional for Preview, Recommended for Production)
If you want to connect directly to a MySQL server:
1. Install MySQL Server (or MySQL Community Server / XAMPP / Docker MySQL).
2. Log in to MySQL and create the database or import the SQL file directly:
```bash
mysql -u root -p < database/blog_platform.sql
```
This creates `blog_platform_db` with `users`, `categories`, `posts`, and `comments` tables, foreign key constraints, 5 categories, and 10 sample blog posts.

### 3. Configure `.env`
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Fill in your MySQL credentials in `.env`:
```env
PORT=3000
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=your_mysql_password
MYSQL_DATABASE=blog_platform_db

# Optional initial admin credentials (or use the First-Run Admin Claim form in /login)
ADMIN_EMAIL=
ADMIN_PASSWORD=
```
> **Note:** If `MYSQL_HOST` and `MYSQL_USER` are left blank, the backend automatically initializes and persists to `database/yk_blogs.sqlite` using the exact same relational schema and parameterized SQL queries.

### 4. Start the Application
Run the integrated Express backend and Vite React frontend together on port `3000`:
```bash
npm run dev
```
For production builds:
```bash
npm run build
NODE_ENV=production npm start
```
Open `http://localhost:3000` in your browser.

---

## Testing Core Workflows

1. **Registration & Login**:
   - Visit `/register`, enter your full name, email, password, and confirm password.
   - Passwords are hashed server-side with `bcryptjs`, and duplicate emails are rejected (`409 Conflict`).
   - Sign in on `/login` to receive a signed JWT Bearer token and redirect to `/`.

2. **Creating, Editing & Deleting Blog Posts**:
   - Click **Write Post** or visit `/dashboard` -> **Create New Blog**.
   - Enter a title, summary, category, optional cover image (upload JPG/PNG/WEBP, pick a preset, or paste an HTTPS URL), and Markdown content with live preview.
   - Publish immediately or save as a draft, then edit or delete your own posts from the post detail page or your dashboard.

3. **Comment System**:
   - Open any blog post (`/post/:id`).
   - Logged-in users can add comments, edit their own comments inline, and delete their own comments with confirmation.

4. **Admin Dashboard**:
   - On first launch (when no admin account exists yet and `ADMIN_PASSWORD` is unset), open `/login` and click **First-Run Setup: Claim Admin Account** to create your administrator account once.
   - Once signed in as Admin, click **Admin** in the top navigation bar (`/admin`) to view platform metrics, moderate posts and comments, manage user roles, and create/edit/delete categories.
