import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import {
  UPLOADS_DIR,
  ensureDirectories,
  getAdminAuthMeta,
  issueAdminToken,
  pushActivity,
  readDatabase,
  setupInitialAdminPasscode,
  verifyAdminPasscode,
  verifyAdminToken,
  writeDatabase,
} from './server/db.ts';
import type {
  Category,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  StoreDatabase,
  StoreSettings,
} from './src/types/store.ts';

ensureDirectories();

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.json({ limit: '4mb' }));
app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d' }));

const ALLOWED_MEDIA_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/ogg',
  'video/x-m4v',
]);

const SAFE_MEDIA_EXTS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.svg',
  '.mp4',
  '.webm',
  '.mov',
  '.m4v',
  '.ogg',
]);

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      ensureDirectories();
      cb(null, UPLOADS_DIR);
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '') || '.jpg';
      const safeExt = SAFE_MEDIA_EXTS.has(ext)
        ? ext
        : file.mimetype.startsWith('video/')
          ? '.mp4'
          : '.jpg';
      cb(null, `media-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${safeExt}`);
    },
  }),
  limits: { fileSize: 50 * 1024 * 1024, files: 30 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MEDIA_MIME.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, WebP, GIF, SVG images or MP4, WebM, MOV videos are allowed.'));
    }
  },
});

function extractBearerToken(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return undefined;
  return header.slice(7).trim();
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!verifyAdminToken(token)) {
    res.status(401).json({ error: 'Unauthorized: Please sign in as an administrator.' });
    return;
  }
  next();
}

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `item-${Date.now()}`
  );
}

const VALID_ORDER_STATUSES = new Set<OrderStatus>([
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
]);

// --- PUBLIC ROUTES ---
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

app.get('/api/store/bootstrap', (_req, res) => {
  const db = readDatabase();
  const activeCategories = [...db.categories]
    .filter((c) => c.enabled)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const activeProducts = db.products.filter((p) => p.status === 'active');
  res.json({
    products: activeProducts,
    categories: activeCategories,
    settings: db.settings,
  });
});

app.post('/api/newsletter', (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }
  const db = readDatabase();
  if (!db.newsletterSubscribers.some((s) => s.email === email)) {
    db.newsletterSubscribers.push({ email, subscribedAt: new Date().toISOString() });
    pushActivity(db, `New newsletter subscriber: ${email}`);
    writeDatabase(db);
  }
  res.json({ ok: true, message: 'Subscribed to toystore.pk Family Club.' });
});

