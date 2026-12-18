import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes, scryptSync } from 'node:crypto';
import { defaultSettings, seedAddons, seedCoupons, seedServices } from '../shared/catalog.js';

export { seedServices, seedAddons, seedCoupons };

const here = path.dirname(fileURLToPath(import.meta.url));

function resolveWritableDataDir(): string {
  const preferred = process.env.DATA_DIR || path.resolve(process.cwd(), 'data');
  try {
    fs.mkdirSync(preferred, { recursive: true });
    fs.accessSync(preferred, fs.constants.W_OK);
    return preferred;
  } catch {
    const fallback = path.join(os.tmpdir(), 'vantanthedev-data');
    fs.mkdirSync(fallback, { recursive: true });
    console.warn(`[DB] Data directory "${preferred}" is not writable; using ephemeral fallback "${fallback}".`);
    return fallback;
  }
}

const dataDir = resolveWritableDataDir();
export const db = new DatabaseSync(path.join(dataDir, 'vantanthedev.sqlite'));
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

const schemaCandidates = [
  path.join(here, 'schema.sql'),
  path.resolve(here, '../../server/schema.sql'),
  path.resolve(here, '../server/schema.sql'),
  path.resolve(process.cwd(), 'server/schema.sql'),
  path.resolve(process.cwd(), 'dist-server/server/schema.sql')
];
const schemaPath = schemaCandidates.find(p => fs.existsSync(p));
if (schemaPath) {
  db.exec(fs.readFileSync(schemaPath, 'utf8'));
} else {
  console.warn('[DB] schema.sql not found in candidates; relying on existing database tables.');
}

// Ensure analytics_events table exists even when upgrading older DBs
db.exec(`
  CREATE TABLE IF NOT EXISTS analytics_events (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    visitor_hash TEXT NOT NULL,
    user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    event_type TEXT NOT NULL DEFAULT 'page_view' CHECK (event_type IN ('page_view','event','web_vitals')),
    event_name TEXT NOT NULL,
    path TEXT NOT NULL,
    page_title TEXT,
    referrer_host TEXT,
    utm_source TEXT,
    utm_medium TEXT,
    utm_campaign TEXT,
    device_type TEXT NOT NULL DEFAULT 'desktop',
    browser TEXT NOT NULL DEFAULT 'Other',
    os TEXT NOT NULL DEFAULT 'Other',
    screen_res TEXT,
    language TEXT,
    country TEXT,
    duration_ms INTEGER,
    meta_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS analytics_created_idx ON analytics_events(created_at DESC);
  CREATE INDEX IF NOT EXISTS analytics_type_path_idx ON analytics_events(event_type, path, created_at DESC);
  CREATE INDEX IF NOT EXISTS analytics_visitor_idx ON analytics_events(visitor_hash, created_at DESC);
  CREATE INDEX IF NOT EXISTS analytics_session_idx ON analytics_events(session_id, created_at DESC);
`);

export function ensureColumns() {
  const tableCols = (table: string) => {
    try {
      const rows = db.prepare(`PRAGMA table_info(${table})`).all() as any[];
      return new Set(rows.map(r => r.name));
    } catch {
      return new Set<string>();
    }
  };

  const orderCols = tableCols('orders');
  if (orderCols.size > 0) {
    if (!orderCols.has('subtotal')) db.exec('ALTER TABLE orders ADD COLUMN subtotal INTEGER NOT NULL DEFAULT 0');
    if (!orderCols.has('discount_amount')) db.exec('ALTER TABLE orders ADD COLUMN discount_amount INTEGER NOT NULL DEFAULT 0');
    if (!orderCols.has('coupon_code')) db.exec('ALTER TABLE orders ADD COLUMN coupon_code TEXT');
    if (!orderCols.has('payment_method')) db.exec("ALTER TABLE orders ADD COLUMN payment_method TEXT NOT NULL DEFAULT 'vietqr'");
    if (!orderCols.has('payment_reference')) db.exec('ALTER TABLE orders ADD COLUMN payment_reference TEXT');
  }

  const userCols = tableCols('users');
  if (userCols.size > 0) {
    if (!userCols.has('phone')) db.exec('ALTER TABLE users ADD COLUMN phone TEXT');
    if (!userCols.has('company')) db.exec('ALTER TABLE users ADD COLUMN company TEXT');
    if (!userCols.has('google_id')) db.exec('ALTER TABLE users ADD COLUMN google_id TEXT');
    if (!userCols.has('avatar_url')) db.exec('ALTER TABLE users ADD COLUMN avatar_url TEXT');
  }

  const svcCols = tableCols('services');
  if (svcCols.size > 0) {
    if (!svcCols.has('includes_json')) db.exec("ALTER TABLE services ADD COLUMN includes_json TEXT NOT NULL DEFAULT '[]'");
    if (!svcCols.has('excludes_json')) db.exec("ALTER TABLE services ADD COLUMN excludes_json TEXT NOT NULL DEFAULT '[]'");
    if (!svcCols.has('faqs_json')) db.exec("ALTER TABLE services ADD COLUMN faqs_json TEXT NOT NULL DEFAULT '[]'");
  }

  const pkgCols = tableCols('packages');
  if (pkgCols.size > 0) {
    if (!pkgCols.has('tier')) db.exec("ALTER TABLE packages ADD COLUMN tier TEXT NOT NULL DEFAULT 'standard'");
  }

  const msgCols = tableCols('messages');
  if (msgCols.size > 0) {
    if (!msgCols.has('attachment_url')) db.exec('ALTER TABLE messages ADD COLUMN attachment_url TEXT');
  }

  const notifCols = tableCols('notifications');
  if (notifCols.size > 0) {
    if (!notifCols.has('link')) db.exec('ALTER TABLE notifications ADD COLUMN link TEXT');
  }
}
ensureColumns();

