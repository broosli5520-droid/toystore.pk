// Cloudflare Pages Functions API Adapter for GitHub -> Cloudflare Pages + D1 + R2
// Mirrors the Express server.ts API contract using Web Crypto, Cloudflare D1, and Cloudflare R2.

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ success: boolean }>;
}

interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatement;
}

interface R2ObjectBodyLike {
  body: ReadableStream;
  httpMetadata?: { contentType?: string };
}

interface R2BucketLike {
  put(key: string, value: ArrayBuffer | ReadableStream, options?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
  get(key: string): Promise<R2ObjectBodyLike | null>;
  delete(key: string): Promise<void>;
}

interface Env {
  DB?: D1DatabaseLike;
  MEDIA_BUCKET?: R2BucketLike;
  ADMIN_PASSCODE?: string;
  SESSION_SECRET?: string;
}

interface PagesContext {
  request: Request;
  env: Env;
  params: { route?: string | string[] };
}

import { INITIAL_DATABASE } from '../../src/data/seedData';
import type { Category, Order, OrderItem, Product, StoreDatabase, StoreSettings } from '../../src/types/store';

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function fromHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function timingSafeStrEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function pbkdf2Hash(password: string, saltHex: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const saltBytes = fromHex(saltHex);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: saltBytes.buffer as ArrayBuffer, iterations: 100000, hash: 'SHA-256' },
    key,
    256,
  );
  return toHex(bits);
}