app.post('/api/orders', (req, res) => {
  const body = req.body ?? {};
  const customerName = String(body.customerName ?? '').trim().slice(0, 120);
  const mobileNumber = String(body.mobileNumber ?? '').trim().slice(0, 30);
  const whatsappNumber = String(body.whatsappNumber ?? '').trim().slice(0, 30);
  const deliveryAddress = String(body.deliveryAddress ?? '').trim().slice(0, 300);
  const city = String(body.city ?? '').trim().slice(0, 80);
  const notes = String(body.notes ?? '').trim().slice(0, 500);
  const rawItems = Array.isArray(body.items) ? body.items : [];

  if (!customerName || !mobileNumber || !whatsappNumber || !deliveryAddress || !city) {
    res.status(400).json({ error: 'All customer delivery fields are required.' });
    return;
  }
  if (rawItems.length === 0 || rawItems.length > 100) {
    res.status(400).json({ error: 'Your cart cannot be empty.' });
    return;
  }

  const db = readDatabase();
  const validatedItems: OrderItem[] = [];
  let subtotal = 0;

  for (const item of rawItems) {
    const product = db.products.find((p) => p.id === item.productId && p.status === 'active');
    if (!product) continue;
    const qty = Math.max(1, Math.min(99, Math.floor(Number(item.quantity) || 1)));
    const unitPrice =
      product.discountedPrice !== null && product.discountedPrice < product.regularPrice
        ? product.discountedPrice
        : product.regularPrice;
    const primaryImg =
      product.images.find((i) => i.isPrimary)?.url || product.images[0]?.url || '';
    validatedItems.push({
      productId: product.id,
      name: product.name,
      sku: product.sku,
      image: primaryImg,
      price: unitPrice,
      quantity: qty,
      selectedColor: typeof item.selectedColor === 'string' ? item.selectedColor.slice(0, 40) : undefined,
      selectedSize: typeof item.selectedSize === 'string' ? item.selectedSize.slice(0, 40) : undefined,
    });
    subtotal += unitPrice * qty;
  }

  if (validatedItems.length === 0) {
    res.status(400).json({ error: 'No valid products found in order.' });
    return;
  }

  const { deliveryCharge, freeDeliveryThreshold } = db.settings.general;
  const computedDelivery =
    freeDeliveryThreshold > 0 && subtotal >= freeDeliveryThreshold ? 0 : Math.max(0, deliveryCharge);
  const total = subtotal + computedDelivery;
  const now = new Date().toISOString();
  const orderNumber = `TS-${1000 + db.orders.length + 1}`;

  const newOrder: Order = {
    id: `ord-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    orderNumber,
    customerName,
    mobileNumber,
    whatsappNumber,
    deliveryAddress,
    city,
    notes,
    items: validatedItems,
    subtotal,
    deliveryCharge: computedDelivery,
    total,
    status: 'pending',
    source: 'whatsapp',
    whatsappSentConfirmedByAdmin: false,
    createdAt: now,
    updatedAt: now,
  };

  db.orders.unshift(newOrder);
  pushActivity(db, `WhatsApp checkout initiated by ${customerName} (${city}) — ${orderNumber}`);
  writeDatabase(db);

  res.status(201).json({ order: newOrder });
});

// --- ADMIN AUTH ROUTES ---
app.get('/api/admin/auth/status', (req, res) => {
  const meta = getAdminAuthMeta();
  const authenticated = verifyAdminToken(extractBearerToken(req));
  res.json({ ...meta, authenticated });
});

app.post('/api/admin/auth/setup', (req, res) => {
  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
  if (passcode.length < 6 || passcode.length > 128) {
    res.status(400).json({ error: 'Admin password must be between 6 and 128 characters.' });
    return;
  }
  const ok = setupInitialAdminPasscode(passcode);
  if (!ok) {
    res.status(409).json({ error: 'Admin password is already configured. Please log in.' });
    return;
  }
  const token = issueAdminToken();
  res.json({ token, message: 'Administrator account claimed successfully.' });
});

app.post('/api/admin/auth/login', (req, res) => {
  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
  if (!passcode) {
    res.status(400).json({ error: 'Password is required.' });
    return;
  }
  const meta = getAdminAuthMeta();
  if (meta.requiresSetup) {
    res.status(400).json({ error: 'No admin password set yet. Complete first-time setup.' });
    return;
  }
  if (!verifyAdminPasscode(passcode)) {
    res.status(401).json({ error: 'Incorrect administrator password.' });
    return;
  }
  const token = issueAdminToken();
  res.json({ token });
});

// --- PROTECTED ADMIN ROUTES ---
app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const db = readDatabase();
  const totalProducts = db.products.length;
  const totalCategories = db.categories.length;
  const totalOrders = db.orders.length;
  const totalInStockUnits = db.products.reduce((acc, p) => acc + Math.max(0, p.stockQuantity), 0);
  const lowStockProducts = db.products.filter((p) => p.stockQuantity <= 10);
  const confirmedOrders = db.orders.filter(
    (o) => o.status !== 'cancelled' && (o.status !== 'pending' || o.whatsappSentConfirmedByAdmin),
  );
  const totalRecordedRevenue = confirmedOrders.reduce((acc, o) => acc + o.total, 0);

  res.json({
    stats: {
      totalProducts,
      totalCategories,
      totalOrders,
      totalInStockUnits,
      lowStockCount: lowStockProducts.length,
      confirmedOrdersCount: confirmedOrders.length,
      totalRecordedRevenue,
      newsletterCount: db.newsletterSubscribers.length,
    },
    products: db.products,
    categories: [...db.categories].sort((a, b) => a.sortOrder - b.sortOrder),
    orders: db.orders,
    settings: db.settings,
    activityLog: db.activityLog,
  });
});

app.post('/api/admin/upload', requireAdmin, upload.array('files', 30), (req, res) => {
  const files = (req.files as Express.Multer.File[]) || [];
  const uploaded = files.map((f) => ({
    filename: f.filename,
    url: `/uploads/${f.filename}`,
    originalName: f.originalname,
    size: f.size,
    mediaType: f.mimetype.startsWith('video/') ? 'video' : 'image',
  }));
  res.status(201).json({ files: uploaded });
});

app.delete('/api/admin/upload/:filename', requireAdmin, (req, res) => {
  const rawName = path.basename(String(req.params.filename || ''));
  const resolved = path.resolve(UPLOADS_DIR, rawName);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    res.status(400).json({ error: 'Invalid file path.' });
    return;
  }
  if (fs.existsSync(resolved)) {
    fs.unlinkSync(resolved);
  }
  res.json({ ok: true });
});

app.post('/api/admin/products', requireAdmin, (req, res) => {
  const body = req.body as Partial<Product>;
  const name = String(body.name ?? '').trim();
  if (!name) {
    res.status(400).json({ error: 'Product name is required.' });
    return;
  }
  const db = readDatabase();
  const now = new Date().toISOString();
  const id = `prod-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
  const product: Product = {
    id,
    name,
    slug: body.slug ? slugify(body.slug) : `${slugify(name)}-${Date.now().toString().slice(-4)}`,
    description: String(body.description ?? ''),
    regularPrice: Math.max(0, Number(body.regularPrice) || 0),
    discountedPrice:
      body.discountedPrice !== null && body.discountedPrice !== undefined && Number(body.discountedPrice) > 0
        ? Number(body.discountedPrice)
        : null,
    categoryId: String(body.categoryId || db.categories[0]?.id || ''),
    sku: String(body.sku || `TS-${Date.now().toString().slice(-5)}`),
    stockQuantity: Math.max(0, Math.floor(Number(body.stockQuantity) || 0)),
    availability: body.availability || 'in_stock',
    status: body.status || 'active',
    specifications: Array.isArray(body.specifications) ? body.specifications : [],
    highlights: Array.isArray(body.highlights) ? body.highlights : [],
    tags: Array.isArray(body.tags) ? body.tags : [],
    featured: Boolean(body.featured),
    bestSeller: Boolean(body.bestSeller),
    newArrival: Boolean(body.newArrival),
    recommended: Boolean(body.recommended),
    trending: Boolean(body.trending),
    saleBadge: String(body.saleBadge ?? ''),
    variations: {
      colors: Array.isArray(body.variations?.colors) ? body.variations.colors : [],
      sizes: Array.isArray(body.variations?.sizes) ? body.variations.sizes : [],
    },
    images: Array.isArray(body.images)
      ? body.images.map((img, idx) => ({
          id: img.id || `img-${Date.now()}-${idx}`,
          url: String(img.url || ''),
          alt: img.alt ? String(img.alt) : name,
          isPrimary: Boolean(img.isPrimary),
          sortOrder: idx + 1,
          mediaType: img.mediaType === 'video' ? 'video' : 'image',
        }))
      : [],
    videos: Array.isArray(body.videos)
      ? body.videos.map((v, idx) => ({
          id: v.id || `vid-${Date.now()}-${idx}`,
          url: String(v.url || ''),
          title: v.title ? String(v.title) : name,
          posterUrl: v.posterUrl ? String(v.posterUrl) : undefined,
          sortOrder: idx + 1,
        }))
      : [],
    createdAt: now,
    updatedAt: now,
  };
  if (product.images.length > 0 && !product.images.some((i) => i.isPrimary)) {
    product.images[0].isPrimary = true;
  }
  db.products.unshift(product);
  pushActivity(db, `Added new product: ${product.name}`);
  writeDatabase(db);
  res.status(201).json({ product });
});

app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  const id = String(req.params.id);
  const db = readDatabase();
  const idx = db.products.findIndex((p) => p.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const existing = db.products[idx];
  const body = req.body as Partial<Product>;
  const updated: Product = {
    ...existing,
    ...body,
    id: existing.id,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
    regularPrice:
      body.regularPrice !== undefined ? Math.max(0, Number(body.regularPrice) || 0) : existing.regularPrice,
    discountedPrice:
      body.discountedPrice === null
        ? null
        : body.discountedPrice !== undefined
          ? Number(body.discountedPrice) > 0
            ? Number(body.discountedPrice)
            : null
          : existing.discountedPrice,
    stockQuantity:
      body.stockQuantity !== undefined
        ? Math.max(0, Math.floor(Number(body.stockQuantity) || 0))
        : existing.stockQuantity,
    images: Array.isArray(body.images)
      ? body.images.map((img, i) => ({
          id: img.id || `img-${Date.now()}-${i}`,
          url: String(img.url || ''),
          alt: img.alt ? String(img.alt) : String(body.name || existing.name),
          isPrimary: Boolean(img.isPrimary),
          sortOrder: i + 1,
          mediaType: img.mediaType === 'video' ? 'video' : 'image',
        }))
      : existing.images,
    videos: Array.isArray(body.videos)
      ? body.videos.map((v, i) => ({
          id: v.id || `vid-${Date.now()}-${i}`,
          url: String(v.url || ''),
          title: v.title ? String(v.title) : String(body.name || existing.name),
          posterUrl: v.posterUrl ? String(v.posterUrl) : undefined,
          sortOrder: i + 1,
        }))
      : existing.videos || [],
  };
  if (updated.images.length > 0 && !updated.images.some((i) => i.isPrimary)) {
    updated.images[0].isPrimary = true;
  }
  db.products[idx] = updated;
  pushActivity(db, `Updated product: ${updated.name}`);
  writeDatabase(db);
  res.json({ product: updated });
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const id = String(req.params.id);
  const db = readDatabase();
  const target = db.products.find((p) => p.id === id);
  if (!target) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  db.products = db.products.filter((p) => p.id !== id);
  pushActivity(db, `Deleted product: ${target.name}`);
  writeDatabase(db);
  res.json({ ok: true });
});

