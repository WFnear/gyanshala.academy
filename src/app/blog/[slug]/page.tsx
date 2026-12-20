import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowLeft, Calendar, Tag, User } from "lucide-react";
import { loadAllBlogs } from "@/lib/blogService";
import { extractFaqItems, extractTableOfContents } from "@/lib/blogMarkdown";
import BlogContentRenderer from "@/components/BlogContentRenderer";
import BlogTableOfContents from "@/components/BlogTableOfContents";

const SITE_URL = "https://gyanshala.in";

function toAbsoluteUrl(urlOrPath?: string): string | undefined {
  if (!urlOrPath) return undefined;
  if (urlOrPath.startsWith("http://") || urlOrPath.startsWith("https://")) {
    return urlOrPath;
  }
  return `${SITE_URL}${urlOrPath.startsWith("/") ? "" : "/"}${urlOrPath}`;
}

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
  const canonicalUrl = `${SITE_URL}/blog/${post.slug}`;
  const ogImageUrl = toAbsoluteUrl(post.cover_image);
  const imageAlt = post.cover_image_alt || post.title;
  const publishedIso = post.published_at || post.created_at;
  const modifiedIso = post.updated_at || publishedIso;

  return {
    title,
    description,
    keywords: post.tags && post.tags.length > 0 ? post.tags : undefined,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "Gyanshala Academy",
      locale: "en_IN",
      type: "article",
      publishedTime: publishedIso,
      modifiedTime: modifiedIso,
      section: post.category || undefined,
      authors: [post.author || "Gyanshala Academy"],
      tags: post.tags && post.tags.length > 0 ? post.tags : undefined,
      images: ogImageUrl
        ? [
            {
              url: ogImageUrl,
              width: 1200,
              height: 675,
              alt: imageAlt,
            },
          ]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ogImageUrl ? [{ url: ogImageUrl, alt: imageAlt }] : undefined,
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

  const tocItems = extractTableOfContents(post.content);
  const faqItems = extractFaqItems(post.content);
  const canonicalUrl = `${SITE_URL}/blog/${post.slug}`;
  const coverImageUrl = toAbsoluteUrl(post.cover_image);
  const imageAlt = post.cover_image_alt || post.title;
  const publishedIso = post.published_at || post.created_at;
  const modifiedIso = post.updated_at || publishedIso;
  const wordCount = (post.content || "").trim().split(/\s+/).filter(Boolean).length;

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": canonicalUrl,
    },
    headline: post.title,
    description: post.meta_description || post.excerpt,
    image: coverImageUrl ? [coverImageUrl] : undefined,
    articleSection: post.category || undefined,
    keywords: post.tags && post.tags.length > 0 ? post.tags.join(", ") : undefined,
    wordCount,
    inLanguage: "en-IN",
    datePublished: publishedIso,
    dateModified: modifiedIso,
    author: {
      "@type": "Organization",
      name: post.author || "Gyanshala Foreign Language Academy",
      url: SITE_URL,
    },
    publisher: {
      "@type": "Organization",
      name: "Gyanshala Foreign Language Academy",
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/Logo/LOGO.NEW.GYANSHALA.png`,
      },
    },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: SITE_URL,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Blog",
        item: `${SITE_URL}/blog`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: post.title,
        item: canonicalUrl,
      },
    ],
  };

  const faqJsonLd =
    faqItems.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqItems.map((item) => ({
            "@type": "Question",
            name: item.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: item.answer,
            },
          })),
        }
      : null;

  return (
    <article className="bg-[#F5EFE3] dark:bg-zinc-950 min-h-[70vh] pb-24 sm:pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(articleJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c"),
          }}
        />
      )}

      {/* Top Breadcrumb & Title Header */}
      <div className="bg-zinc-950 text-white pt-10 pb-12 sm:pt-14 sm:pb-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-zinc-400 mb-4"
          >
            <Link href="/" className="hover:text-[#ECBB0C] transition">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link href="/blog" className="hover:text-[#ECBB0C] transition">
              Blog
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-zinc-200 truncate max-w-[240px] sm:max-w-md">
              {post.category || "Article"}
            </span>
          </nav>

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
              <time dateTime={publishedIso}>{formatDate(publishedIso)}</time>
            </span>
          </div>

          <h1 className="font-serif text-[26px] sm:text-4xl lg:text-5xl font-normal text-white leading-[1.2] sm:leading-tight break-words">
            {post.title}
          </h1>

          {post.excerpt && (
            <p className="mt-3.5 sm:mt-4 text-[15px] sm:text-lg text-zinc-300 leading-relaxed max-w-3xl break-words">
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
      <div className="max-w-4xl mx-auto px-3 sm:px-6 lg:px-8 -mt-6 sm:-mt-8">
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 shadow-lg overflow-hidden">
          {post.cover_image && (
            <div className="relative w-full aspect-[16/9] bg-zinc-900 overflow-hidden">
              <img
                src={post.cover_image}
                alt={imageAlt}
                width={1200}
                height={675}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <div className="p-4 sm:p-10 lg:p-12">
            <BlogTableOfContents items={tocItems} />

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
                className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#BC0202] hover:bg-[#990202] text-white text-sm font-bold transition shadow-sm"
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
