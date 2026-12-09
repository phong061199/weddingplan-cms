import { getDb } from "./db";
import { ensureSeeded } from "./seed";
import { DEFAULT_THEME_CONFIG, PastelThemeConfig } from "./theme";
import type {
  BlogItem,
  OrderItem,
  PartnerLeadItem,
  PricingPlanItem,
  ProjectItem,
  ReviewItem,
  RsvpItem,
  TemplateItem,
  WishItem,
} from "./types";

function parseJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== "string" || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function mapTemplate(r: Record<string, unknown>): TemplateItem {
  return {
    id: String(r.id),
    slug: String(r.slug),
    name: String(r.name),
    product: (r.product as TemplateItem["product"]) || "thiep",
    kind: String(r.kind || "thiep-doc"),
    orientation: (r.orientation as TemplateItem["orientation"]) || "doc",
    colors: parseJson<string[]>(r.colors_json, []),
    category: String(r.category || ""),
    featured: Boolean(r.featured),
    thumbnail_url: String(r.thumbnail_url || ""),
    preview_url: String(r.preview_url || ""),
    view_count: Number(r.view_count || 0),
    reuse_count: Number(r.reuse_count || 0),
    like_count: Number(r.like_count || 0),
    description: String(r.description || ""),
    features: parseJson<string[]>(r.features_json, []),
    fonts_css: String(r.fonts_css || ""),
    canvas_html: String(r.canvas_html || ""),
    meta: parseJson<Record<string, unknown>>(r.meta_json, {}),
    music: parseJson<TemplateItem["music"]>(r.music_json, null),
    nav: parseJson<Record<string, string>>(r.nav_json, {}),
    qr_accounts: parseJson<TemplateItem["qr_accounts"]>(r.qr_accounts_json, []),
    status: String(r.status || "published"),
    sort_order: Number(r.sort_order || 0),
    updated_at: String(r.updated_at || ""),
  };
}

function mapProject(r: Record<string, unknown>): ProjectItem {
  return {
    id: String(r.id),
    template_id: String(r.template_id || ""),
    name: String(r.name),
    groom_name: String(r.groom_name || ""),
    bride_name: String(r.bride_name || ""),
    wedding_date: String(r.wedding_date || ""),
    venue: String(r.venue || ""),
    owner_name: String(r.owner_name || ""),
    owner_email: String(r.owner_email || ""),
    plan: String(r.plan || "trial"),
    is_community: Boolean(r.is_community),
    thumbnail_url: String(r.thumbnail_url || ""),
    preview_url: String(r.preview_url || ""),
    view_count: Number(r.view_count || 0),
    like_count: Number(r.like_count || 0),
    reuse_count: Number(r.reuse_count || 0),
    comment_count: Number(r.comment_count || 0),
    fonts_css: String(r.fonts_css || ""),
    canvas_html: String(r.canvas_html || ""),
    custom_data: parseJson<Record<string, unknown>>(r.custom_data_json, {}),
    music: parseJson<ProjectItem["music"]>(r.music_json, null),
    nav: parseJson<Record<string, string>>(r.nav_json, {}),
    qr_accounts: parseJson<ProjectItem["qr_accounts"]>(r.qr_accounts_json, []),
    status: String(r.status || "active"),
    created_at: String(r.created_at || ""),
    updated_at: String(r.updated_at || ""),
  };
}

export function getThemeConfig(): PastelThemeConfig {
  ensureSeeded();
  const db = getDb();
  const row = db
    .prepare("SELECT value FROM site_settings WHERE key = ?")
    .get("theme_config") as { value?: string } | undefined;
  return { ...DEFAULT_THEME_CONFIG, ...parseJson<Partial<PastelThemeConfig>>(row?.value, {}) };
}

export function getAnnouncement(): { enabled: boolean; text: string; link: string } {
  ensureSeeded();
  const db = getDb();
  const row = db
    .prepare("SELECT value FROM site_settings WHERE key = ?")
    .get("announcement") as { value?: string } | undefined;
  return parseJson(row?.value, { enabled: false, text: "", link: "/mau-thiep" });
}

export function getHomeFaqs(): Array<{ id: string; question: string; answer: string }> {
  ensureSeeded();
  const db = getDb();
  const row = db
    .prepare("SELECT value FROM site_settings WHERE key = ?")
    .get("home_faqs") as { value?: string } | undefined;
  return parseJson(row?.value, []);
}

const TEMPLATE_SUMMARY_COLS =
  "id, slug, name, product, kind, orientation, colors_json, category, featured, thumbnail_url, preview_url, view_count, reuse_count, like_count, description, features_json, status, sort_order, updated_at";