app.post('/api/admin/categories', requireAdmin, (req, res) => {
  const body = req.body as Partial<Category>;
  const name = String(body.name ?? '').trim();
  if (!name) {
    res.status(400).json({ error: 'Category name is required.' });
    return;
  }
  const db = readDatabase();
  const category: Category = {
    id: `cat-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
    name,
    slug: body.slug ? slugify(body.slug) : slugify(name),
    description: String(body.description ?? ''),
    image: String(body.image ?? ''),
    sortOrder: Number(body.sortOrder) || db.categories.length + 1,
    enabled: body.enabled !== undefined ? Boolean(body.enabled) : true,
    accentColor: String(body.accentColor || '#1D4ED8'),
  };
  db.categories.push(category);
  pushActivity(db, `Created category: ${category.name}`);
  writeDatabase(db);
  res.status(201).json({ category });
});

app.put('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const id = String(req.params.id);
  const db = readDatabase();
  const idx = db.categories.findIndex((c) => c.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'Category not found.' });
    return;
  }
  const existing = db.categories[idx];
  const body = req.body as Partial<Category>;
  const updated: Category = {
    ...existing,
    ...body,
    id: existing.id,
  };
  db.categories[idx] = updated;
  pushActivity(db, `Updated category: ${updated.name}`);
  writeDatabase(db);
  res.json({ category: updated });
});

app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const id = String(req.params.id);
  const db = readDatabase();
  const target = db.categories.find((c) => c.id === id);
  if (!target) {
    res.status(404).json({ error: 'Category not found.' });
    return;
  }
  db.categories = db.categories.filter((c) => c.id !== id);
  pushActivity(db, `Deleted category: ${target.name}`);
  writeDatabase(db);
  res.json({ ok: true });
});

app.post('/api/admin/orders', requireAdmin, (req, res) => {
  const body = req.body ?? {};
  const customerName = String(body.customerName ?? '').trim();
  const mobileNumber = String(body.mobileNumber ?? '').trim();
  const deliveryAddress = String(body.deliveryAddress ?? '').trim();
  const city = String(body.city ?? '').trim();
  if (!customerName || !mobileNumber || !city) {
    res.status(400).json({ error: 'Customer name, mobile number, and city are required.' });
    return;
  }
  const db = readDatabase();
  const now = new Date().toISOString();
  const items: OrderItem[] = Array.isArray(body.items) ? body.items : [];
  const subtotal = items.reduce((sum, i) => sum + Number(i.price || 0) * Number(i.quantity || 1), 0);
  const deliveryCharge = Math.max(0, Number(body.deliveryCharge ?? db.settings.general.deliveryCharge));
  const status: OrderStatus = VALID_ORDER_STATUSES.has(body.status) ? body.status : 'confirmed';
  const order: Order = {
    id: `ord-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    orderNumber: `TS-${1000 + db.orders.length + 1}`,
    customerName,
    mobileNumber,
    whatsappNumber: String(body.whatsappNumber || mobileNumber),
    deliveryAddress: deliveryAddress || city,
    city,
    notes: String(body.notes ?? ''),
    items,
    subtotal,
    deliveryCharge,
    total: subtotal + deliveryCharge,
    status,
    source: 'admin_manual',
    whatsappSentConfirmedByAdmin: true,
    createdAt: now,
    updatedAt: now,
  };
  db.orders.unshift(order);
  pushActivity(db, `Recorded manual order ${order.orderNumber} for ${customerName}`);
  writeDatabase(db);
  res.status(201).json({ order });
});