export function transaction<T>(work: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  return `scrypt:${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
}

export function purgeFakeData() {
  transaction(() => {
    db.prepare("DELETE FROM messages WHERE sender_id = 'user-customer-nam' OR order_id IN (SELECT id FROM orders WHERE user_id = 'user-customer-nam' OR id IN ('ord-demo-01', 'ord-demo-02', 'ord-demo-03'))").run();
    db.prepare("DELETE FROM order_files WHERE user_id = 'user-customer-nam' OR order_id IN (SELECT id FROM orders WHERE user_id = 'user-customer-nam' OR id IN ('ord-demo-01', 'ord-demo-02', 'ord-demo-03'))").run();
    db.prepare("DELETE FROM reviews WHERE user_id = 'user-customer-nam' OR order_id IN (SELECT id FROM orders WHERE user_id = 'user-customer-nam' OR id IN ('ord-demo-01', 'ord-demo-02', 'ord-demo-03')) OR id = 'rev-demo-01'").run();
    db.prepare("DELETE FROM favorites WHERE user_id = 'user-customer-nam'").run();
    db.prepare("DELETE FROM notifications WHERE user_id = 'user-customer-nam'").run();
    db.prepare("DELETE FROM audit_logs WHERE actor_id = 'user-customer-nam'").run();
    db.prepare("DELETE FROM sessions WHERE user_id = 'user-customer-nam'").run();
    db.prepare("DELETE FROM password_resets WHERE user_id = 'user-customer-nam'").run();
    db.prepare("DELETE FROM orders WHERE user_id = 'user-customer-nam' OR id IN ('ord-demo-01', 'ord-demo-02', 'ord-demo-03')").run();
    db.prepare("DELETE FROM users WHERE id = 'user-customer-nam' OR email = 'khachhang@example.com'").run();
  });
}

export function seed() {
  purgeFakeData();

  transaction(() => {
    // 1. Seed VanTanTheDEV Studio / VTD Studio Admin Account
    const adminEmail = 'admin@vtdstudio.vn';
    const adminCheck = db.prepare("SELECT id FROM users WHERE id = 'user-admin-vt' OR email IN (?, 'admin@studiovtd.vn', 'admin@vantanthedev.com')").get(adminEmail) as any;
    if (!adminCheck) {
      db.prepare(`
        INSERT INTO users (id, email, name, password_hash, role, phone, company)
        VALUES (?, ?, ?, ?, 'admin', ?, ?)
      `).run('user-admin-vt', adminEmail, 'Ban Quản trị VTD Studio', hashPassword('Admin@2026!'), '+84 901 234 567', 'VanTanTheDEV Studio');
    } else {
      db.prepare(`UPDATE users SET email = ?, name = 'Ban Quản trị VTD Studio', company = 'VanTanTheDEV Studio' WHERE id = ?`).run(adminEmail, adminCheck.id);
    }

    // 2. Seed Technical & Customer Support Team Account
    const supportEmail = 'support@vtdstudio.vn';
    const supportCheck = db.prepare("SELECT id FROM users WHERE id = 'user-support-team' OR email IN (?, 'support@studiovtd.vn', 'support@vantanthedev.com')").get(supportEmail) as any;
    if (!supportCheck) {
      db.prepare(`
        INSERT INTO users (id, email, name, password_hash, role, phone, company)
        VALUES (?, ?, ?, ?, 'admin', ?, ?)
      `).run('user-support-team', supportEmail, 'Đội ngũ Kỹ thuật VTD Studio', hashPassword('Support@2026!'), '+84 901 234 568', 'VanTanTheDEV Studio');
    } else {
      db.prepare(`UPDATE users SET email = ?, name = 'Đội ngũ Kỹ thuật VTD Studio', company = 'VanTanTheDEV Studio' WHERE id = ?`).run(supportEmail, supportCheck.id);
    }

    // 3. Seed Services & Packages
    const insertService = db.prepare(`
      INSERT INTO services 
      (id, slug, title, category, summary, description, starting_price, delivery_days, stack_json, includes_json, excludes_json, faqs_json, featured, published)
      VALUES (@id, @slug, @title, @category, @summary, @description, @starting_price, @delivery_days, @stack_json, @includes_json, @excludes_json, @faqs_json, @featured, 1)
      ON CONFLICT(id) DO UPDATE SET
        slug=excluded.slug,
        title=excluded.title,
        category=excluded.category,
        summary=excluded.summary,
        description=excluded.description,
        starting_price=excluded.starting_price,
        delivery_days=excluded.delivery_days,
        stack_json=excluded.stack_json,
        includes_json=excluded.includes_json,
        excludes_json=excluded.excludes_json,
        faqs_json=excluded.faqs_json,
        featured=excluded.featured,
        published=excluded.published
    `);

    const insertPackage = db.prepare(`
      INSERT INTO packages 
      (id, service_id, name, tier, price, delivery_days, revisions, features_json, popular)
      VALUES (@id, @service_id, @name, @tier, @price, @delivery_days, @revisions, @features_json, @popular)
      ON CONFLICT(id) DO UPDATE SET
        service_id=excluded.service_id,
        name=excluded.name,
        tier=excluded.tier,
        price=excluded.price,
        delivery_days=excluded.delivery_days,
        revisions=excluded.revisions,
        features_json=excluded.features_json,
        popular=excluded.popular
    `);

    for (const s of seedServices) {
      insertService.run({
        id: s.id,
        slug: s.slug,
        title: s.title,
        category: s.category,
        summary: s.summary,
        description: s.description,
        starting_price: s.starting_price,
        delivery_days: s.delivery_days,
        stack_json: JSON.stringify(s.stack),
        includes_json: JSON.stringify(s.includes),
        excludes_json: JSON.stringify(s.excludes),
        faqs_json: JSON.stringify(s.faqs),
        featured: s.featured
      });

      s.packages.forEach((p, idx) => {
        insertPackage.run({
          id: `${s.id}-pkg-${idx + 1}`,
          service_id: s.id,
          name: p.name,
          tier: p.tier,
          price: p.price,
          delivery_days: p.days,
          revisions: p.revisions,
          features_json: JSON.stringify(p.features),
          popular: p.popular
        });
      });
    }

    // 4. Seed Addons
    const insAddon = db.prepare(`
      INSERT INTO addons (id, title, description, price, delivery_days, active)
      VALUES (?, ?, ?, ?, ?, 1)
      ON CONFLICT(id) DO UPDATE SET
        title=excluded.title,
        description=excluded.description,
        price=excluded.price,
        delivery_days=excluded.delivery_days,
        active=excluded.active
    `);
    for (const a of seedAddons) {
      insAddon.run(...a);
    }

    // 5. Seed Coupons
    const insCoupon = db.prepare(`
      INSERT INTO coupons (id, code, discount_type, discount_value, min_order_amount, max_discount, usage_limit, times_used, active)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        code=excluded.code,
        discount_type=excluded.discount_type,
        discount_value=excluded.discount_value,
        min_order_amount=excluded.min_order_amount,
        max_discount=excluded.max_discount,
        usage_limit=excluded.usage_limit,
        active=excluded.active
    `);
    for (const c of seedCoupons) {
      insCoupon.run(...c);
    }

    // 6. Seed Site Settings (preserve admin custom edits while upgrading legacy personal defaults)
    const insSetting = db.prepare(`
      INSERT INTO settings (key, value) VALUES (?, ?)
      ON CONFLICT(key) DO NOTHING
    `);
    for (const [k, v] of defaultSettings) {
      insSetting.run(k, v);
    }
    db.prepare("UPDATE settings SET value = 'VTD STUDIO' WHERE key = 'vietqr_name' AND value IN ('NGUYEN VAN TAN', 'STUDIO VTD')").run();
    db.prepare("UPDATE settings SET value = 'contact@vtdstudio.vn' WHERE key = 'contact_email' AND value IN ('contact@vantanthedev.com', 'contact@studiovtd.vn')").run();
    db.prepare("UPDATE settings SET value = 'support@vtdstudio.vn' WHERE key = 'support_email' AND value IN ('support@vantanthedev.com', 'support@studiovtd.vn')").run();
    db.prepare("UPDATE settings SET value = ? WHERE key = 'hero_subtitle' AND (value LIKE '%VanTanTheDEV%' OR value LIKE '%Studio VTD%')").run(defaultSettings[2][1]);
  });
}

seed();
