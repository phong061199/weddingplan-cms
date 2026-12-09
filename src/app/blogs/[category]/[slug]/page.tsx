import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBlogBySlug, incrementBlogViews, listBlogs } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ category: string; slug: string }>;
}) {
  const { category, slug } = await params;
  const blog = getBlogBySlug(slug);
  if (!blog || blog.status !== "published") notFound();
  incrementBlogViews(slug);

  const related = listBlogs({ category }).filter((b) => b.slug !== slug).slice(0, 3);

  return (
    <div className="container mx-auto max-w-4xl px-4 py-10 space-y-10">
      <nav className="text-xs text-[var(--pastel-muted)] flex flex-wrap items-center gap-2">
        <Link href="/" className="hover:text-[var(--pastel-pink-deep)]">Trang chủ</Link>
        <span>›</span>
        <Link href={`/blogs/${blog.category}`} className="hover:text-[var(--pastel-pink-deep)]">
          {blog.category === "huong-dan" ? "Hướng dẫn" : "Bài viết"}
        </Link>
        <span>›</span>
        <span className="text-[var(--pastel-ink)] font-medium line-clamp-1">{blog.title}</span>
      </nav>

      <article className="rounded-3xl bg-white border border-[var(--pastel-border)] p-6 sm:p-10 shadow-xs">
        <div
          className="ck-content"
          dangerouslySetInnerHTML={{
            __html: blog.content_html
              .replace(/href="https:\/\/miwedi\.vn\//g, 'href="/')
              .replace(/href="https:\/\/miwedi\.vn"/g, 'href="/"')
              .replace(/target="_blank"\s+rel="noopener noreferrer"\s+href="\//g, 'href="/'),
          }}
        />
      </article>

      {/* CTA Banner */}
      <div className="rounded-3xl bg-pastel-duo border border-[var(--pastel-border)] p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h3 className="font-heading text-lg font-bold text-[var(--pastel-ink)]">
            Thử tạo thiệp cưới online miễn phí ngay
          </h3>
          <p className="text-xs sm:text-sm text-[var(--pastel-muted)] mt-1">
            Hơn 87+ mẫu thiệp cưới đẹp, nhạc nền, RSVP và mã QR mừng cưới sẵn sàng trong 2 phút.
          </p>
        </div>
        <Link
          href="/mau-thiep"
          className="shrink-0 rounded-full bg-pastel-duo-strong px-6 py-3 text-sm font-bold text-white"
        >
          Chọn mẫu ngay →
        </Link>
      </div>

      {related.length > 0 && (
        <section className="space-y-4">
          <h3 className="font-heading text-xl font-bold text-[var(--pastel-ink)]">Bài viết liên quan</h3>
          <div className="grid sm:grid-cols-3 gap-4">
            {related.map((r) => (
              <Link
                key={r.slug}
                href={`/blogs/${r.category}/${r.slug}`}
                className="rounded-2xl bg-white border border-[var(--pastel-border)] overflow-hidden hover:shadow-md transition-shadow"
              >
                <img src={r.cover_image} alt={r.title} className="aspect-video w-full object-cover" />
                <div className="p-4">
                  <p className="font-bold text-sm text-[var(--pastel-ink)] line-clamp-2">{r.title}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