app.put('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const id = String(req.params.id);
  const db = readDatabase();
  const idx = db.orders.findIndex((o) => o.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  const body = req.body ?? {};
  const existing = db.orders[idx];
  const nextStatus: OrderStatus = VALID_ORDER_STATUSES.has(body.status) ? body.status : existing.status;
  db.orders[idx] = {
    ...existing,
    status: nextStatus,
    notes: body.notes !== undefined ? String(body.notes) : existing.notes,
    whatsappSentConfirmedByAdmin:
      body.whatsappSentConfirmedByAdmin !== undefined
        ? Boolean(body.whatsappSentConfirmedByAdmin)
        : nextStatus !== 'pending'
          ? true
          : existing.whatsappSentConfirmedByAdmin,
    updatedAt: new Date().toISOString(),
  };
  pushActivity(db, `Updated order ${existing.orderNumber} status to ${nextStatus}`);
  writeDatabase(db);
  res.json({ order: db.orders[idx] });
});

app.delete('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const id = String(req.params.id);
  const db = readDatabase();
  const existing = db.orders.find((o) => o.id === id);
  if (!existing) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  db.orders = db.orders.filter((o) => o.id !== id);
  pushActivity(db, `Removed order ${existing.orderNumber}`);
  writeDatabase(db);
  res.json({ ok: true });
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const body = req.body as Partial<StoreSettings>;
  const db = readDatabase();
  db.settings = {
    general: { ...db.settings.general, ...(body.general ?? {}) },
    contact: { ...db.settings.contact, ...(body.contact ?? {}) },
    theme: { ...db.settings.theme, ...(body.theme ?? {}) },
    content: { ...db.settings.content, ...(body.content ?? {}) },
    sections: Array.isArray(body.sections) ? body.sections : db.settings.sections,
  };
  pushActivity(db, 'Updated store settings, theme, or homepage sections');
  writeDatabase(db);
  res.json({ settings: db.settings });
});

