import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import mysql from 'mysql2/promise';

export type DbMode = 'mysql' | 'sqlite';

export interface ExecuteResult {
  insertId: number;
  affectedRows: number;
}

let activeMode: DbMode = 'sqlite';
let mysqlPool: mysql.Pool | null = null;
let sqliteDb: DatabaseSync | null = null;
let initPromise: Promise<void> | null = null;

function getMysqlConfig() {
  const host = (process.env.MYSQL_HOST || '').trim();
  const user = (process.env.MYSQL_USER || '').trim();
  if (!host || !user) return null;
  return {
    host,
    port: Number(process.env.MYSQL_PORT || 3306),
    user,
    password: process.env.MYSQL_PASSWORD || '',
    database: (process.env.MYSQL_DATABASE || 'blog_platform_db').trim(),
  };
}

export function getDbMode(): DbMode {
  return activeMode;
}

async function rawQuery<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  if (activeMode === 'mysql' && mysqlPool) {
    const [rows] = await mysqlPool.execute(sql, params as never[]);
    return rows as T[];
  }
  if (!sqliteDb) throw new Error('Database not initialized');
  const stmt = sqliteDb.prepare(sql);
  return stmt.all(...(params as (string | number | null | Uint8Array)[])) as T[];
}

async function rawExecute(
  sql: string,
  params: unknown[] = []
): Promise<ExecuteResult> {
  if (activeMode === 'mysql' && mysqlPool) {
    const [result] = await mysqlPool.execute<mysql.ResultSetHeader>(sql, params as never[]);
    return {
      insertId: Number(result.insertId || 0),
      affectedRows: Number(result.affectedRows || 0),
    };
  }
  if (!sqliteDb) throw new Error('Database not initialized');
  const stmt = sqliteDb.prepare(sql);
  const res = stmt.run(...(params as (string | number | null | Uint8Array)[]));
  return {
    insertId: Number(res.lastInsertRowid || 0),
    affectedRows: Number(res.changes || 0),
  };
}

export async function query<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  await ensureDbInitialized();
  return rawQuery<T>(sql, params);
}

export async function execute(
  sql: string,
  params: unknown[] = []
): Promise<ExecuteResult> {
  await ensureDbInitialized();
  return rawExecute(sql, params);
}

