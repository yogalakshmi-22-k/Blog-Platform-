-- ============================================================================
-- YK Blogs - Complete MySQL Database Schema & Seed Data
-- Database: blog_platform_db
-- ============================================================================

CREATE DATABASE IF NOT EXISTS blog_platform_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE blog_platform_db;

-- Drop tables in reverse dependency order for clean re-import
DROP TABLE IF EXISTS comments;
DROP TABLE IF EXISTS posts;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS users;

-- ----------------------------------------------------------------------------
-- 1. Users Table
-- ----------------------------------------------------------------------------
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin', 'user') NOT NULL DEFAULT 'user',
  bio VARCHAR(500) DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. Categories Table
-- ----------------------------------------------------------------------------
CREATE TABLE categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category_name VARCHAR(100) NOT NULL UNIQUE,
  description VARCHAR(500) DEFAULT ''
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. Posts Table
-- ----------------------------------------------------------------------------
CREATE TABLE posts (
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
  CONSTRAINT fk_posts_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_posts_category
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
  INDEX idx_posts_status_created (status, created_at),
  INDEX idx_posts_category (category_id),
  INDEX idx_posts_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. Comments Table
-- ----------------------------------------------------------------------------
CREATE TABLE comments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  post_id INT NOT NULL,
  user_id INT NOT NULL,
  comment_text TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_comments_post
    FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
  CONSTRAINT fk_comments_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_comments_post_created (post_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Seed Categories (5 Core Topics)
-- ----------------------------------------------------------------------------
INSERT INTO categories (id, category_name, description) VALUES
  (1, 'Technology', 'Hardware architecture, open standards, cloud systems, and the infrastructure shaping modern society.'),
  (2, 'Programming', 'Software craftsmanship, type systems, distributed backends, testing discipline, and readable code.'),
  (3, 'Education', 'Deep learning habits, technical pedagogy, mental models, and building lasting intellectual foundations.'),
  (4, 'Lifestyle', 'Intentional creative routines, calm workspaces, analog tools, and sustainable focus.'),
  (5, 'Artificial Intelligence', 'Practical machine learning systems, evaluation rigor, retrieval architectures, and human-centered interfaces.');

-- ----------------------------------------------------------------------------
-- Seed Editorial Authors
-- Note: Sample editorial author profiles have empty password strings ('') so
-- no hardcoded demo passwords exist. Register a new account in the UI or claim
-- the Admin role on first launch.
-- ----------------------------------------------------------------------------
INSERT INTO users (id, name, email, password, role, bio, created_at) VALUES
  (1, 'Elena Vance', 'elena.vance@ykblogs.editorial', '', 'user', 'Principal systems writer covering software architecture, resilient web tooling, and technical craft.', '2026-10-02 09:00:00'),
  (2, 'Marcus Thorne', 'marcus.thorne@ykblogs.editorial', '', 'user', 'Machine learning researcher and educator focused on reliable reasoning systems and human-in-the-loop workflows.', '2026-10-08 11:30:00'),
  (3, 'Priya Nair', 'priya.nair@ykblogs.editorial', '', 'user', 'Curriculum designer and full-stack engineer exploring how deliberate practice transforms engineering teams.', '2026-10-14 14:15:00'),
  (4, 'Julian Mercer', 'julian.mercer@ykblogs.editorial', '', 'user', 'Essayist writing about calm technology, studio workflows, and the architecture of deep concentration.', '2026-10-20 08:45:00');

-- ----------------------------------------------------------------------------
-- Seed 10 Sample Blog Posts
-- ----------------------------------------------------------------------------
INSERT INTO posts (id, user_id, title, description, content, image, category_id, status, is_featured, created_at, updated_at) VALUES
  (
    1,
    1,
    'The Quiet Return of Intentional Long-Form Writing on the Web',
    'Why thoughtful readers are leaving algorithmic feeds behind in favor of calm, enduring publications built around clarity and depth.',
    '## Beyond the Infinite Scroll\n\nFor nearly a decade, online publishing optimized for velocity over permanence. Paragraphs shrank to fragments, nuance gave way to outrage, and every article competed with a dozen notification badges sitting inches away.\n\nYet a quieter shift is underway. Engineers, educators, and independent researchers are rediscovering the power of the **self-contained essay**—a piece of writing designed to still make sense three years after it was published.\n\n### Three Principles of Durable Technical Writing\n\n1. **Lead with a concrete question.** Great essays do not open with sweeping generalizations; they name a tension the reader has already felt.\n2. **Respect typography and measure.** A comfortable 68-character column width reduces cognitive fatigue far more than any flashy visual effect.\n3. **Invite considered dialogue.** Thoughtful comment threads turn a static monograph into a living seminar room.\n\n> Writing is how we discover what we actually think. Publishing is how we invite others to sharpen it.\n\nWhen platforms prioritize calm reading environments and clean structure, both writers and readers slow down enough to do real thinking.',
    '/src/assets/images/hero_editorial_study_1797000504249.jpg',
    1,
    'published',
    1,
    '2026-11-28 09:30:00',
    '2026-11-28 09:30:00'
  ),
  (
    2,
    2,
    'Designing Retrieval Systems That Know When to Say I Do Not Know',
    'Practical architectural patterns for building grounded AI workflows with calibrated confidence, clear citations, and zero silent hallucinations.',
    '## The Illusion of Fluency\n\nModern language models are remarkably articulate even when their underlying evidence is thin. In production applications, fluent guesswork is often worse than an explicit refusal because it erodes user trust quietly.\n\n### Grounding Every Claim in Verifiable Context\n\nA reliable retrieval-augmented system treats generation as the final step of a disciplined pipeline:\n\n- **Hybrid indexing:** Combine dense semantic vectors with exact keyword matching so product codes, dates, and identifiers are never blurred.\n- **Threshold gating:** Measure cosine similarity and reranker margins before passing context to the synthesizer.\n- **Inline attribution:** Require every factual sentence to reference a specific retrieved passage.\n\n```ts\nexport function shouldAbstain(scores: number[], minConfidence = 0.68): boolean {\n  if (scores.length === 0) return true;\n  return Math.max(...scores) < minConfidence;\n}\n```\n\nWhen interfaces surface uncertainty transparently, users treat the tool as a dependable research partner rather than an oracle.',
    '/src/assets/images/thumb_ai_systems_1797000503414.jpg',
    5,
    'published',
    1,
    '2026-11-25 14:10:00',
    '2026-11-25 14:10:00'
  ),
  (
    3,
    1,
    'Parameterized Queries, Type Boundaries, and Boring Security',
    'How simple structural habits in Express and relational databases eliminate entire classes of production vulnerabilities before code review.',
    '## Security as Architecture, Not Afterthought\n\nMost serious web vulnerabilities do not stem from exotic zero-days. They come from mundane shortcuts: string-concatenated SQL, tokens tucked into browser storage where scripts can read them, or routes that trust a client-supplied user ID.\n\n### Four Habits Worth Making Automatic\n\n- **Always bind parameters.** Whether using `mysql2` or any relational driver, pass values as bound parameters (`?`) rather than interpolated strings.\n- **Verify ownership on the server.** Never assume a client form only submits records belonging to the signed-in user; check `user_id = ?` in your controller.\n- **Hash with deliberate work factors.** Passwords belong inside `bcrypt` with an explicit salt round cost, never fast digests.\n- **Separate public and private configuration.** Keep signing keys and database credentials exclusively in server environment variables.\n\nGood security feels boring when you write it—and priceless when your application scales.',
    '/src/assets/images/thumb_programming_craft_1797000503693.jpg',
    2,
    'published',
    1,
    '2026-11-21 16:45:00',
    '2026-11-21 16:45:00'
  ),
  (
    4,
    3,
    'The Case for Learning Foundations Before Frameworks',
    'Why students who understand HTTP, SQL, and DOM fundamentals adapt effortlessly across every wave of frontend and backend tooling.',
    '## Frameworks Change, Protocols Endure\n\nEvery eighteen months, a new meta-framework promises to make yesterday''s stack obsolete. Beginners often feel trapped on a treadmill, memorizing boilerplate before they understand what a request header actually carries.\n\n### What Stays Constant Across Decades\n\nIn our engineering cohorts, learners who spend their first month building directly on **HTTP verbs, relational tables, and semantic HTML** consistently outperform peers who jump straight into high-level abstractions.\n\n- Understanding `JOIN`s and foreign keys makes every ORM intuitive.\n- Knowing how JWT signatures and middleware chains operate turns authentication from magic into plain logic.\n- Writing clean CSS layout primitives before reaching for heavy component kits makes responsive design second nature.\n\n> Depth at the foundation buys speed at the surface for the rest of your career.',
    '/src/assets/images/thumb_education_archive_1797000503101.jpg',
    3,
    'published',
    0,
    '2026-11-18 10:20:00',
    '2026-11-18 10:20:00'
  ),
  (
    5,
    4,
    'Morning Rituals for Deep Work in an Always-Online Studio',
    'Designing physical and digital boundaries so the first two hours of your day belong to original creation rather than reactive inbox triage.',
    '## Protecting the First Ninety Minutes\n\nMost knowledge workers lose their sharpest cognitive hours before 9:30 AM. Opening chat threads and dashboards immediately trains the brain to respond to everyone else''s urgency.\n\n### A Sustainable Desk Protocol\n\nOver the past year, keeping a simple analog notebook beside my keyboard transformed how I start work:\n\n1. **Define one deliverable the night before.** Ambiguity invites procrastination.\n2. **Brew coffee before opening a browser.** Ten quiet minutes of paper outlining beats an hour of tab-switching.\n3. **Batch communication twice daily.** Real emergencies are rare; perceived emergencies are constant.\n\nCalm productivity is not about doing more tasks—it is about leaving room for work that actually matters.',
    '/src/assets/images/thumb_lifestyle_focus_1797000502739.jpg',
    4,
    'published',
    0,
    '2026-11-15 08:05:00',
    '2026-11-15 08:05:00'
  ),
  (
    6,
    1,
    'Precision Hardware Meets Software Restraint in Modern Interfaces',
    'What camera optics and tactile instruments teach software designers about clarity, latency budgets, and visual hierarchy.',
    '## Lessons from Physical Instruments\n\nPick up a well-machined rangefinder camera and every control communicates its purpose without a manual. Aperture rings click at deliberate detents; nothing wobbles, nothing competes for attention.\n\n### Translating Tactile Restraint to the Screen\n\nWeb software often suffers from the opposite impulse—adding floating badges, pulsing indicators, and nested boxes until the user cannot tell where to look first.\n\n- **Limit elevation to one layer.** Let whitespace and hairline dividers establish structure.\n- **Keep controls single-line and predictable.** Users scan faster when buttons use plain verbs.\n- **Respect motion budgets.** Transitions under 180 milliseconds feel responsive; sluggish choreography feels theatrical.\n\nThe best digital tools disappear into the task just like a finely calibrated lens.',
    '/src/assets/images/thumb_tech_design_1797000503951.jpg',
    1,
    'published',
    0,
    '2026-11-11 13:40:00',
    '2026-11-11 13:40:00'
  ),
  (
    7,
    2,
    'Evaluating Small Language Models for Edge and Offline Workflows',
    'Benchmarks, quantization trade-offs, and practical latency measurements when running compact models directly on local hardware.',
    '## Intelligence Closer to the User\n\nNot every task requires a frontier data-center model. Classification, summarization of personal notes, and local semantic indexing increasingly run comfortably on laptop silicon.\n\n### What Actually Matters in Local Benchmarks\n\nInstead of chasing generic leaderboard scores, evaluate compact models on **your real task distribution**:\n\n- **4-bit vs 8-bit quantization:** Measure structured JSON adherence, not only perplexity.\n- **Time to first token:** Interactive tools feel broken beyond 400ms of startup lag.\n- **Memory headroom:** Leave room for the browser, editor, and database running alongside the model.\n\nCompact local models paired with clean UI affordances unlock private, zero-latency experiences.',
    '',
    5,
    'published',
    0,
    '2026-11-08 17:25:00',
    '2026-11-08 17:25:00'
  ),
  (
    8,
    3,
    'Why Small Engineering Teams Outship Monolithic Organizations',
    'Clear ownership, low coordination overhead, and direct feedback loops with real users explain why three focused builders move faster than thirty.',
    '## Coordination Tax Is Real\n\nAdding engineers to a project rarely scales output linearly. Every extra handoff introduces alignment meetings, ambiguous ownership, and defensive abstractions.\n\n### How Small Teams Keep Momentum\n\n- **Shared context:** Everyone understands both the database schema and the user interface.\n- **End-to-end accountability:** The person who ships the API route also sees how it behaves under real error states.\n- **Shorter feedback cycles:** Shipping small, testable slices daily beats month-long integration freezes.\n\nWhen clarity replaces bureaucracy, software stays simpler and teams stay energized.',
    '',
    2,
    'published',
    0,
    '2026-11-04 12:00:00',
    '2026-11-04 12:00:00'
  ),
  (
    9,
    3,
    'Teaching Code Review as Mentorship Rather Than Gatekeeping',
    'Practical ways senior developers can turn pull request feedback into high-leverage learning moments for growing teams.',
    '## Tone Shapes Engineering Culture\n\nA code review comment can either teach an enduring architectural principle or train a junior teammate to write overly cautious code out of fear of nitpicks.\n\n### A Better Checklist for Reviewers\n\n1. **Separate blockers from preferences.** Prefix stylistic suggestions clearly so authors know what truly affects correctness.\n2. **Explain the why.** Linking a one-sentence rationale about race conditions or query indexes compounds team knowledge.\n3. **Highlight strong patterns.** Recognizing clean decomposition reinforces good habits faster than red ink alone.\n\nHealthy review culture builds both safer software and more confident engineers.',
    '',
    3,
    'published',
    0,
    '2026-10-30 15:50:00',
    '2026-10-30 15:50:00'
  ),
  (
    10,
    4,
    'Digital Minimalism for Writers: Curating Tools That Stay Out of the Way',
    'Pruning notification noise, consolidating notes into plain Markdown, and building a distraction-free writing environment.',
    '## Plain Text Outlives Every App\n\nWriters spend countless hours migrating highlights between proprietary note apps, chasing the illusion that a new sidebar will produce better prose.\n\n### Choosing Longevity Over Novelty\n\nMarkdown files, clean relational databases, and focused web editors share one virtue: **portability**. When your words are not locked inside fragile formatting widgets, you spend your energy on ideas rather than maintenance.\n\n- Keep one inbox for raw fragments and one studio for finished drafts.\n- Turn off non-human notifications completely.\n- Measure your week by finished essays, not saved bookmarks.\n\nSimplicity is the sharpest creative advantage you can build.',
    '',
    4,
    'published',
    0,
    '2026-10-25 11:15:00',
    '2026-10-25 11:15:00'
  );

-- ----------------------------------------------------------------------------
-- Seed Sample Comments
-- ----------------------------------------------------------------------------
INSERT INTO comments (post_id, user_id, comment_text, created_at) VALUES
  (1, 2, 'The point about a 68-character reading measure resonates deeply. Calm typography changes how carefully people read technical arguments.', '2026-11-28 11:15:00'),
  (1, 3, 'Completely agree—our student workshops saw dramatically better comprehension once we moved away from cluttered slide decks to long-form guides.', '2026-11-28 14:40:00'),
  (2, 1, 'Threshold gating plus inline passage citations is one of the cleanest ways to turn raw LLM output into dependable product engineering.', '2026-11-25 16:00:00'),
  (3, 4, 'Boring security is the highest compliment in backend engineering. Server-side ownership checks save teams from so many subtle bugs.', '2026-11-22 09:20:00'),
  (4, 2, 'Teaching HTTP and SQL first is timeless advice. Every abstraction makes ten times more sense once you see what runs underneath.', '2026-11-18 15:05:00'),
  (5, 3, 'Defining tomorrow''s primary task before closing my laptop has been the single highest-leverage habit in my week.', '2026-11-15 12:30:00');
