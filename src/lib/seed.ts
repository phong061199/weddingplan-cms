import fs from "node:fs";
import path from "node:path";
import { getDb } from "./db";
import { DEFAULT_THEME_CONFIG } from "./theme";

const SCRAPED_DIR = path.join(process.cwd(), "data", "scraped");
const PUBLIC_DIR = path.join(process.cwd(), "public");

function readJson<T>(filename: string, fallback: T): T {
  const fp = path.join(SCRAPED_DIR, filename);
  if (!fs.existsSync(fp)) return fallback;
  return JSON.parse(fs.readFileSync(fp, "utf8")) as T;
}

function guessCoupleFromName(raw: string): { groom: string; bride: string } {
  const cleaned = raw
    .replace(/thiệp\s*(mời\s*)?(đám\s*)?cưới\s*(onl(ine)?)?/gi, "")
    .replace(/wedding\s*invitation/gi, "")
    .replace(/[|•]/g, "-")
    .trim();
  const parts = cleaned.split(/\s*(?:-|&|♡|❤️|♥|\+)\s*/).filter(Boolean);
  if (parts.length >= 2) {
    return { groom: parts[0].trim(), bride: parts[1].trim() };
  }
  return { groom: cleaned || "Chú rể", bride: "Cô dâu" };
}