const PROJECT_SUMMARY_COLS =
  "id, template_id, name, groom_name, bride_name, wedding_date, venue, owner_name, owner_email, plan, is_community, thumbnail_url, preview_url, view_count, like_count, reuse_count, comment_count, custom_data_json, status, created_at, updated_at";

export function listTemplates(opts?: {
  product?: string;
  includeAll?: boolean;
  includeCanvas?: boolean;
  limit?: number;
  offset?: number;
  sort?: "popular" | "views" | "likes" | "newest";
}): TemplateItem[] {
  ensureSeeded();
  const db = getDb();
  const conditions: string[] = [];
  const params: (string | number)[] = [];
  if (!opts?.includeAll) {
    conditions.push("status = 'published'");
  }
  if (opts?.product) {
    conditions.push("product = ?");
    params.push(opts.product);
  }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const orderBy =
    opts?.sort === "views"
      ? "view_count DESC"
      : opts?.sort === "likes"
      ? "like_count DESC"
      : opts?.sort === "newest"
      ? "updated_at DESC"
      : "sort_order ASC, reuse_count DESC";
  const limitSql = opts?.limit ? `LIMIT ${Number(opts.limit)} OFFSET ${Number(opts.offset || 0)}` : "";
  const cols = opts?.includeCanvas ? "*" : TEMPLATE_SUMMARY_COLS;
  const rows = db
    .prepare(`SELECT ${cols} FROM templates ${where} ORDER BY ${orderBy} ${limitSql}`)
    .all(...params) as Record<string, unknown>[];
  return rows.map(mapTemplate);
}

export function getTemplateBySlugOrId(slugOrId: string): TemplateItem | null {
  ensureSeeded();
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM templates WHERE slug = ? OR id = ? LIMIT 1")
    .get(slugOrId, slugOrId) as Record<string, unknown> | undefined;
  return row ? mapTemplate(row) : null;
}

export function listProjects(opts?: {
  communityOnly?: boolean;
  includeAll?: boolean;
  includeCanvas?: boolean;
  ownerEmail?: string;
  limit?: number;
  offset?: number;
  sort?: "newest" | "views" | "likes" | "popular";
}): ProjectItem[] {
  ensureSeeded();
  const db = getDb();
  const conditions: string[] = [];
  const params: (string | number)[] = [];
  if (!opts?.includeAll) conditions.push("status = 'active'");
  if (opts?.communityOnly) conditions.push("is_community = 1");
  if (opts?.ownerEmail !== undefined) {
    conditions.push("LOWER(owner_email) = LOWER(?)");
    params.push(opts.ownerEmail);
  }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const orderBy =
    opts?.sort === "views"
      ? "view_count DESC"
      : opts?.sort === "likes"
      ? "like_count DESC"
      : opts?.sort === "popular"
      ? "reuse_count DESC"
      : "updated_at DESC";
  const limitSql = opts?.limit ? `LIMIT ${Number(opts.limit)} OFFSET ${Number(opts.offset || 0)}` : "";
  const cols = opts?.includeCanvas ? "*" : PROJECT_SUMMARY_COLS;
  const rows = db
    .prepare(`SELECT ${cols} FROM projects ${where} ORDER BY ${orderBy} ${limitSql}`)
    .all(...params) as Record<string, unknown>[];
  return rows.map(mapProject);
}

export function getProjectById(id: string): ProjectItem | null {
  ensureSeeded();
  const db = getDb();
  const row = db.prepare("SELECT * FROM projects WHERE id = ? LIMIT 1").get(id) as
    | Record<string, unknown>
    | undefined;
  return row ? mapProject(row) : null;
}

export function listReviews(opts?: { includeAll?: boolean; limit?: number }): ReviewItem[] {
  ensureSeeded();
  const db = getDb();
  const where = opts?.includeAll ? "" : "WHERE status = 'published'";
  const limitSql = opts?.limit ? `LIMIT ${Number(opts.limit)}` : "";
  const rows = db
    .prepare(`SELECT * FROM reviews ${where} ORDER BY created_at DESC ${limitSql}`)
    .all() as Record<string, unknown>[];
  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    picture: String(r.picture || ""),
    rating: Number(r.rating || 5),
    content: String(r.content),
    is_featured: Boolean(r.is_featured),
    status: String(r.status || "published"),
    created_at: String(r.created_at || ""),
  }));
}

