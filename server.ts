import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { ensureDbInitialized, getDbMode } from './backend/config/db.ts';
import adminRoutes from './backend/routes/adminRoutes.ts';
import authRoutes from './backend/routes/authRoutes.ts';
import categoryRoutes from './backend/routes/categoryRoutes.ts';
import commentRoutes from './backend/routes/commentRoutes.ts';
import postRoutes from './backend/routes/postRoutes.ts';
import uploadRoutes from './backend/routes/uploadRoutes.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  await ensureDbInitialized();
  console.log(`[YK Blogs] Database initialized in ${getDbMode().toUpperCase()} mode.`);

  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Serve uploaded blog cover images safely
  const uploadsDir = path.resolve(process.cwd(), 'backend', 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  app.use('/uploads', express.static(uploadsDir));

  // RESTful API Routes
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', database: getDbMode() });
  });
  app.use('/api/auth', authRoutes);
  app.use('/api/posts', postRoutes);
  app.use('/api/comments', commentRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/upload', uploadRoutes);

  // Unknown API endpoints return structured JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Global error fallback
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[YK Blogs Error]', err);
    res.status(500).json({ error: 'An unexpected server error occurred.' });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[YK Blogs] Server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[YK Blogs] Fatal startup error:', err);
  process.exit(1);
});
