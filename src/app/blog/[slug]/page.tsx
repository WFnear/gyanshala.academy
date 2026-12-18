import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowLeft, Calendar, Clock, Tag, User } from "lucide-react";
import { estimateReadingTimeMinutes, loadAllBlogs } from "@/lib/blogService";
import BlogContentRenderer from "@/components/BlogContentRenderer";

export const instant = false;

interface BlogDetailPageProps {
  params: Promise<{ slug: string }>;
}

function formatDate(dateStr?: string): string {
  if (!dateStr) return "";
  try {
    return new Date(dateStr).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

export async function generateMetadata({
  params,
}: BlogDetailPageProps): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  const { blogs } = await loadAllBlogs();
  const post = blogs.find(
    (b) => b.slug.toLowerCase() === slug.toLowerCase() && b.is_published
  );

  if (!post) {
    return {
      title: "Article Not Found | Gyanshala Academy Blog",
      description: "The requested blog article could not be found.",
    };
  }

  const title = post.meta_title || `${post.title} | Gyanshala Academy Blog`;
  const description =
    post.meta_description ||
    post.excerpt ||
    "Read this article on Gyanshala Foreign Language Academy Blog.";

  return {
    title,
    description,
    alternates: {
      canonical: `https://gyanshala.in/blog/${post.slug}`,
    },
    openGraph: {
      title,
      description,
      url: `https://gyanshala.in/blog/${post.slug}`,
      type: "article",
      images: post.cover_image ? [{ url: post.cover_image }] : undefined,
    },
  };
}

async function BlogArticleContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const { blogs } = await loadAllBlogs();
  const post = blogs.find(
    (b) => b.slug.toLowerCase() === slug.toLowerCase() && b.is_published
  );

  if (!post) {
    return (
      <section className="py-20 sm:py-28 bg-[#F5EFE3] dark:bg-zinc-950 min-h-[60vh] flex items-center justify-center px-4">
        <div className="max-w-lg w-full bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-8 sm:p-10 text-center shadow-sm">
          <h1 className="font-serif text-3xl font-normal text-zinc-900 dark:text-white">
            Article Not Found
          </h1>
          <p className="mt-3 text-sm sm:text-base text-zinc-600 dark:text-zinc-400">
            This blog post may have been moved, unpublished, or removed.
          </p>
          <Link
            href="/blog"
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#BC0202] hover:bg-[#990202] text-white text-sm font-bold transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Blog
          </Link>
        </div>
      </section>
    );
  }

  const readTime = estimateReadingTimeMinutes(post.content);

  return (
    <article className="bg-[#F5EFE3] dark:bg-zinc-950 min-h-[70vh] pb-16 sm:pb-20">
      {/* Top Breadcrumb & Title Header */}
      <div className="bg-zinc-950 text-white pt-10 pb-12 sm:pt-14 sm:pb-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-zinc-300 hover:text-[#ECBB0C] transition mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to All Articles
          </Link>

          <div className="flex flex-wrap items-center gap-3 mb-4">
            {post.category && (
              <span className="px-3 py-1 rounded-full bg-[#BC0202] text-white text-xs font-bold uppercase tracking-wider">
                {post.category}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-zinc-300">
              <Calendar className="w-4 h-4 text-[#ECBB0C]" />
              {formatDate(post.published_at || post.created_at)}
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-zinc-300">
              <Clock className="w-4 h-4 text-[#ECBB0C]" />
              {readTime} min read
            </span>
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal text-white leading-tight">
            {post.title}
          </h1>

          {post.excerpt && (
            <p className="mt-4 text-base sm:text-lg text-zinc-300 leading-relaxed max-w-3xl">
              {post.excerpt}
            </p>
          )}

          <div className="mt-6 flex items-center gap-2 text-sm text-zinc-300 font-medium">
            <User className="w-4 h-4 text-[#ECBB0C]" />
            <span>By {post.author || "Gyanshala Academy"}</span>
          </div>
        </div>
      </div>

      {/* Article Card */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 sm:-mt-8">
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 shadow-lg overflow-hidden">
          {post.cover_image && (
            <div className="relative w-full aspect-[16/9] bg-zinc-900 overflow-hidden">
              <img
                src={post.cover_image}
                alt={post.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <div className="p-6 sm:p-10 lg:p-12">
            <BlogContentRenderer content={post.content} />

            {post.tags && post.tags.length > 0 && (
              <div className="mt-10 pt-6 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center gap-2">
                <Tag className="w-4 h-4 text-zinc-400 mr-1" />
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-semibold"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-10 pt-6 border-t border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <Link
                href="/blog"
                className="inline-flex items-center gap-2 text-sm font-bold text-[#BC0202] hover:underline"
              >
                <ArrowLeft className="w-4 h-4" />
                Explore More Articles
              </Link>
              <Link
                href="/enquiry"
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#BC0202] hover:bg-[#990202] text-white text-sm font-bold transition shadow-sm"
              >
                Book a Free Demo Class
              </Link>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function BlogDetailPage({ params }: BlogDetailPageProps) {
  return (
    <main className="w-full overflow-x-hidden bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 font-sans">
      <Suspense
        fallback={
          <div className="min-h-[60vh] bg-[#F5EFE3] dark:bg-zinc-950 flex items-center justify-center py-24">
            <div className="w-8 h-8 border-4 border-[#BC0202] border-t-transparent rounded-full animate-spin" />
          </div>
        }
      >
        <BlogArticleContent params={params} />
      </Suspense>
    </main>
  );
}