async function initMysql(cfg: NonNullable<ReturnType<typeof getMysqlConfig>>) {
  // Ensure database exists first
  const bootstrapConn = await mysql.createConnection({
    host: cfg.host,
    port: cfg.port,
    user: cfg.user,
    password: cfg.password,
  });
  await bootstrapConn.query(
    `CREATE DATABASE IF NOT EXISTS \`${cfg.database.replace(/`/g, '')}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
  );
  await bootstrapConn.end();

  mysqlPool = mysql.createPool({
    host: cfg.host,
    port: cfg.port,
    user: cfg.user,
    password: cfg.password,
    database: cfg.database,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });

  await mysqlPool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      email VARCHAR(190) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      role ENUM('admin', 'user') NOT NULL DEFAULT 'user',
      bio VARCHAR(500) DEFAULT '',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await mysqlPool.query(`
    CREATE TABLE IF NOT EXISTS categories (
      id INT AUTO_INCREMENT PRIMARY KEY,
      category_name VARCHAR(100) NOT NULL UNIQUE,
      description VARCHAR(500) DEFAULT ''
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await mysqlPool.query(`
    CREATE TABLE IF NOT EXISTS posts (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      title VARCHAR(255) NOT NULL,
      description VARCHAR(600) NOT NULL,
      content MEDIUMTEXT NOT NULL,
      image VARCHAR(500) DEFAULT '',
      category_id INT NOT NULL,
      status ENUM('published', 'draft') NOT NULL DEFAULT 'published',
      is_featured TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_posts_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      CONSTRAINT fk_posts_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await mysqlPool.query(`
    CREATE TABLE IF NOT EXISTS comments (
      id INT AUTO_INCREMENT PRIMARY KEY,
      post_id INT NOT NULL,
      user_id INT NOT NULL,
      comment_text TEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_comments_post FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
      CONSTRAINT fk_comments_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  activeMode = 'mysql';
}

function initSqlite() {
  const dbDir = path.resolve(process.cwd(), 'database');
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
  const dbPath = path.join(dbDir, 'yk_blogs.sqlite');
  sqliteDb = new DatabaseSync(dbPath);
  sqliteDb.exec('PRAGMA foreign_keys = ON;');

  sqliteDb.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('admin', 'user')),
      bio TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_name TEXT NOT NULL UNIQUE,
      description TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      content TEXT NOT NULL,
      image TEXT DEFAULT '',
      category_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'published' CHECK(status IN ('published', 'draft')),
      is_featured INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      comment_text TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  activeMode = 'sqlite';
}

async function seedIfEmpty() {
  const categories = await rawQuery<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM categories');
  if (Number(categories[0]?.cnt || 0) === 0) {
    const seedCategories = [
      ['Technology', 'Hardware architecture, open standards, cloud systems, and the infrastructure shaping modern society.'],
      ['Programming', 'Software craftsmanship, type systems, distributed backends, testing discipline, and readable code.'],
      ['Education', 'Deep learning habits, technical pedagogy, mental models, and building lasting intellectual foundations.'],
      ['Lifestyle', 'Intentional creative routines, calm workspaces, analog tools, and sustainable focus.'],
      ['Artificial Intelligence', 'Practical machine learning systems, evaluation rigor, retrieval architectures, and human-centered interfaces.'],
    ];
    for (const [name, desc] of seedCategories) {
      await rawExecute('INSERT INTO categories (category_name, description) VALUES (?, ?)', [name, desc]);
    }
  }

  const users = await rawQuery<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM users');
  if (Number(users[0]?.cnt || 0) === 0) {
    const seedAuthors = [
      ['Elena Vance', 'elena.vance@ykblogs.editorial', '', 'user', 'Principal systems writer covering software architecture, resilient web tooling, and technical craft.', '2026-10-02 09:00:00'],
      ['Marcus Thorne', 'marcus.thorne@ykblogs.editorial', '', 'user', 'Machine learning researcher and educator focused on reliable reasoning systems and human-in-the-loop workflows.', '2026-10-08 11:30:00'],
      ['Priya Nair', 'priya.nair@ykblogs.editorial', '', 'user', 'Curriculum designer and full-stack engineer exploring how deliberate practice transforms engineering teams.', '2026-10-14 14:15:00'],
      ['Julian Mercer', 'julian.mercer@ykblogs.editorial', '', 'user', 'Essayist writing about calm technology, studio workflows, and the architecture of deep concentration.', '2026-10-20 08:45:00'],
    ];
    for (const author of seedAuthors) {
      await rawExecute(
        'INSERT INTO users (name, email, password, role, bio, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        author
      );
    }
  }

  const posts = await rawQuery<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM posts');
  if (Number(posts[0]?.cnt || 0) === 0) {
    const allCats = await rawQuery<{ id: number; category_name: string }>('SELECT id, category_name FROM categories');
    const allUsers = await rawQuery<{ id: number; email: string }>('SELECT id, email FROM users ORDER BY id ASC');
    const catId = (name: string) => allCats.find((c) => c.category_name === name)?.id || allCats[0].id;
    const userId = (email: string) => allUsers.find((u) => u.email === email)?.id || allUsers[0].id;

    const seedPosts = [
      [
        userId('elena.vance@ykblogs.editorial'),
        'The Quiet Return of Intentional Long-Form Writing on the Web',
        'Why thoughtful readers are leaving algorithmic feeds behind in favor of calm, enduring publications built around clarity and depth.',
        `## Beyond the Infinite Scroll

For nearly a decade, online publishing optimized for velocity over permanence. Paragraphs shrank to fragments, nuance gave way to outrage, and every article competed with a dozen notification badges sitting inches away.

Yet a quieter shift is underway. Engineers, educators, and independent researchers are rediscovering the power of the **self-contained essay**—a piece of writing designed to still make sense three years after it was published.

### Three Principles of Durable Technical Writing

1. **Lead with a concrete question.** Great essays do not open with sweeping generalizations; they name a tension the reader has already felt.
2. **Respect typography and measure.** A comfortable 68-character column width reduces cognitive fatigue far more than any flashy visual effect.
3. **Invite considered dialogue.** Thoughtful comment threads turn a static monograph into a living seminar room.

> Writing is how we discover what we actually think. Publishing is how we invite others to sharpen it.

When platforms prioritize calm reading environments and clean structure, both writers and readers slow down enough to do real thinking.`,
        '/src/assets/images/hero_editorial_study_1797000504249.jpg',
        catId('Technology'),
        'published',
        1,
        '2026-11-28 09:30:00',
        '2026-11-28 09:30:00',
      ],
      [
        userId('marcus.thorne@ykblogs.editorial'),
        'Designing Retrieval Systems That Know When to Say I Do Not Know',
        'Practical architectural patterns for building grounded AI workflows with calibrated confidence, clear citations, and zero silent hallucinations.',
        `## The Illusion of Fluency

Modern language models are remarkably articulate even when their underlying evidence is thin. In production applications, fluent guesswork is often worse than an explicit refusal because it erodes user trust quietly.

### Grounding Every Claim in Verifiable Context

A reliable retrieval-augmented system treats generation as the final step of a disciplined pipeline:

- **Hybrid indexing:** Combine dense semantic vectors with exact keyword matching so product codes, dates, and identifiers are never blurred.
- **Threshold gating:** Measure cosine similarity and reranker margins before passing context to the synthesizer.
- **Inline attribution:** Require every factual sentence to reference a specific retrieved passage.

\`\`\`ts
export function shouldAbstain(scores: number[], minConfidence = 0.68): boolean {
  if (scores.length === 0) return true;
  return Math.max(...scores) < minConfidence;
}
\`\`\`

When interfaces surface uncertainty transparently, users treat the tool as a dependable research partner rather than an oracle.`,
        '/src/assets/images/thumb_ai_systems_1797000503414.jpg',
        catId('Artificial Intelligence'),
        'published',
        1,
        '2026-11-25 14:10:00',
        '2026-11-25 14:10:00',
      ],
      [
        userId('elena.vance@ykblogs.editorial'),
        'Parameterized Queries, Type Boundaries, and Boring Security',
        'How simple structural habits in Express and relational databases eliminate entire classes of production vulnerabilities before code review.',
        `## Security as Architecture, Not Afterthought

Most serious web vulnerabilities do not stem from exotic zero-days. They come from mundane shortcuts: string-concatenated SQL, tokens tucked into browser storage where scripts can read them, or routes that trust a client-supplied user ID.

### Four Habits Worth Making Automatic

- **Always bind parameters.** Whether using \`mysql2\` or any relational driver, pass values as bound parameters (\`?\`) rather than interpolated strings.
- **Verify ownership on the server.** Never assume a client form only submits records belonging to the signed-in user; check \`user_id = ?\` in your controller.
- **Hash with deliberate work factors.** Passwords belong inside \`bcrypt\` with an explicit salt round cost, never fast digests.
- **Separate public and private configuration.** Keep signing keys and database credentials exclusively in server environment variables.

Good security feels boring when you write it—and priceless when your application scales.`,
        '/src/assets/images/thumb_programming_craft_1797000503693.jpg',
        catId('Programming'),
        'published',
        1,
        '2026-11-21 16:45:00',
        '2026-11-21 16:45:00',
      ],
      [
        userId('priya.nair@ykblogs.editorial'),
        'The Case for Learning Foundations Before Frameworks',
        'Why students who understand HTTP, SQL, and DOM fundamentals adapt effortlessly across every wave of frontend and backend tooling.',
        `## Frameworks Change, Protocols Endure

Every eighteen months, a new meta-framework promises to make yesterday's stack obsolete. Beginners often feel trapped on a treadmill, memorizing boilerplate before they understand what a request header actually carries.

### What Stays Constant Across Decades

In our engineering cohorts, learners who spend their first month building directly on **HTTP verbs, relational tables, and semantic HTML** consistently outperform peers who jump straight into high-level abstractions.

- Understanding \`JOIN\`s and foreign keys makes every ORM intuitive.
- Knowing how JWT signatures and middleware chains operate turns authentication from magic into plain logic.
- Writing clean CSS layout primitives before reaching for heavy component kits makes responsive design second nature.

> Depth at the foundation buys speed at the surface for the rest of your career.`,
        '/src/assets/images/thumb_education_archive_1797000503101.jpg',
        catId('Education'),
        'published',
        0,
        '2026-11-18 10:20:00',
        '2026-11-18 10:20:00',
      ],
      [
        userId('julian.mercer@ykblogs.editorial'),
        'Morning Rituals for Deep Work in an Always-Online Studio',
        'Designing physical and digital boundaries so the first two hours of your day belong to original creation rather than reactive inbox triage.',
        `## Protecting the First Ninety Minutes

Most knowledge workers lose their sharpest cognitive hours before 9:30 AM. Opening chat threads and dashboards immediately trains the brain to respond to everyone else's urgency.

### A Sustainable Desk Protocol

Over the past year, keeping a simple analog notebook beside my keyboard transformed how I start work:

1. **Define one deliverable the night before.** Ambiguity invites procrastination.
2. **Brew coffee before opening a browser.** Ten quiet minutes of paper outlining beats an hour of tab-switching.
3. **Batch communication twice daily.** Real emergencies are rare; perceived emergencies are constant.

Calm productivity is not about doing more tasks—it is about leaving room for work that actually matters.`,
        '/src/assets/images/thumb_lifestyle_focus_1797000502739.jpg',
        catId('Lifestyle'),
        'published',
        0,
        '2026-11-15 08:05:00',
        '2026-11-15 08:05:00',
      ],
      [
        userId('elena.vance@ykblogs.editorial'),
        'Precision Hardware Meets Software Restraint in Modern Interfaces',
        'What camera optics and tactile instruments teach software designers about clarity, latency budgets, and visual hierarchy.',
        `## Lessons from Physical Instruments

Pick up a well-machined rangefinder camera and every control communicates its purpose without a manual. Aperture rings click at deliberate detents; nothing wobbles, nothing competes for attention.

### Translating Tactile Restraint to the Screen

Web software often suffers from the opposite impulse—adding floating badges, pulsing indicators, and nested boxes until the user cannot tell where to look first.

- **Limit elevation to one layer.** Let whitespace and hairline dividers establish structure.
- **Keep controls single-line and predictable.** Users scan faster when buttons use plain verbs.
- **Respect motion budgets.** Transitions under 180 milliseconds feel responsive; sluggish choreography feels theatrical.

The best digital tools disappear into the task just like a finely calibrated lens.`,
        '/src/assets/images/thumb_tech_design_1797000503951.jpg',
        catId('Technology'),
        'published',
        0,
        '2026-11-11 13:40:00',
        '2026-11-11 13:40:00',
      ],
      [
        userId('marcus.thorne@ykblogs.editorial'),
        'Evaluating Small Language Models for Edge and Offline Workflows',
        'Benchmarks, quantization trade-offs, and practical latency measurements when running compact models directly on local hardware.',
        `## Intelligence Closer to the User

Not every task requires a frontier data-center model. Classification, summarization of personal notes, and local semantic indexing increasingly run comfortably on laptop silicon.

### What Actually Matters in Local Benchmarks

Instead of chasing generic leaderboard scores, evaluate compact models on **your real task distribution**:

- **4-bit vs 8-bit quantization:** Measure structured JSON adherence, not only perplexity.
- **Time to first token:** Interactive tools feel broken beyond 400ms of startup lag.
- **Memory headroom:** Leave room for the browser, editor, and database running alongside the model.

Compact local models paired with clean UI affordances unlock private, zero-latency experiences.`,
        '',
        catId('Artificial Intelligence'),
        'published',
        0,
        '2026-11-08 17:25:00',
        '2026-11-08 17:25:00',
      ],
      [
        userId('priya.nair@ykblogs.editorial'),
        'Why Small Engineering Teams Outship Monolithic Organizations',
        'Clear ownership, low coordination overhead, and direct feedback loops with real users explain why three focused builders move faster than thirty.',
        `## Coordination Tax Is Real

Adding engineers to a project rarely scales output linearly. Every extra handoff introduces alignment meetings, ambiguous ownership, and defensive abstractions.

### How Small Teams Keep Momentum

- **Shared context:** Everyone understands both the database schema and the user interface.
- **End-to-end accountability:** The person who ships the API route also sees how it behaves under real error states.
- **Shorter feedback cycles:** Shipping small, testable slices daily beats month-long integration freezes.

When clarity replaces bureaucracy, software stays simpler and teams stay energized.`,
        '',
        catId('Programming'),
        'published',
        0,
        '2026-11-04 12:00:00',
        '2026-11-04 12:00:00',
      ],
      [
        userId('priya.nair@ykblogs.editorial'),
        'Teaching Code Review as Mentorship Rather Than Gatekeeping',
        'Practical ways senior developers can turn pull request feedback into high-leverage learning moments for growing teams.',
        `## Tone Shapes Engineering Culture

A code review comment can either teach an enduring architectural principle or train a junior teammate to write overly cautious code out of fear of nitpicks.

### A Better Checklist for Reviewers

1. **Separate blockers from preferences.** Prefix stylistic suggestions clearly so authors know what truly affects correctness.
2. **Explain the why.** Linking a one-sentence rationale about race conditions or query indexes compounds team knowledge.
3. **Highlight strong patterns.** Recognizing clean decomposition reinforces good habits faster than red ink alone.

Healthy review culture builds both safer software and more confident engineers.`,
        '',
        catId('Education'),
        'published',
        0,
        '2026-10-30 15:50:00',
        '2026-10-30 15:50:00',
      ],
      [
        userId('julian.mercer@ykblogs.editorial'),
        'Digital Minimalism for Writers: Curating Tools That Stay Out of the Way',
        'Pruning notification noise, consolidating notes into plain Markdown, and building a distraction-free writing environment.',
        `## Plain Text Outlives Every App

Writers spend countless hours migrating highlights between proprietary note apps, chasing the illusion that a new sidebar will produce better prose.

### Choosing Longevity Over Novelty

Markdown files, clean relational databases, and focused web editors share one virtue: **portability**. When your words are not locked inside fragile formatting widgets, you spend your energy on ideas rather than maintenance.

- Keep one inbox for raw fragments and one studio for finished drafts.
- Turn off non-human notifications completely.
- Measure your week by finished essays, not saved bookmarks.

Simplicity is the sharpest creative advantage you can build.`,
        '',
        catId('Lifestyle'),
        'published',
        0,
        '2026-10-25 11:15:00',
        '2026-10-25 11:15:00',
      ],
    ];

    for (const post of seedPosts) {
      await rawExecute(
        `INSERT INTO posts (user_id, title, description, content, image, category_id, status, is_featured, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        post
      );
    }

    const insertedPosts = await rawQuery<{ id: number; title: string }>('SELECT id, title FROM posts ORDER BY id ASC');
    const postId = (idx: number) => insertedPosts[idx]?.id || insertedPosts[0].id;
    const seedComments = [
      [postId(0), userId('marcus.thorne@ykblogs.editorial'), 'The point about a 68-character reading measure resonates deeply. Calm typography changes how carefully people read technical arguments.', '2026-11-28 11:15:00'],
      [postId(0), userId('priya.nair@ykblogs.editorial'), 'Completely agree—our student workshops saw dramatically better comprehension once we moved away from cluttered slide decks to long-form guides.', '2026-11-28 14:40:00'],
      [postId(1), userId('elena.vance@ykblogs.editorial'), 'Threshold gating plus inline passage citations is one of the cleanest ways to turn raw LLM output into dependable product engineering.', '2026-11-25 16:00:00'],
      [postId(2), userId('julian.mercer@ykblogs.editorial'), 'Boring security is the highest compliment in backend engineering. Server-side ownership checks save teams from so many subtle bugs.', '2026-11-22 09:20:00'],
      [postId(3), userId('marcus.thorne@ykblogs.editorial'), 'Teaching HTTP and SQL first is timeless advice. Every abstraction makes ten times more sense once you see what runs underneath.', '2026-11-18 15:05:00'],
      [postId(4), userId('priya.nair@ykblogs.editorial'), 'Defining tomorrow\'s primary task before closing my laptop has been the single highest-leverage habit in my week.', '2026-11-15 12:30:00'],
    ];

    for (const c of seedComments) {
      await rawExecute(
        'INSERT INTO comments (post_id, user_id, comment_text, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
        [c[0], c[1], c[2], c[3], c[3]]
      );
    }
  }
}

export async function ensureDbInitialized(): Promise<void> {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    const mysqlCfg = getMysqlConfig();
    if (mysqlCfg) {
      try {
        await initMysql(mysqlCfg);
      } catch (err) {
        console.warn('[YK Blogs DB] MySQL connection unavailable, falling back to SQLite:', (err as Error).message);
        initSqlite();
      }
    } else {
      initSqlite();
    }
    await seedIfEmpty();
  })();
  return initPromise;
}