async function signToken(secret: string): Promise<string> {
  const payload = btoa(
    JSON.stringify({
      role: 'admin',
      issuedAt: Date.now(),
      expiresAt: Date.now() + 12 * 60 * 60 * 1000,
    }),
  )
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
  const sig = btoa(String.fromCharCode(...new Uint8Array(sigBuf)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `${payload}.${sig}`;
}

async function verifyToken(token: string | null, secret: string): Promise<boolean> {
  if (!token || !token.includes('.')) return false;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return false;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
  const expected = btoa(String.fromCharCode(...new Uint8Array(sigBuf)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  if (!timingSafeStrEqual(sig, expected)) return false;
  try {
    const padded = payload.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = JSON.parse(atob(padded)) as { role?: string; expiresAt?: number };
    return decoded.role === 'admin' && typeof decoded.expiresAt === 'number' && Date.now() < decoded.expiresAt;
  } catch {
    return false;
  }
}

async function ensureSeeded(db: D1DatabaseLike): Promise<void> {
  const row = await db.prepare('SELECT value_json FROM settings WHERE key = ?').bind('seeded').first();
  if (row) return;
  const now = new Date().toISOString();
  for (const c of INITIAL_DATABASE.categories) {
    await db
      .prepare(
        'INSERT OR IGNORE INTO categories (id, name, slug, description, image, sort_order, enabled, accent_color) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      )
      .bind(c.id, c.name, c.slug, c.description, c.image, c.sortOrder, c.enabled ? 1 : 0, c.accentColor)
      .run();
  }
  for (const p of INITIAL_DATABASE.products) {
    await db
      .prepare(
        'INSERT OR IGNORE INTO products (id, name, slug, description, regular_price, discounted_price, category_id, sku, stock_quantity, availability, status, specifications_json, highlights_json, tags_json, featured, best_seller, new_arrival, recommended, trending, sale_badge, variations_json, images_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      )
      .bind(
        p.id,
        p.name,
        p.slug,
        p.description,
        p.regularPrice,
        p.discountedPrice,
        p.categoryId,
        p.sku,
        p.stockQuantity,
        p.availability,
        p.status,
        JSON.stringify(p.specifications),
        JSON.stringify(p.highlights),
        JSON.stringify(p.tags),
        p.featured ? 1 : 0,
        p.bestSeller ? 1 : 0,
        p.newArrival ? 1 : 0,
        p.recommended ? 1 : 0,
        p.trending ? 1 : 0,
        p.saleBadge,
        JSON.stringify(p.variations),
        JSON.stringify(p.images),
        p.createdAt,
        p.updatedAt,
      )
      .run();
  }
  await db
    .prepare('INSERT OR REPLACE INTO settings (key, value_json, updated_at) VALUES (?, ?, ?)')
    .bind('store_settings', JSON.stringify(INITIAL_DATABASE.settings), now)
    .run();
  await db
    .prepare('INSERT OR REPLACE INTO settings (key, value_json, updated_at) VALUES (?, ?, ?)')
    .bind('seeded', 'true', now)
    .run();
}

function mapProduct(row: Record<string, unknown>): Product {
  const rawVariations = JSON.parse(String(row.variations_json || '{"colors":[],"sizes":[]}')) as {
    colors?: string[];
    sizes?: string[];
    __videos?: Product['videos'];
  };
  return {
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    description: String(row.description || ''),
    regularPrice: Number(row.regular_price || 0),
    discountedPrice: row.discounted_price !== null && row.discounted_price !== undefined ? Number(row.discounted_price) : null,
    categoryId: String(row.category_id || ''),
    sku: String(row.sku || ''),
    stockQuantity: Number(row.stock_quantity || 0),
    availability: (row.availability as Product['availability']) || 'in_stock',
    status: (row.status as Product['status']) || 'active',
    specifications: JSON.parse(String(row.specifications_json || '[]')),
    highlights: JSON.parse(String(row.highlights_json || '[]')),
    tags: JSON.parse(String(row.tags_json || '[]')),
    featured: Boolean(row.featured),
    bestSeller: Boolean(row.best_seller),
    newArrival: Boolean(row.new_arrival),
    recommended: Boolean(row.recommended),
    trending: Boolean(row.trending),
    saleBadge: String(row.sale_badge || ''),
    variations: {
      colors: Array.isArray(rawVariations.colors) ? rawVariations.colors : [],
      sizes: Array.isArray(rawVariations.sizes) ? rawVariations.sizes : [],
    },
    images: JSON.parse(String(row.images_json || '[]')),
    videos: Array.isArray(rawVariations.__videos) ? rawVariations.__videos : [],
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapCategory(row: Record<string, unknown>): Category {
  return {
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    description: String(row.description || ''),
    image: String(row.image || ''),
    sortOrder: Number(row.sort_order || 0),
    enabled: Boolean(row.enabled),
    accentColor: String(row.accent_color || '#1D4ED8'),
  };
}

function mapOrder(row: Record<string, unknown>): Order {
  return {
    id: String(row.id),
    orderNumber: String(row.order_number),
    customerName: String(row.customer_name),
    mobileNumber: String(row.mobile_number),
    whatsappNumber: String(row.whatsapp_number),
    deliveryAddress: String(row.delivery_address),
    city: String(row.city),
    notes: String(row.notes || ''),
    items: JSON.parse(String(row.items_json || '[]')),
    subtotal: Number(row.subtotal || 0),
    deliveryCharge: Number(row.delivery_charge || 0),
    total: Number(row.total || 0),
    status: (row.status as Order['status']) || 'pending',
    source: (row.source as Order['source']) || 'whatsapp',
    whatsappSentConfirmedByAdmin: Boolean(row.whatsapp_confirmed),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export async function onRequest(context: PagesContext): Promise<Response> {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api/, '') || '/';
  const method = request.method.toUpperCase();

  if (path === '/health') {
    return json({ ok: true, runtime: 'cloudflare-pages', d1Bound: Boolean(env.DB), r2Bound: Boolean(env.MEDIA_BUCKET) });
  }

  // Serve R2 uploaded media at /api/media/:key
  if (path.startsWith('/media/') && method === 'GET') {
    if (!env.MEDIA_BUCKET) return json({ error: 'R2 MEDIA_BUCKET binding not configured.' }, 500);
    const key = path.slice('/media/'.length);
    const obj = await env.MEDIA_BUCKET.get(key);
    if (!obj) return new Response('Not Found', { status: 404 });
    return new Response(obj.body, {
      headers: {
        'Content-Type': obj.httpMetadata?.contentType || 'application/octet-stream',
        'Cache-Control': 'public, max-age=604800',
      },
    });
  }

  if (!env.DB) {
    return json(
      {
        error: 'Cloudflare D1 database binding (DB) is not configured yet. Follow DEPLOYMENT.md to bind D1 and run d1/schema.sql.',
      },
      503,
    );
  }

  await ensureSeeded(env.DB);
  const sessionSecret = env.SESSION_SECRET || 'fallback-set-SESSION_SECRET-in-cloudflare';

  // Public bootstrap
  if (path === '/store/bootstrap' && method === 'GET') {
    const prodRes = await env.DB.prepare('SELECT * FROM products WHERE status = ? ORDER BY created_at DESC').bind('active').all();
    const catRes = await env.DB.prepare('SELECT * FROM categories WHERE enabled = 1 ORDER BY sort_order ASC').all();
    const setRow = await env.DB.prepare('SELECT value_json FROM settings WHERE key = ?').bind('store_settings').first<{ value_json: string }>();
    const settings: StoreSettings = setRow ? JSON.parse(setRow.value_json) : INITIAL_DATABASE.settings;
    return json({
      products: prodRes.results.map(mapProduct),
      categories: catRes.results.map(mapCategory),
      settings,
    });
  }

  if (path === '/newsletter' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as { email?: string };
    const email = String(body.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json({ error: 'Valid email is required.' }, 400);
    }
    await env.DB.prepare('INSERT OR IGNORE INTO newsletter_subscribers (email, subscribed_at) VALUES (?, ?)')
      .bind(email, new Date().toISOString())
      .run();
    return json({ ok: true });
  }

  if (path === '/orders' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const customerName = String(body.customerName || '').trim();
    const mobileNumber = String(body.mobileNumber || '').trim();
    const whatsappNumber = String(body.whatsappNumber || '').trim();
    const deliveryAddress = String(body.deliveryAddress || '').trim();
    const city = String(body.city || '').trim();
    const notes = String(body.notes || '').trim();
    const rawItems = Array.isArray(body.items) ? (body.items as Array<Record<string, unknown>>) : [];
    if (!customerName || !mobileNumber || !whatsappNumber || !deliveryAddress || !city || rawItems.length === 0) {
      return json({ error: 'Missing required delivery fields or cart items.' }, 400);
    }

    const setRow = await env.DB.prepare('SELECT value_json FROM settings WHERE key = ?').bind('store_settings').first<{ value_json: string }>();
    const settings: StoreSettings = setRow ? JSON.parse(setRow.value_json) : INITIAL_DATABASE.settings;
    const prodRes = await env.DB.prepare('SELECT * FROM products WHERE status = ?').bind('active').all();
    const products = prodRes.results.map(mapProduct);

    const validatedItems: OrderItem[] = [];
    let subtotal = 0;
    for (const item of rawItems) {
      const p = products.find((x) => x.id === item.productId);
      if (!p) continue;
      const qty = Math.max(1, Math.min(99, Math.floor(Number(item.quantity) || 1)));
      const price = p.discountedPrice !== null && p.discountedPrice < p.regularPrice ? p.discountedPrice : p.regularPrice;
      const img = p.images.find((i) => i.isPrimary)?.url || p.images[0]?.url || '';
      validatedItems.push({
        productId: p.id,
        name: p.name,
        sku: p.sku,
        image: img,
        price,
        quantity: qty,
        selectedColor: typeof item.selectedColor === 'string' ? item.selectedColor : undefined,
        selectedSize: typeof item.selectedSize === 'string' ? item.selectedSize : undefined,
      });
      subtotal += price * qty;
    }
    if (validatedItems.length === 0) return json({ error: 'No valid products found.' }, 400);
    const deliveryCharge =
      settings.general.freeDeliveryThreshold > 0 && subtotal >= settings.general.freeDeliveryThreshold
        ? 0
        : settings.general.deliveryCharge;
    const total = subtotal + deliveryCharge;
    const now = new Date().toISOString();
    const id = `ord-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`;
    const orderNumber = `TS-${Math.floor(1000 + Math.random() * 9000)}`;
    await env.DB.prepare(
      'INSERT INTO orders (id, order_number, customer_name, mobile_number, whatsapp_number, delivery_address, city, notes, items_json, subtotal, delivery_charge, total, status, source, whatsapp_confirmed, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    )
      .bind(
        id,
        orderNumber,
        customerName,
        mobileNumber,
        whatsappNumber,
        deliveryAddress,
        city,
        notes,
        JSON.stringify(validatedItems),
        subtotal,
        deliveryCharge,
        total,
        'pending',
        'whatsapp',
        0,
        now,
        now,
      )
      .run();
    const order: Order = {
      id,
      orderNumber,
      customerName,
      mobileNumber,
      whatsappNumber,
      deliveryAddress,
      city,
      notes,
      items: validatedItems,
      subtotal,
      deliveryCharge,
      total,
      status: 'pending',
      source: 'whatsapp',
      whatsappSentConfirmedByAdmin: false,
      createdAt: now,
      updatedAt: now,
    };
    return json({ order }, 201);
  }

  // Admin auth status
  const authHeader = request.headers.get('Authorization');
  const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

  if (path === '/admin/auth/status' && method === 'GET') {
    const envPass = env.ADMIN_PASSCODE?.trim() || '';
    const stored = await env.DB.prepare('SELECT id FROM admin_auth WHERE id = ?').bind('primary').first();
    const requiresSetup = !envPass && !stored;
    const authenticated = await verifyToken(bearer, sessionSecret);
    return json({ envManaged: Boolean(envPass), configured: !requiresSetup, requiresSetup, authenticated });
  }

  if (path === '/admin/auth/setup' && method === 'POST') {
    const envPass = env.ADMIN_PASSCODE?.trim() || '';
    const existing = await env.DB.prepare('SELECT id FROM admin_auth WHERE id = ?').bind('primary').first();
    if (envPass || existing) return json({ error: 'Admin password already configured.' }, 409);
    const body = (await request.json().catch(() => ({}))) as { passcode?: string };
    const passcode = String(body.passcode || '').trim();
    if (passcode.length < 6) return json({ error: 'Password must be at least 6 characters.' }, 400);
    const salt = toHex(crypto.getRandomValues(new Uint8Array(16)).buffer);
    const hash = await pbkdf2Hash(passcode, salt);
    await env.DB.prepare('INSERT INTO admin_auth (id, salt, hash, created_at) VALUES (?, ?, ?, ?)')
      .bind('primary', salt, hash, new Date().toISOString())
      .run();
    const token = await signToken(sessionSecret);
    return json({ token });
  }

  if (path === '/admin/auth/login' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as { passcode?: string };
    const passcode = String(body.passcode || '').trim();
    const envPass = env.ADMIN_PASSCODE?.trim() || '';
    if (envPass) {
      if (!timingSafeStrEqual(passcode, envPass)) return json({ error: 'Incorrect password.' }, 401);
    } else {
      const stored = await env.DB.prepare('SELECT salt, hash FROM admin_auth WHERE id = ?')
        .bind('primary')
        .first<{ salt: string; hash: string }>();
      if (!stored) return json({ error: 'Setup required.' }, 400);
      const candidate = await pbkdf2Hash(passcode, stored.salt);
      if (!timingSafeStrEqual(candidate, stored.hash)) return json({ error: 'Incorrect password.' }, 401);
    }
    const token = await signToken(sessionSecret);
    return json({ token });
  }

  // Protected admin routes
  if (path.startsWith('/admin/')) {
    const ok = await verifyToken(bearer, sessionSecret);
    if (!ok) return json({ error: 'Unauthorized' }, 401);

    if (path === '/admin/overview' && method === 'GET') {
      const prodRes = await env.DB.prepare('SELECT * FROM products ORDER BY created_at DESC').all();
      const catRes = await env.DB.prepare('SELECT * FROM categories ORDER BY sort_order ASC').all();
      const ordRes = await env.DB.prepare('SELECT * FROM orders ORDER BY created_at DESC').all();
      const setRow = await env.DB.prepare('SELECT value_json FROM settings WHERE key = ?').bind('store_settings').first<{ value_json: string }>();
      const products = prodRes.results.map(mapProduct);
      const categories = catRes.results.map(mapCategory);
      const orders = ordRes.results.map(mapOrder);
      const confirmedOrders = orders.filter(
        (o) => o.status !== 'cancelled' && (o.status !== 'pending' || o.whatsappSentConfirmedByAdmin),
      );
      return json({
        stats: {
          totalProducts: products.length,
          totalCategories: categories.length,
          totalOrders: orders.length,
          totalInStockUnits: products.reduce((a, p) => a + Math.max(0, p.stockQuantity), 0),
          lowStockCount: products.filter((p) => p.stockQuantity <= 10).length,
          confirmedOrdersCount: confirmedOrders.length,
          totalRecordedRevenue: confirmedOrders.reduce((a, o) => a + o.total, 0),
          newsletterCount: 0,
        },
        products,
        categories,
        orders,
        settings: setRow ? JSON.parse(setRow.value_json) : INITIAL_DATABASE.settings,
        activityLog: [],
      });
    }

    if (path === '/admin/upload' && method === 'POST') {
      if (!env.MEDIA_BUCKET) {
        return json({ error: 'R2 MEDIA_BUCKET is not bound in Cloudflare Pages.' }, 500);
      }
      const form = await request.formData();
      const files = form.getAll('files');
      const uploaded: { filename: string; url: string; originalName: string; size: number; mediaType: 'image' | 'video' }[] = [];
      for (const f of files) {
        if (typeof f === 'string') continue;
        const isVideo = f.type.startsWith('video/');
        const extMatch = f.name.toLowerCase().match(/\.(jpg|jpeg|png|webp|gif|svg|mp4|webm|mov|m4v|ogg)$/);
        const ext = extMatch ? `.${extMatch[1]}` : isVideo ? '.mp4' : '.jpg';
        const key = `media-${Date.now()}-${crypto.randomUUID().slice(0, 8)}${ext}`;
        const buf = await f.arrayBuffer();
        await env.MEDIA_BUCKET.put(key, buf, { httpMetadata: { contentType: f.type || (isVideo ? 'video/mp4' : 'image/jpeg') } });
        uploaded.push({
          filename: key,
          url: `/api/media/${key}`,
          originalName: f.name,
          size: f.size,
          mediaType: isVideo ? 'video' : 'image',
        });
      }
      return json({ files: uploaded }, 201);
    }

    if (path === '/admin/products' && method === 'POST') {
      const b = (await request.json()) as Partial<Product>;
      const now = new Date().toISOString();
      const id = `prod-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`;
      const packedVariations = {
        colors: b.variations?.colors || [],
        sizes: b.variations?.sizes || [],
        __videos: b.videos || [],
      };
      await env.DB.prepare(
        'INSERT INTO products (id, name, slug, description, regular_price, discounted_price, category_id, sku, stock_quantity, availability, status, specifications_json, highlights_json, tags_json, featured, best_seller, new_arrival, recommended, trending, sale_badge, variations_json, images_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      )
        .bind(
          id,
          b.name || 'Untitled Toy',
          b.slug || id,
          b.description || '',
          Number(b.regularPrice || 0),
          b.discountedPrice ?? null,
          b.categoryId || '',
          b.sku || id,
          Number(b.stockQuantity || 0),
          b.availability || 'in_stock',
          b.status || 'active',
          JSON.stringify(b.specifications || []),
          JSON.stringify(b.highlights || []),
          JSON.stringify(b.tags || []),
          b.featured ? 1 : 0,
          b.bestSeller ? 1 : 0,
          b.newArrival ? 1 : 0,
          b.recommended ? 1 : 0,
          b.trending ? 1 : 0,
          b.saleBadge || '',
          JSON.stringify(packedVariations),
          JSON.stringify(b.images || []),
          now,
          now,
        )
        .run();
      return json({ product: { ...b, id, createdAt: now, updatedAt: now } }, 201);
    }

    if (path.startsWith('/admin/products/') && method === 'PUT') {
      const id = path.slice('/admin/products/'.length);
      const b = (await request.json()) as Partial<Product>;
      const now = new Date().toISOString();
      const packedVariations = {
        colors: b.variations?.colors || [],
        sizes: b.variations?.sizes || [],
        __videos: b.videos || [],
      };
      await env.DB.prepare(
        'UPDATE products SET name=?, slug=?, description=?, regular_price=?, discounted_price=?, category_id=?, sku=?, stock_quantity=?, availability=?, status=?, specifications_json=?, highlights_json=?, tags_json=?, featured=?, best_seller=?, new_arrival=?, recommended=?, trending=?, sale_badge=?, variations_json=?, images_json=?, updated_at=? WHERE id=?',
      )
        .bind(
          b.name || 'Untitled',
          b.slug || id,
          b.description || '',
          Number(b.regularPrice || 0),
          b.discountedPrice ?? null,
          b.categoryId || '',
          b.sku || '',
          Number(b.stockQuantity || 0),
          b.availability || 'in_stock',
          b.status || 'active',
          JSON.stringify(b.specifications || []),
          JSON.stringify(b.highlights || []),
          JSON.stringify(b.tags || []),
          b.featured ? 1 : 0,
          b.bestSeller ? 1 : 0,
          b.newArrival ? 1 : 0,
          b.recommended ? 1 : 0,
          b.trending ? 1 : 0,
          b.saleBadge || '',
          JSON.stringify(packedVariations),
          JSON.stringify(b.images || []),
          now,
          id,
        )
        .run();
      return json({ product: { ...b, id, updatedAt: now } });
    }

    if (path.startsWith('/admin/products/') && method === 'DELETE') {
      const id = path.slice('/admin/products/'.length);
      await env.DB.prepare('DELETE FROM products WHERE id = ?').bind(id).run();
      return json({ ok: true });
    }

    if (path === '/admin/categories' && method === 'POST') {
      const b = (await request.json()) as Partial<Category>;
      const id = `cat-${Date.now()}-${crypto.randomUUID().slice(0, 4)}`;
      await env.DB.prepare(
        'INSERT INTO categories (id, name, slug, description, image, sort_order, enabled, accent_color) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      )
        .bind(id, b.name || 'Category', b.slug || id, b.description || '', b.image || '', Number(b.sortOrder || 1), b.enabled !== false ? 1 : 0, b.accentColor || '#1D4ED8')
        .run();
      return json({ category: { ...b, id } }, 201);
    }

    if (path.startsWith('/admin/categories/') && method === 'PUT') {
      const id = path.slice('/admin/categories/'.length);
      const b = (await request.json()) as Partial<Category>;
      await env.DB.prepare(
        'UPDATE categories SET name=?, slug=?, description=?, image=?, sort_order=?, enabled=?, accent_color=? WHERE id=?',
      )
        .bind(b.name || '', b.slug || '', b.description || '', b.image || '', Number(b.sortOrder || 1), b.enabled !== false ? 1 : 0, b.accentColor || '#1D4ED8', id)
        .run();
      return json({ category: { ...b, id } });
    }

    if (path.startsWith('/admin/categories/') && method === 'DELETE') {
      const id = path.slice('/admin/categories/'.length);
      await env.DB.prepare('DELETE FROM categories WHERE id = ?').bind(id).run();
      return json({ ok: true });
    }

    if (path.startsWith('/admin/orders/') && method === 'PUT') {
      const id = path.slice('/admin/orders/'.length);
      const b = (await request.json()) as Partial<Order>;
      await env.DB.prepare('UPDATE orders SET status=?, notes=?, whatsapp_confirmed=?, updated_at=? WHERE id=?')
        .bind(b.status || 'pending', b.notes || '', b.whatsappSentConfirmedByAdmin ? 1 : 0, new Date().toISOString(), id)
        .run();
      return json({ ok: true });
    }

    if (path.startsWith('/admin/orders/') && method === 'DELETE') {
      const id = path.slice('/admin/orders/'.length);
      await env.DB.prepare('DELETE FROM orders WHERE id = ?').bind(id).run();
      return json({ ok: true });
    }

    if (path === '/admin/settings' && method === 'PUT') {
      const incoming = (await request.json()) as Partial<StoreSettings>;
      const setRow = await env.DB.prepare('SELECT value_json FROM settings WHERE key = ?').bind('store_settings').first<{ value_json: string }>();
      const current: StoreSettings = setRow ? JSON.parse(setRow.value_json) : INITIAL_DATABASE.settings;
      const merged: StoreSettings = {
        general: { ...current.general, ...(incoming.general ?? {}) },
        contact: { ...current.contact, ...(incoming.contact ?? {}) },
        theme: { ...current.theme, ...(incoming.theme ?? {}) },
        content: { ...current.content, ...(incoming.content ?? {}) },
        sections: Array.isArray(incoming.sections) ? incoming.sections : current.sections,
      };
      await env.DB.prepare('INSERT OR REPLACE INTO settings (key, value_json, updated_at) VALUES (?, ?, ?)')
        .bind('store_settings', JSON.stringify(merged), new Date().toISOString())
        .run();
      return json({ settings: merged });
    }

    if (path === '/admin/export' && method === 'GET') {
      const prodRes = await env.DB.prepare('SELECT * FROM products').all();
      const catRes = await env.DB.prepare('SELECT * FROM categories').all();
      const ordRes = await env.DB.prepare('SELECT * FROM orders').all();
      const setRow = await env.DB.prepare('SELECT value_json FROM settings WHERE key = ?').bind('store_settings').first<{ value_json: string }>();
      const payload: StoreDatabase = {
        products: prodRes.results.map(mapProduct),
        categories: catRes.results.map(mapCategory),
        orders: ordRes.results.map(mapOrder),
        settings: setRow ? JSON.parse(setRow.value_json) : INITIAL_DATABASE.settings,
        newsletterSubscribers: [],
        activityLog: [],
      };
      return json(payload);
    }
  }

  return json({ error: 'API route not found' }, 404);
}
