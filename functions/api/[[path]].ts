import { Hono } from 'hono';
import type { Context, Next } from 'hono';
import { cors } from 'hono/cors';
import { z } from 'zod';
import { zValidator } from '@hono/zod-validator';

type Bindings = {
  DB: D1Database;
  JWT_SECRET?: string;
};

type User = {
  id: number;
  username: string;
  role: 'user' | 'admin';
  disabled: number;
};

type Variables = {
  user: User;
};

const app = new Hono<{ Bindings: Bindings; Variables: Variables }>().basePath('/api');
const itemSchema = z.object({
  title: z.string().min(1).max(80),
  type: z.enum(['图书', '课程', '电影', '文章']),
  status: z.enum(['想看', '进行中', '已完成']),
  rating: z.number().int().min(0).max(5),
  cover_url: z.string().max(500).optional().default(''),
  priority: z.enum(['低', '普通', '高']).optional().default('普通'),
  source_url: z.string().max(300).optional().default(''),
  finish_date: z.string().max(20).optional().default(''),
  note: z.string().max(500).optional().default('')
});

const authSchema = z.object({
  username: z.string().min(3).max(24),
  password: z.string().min(6).max(48)
});

const userUpdateSchema = z.object({
  role: z.enum(['user', 'admin']),
  disabled: z.boolean()
});

app.use('*', cors());

let schemaReady = false;

async function ensureSchema(db: D1Database) {
  if (schemaReady) return;
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'user',
        disabled INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      )`
    )
    .run();
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        type TEXT NOT NULL,
        status TEXT NOT NULL,
        rating INTEGER NOT NULL DEFAULT 0,
        cover_url TEXT,
        priority TEXT NOT NULL DEFAULT '普通',
        source_url TEXT,
        finish_date TEXT,
        note TEXT,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )`
    )
    .run();
  await db.prepare('CREATE INDEX IF NOT EXISTS idx_items_user_id ON items(user_id)').run();
  await db.prepare('CREATE INDEX IF NOT EXISTS idx_items_type ON items(type)').run();
  await db.prepare('CREATE INDEX IF NOT EXISTS idx_items_status ON items(status)').run();
  const columns = await db.prepare('PRAGMA table_info(items)').all<{ name: string }>();
  const names = new Set(columns.results.map((column) => column.name));
  if (!names.has('cover_url')) await db.prepare('ALTER TABLE items ADD COLUMN cover_url TEXT').run();
  if (!names.has('priority')) await db.prepare("ALTER TABLE items ADD COLUMN priority TEXT NOT NULL DEFAULT '普通'").run();
  if (!names.has('source_url')) await db.prepare('ALTER TABLE items ADD COLUMN source_url TEXT').run();
  if (!names.has('finish_date')) await db.prepare('ALTER TABLE items ADD COLUMN finish_date TEXT').run();
  const defaultAdmin = await db.prepare('SELECT id FROM users WHERE username = ?').bind('admin').first<{ id: number }>();
  if (!defaultAdmin) {
    await db
      .prepare('INSERT INTO users (username, password_hash, role, disabled) VALUES (?, ?, ?, 0)')
      .bind('admin', await hashPassword('Admin123456'), 'admin')
      .run();
  }
  schemaReady = true;
}

app.use('*', async (c, next) => {
  await ensureSchema(c.env.DB);
  await next();
});

function base64Url(input: ArrayBuffer | string) {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : new Uint8Array(input);
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function hashPassword(password: string) {
  const bytes = new TextEncoder().encode(password);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function signToken(env: Bindings, user: User) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64Url(
    JSON.stringify({
      sub: String(user.id),
      username: user.username,
      role: user.role,
      iat: now,
      exp: now + 60 * 60 * 24 * 7
    })
  );
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(env.JWT_SECRET || 'lumashelf-local-dev-secret'),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${header}.${payload}`));
  return `${header}.${payload}.${base64Url(signature)}`;
}

async function verifyToken(env: Bindings, token: string) {
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Invalid token');
  const [header, payload, signature] = parts;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(env.JWT_SECRET || 'lumashelf-local-dev-secret'),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const expected = base64Url(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${header}.${payload}`)));
  if (signature !== expected) throw new Error('Invalid signature');
  const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
  const json = atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '='));
  const data = JSON.parse(json) as { sub: string; exp: number };
  if (data.exp < Math.floor(Date.now() / 1000)) throw new Error('Expired token');
  return data;
}

async function getUserById(db: D1Database, id: number) {
  return db
    .prepare('SELECT id, username, role, disabled, created_at FROM users WHERE id = ?')
    .bind(id)
    .first<User & { created_at: string }>();
}

async function requireAuth(c: Context<{ Bindings: Bindings; Variables: Variables }>, next: Next) {
  const header = c.req.header('Authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return c.json({ message: '请先登录' }, 401);

  try {
    const payload = await verifyToken(c.env, token);
    const user = await getUserById(c.env.DB, Number(payload.sub));
    if (!user || user.disabled) return c.json({ message: '账号不可用' }, 401);
    c.set('user', user);
    await next();
  } catch {
    return c.json({ message: '登录状态已失效' }, 401);
  }
}

async function requireAdmin(c: Context<{ Bindings: Bindings; Variables: Variables }>, next: Next) {
  const user = c.get('user');
  if (user.role !== 'admin') return c.json({ message: '需要管理员权限' }, 403);
  await next();
}

app.post('/auth/register', zValidator('json', authSchema), async (c) => {
  const body = c.req.valid('json');
  const passwordHash = await hashPassword(body.password);
  const countRow = await c.env.DB.prepare('SELECT COUNT(*) as count FROM users').first<{ count: number }>();
  const role = countRow?.count === 0 ? 'admin' : 'user';
  let userId = 0;

  try {
    const result = await c.env.DB.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)')
      .bind(body.username, passwordHash, role)
      .run();
    userId = Number(result.meta.last_row_id);
  } catch {
    return c.json({ message: '用户名已存在' }, 409);
  }

  const user = await getUserById(c.env.DB, userId);
  if (!user) return c.json({ message: '注册失败，用户记录未找到' }, 500);
  return c.json({ token: await signToken(c.env, user), user });
});