export function listBlogs(opts?: { category?: string; includeAll?: boolean; includeContent?: boolean }): BlogItem[] {
  ensureSeeded();
  const db = getDb();
  const conds: string[] = [];
  const params: string[] = [];
  if (!opts?.includeAll) conds.push("status = 'published'");
  if (opts?.category && opts.category !== "all") {
    conds.push("category = ?");
    params.push(opts.category);
  }
  const where = conds.length ? `WHERE ${conds.join(" AND ")}` : "";
  const cols = opts?.includeContent
    ? "*"
    : "slug, category, title, excerpt, cover_image, status, views, published_at";
  const rows = db
    .prepare(`SELECT ${cols} FROM blogs ${where} ORDER BY published_at DESC`)
    .all(...params) as Record<string, unknown>[];
  return rows.map((b) => ({
    slug: String(b.slug),
    category: String(b.category),
    title: String(b.title),
    excerpt: String(b.excerpt || ""),
    cover_image: String(b.cover_image || ""),
    content_html: String(b.content_html || ""),
    status: String(b.status || "published"),
    views: Number(b.views || 0),
    published_at: String(b.published_at || ""),
  }));
}

export function incrementBlogViews(slug: string): void {
  const db = getDb();
  db.prepare("UPDATE blogs SET views = views + 1 WHERE slug = ?").run(slug);
}

export function getBlogBySlug(slug: string): BlogItem | null {
  ensureSeeded();
  const db = getDb();
  const b = db.prepare("SELECT * FROM blogs WHERE slug = ? LIMIT 1").get(slug) as
    | Record<string, unknown>
    | undefined;
  if (!b) return null;
  return {
    slug: String(b.slug),
    category: String(b.category),
    title: String(b.title),
    excerpt: String(b.excerpt || ""),
    cover_image: String(b.cover_image || ""),
    content_html: String(b.content_html || ""),
    status: String(b.status || "published"),
    views: Number(b.views || 0),
    published_at: String(b.published_at || ""),
  };
}

export function listPricingPlans(includeAll = false): PricingPlanItem[] {
  ensureSeeded();
  const db = getDb();
  const where = includeAll ? "" : "WHERE active = 1";
  const rows = db.prepare(`SELECT * FROM pricing_plans ${where} ORDER BY id ASC`).all() as Record<
    string,
    unknown
  >[];
  return rows.map((p) => ({
    id: Number(p.id),
    code: String(p.code),
    name: String(p.name),
    badge: String(p.badge || ""),
    description: String(p.description || ""),
    price: Number(p.price || 0),
    sale_price: Number(p.sale_price || 0),
    duration: String(p.duration || ""),
    specs: parseJson<PricingPlanItem["specs"]>(p.specs_json, []),
    active: Boolean(p.active),
    is_recommended: Boolean(p.is_recommended),
  }));
}

export function listRsvps(projectId?: string): RsvpItem[] {
  ensureSeeded();
  const db = getDb();
  const rows = (
    projectId
      ? db.prepare("SELECT * FROM rsvps WHERE project_id = ? ORDER BY created_at DESC").all(projectId)
      : db.prepare("SELECT * FROM rsvps ORDER BY created_at DESC").all()
  ) as Record<string, unknown>[];
  return rows.map((r) => ({
    id: Number(r.id),
    project_id: String(r.project_id),
    guest_name: String(r.guest_name),
    phone: String(r.phone || ""),
    side: String(r.side || "Nhà chung"),
    attendance: (r.attendance as RsvpItem["attendance"]) || "attending",
    guest_count: Number(r.guest_count ?? 1),
    session_label: String(r.session_label || ""),
    note: String(r.note || ""),
    created_at: String(r.created_at || ""),
  }));
}

export function listWishes(projectId?: string, includeUnapproved = false): WishItem[] {
  ensureSeeded();
  const db = getDb();
  const conds: string[] = [];
  const params: string[] = [];
  if (projectId) {
    conds.push("project_id = ?");
    params.push(projectId);
  }
  if (!includeUnapproved) {
    conds.push("is_approved = 1");
  }
  const where = conds.length ? `WHERE ${conds.join(" AND ")}` : "";
  const rows = db.prepare(`SELECT * FROM wishes ${where} ORDER BY created_at DESC`).all(...params) as Record<
    string,
    unknown
  >[];
  return rows.map((w) => ({
    id: Number(w.id),
    project_id: String(w.project_id),
    author_name: String(w.author_name),
    message: String(w.message),
    signature_data: String(w.signature_data || ""),
    gift_amount: Number(w.gift_amount || 0),
    reply: String(w.reply || ""),
    is_approved: Boolean(w.is_approved),
    created_at: String(w.created_at || ""),
  }));
}

