"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, Loader2, Search } from "lucide-react";
import { FadeInUp } from "@/components/ScrollReveal";
import type { BlogPost } from "@/lib/blogService";

function formatDate(dateStr?: string): string {
  if (!dateStr) return "";
  try {
    return new Date(dateStr).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

function getCardPills(post: BlogPost): string[] {
  const pills: string[] = [];
  if (post.category) pills.push(post.category);
  if (Array.isArray(post.tags)) {
    for (const tag of post.tags) {
      const trimmed = String(tag || "").trim();
      if (
        trimmed &&
        !pills.some((p) => p.toLowerCase() === trimmed.toLowerCase())
      ) {
        pills.push(trimmed);
      }
      if (pills.length >= 2) break;
    }
  }
  return pills;
}

export default function BlogClient() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetch("/api/admin/blogs?published=true", { cache: "no-store" })
      .then((r) => r.json())
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          setPosts(res.data);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(posts.map((p) => p.category).filter(Boolean))
    );
    return unique.length > 0 ? ["All", ...unique] : [];
  }, [posts]);

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      const matchesCat =
        activeCategory === "All" ||
        post.category?.toLowerCase() === activeCategory.toLowerCase();
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        post.title.toLowerCase().includes(q) ||
        post.excerpt?.toLowerCase().includes(q) ||
        post.category?.toLowerCase().includes(q) ||
        post.author?.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [posts, activeCategory, searchQuery]);

  return (
    <section className="py-12 sm:py-16 lg:py-20 bg-[#F5EFE3] dark:bg-zinc-950 min-h-[480px]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {loading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-8 h-8 animate-spin text-[#BC0202]" />
          </div>
        ) : posts.length === 0 ? (
          <FadeInUp>
            <div className="max-w-2xl mx-auto text-center py-16 sm:py-20 px-6 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 shadow-sm">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-red-50 dark:bg-red-950/40 text-[#BC0202] flex items-center justify-center mb-4">
                <BookOpen className="w-7 h-7" />
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-normal text-zinc-900 dark:text-white">
                No Blog Posts Yet
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-zinc-600 dark:text-zinc-400">
                Articles, guides, and updates published from the Admin Panel will appear here.
              </p>
            </div>
          </FadeInUp>
        ) : (
          <>
            {/* Search & Dynamic Category Filters */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 sm:mb-10">
              {categories.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveCategory(cat)}
                      className={`cursor-pointer px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all ${
                        activeCategory === cat
                          ? "bg-[#BC0202] text-white shadow-md"
                          : "bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800 hover:border-[#BC0202]/40"
                      }`}
                    >
                      {cat === "All" ? "All Posts" : cat}
                    </button>
                  ))}
                </div>
              )}

              <div className="relative w-full md:w-72 shrink-0">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search articles..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-[#BC0202]"
                />
              </div>
            </div>

            {filteredPosts.length === 0 ? (
              <div className="text-center py-16 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800">
                <BookOpen className="w-10 h-10 mx-auto text-zinc-400 mb-3" />
                <p className="text-sm sm:text-base font-semibold text-zinc-600 dark:text-zinc-400">
                  No matching articles found.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 sm:gap-10">
                {filteredPosts.map((post) => {
                  const pills = getCardPills(post);
                  return (
                    <Link
                      key={post.id}
                      href={`/blog/${post.slug}`}
                      className="group flex flex-col h-full rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BC0202] focus-visible:ring-offset-4 focus-visible:ring-offset-[#F5EFE3] dark:focus-visible:ring-offset-zinc-950"
                    >
                      {/* Clean Rounded Image (no overlay badge) */}
                      <div className="relative w-full aspect-[16/10] rounded-2xl overflow-hidden bg-zinc-200 dark:bg-zinc-900">
                        {post.cover_image ? (
                          <img
                            src={post.cover_image}
                            alt={post.cover_image_alt || post.title}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-[#9B0A11] via-[#BC0202] to-zinc-900 flex items-center justify-center p-6 text-center">
                            <span className="text-xl sm:text-2xl font-bold text-white/95 line-clamp-2 leading-snug">
                              {post.title}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Content Stack */}
                      <div className="pt-5 flex flex-col flex-1">
                        <h2 className="text-[22px] sm:text-2xl font-bold tracking-tight text-zinc-900 dark:text-white group-hover:text-[#BC0202] transition-colors leading-[1.2] line-clamp-3">
                          {post.title}
                        </h2>

                        <time
                          dateTime={post.published_at || post.created_at}
                          className="mt-3 block text-sm font-medium text-zinc-500 dark:text-zinc-400"
                        >
                          {formatDate(post.published_at || post.created_at)}
                        </time>

                        <div className="mt-2.5 flex items-center gap-2 text-sm font-medium text-zinc-600 dark:text-zinc-400">
                          <img
                            src="/favicon.png"
                            alt=""
                            aria-hidden="true"
                            className="w-5 h-5 rounded-full object-cover bg-white ring-1 ring-zinc-300 dark:ring-zinc-700 shrink-0"
                          />
                          <span className="truncate">
                            By {post.author || "Gyanshala Academy"}
                          </span>
                        </div>

                        {post.excerpt && (
                          <p className="mt-3.5 text-sm sm:text-[15px] text-zinc-700 dark:text-zinc-300 leading-relaxed line-clamp-3">
                            {post.excerpt}
                          </p>
                        )}

                        {pills.length > 0 && (
                          <div className="mt-auto pt-5 flex flex-wrap items-center gap-2">
                            {pills.map((pill) => (
                              <span
                                key={pill}
                                className="inline-flex items-center px-2.5 py-1 rounded-md border border-zinc-400 dark:border-zinc-500 text-zinc-900 dark:text-zinc-100 text-xs font-medium tracking-wide group-hover:border-[#BC0202]/70 transition-colors"
                              >
                                {pill}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