export function ensureSeeded() {
  const db = getDb();
  const row = db.prepare("SELECT COUNT(*) as cnt FROM templates").get() as { cnt: number };
  if (row && row.cnt > 0) return;

  const now = new Date().toISOString();

  db.exec("BEGIN;");
  try {
    // 1. Site settings
    const insertSetting = db.prepare(
      "INSERT OR REPLACE INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)"
    );
    insertSetting.run("theme_config", JSON.stringify(DEFAULT_THEME_CONFIG), now);

    const faqs = readJson<Array<{ name: string; acceptedAnswer?: { text?: string } }>>(
      "home_faqs.json",
      []
    ).map((q, idx) => ({
      id: `faq-${idx + 1}`,
      question: q.name,
      answer: q.acceptedAnswer?.text || "",
    }));
    insertSetting.run("home_faqs", JSON.stringify(faqs), now);
    insertSetting.run(
      "announcement",
      JSON.stringify({
        enabled: true,
        text: "Phiên bản Pearl Rose & Deep Plum 2026 — Dùng thử miễn phí 5 ngày đủ mọi tính năng!",
        link: "/mau-thiep",
      }),
      now
    );

    // 2. Templates (111 items)
    interface RawTpl {
      id: string;
      slug?: string;
      name: string;
      product?: string;
      kind?: string;
      orientation?: string;
      colors?: string[];
      category?: string;
      featured?: boolean;
      stats?: { view_count?: number; reuse_count?: number; like_count?: number };
      total_view_count?: number;
      total_like_count?: number;
      updated_at?: string;
    }
    interface RawDetail {
      description?: string;
      features?: string[];
      fontsCss?: string;
      canvasHtml?: string;
      meta?: Record<string, unknown>;
      music?: Record<string, unknown> | null;
      nav?: Record<string, string>;
      qrAccounts?: unknown[];
    }
    const catalog = readJson<RawTpl[]>("templates_catalog.json", []);
    const tplDetails = readJson<Record<string, RawDetail>>("template_details.json", {});
    const insertTpl = db.prepare(`
      INSERT OR REPLACE INTO templates (
        id, slug, name, product, kind, orientation, colors_json, category, featured,
        thumbnail_url, preview_url, view_count, reuse_count, like_count,
        description, features_json, fonts_css, canvas_html, meta_json, music_json, nav_json, qr_accounts_json,
        status, sort_order, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    catalog.forEach((t, idx) => {
      const det = tplDetails[t.id] || {};
      const product = t.product || "thiep";
      const kind = t.kind || (product === "slide" ? "slide-dam-ngo" : product === "led" ? "slide-led" : t.orientation === "ngang" ? "thiep-ngang" : "thiep-doc");
      const thumb = `/assets/templates/${t.id}/thumb.jpg`;
      const prev = `/assets/templates/${t.id}/preview.webp`;
      insertTpl.run(
        t.id,
        t.slug || t.id,
        t.name,
        product,
        kind,
        t.orientation || "doc",
        JSON.stringify(t.colors || []),
        t.category || (product === "thiep" ? "Thiệp cưới" : product === "slide" ? "Slide dạm ngõ" : "Màn LED"),
        idx < 12 || t.featured ? 1 : 0,
        thumb,
        prev,
        t.total_view_count ?? t.stats?.view_count ?? 0,
        t.stats?.reuse_count ?? 0,
        t.total_like_count ?? t.stats?.like_count ?? 0,
        det.description || `Mẫu ${t.name} thiết kế tinh tế, hỗ trợ chỉnh sửa ảnh, nhạc nền, RSVP và QR mừng cưới.`,
        JSON.stringify(det.features || ["Lịch cưới", "Đếm ngược", "Bản đồ", "Sổ ký tên", "QR mừng cưới", "Nhạc nền"]),
        det.fontsCss || "",
        det.canvasHtml || "",
        JSON.stringify(det.meta || {}),
        JSON.stringify(det.music || null),
        JSON.stringify(det.nav || {}),
        JSON.stringify(det.qrAccounts || []),
        "published",
        idx,
        t.updated_at || now
      );
    });

    // 3. Community Projects (153 items)
    interface RawCm {
      id: string;
      name: string;
      view_count?: number;
      like_count?: number;
      reuse_count?: number;
      comment_count?: number;
      updated_at?: string;
    }
    const community = readJson<RawCm[]>("community.json", []);
    const cmDetails = readJson<Record<string, RawDetail>>("community_details.json", {});
    const insertProj = db.prepare(`
      INSERT OR REPLACE INTO projects (
        id, template_id, name, groom_name, bride_name, wedding_date, venue,
        owner_name, owner_email, plan, is_community, thumbnail_url, preview_url,
        view_count, like_count, reuse_count, comment_count,
        fonts_css, canvas_html, custom_data_json, music_json, nav_json, qr_accounts_json,
        status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    community.forEach((c, idx) => {
      const det = cmDetails[c.id] || {};
      const couple = guessCoupleFromName(c.name);
      const thumb = `/assets/community/${c.id}/thumb.jpg`;
      const prev = `/assets/community/${c.id}/preview.webp`;
      insertProj.run(
        c.id,
        catalog[idx % Math.max(1, catalog.length)]?.id || "",
        c.name,
        couple.groom,
        couple.bride,
        "2026-12-20",
        "Trung tâm Tiệc cưới Pastel Garden, Hà Nội",
        c.name,
        `couple${idx + 1}@miwedi.vn`,
        idx % 3 === 0 ? "pro" : "trial",
        1,
        thumb,
        prev,
        c.view_count ?? 0,
        c.like_count ?? 0,
        c.reuse_count ?? 0,
        c.comment_count ?? 0,
        det.fontsCss || "",
        det.canvasHtml || "",
        JSON.stringify({
          story: "Cùng nhau viết tiếp câu chuyện hạnh phúc với sự chứng kiến của gia đình và bạn bè thân thiết.",
          ceremonyTime: "11:00 - Chủ Nhật, 20/12/2026",
        }),
        JSON.stringify(det.music || null),
        JSON.stringify(det.nav || {}),
        JSON.stringify(det.qrAccounts || []),
        "active",
        c.updated_at || now,
        c.updated_at || now
      );
    });

    // 4. Reviews (132 items)
    interface RawRev {
      id: string;
      name: string;
      picture?: string;
      rating: number;
      content: string;
      created_at?: string;
    }
    const reviews = readJson<RawRev[]>("reviews.json", []);
    const insertRev = db.prepare(
      "INSERT OR REPLACE INTO reviews (id, name, picture, rating, content, is_featured, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    );
    reviews.forEach((r, idx) => {
      insertRev.run(
        r.id,
        r.name,
        r.picture || "",
        r.rating || 5,
        r.content,
        idx < 18 ? 1 : 0,
        "published",
        r.created_at || now
      );
    });

    // 5. Blogs (43 items)
    interface RawBlog {
      slug: string;
      category: string;
      title: string;
      excerpt: string;
      coverImage: string;
      publishedAt: string;
      contentHtml: string;
    }
    const blogs = readJson<RawBlog[]>("blogs.json", []);
    const insertBlog = db.prepare(
      "INSERT OR REPLACE INTO blogs (slug, category, title, excerpt, cover_image, content_html, status, views, published_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );
    blogs.forEach((b, idx) => {
      let localCover = "";
      for (const ext of [".jpg", ".webp", ".png"]) {
        const candidate = path.join(PUBLIC_DIR, "assets", "blogs", `${b.slug}${ext}`);
        if (fs.existsSync(candidate)) {
          localCover = `/assets/blogs/${b.slug}${ext}`;
          break;
        }
      }
      insertBlog.run(
        b.slug,
        b.category,
        b.title,
        b.excerpt,
        localCover || b.coverImage || "/assets/templates/6a6b45736ff64ef8a34612fd/thumb.jpg",
        b.contentHtml,
        "published",
        240 + ((idx * 37) % 1400),
        b.publishedAt || now
      );
    });

    // 6. Pricing Plans
    const plansRaw = readJson<{
      data?: Array<{
        id: number;
        name: string;
        description: string;
        price: number;
        sale_price: number;
        duration: string;
        specs: unknown[];
      }>;
      partner_package?: {
        id: number;
        name: string;
        description: string;
        price: number;
        sale_price: number;
        duration: string;
        features: string[];
      };
      product_packages?: Array<{
        id: number;
        name: string;
        description: string;
        price: number;
        sale_price: number;
        duration: string;
        specs: unknown[];
      }>;
    }>("plans.json", {});

    const insertPlan = db.prepare(`
      INSERT OR REPLACE INTO pricing_plans (id, code, name, badge, description, price, sale_price, duration, specs_json, active, is_recommended)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    (plansRaw.data || []).forEach((pl) => {
      const code = pl.id === 2 ? "thiep_pro" : "trial";
      insertPlan.run(
        pl.id,
        code,
        pl.name,
        pl.id === 2 ? "Khuyên dùng" : "Miễn phí",
        pl.description,
        pl.price || 0,
        pl.sale_price || 0,
        pl.duration,
        JSON.stringify(pl.specs || []),
        1,
        pl.id === 2 ? 1 : 0
      );
    });
    (plansRaw.product_packages || []).forEach((pl) => {
      const code = pl.id === 8 ? "slide_pro" : "led_pro";
      insertPlan.run(
        pl.id,
        code,
        pl.name,
        "Giảm còn 30K khi mua kèm thiệp",
        pl.description,
        pl.price || 0,
        pl.sale_price || 0,
        pl.duration,
        JSON.stringify(pl.specs || []),
        1,
        0
      );
    });
    if (plansRaw.partner_package) {
      const pp = plansRaw.partner_package;
      insertPlan.run(
        pp.id,
        "partner",
        pp.name,
        "Studio / Planner",
        pp.description,
        pp.price || 0,
        pp.sale_price || 250000,
        pp.duration,
        JSON.stringify(
          (pp.features || []).map((f) => ({ label: f, value: "Có", highlight: true }))
        ),
        1,
        0
      );
    }

    // 7. Seed sample RSVPs, Wishes, Orders, Promo Codes, Partner Leads, Users
    const topProjectId = community[0]?.id || "Hgzh3TOC70F";
    const secondProjectId = community[1]?.id || "JFX1f6J8v0B";
    const insertRsvp = db.prepare(
      "INSERT INTO rsvps (project_id, guest_name, phone, side, attendance, guest_count, session_label, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );
    const sampleRsvps = [
      [topProjectId, "Nguyễn Minh Anh", "0912345678", "Nhà gái", "attending", 2, "Tiệc trưa (11:00)", "Sẽ có mặt đúng giờ chúc mừng 2 bạn!", "2026-11-22T09:15:00Z"],
      [topProjectId, "Trần Quốc Bảo", "0987654321", "Nhà trai", "attending", 1, "Tiệc trưa (11:00)", "Hẹn gặp chú rể nhé", "2026-11-22T14:20:00Z"],
      [topProjectId, "Lê Phương Thảo", "0904112233", "Bạn đại học", "attending", 2, "Tiệc trưa (11:00)", "Đi cùng người thương, bàn ăn chay giúp mình 1 suất nhé", "2026-11-23T08:40:00Z"],
      [topProjectId, "Phạm Đức Huy", "0978223344", "Đồng nghiệp", "declined", 0, "Tiệc trưa (11:00)", "Mình công tác xa nên gửi quà mừng online nha!", "2026-11-23T19:05:00Z"],
      [secondProjectId, "Hoàng Hải Yến", "0936556677", "Nhà gái", "attending", 3, "Tiệc tối (18:00)", "Cả gia đình sẽ đến chung vui", "2026-11-24T10:00:00Z"],
      ["0Iju1XwqaJr", "Đỗ Thu Trang", "0919887766", "Nhà gái", "attending", 2, "Lễ thành hôn", "Chúc Thanh Lan & Duy Tùng trăm năm hạnh phúc", "2026-11-24T16:30:00Z"],
    ];
    sampleRsvps.forEach((r) => insertRsvp.run(...r));

    const insertWish = db.prepare(
      "INSERT INTO wishes (project_id, author_name, message, signature_data, gift_amount, reply, is_approved, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    );
    const sampleWishes = [
      [topProjectId, "Minh Anh & Tuấn Kiệt", "Chúc hai bạn trăm năm hạnh phúc, mãi ngọt ngào và viên mãn như ngày chung đôi hôm nay!", "", 1000000, "Cảm ơn hai bạn nhiều lắm ạ!", 1, "2026-11-22T09:18:00Z"],
      [topProjectId, "Team Marketing", "Chúc cô dâu chú rể sớm có tin vui, viên mãn trọn đời!", "", 2000000, "", 1, "2026-11-23T11:45:00Z"],
      ["0Iju1XwqaJr", "Gia đình bác Hùng", "Chúc hai cháu Duy Tùng - Thanh Lan thuận vợ thuận chồng, hạnh phúc viên mãn.", "", 3000000, "Chúng cháu cảm ơn bác nhiều ạ!", 1, "2026-11-24T07:10:00Z"],
      ["6a6b45736ff64ef8a34612fd", "Bảo Ngọc", "Mẫu Hẹn Thề xinh quá, chúc hai bạn mãi yêu thương nhau!", "", 500000, "", 1, "2026-11-24T18:20:00Z"],
    ];
    sampleWishes.forEach((w) => insertWish.run(...w));

    const insertOrder = db.prepare(
      "INSERT INTO orders (id, customer_name, customer_phone, customer_email, project_id, plan_code, amount, promo_code, concierge_addon, payment_status, fulfillment_status, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );
    const sampleOrders = [
      ["ORD-261125-01", "Lê Duy & Tường Vy", "0912889900", "duyvy@gmail.com", topProjectId, "thiep_pro", 250000, "", 0, "paid", "completed", "Đã kích hoạt vĩnh viễn", "2026-11-20T09:00:00Z"],
      ["ORD-261125-02", "Đăng Khoa & Minh Thu", "0988776655", "khoathu@gmail.com", secondProjectId, "thiep_pro", 300000, "", 1, "paid", "in_progress", "Làm hộ thiệp 24h theo ảnh gửi Zalo", "2026-11-23T13:15:00Z"],
      ["ORD-261125-03", "Thanh Lan & Duy Tùng", "0903445566", "lantung@gmail.com", "0Iju1XwqaJr", "thiep_pro", 280000, "", 0, "paid", "completed", "Kèm gói Slide Dạm Ngõ 30K", "2026-11-24T08:30:00Z"],
      ["ORD-261125-04", "Hoàng Nam & Ngọc Hà", "0977112233", "namha@gmail.com", "", "thiep_pro", 200000, "PASTEL50", 0, "pending", "new", "Chờ xác nhận chuyển khoản VietQR", "2026-11-25T04:10:00Z"],
      ["ORD-261125-05", "Phương Linh & Đức Anh", "0966334455", "linhanh@gmail.com", "", "led_pro", 50000, "", 0, "paid", "completed", "Màn LED Sao Rơi 21:9", "2026-11-24T17:40:00Z"],
    ];
    sampleOrders.forEach((o) => insertOrder.run(...o));

    const insertPromo = db.prepare(
      "INSERT OR REPLACE INTO promo_codes (code, kind, discount_amount, partner_name, max_uses, used_count, active, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    );
    insertPromo.run("PASTEL50", "discount", 50000, "Miwedi Pastel Launch", 500, 24, 1, "2027-06-30");
    insertPromo.run("MIWEDI2026", "discount", 30000, "Ưu đãi Mùa Cưới", 1000, 118, 1, "2027-12-31");
    insertPromo.run("STUDIO-VIP", "activation", 250000, "Áo Cưới Pastel Studio", 50, 12, 1, "2027-12-31");
    insertPromo.run("PLANNER-MAY", "activation", 250000, "Mây Wedding Planner", 30, 7, 1, "2027-12-31");

    const insertLead = db.prepare(
      "INSERT INTO partner_leads (studio_name, phone, email, business_type, subdomain, status, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    );
    insertLead.run("Áo Cưới Pastel Studio", "0909123456", "hello@pastelstudio.vn", "Studio ảnh cưới", "pastelstudio.miwedi.vn", "approved", "Đã cấp 50 mã kích hoạt", "2026-11-15T09:00:00Z");
    insertLead.run("Mây Wedding Planner", "0918765432", "contact@mayplanner.vn", "Wedding planner", "mayplanner.miwedi.vn", "contacted", "Đã gửi báo giá đối tác", "2026-11-21T14:20:00Z");
    insertLead.run("Nhà Hàng Tiệc Cưới Sen Hồng", "0932112233", "booking@senhong.vn", "Nhà hàng tiệc cưới", "senhong.miwedi.vn", "pending", "Chờ tư vấn tích hợp link QR trên bàn tiệc", "2026-11-25T03:45:00Z");

    const insertUser = db.prepare(
      "INSERT OR REPLACE INTO users (id, name, email, phone, role, plan, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
    );
    insertUser.run("usr-admin", "Quản trị viên Miwedi", "admin@miwedi.vn", "0962876650", "admin", "pro", now);
    insertUser.run("usr-couple-1", "Hoàng Sơn & Thanh Thủy", "couple@miwedi.vn", "0912345678", "user", "pro", now);
    insertUser.run("usr-partner-1", "Áo Cưới Pastel Studio", "studio@miwedi.vn", "0909123456", "partner", "partner", now);

    db.exec("COMMIT;");
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
}
