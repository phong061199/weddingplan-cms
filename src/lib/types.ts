export interface TemplateItem {
  id: string;
  slug: string;
  name: string;
  product: "thiep" | "slide" | "led";
  kind: string;
  orientation: "doc" | "ngang";
  colors: string[];
  category: string;
  featured: boolean;
  thumbnail_url: string;
  preview_url: string;
  view_count: number;
  reuse_count: number;
  like_count: number;
  description: string;
  features: string[];
  fonts_css: string;
  canvas_html: string;
  meta: Record<string, unknown>;
  music: { name?: string; url?: string; track?: { url?: string; name?: string } } | null;
  nav: Record<string, string>;
  qr_accounts: Array<{
    id: string;
    bank: string;
    name: string;
    accountNumber: string;
    displayName: string;
    qrCode: string;
  }>;
  status: string;
  sort_order: number;
  updated_at: string;
}

export interface ProjectItem {
  id: string;
  template_id: string;
  name: string;
  groom_name: string;
  bride_name: string;
  wedding_date: string;
  venue: string;
  owner_name: string;
  owner_email: string;
  plan: string;
  is_community: boolean;
  thumbnail_url: string;
  preview_url: string;
  view_count: number;
  like_count: number;
  reuse_count: number;
  comment_count: number;
  fonts_css: string;
  canvas_html: string;
  custom_data: Record<string, unknown>;
  music: { name?: string; url?: string } | null;
  nav: Record<string, string>;
  qr_accounts: Array<{
    id: string;
    bank: string;
    name: string;
    accountNumber: string;
    displayName: string;
    qrCode: string;
  }>;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface ReviewItem {
  id: string;
  name: string;
  picture: string;
  rating: number;
  content: string;
  is_featured: boolean;
  status: string;
  created_at: string;
}

export interface BlogItem {
  slug: string;
  category: "huong-dan" | "bai-viet" | string;
  title: string;
  excerpt: string;
  cover_image: string;
  content_html: string;
  status: string;
  views: number;
  published_at: string;
}

export interface PricingPlanItem {
  id: number;
  code: string;
  name: string;
  badge: string;
  description: string;
  price: number;
  sale_price: number;
  duration: string;
  specs: Array<{ label: string; value: string; highlight?: boolean }>;
  active: boolean;
  is_recommended: boolean;
}

export interface RsvpItem {
  id: number;
  project_id: string;
  guest_name: string;
  phone: string;
  side: string;
  attendance: "attending" | "declined" | "maybe";
  guest_count: number;
  session_label: string;
  note: string;
  created_at: string;
}

export interface WishItem {
  id: number;
  project_id: string;
  author_name: string;
  message: string;
  signature_data: string;
  gift_amount: number;
  reply: string;
  is_approved: boolean;
  created_at: string;
}

export interface OrderItem {
  id: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  project_id: string;
  plan_code: string;
  amount: number;
  promo_code: string;
  concierge_addon: boolean;
  payment_status: "paid" | "pending" | "refunded";
  fulfillment_status: "new" | "in_progress" | "completed" | "cancelled";
  note: string;
  created_at: string;
}

export interface PartnerLeadItem {
  id: number;
  studio_name: string;
  phone: string;
  email: string;
  business_type: string;
  subdomain: string;
  status: "pending" | "contacted" | "approved" | "rejected";
  note: string;
  created_at: string;
}
