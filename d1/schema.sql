-- Cloudflare D1 (SQLite) Schema for PlayCraft Pakistan E-Commerce
CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT DEFAULT '',
  image TEXT DEFAULT '',
  sort_order INTEGER DEFAULT 0,
  enabled INTEGER DEFAULT 1,
  accent_color TEXT DEFAULT '#1D4ED8'
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT DEFAULT '',
  regular_price REAL NOT NULL DEFAULT 0,
  discounted_price REAL,
  category_id TEXT NOT NULL,
  sku TEXT DEFAULT '',
  stock_quantity INTEGER DEFAULT 0,
  availability TEXT DEFAULT 'in_stock',
  status TEXT DEFAULT 'active',
  specifications_json TEXT DEFAULT '[]',
  highlights_json TEXT DEFAULT '[]',
  tags_json TEXT DEFAULT '[]',
  featured INTEGER DEFAULT 0,
  best_seller INTEGER DEFAULT 0,
  new_arrival INTEGER DEFAULT 0,
  recommended INTEGER DEFAULT 0,
  trending INTEGER DEFAULT 0,
  sale_badge TEXT DEFAULT '',
  variations_json TEXT DEFAULT '{"colors":[],"sizes":[]}',
  images_json TEXT DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  order_number TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  mobile_number TEXT NOT NULL,
  whatsapp_number TEXT NOT NULL,
  delivery_address TEXT NOT NULL,
  city TEXT NOT NULL,
  notes TEXT DEFAULT '',
  items_json TEXT NOT NULL,
  subtotal REAL NOT NULL,
  delivery_charge REAL NOT NULL,
  total REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  source TEXT NOT NULL DEFAULT 'whatsapp',
  whatsapp_confirmed INTEGER DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  email TEXT PRIMARY KEY,
  subscribed_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS activity_log (
  id TEXT PRIMARY KEY,
  message TEXT NOT NULL,
  timestamp TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_auth (
  id TEXT PRIMARY KEY,
  salt TEXT NOT NULL,
  hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);
