import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

const DB_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DB_DIR, "miwedi.db");

declare global {
  var __miwediDb: DatabaseSync | undefined;
  var __miwediDbInitialized: boolean | undefined;
}

export function getDb(): DatabaseSync {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  if (!global.__miwediDb) {
    global.__miwediDb = new DatabaseSync(DB_PATH);
    global.__miwediDb.exec("PRAGMA journal_mode = WAL;");
    global.__miwediDb.exec("PRAGMA foreign_keys = ON;");
    global.__miwediDb.exec("PRAGMA cache_size = -8000;");
    global.__miwediDb.exec("PRAGMA mmap_size = 0;");
  }
  if (!global.__miwediDbInitialized) {
    initSchema(global.__miwediDb);
    global.__miwediDbInitialized = true;
  }
  return global.__miwediDb;
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS templates (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      product TEXT NOT NULL DEFAULT 'thiep',
      kind TEXT NOT NULL DEFAULT 'thiep-doc',
      orientation TEXT NOT NULL DEFAULT 'doc',
      colors_json TEXT NOT NULL DEFAULT '[]',
      category TEXT NOT NULL DEFAULT '',
      featured INTEGER NOT NULL DEFAULT 0,
      thumbnail_url TEXT NOT NULL DEFAULT '',
      preview_url TEXT NOT NULL DEFAULT '',
      view_count INTEGER NOT NULL DEFAULT 0,
      reuse_count INTEGER NOT NULL DEFAULT 0,
      like_count INTEGER NOT NULL DEFAULT 0,
      description TEXT NOT NULL DEFAULT '',
      features_json TEXT NOT NULL DEFAULT '[]',
      fonts_css TEXT NOT NULL DEFAULT '',
      canvas_html TEXT NOT NULL DEFAULT '',
      meta_json TEXT NOT NULL DEFAULT '{}',
      music_json TEXT NOT NULL DEFAULT 'null',
      nav_json TEXT NOT NULL DEFAULT '{}',
      qr_accounts_json TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'published',
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      template_id TEXT NOT NULL DEFAULT '',
      name TEXT NOT NULL,
      groom_name TEXT NOT NULL DEFAULT '',
      bride_name TEXT NOT NULL DEFAULT '',
      wedding_date TEXT NOT NULL DEFAULT '',
      venue TEXT NOT NULL DEFAULT '',
      owner_name TEXT NOT NULL DEFAULT '',
      owner_email TEXT NOT NULL DEFAULT '',
      plan TEXT NOT NULL DEFAULT 'trial',
      is_community INTEGER NOT NULL DEFAULT 1,
      thumbnail_url TEXT NOT NULL DEFAULT '',
      preview_url TEXT NOT NULL DEFAULT '',
      view_count INTEGER NOT NULL DEFAULT 0,
      like_count INTEGER NOT NULL DEFAULT 0,
      reuse_count INTEGER NOT NULL DEFAULT 0,
      comment_count INTEGER NOT NULL DEFAULT 0,
      fonts_css TEXT NOT NULL DEFAULT '',
      canvas_html TEXT NOT NULL DEFAULT '',
      custom_data_json TEXT NOT NULL DEFAULT '{}',
      music_json TEXT NOT NULL DEFAULT 'null',
      nav_json TEXT NOT NULL DEFAULT '{}',
      qr_accounts_json TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS rsvps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id TEXT NOT NULL,
      guest_name TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      side TEXT NOT NULL DEFAULT 'Nhà chung',
      attendance TEXT NOT NULL DEFAULT 'attending',
      guest_count INTEGER NOT NULL DEFAULT 1,
      session_label TEXT NOT NULL DEFAULT 'Tiệc chính',
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS wishes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id TEXT NOT NULL,
      author_name TEXT NOT NULL,
      message TEXT NOT NULL,
      signature_data TEXT NOT NULL DEFAULT '',
      gift_amount INTEGER NOT NULL DEFAULT 0,
      reply TEXT NOT NULL DEFAULT '',
      is_approved INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      picture TEXT NOT NULL DEFAULT '',
      rating INTEGER NOT NULL DEFAULT 5,
      content TEXT NOT NULL,
      is_featured INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'published',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS blogs (
      slug TEXT PRIMARY KEY,
      category TEXT NOT NULL DEFAULT 'bai-viet',
      title TEXT NOT NULL,
      excerpt TEXT NOT NULL DEFAULT '',
      cover_image TEXT NOT NULL DEFAULT '',
      content_html TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'published',
      views INTEGER NOT NULL DEFAULT 0,
      published_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pricing_plans (
      id INTEGER PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      badge TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      price INTEGER NOT NULL DEFAULT 0,
      sale_price INTEGER NOT NULL DEFAULT 0,
      duration TEXT NOT NULL DEFAULT '',
      specs_json TEXT NOT NULL DEFAULT '[]',
      active INTEGER NOT NULL DEFAULT 1,
      is_recommended INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL DEFAULT '',
      customer_email TEXT NOT NULL DEFAULT '',
      project_id TEXT NOT NULL DEFAULT '',
      plan_code TEXT NOT NULL DEFAULT 'thiep_pro',
      amount INTEGER NOT NULL DEFAULT 0,
      promo_code TEXT NOT NULL DEFAULT '',
      concierge_addon INTEGER NOT NULL DEFAULT 0,
      payment_status TEXT NOT NULL DEFAULT 'pending',
      fulfillment_status TEXT NOT NULL DEFAULT 'new',
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS promo_codes (
      code TEXT PRIMARY KEY,
      kind TEXT NOT NULL DEFAULT 'discount',
      discount_amount INTEGER NOT NULL DEFAULT 0,
      partner_name TEXT NOT NULL DEFAULT '',
      max_uses INTEGER NOT NULL DEFAULT 100,
      used_count INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      expires_at TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS partner_leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      studio_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      business_type TEXT NOT NULL DEFAULT 'Studio ảnh cưới',
      subdomain TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT 'user',
      plan TEXT NOT NULL DEFAULT 'trial',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_templates_product ON templates(product, status);
    CREATE INDEX IF NOT EXISTS idx_projects_community ON projects(is_community, status);
    CREATE INDEX IF NOT EXISTS idx_rsvps_project ON rsvps(project_id);
    CREATE INDEX IF NOT EXISTS idx_wishes_project ON wishes(project_id);
    CREATE INDEX IF NOT EXISTS idx_blogs_cat ON blogs(category, status);
  `);
}
