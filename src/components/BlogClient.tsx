"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Calendar, Clock, Loader2, Search, User } from "lucide-react";
import { FadeInUp } from "@/components/ScrollReveal";
import type { BlogPost } from "@/lib/blogService";

function formatDate(dateStr?: string): string {
  if (!dateStr) return "";
  try {
    return new Date(dateStr).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

function getReadingTime(content: string): number {
  const words = (content || "").trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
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
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
                {filteredPosts.map((post) => (
                  <Link
                    key={post.id}
                    href={`/blog/${post.slug}`}
                    className="group flex flex-col bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 shadow-sm hover:shadow-xl overflow-hidden transition-all duration-300 hover:-translate-y-1"
                  >
                    <div className="relative aspect-[16/10] bg-zinc-900 overflow-hidden">
                      {post.cover_image ? (
                        <img
                          src={post.cover_image}
                          alt={post.title}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#9B0A11] via-[#BC0202] to-zinc-900 flex items-center justify-center p-6 text-center">
                          <span className="font-serif text-xl sm:text-2xl text-white/95 line-clamp-2">
                            {post.title}
                          </span>
                        </div>
                      )}
                      {post.category && (
                        <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-black/70 backdrop-blur-xs text-white text-[11px] font-bold uppercase tracking-wider">
                          {post.category}
                        </span>
                      )}
                    </div>

                    <div className="p-5 sm:p-6 flex flex-col flex-1 justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400 font-medium mb-2.5">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-[#BC0202]" />
                            {formatDate(post.published_at || post.created_at)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-[#BC0202]" />
                            {getReadingTime(post.content)} min read
                          </span>
                        </div>

                        <h2 className="font-serif text-xl sm:text-[22px] font-normal text-zinc-900 dark:text-white group-hover:text-[#BC0202] transition-colors leading-snug line-clamp-2">
                          {post.title}
                        </h2>

                        {post.excerpt && (
                          <p className="mt-2.5 text-sm text-zinc-600 dark:text-zinc-400 line-clamp-3 leading-relaxed">
                            {post.excerpt}
                          </p>
                        )}
                      </div>

                      <div className="mt-5 pt-4 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs sm:text-sm">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-700 dark:text-zinc-300">
                          <User className="w-3.5 h-3.5 text-zinc-400" />
                          {post.author || "Gyanshala Academy"}
                        </span>
                        <span className="inline-flex items-center gap-1 font-bold text-[#BC0202] group-hover:translate-x-1 transition-transform">
                          Read More
                          <ArrowRight className="w-4 h-4" />
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