app.get('/api/admin/export', requireAdmin, (_req, res) => {
  const db = readDatabase();
  res.json(db);
});

app.post('/api/admin/import', requireAdmin, (req, res) => {
  const incoming = req.body as Partial<StoreDatabase>;
  if (!incoming || !Array.isArray(incoming.products) || !Array.isArray(incoming.categories)) {
    res.status(400).json({ error: 'Invalid backup JSON format.' });
    return;
  }
  const current = readDatabase();
  const next: StoreDatabase = {
    products: incoming.products,
    categories: incoming.categories,
    orders: Array.isArray(incoming.orders) ? incoming.orders : current.orders,
    settings: incoming.settings ?? current.settings,
    newsletterSubscribers: Array.isArray(incoming.newsletterSubscribers)
      ? incoming.newsletterSubscribers
      : current.newsletterSubscribers,
    activityLog: current.activityLog,
  };
  pushActivity(next, 'Imported store backup JSON');
  writeDatabase(next);
  res.json({ ok: true });
});

app.get('/downloads/toystore-pk-cloudflare-dist.zip', (_req, res) => {
  const filePath = path.resolve(process.cwd(), 'exports', 'toystore-pk-cloudflare-dist.zip');
  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: 'ZIP archive not generated yet.' });
    return;
  }
  res.download(filePath, 'toystore-pk-cloudflare-dist.zip');
});

app.get('/downloads/toystore-pk-project.zip', (_req, res) => {
  const filePath = path.resolve(process.cwd(), 'exports', 'toystore-pk-project.zip');
  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: 'ZIP archive not generated yet.' });
    return;
  }
  res.download(filePath, 'toystore-pk-project.zip');
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const message = err instanceof Error ? err.message : 'Internal server error';
  res.status(400).json({ error: message });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`toystore.pk server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