export function listOrders(): OrderItem[] {
  ensureSeeded();
  const db = getDb();
  const rows = db.prepare("SELECT * FROM orders ORDER BY created_at DESC").all() as Record<
    string,
    unknown
  >[];
  return rows.map((o) => ({
    id: String(o.id),
    customer_name: String(o.customer_name),
    customer_phone: String(o.customer_phone || ""),
    customer_email: String(o.customer_email || ""),
    project_id: String(o.project_id || ""),
    plan_code: String(o.plan_code || ""),
    amount: Number(o.amount || 0),
    promo_code: String(o.promo_code || ""),
    concierge_addon: Boolean(o.concierge_addon),
    payment_status: (o.payment_status as OrderItem["payment_status"]) || "pending",
    fulfillment_status: (o.fulfillment_status as OrderItem["fulfillment_status"]) || "new",
    note: String(o.note || ""),
    created_at: String(o.created_at || ""),
  }));
}

export function listPromoCodes() {
  ensureSeeded();
  const db = getDb();
  const rows = db.prepare("SELECT * FROM promo_codes ORDER BY code ASC").all() as Record<
    string,
    unknown
  >[];
  return rows.map((r) => ({
    code: String(r.code),
    kind: String(r.kind || "discount"),
    discount_amount: Number(r.discount_amount || 0),
    partner_name: String(r.partner_name || ""),
    max_uses: Number(r.max_uses || 0),
    used_count: Number(r.used_count || 0),
    active: Number(r.active || 0),
    expires_at: String(r.expires_at || ""),
  }));
}

export function listPartnerLeads(): PartnerLeadItem[] {
  ensureSeeded();
  const db = getDb();
  const rows = db.prepare("SELECT * FROM partner_leads ORDER BY created_at DESC").all() as Record<
    string,
    unknown
  >[];
  return rows.map((l) => ({
    id: Number(l.id),
    studio_name: String(l.studio_name),
    phone: String(l.phone),
    email: String(l.email || ""),
    business_type: String(l.business_type || ""),
    subdomain: String(l.subdomain || ""),
    status: (l.status as PartnerLeadItem["status"]) || "pending",
    note: String(l.note || ""),
    created_at: String(l.created_at || ""),
  }));
}

export function getAdminStats() {
  ensureSeeded();
  const db = getDb();
  const tplCnt = (db.prepare("SELECT COUNT(*) as c FROM templates").get() as { c: number }).c;
  const projCnt = (db.prepare("SELECT COUNT(*) as c FROM projects").get() as { c: number }).c;
  const revCnt = (db.prepare("SELECT COUNT(*) as c FROM reviews").get() as { c: number }).c;
  const blogCnt = (db.prepare("SELECT COUNT(*) as c FROM blogs").get() as { c: number }).c;
  const rsvpStats = db
    .prepare(
      "SELECT COUNT(*) as total, COALESCE(SUM(CASE WHEN attendance='attending' THEN guest_count ELSE 0 END), 0) as attending_guests FROM rsvps"
    )
    .get() as { total: number; attending_guests: number };
  const wishStats = db
    .prepare("SELECT COUNT(*) as total, COALESCE(SUM(gift_amount), 0) as gift_total FROM wishes")
    .get() as { total: number; gift_total: number };
  const orderStats = db
    .prepare(
      "SELECT COUNT(*) as total, COALESCE(SUM(CASE WHEN payment_status='paid' THEN amount ELSE 0 END), 0) as revenue, COUNT(CASE WHEN payment_status='pending' THEN 1 END) as pending_count FROM orders"
    )
    .get() as { total: number; revenue: number; pending_count: number };
  const leadPending = (
    db.prepare("SELECT COUNT(*) as c FROM partner_leads WHERE status='pending'").get() as { c: number }
  ).c;
  const avgRating = (
    db.prepare("SELECT COALESCE(AVG(rating), 4.9) as avg_r FROM reviews WHERE status='published'").get() as {
      avg_r: number;
    }
  ).avg_r;

  return {
    templates: tplCnt,
    projects: projCnt,
    reviews: revCnt,
    avgRating: Number(avgRating.toFixed(1)),
    blogs: blogCnt,
    rsvps: rsvpStats.total,
    attendingGuests: rsvpStats.attending_guests,
    wishes: wishStats.total,
    giftTotal: wishStats.gift_total,
    orders: orderStats.total,
    revenue: orderStats.revenue,
    pendingOrders: orderStats.pending_count,
    pendingLeads: leadPending,
  };
}