app.post('/auth/login', zValidator('json', authSchema), async (c) => {
  const body = c.req.valid('json');
  const passwordHash = await hashPassword(body.password);
  const user = await c.env.DB.prepare(
    'SELECT id, username, role, disabled FROM users WHERE username = ? AND password_hash = ?'
  )
    .bind(body.username, passwordHash)
    .first<User>();

  if (!user || user.disabled) return c.json({ message: '用户名或密码错误' }, 401);
  return c.json({ token: await signToken(c.env, user), user });
});

app.use('/auth/me', requireAuth);
app.get('/auth/me', (c) => c.json({ user: c.get('user') }));

app.use('/items/*', requireAuth);
app.use('/items', requireAuth);

app.get('/items', async (c) => {
  const user = c.get('user');
  const type = c.req.query('type');
  const status = c.req.query('status');
  const clauses = ['items.user_id = ?'];
  const values: unknown[] = [user.id];
  if (type) {
    clauses.push('items.type = ?');
    values.push(type);
  }
  if (status) {
    clauses.push('items.status = ?');
    values.push(status);
  }

  const { results } = await c.env.DB.prepare(
    `SELECT items.* FROM items WHERE ${clauses.join(' AND ')} ORDER BY items.updated_at DESC`
  )
    .bind(...values)
    .all();
  return c.json({ items: results });
});

app.post('/items', zValidator('json', itemSchema), async (c) => {
  const user = c.get('user');
  const body = c.req.valid('json');
  const result = await c.env.DB.prepare(
    `INSERT INTO items (user_id, title, type, status, rating, cover_url, priority, source_url, finish_date, note, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`
  )
    .bind(
      user.id,
      body.title,
      body.type,
      body.status,
      body.rating,
      body.cover_url,
      body.priority,
      body.source_url,
      body.finish_date,
      body.note
    )
    .run();
  const item = await c.env.DB.prepare('SELECT * FROM items WHERE id = ?').bind(result.meta.last_row_id).first();
  return c.json({ item }, 201);
});

app.get('/items/:id', async (c) => {
  const user = c.get('user');
  const id = Number(c.req.param('id'));
  const item = await c.env.DB.prepare('SELECT * FROM items WHERE id = ? AND user_id = ?').bind(id, user.id).first();
  if (!item) return c.json({ message: '收藏不存在' }, 404);
  return c.json({ item });
});

app.put('/items/:id', zValidator('json', itemSchema), async (c) => {
  const user = c.get('user');
  const id = Number(c.req.param('id'));
  const body = c.req.valid('json');
  const result = await c.env.DB.prepare(
    `UPDATE items
     SET title = ?, type = ?, status = ?, rating = ?, cover_url = ?, priority = ?, source_url = ?, finish_date = ?, note = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ? AND user_id = ?`
  )
    .bind(
      body.title,
      body.type,
      body.status,
      body.rating,
      body.cover_url,
      body.priority,
      body.source_url,
      body.finish_date,
      body.note,
      id,
      user.id
    )
    .run();
  if (!result.meta.changes) return c.json({ message: '收藏不存在' }, 404);
  const item = await c.env.DB.prepare('SELECT * FROM items WHERE id = ?').bind(id).first();
  return c.json({ item });
});

app.delete('/items/:id', async (c) => {
  const user = c.get('user');
  const id = Number(c.req.param('id'));
  const where = user.role === 'admin' ? 'id = ?' : 'id = ? AND user_id = ?';
  const values = user.role === 'admin' ? [id] : [id, user.id];
  const result = await c.env.DB.prepare(`DELETE FROM items WHERE ${where}`).bind(...values).run();
  if (!result.meta.changes) return c.json({ message: '收藏不存在' }, 404);
  return c.json({ ok: true });
});

app.use('/admin/*', requireAuth, requireAdmin);

app.get('/admin/users', async (c) => {
  const { results } = await c.env.DB.prepare(
    'SELECT id, username, role, disabled, created_at FROM users ORDER BY created_at DESC'
  ).all();
  return c.json({ users: results });
});

app.get('/admin/items', async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT items.*, users.username
     FROM items
     LEFT JOIN users ON users.id = items.user_id
     ORDER BY items.updated_at DESC`
  ).all();
  return c.json({ items: results });
});

app.put('/admin/users/:id', zValidator('json', userUpdateSchema), async (c) => {
  const current = c.get('user');
  const id = Number(c.req.param('id'));
  const body = c.req.valid('json');
  if (current.id === id && (body.disabled || body.role !== 'admin')) {
    return c.json({ message: '不能降低或禁用当前管理员账号' }, 400);
  }
  const result = await c.env.DB.prepare('UPDATE users SET role = ?, disabled = ? WHERE id = ?')
    .bind(body.role, body.disabled ? 1 : 0, id)
    .run();
  if (!result.meta.changes) return c.json({ message: '用户不存在' }, 404);
  const user = await getUserById(c.env.DB, id);
  return c.json({ user });
});

app.notFound((c) => c.json({ message: '接口不存在' }, 404));

export const onRequest: PagesFunction<Bindings> = (context) => app.fetch(context.request, context.env);
