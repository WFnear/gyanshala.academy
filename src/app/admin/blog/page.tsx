"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import ImageUpload from "@/components/admin/ImageUpload";
import BlogContentRenderer from "@/components/BlogContentRenderer";
import type { BlogPost } from "@/lib/blogService";
import {
  AlertCircle,
  Bold,
  BookOpen,
  Calendar,
  Check,
  Edit2,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  Loader2,
  Plus,
  Quote,
  Search,
  Trash2,
  X,
} from "lucide-react";

const CATEGORY_SUGGESTIONS = [
  "German Language",
  "Study in Germany",
  "Ausbildung",
  "Nursing in Germany",
  "Exam Tips",
  "Academy Updates",
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function formatDate(dateStr?: string): string {
  if (!dateStr) return "—";
  try {
    return new Date(dateStr).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

interface BlogFormState {
  title: string;
  slug: string;
  category: string;
  author: string;
  cover_image: string;
  excerpt: string;
  content: string;
  tagsText: string;
  meta_title: string;
  meta_description: string;
  is_published: boolean;
}

const EMPTY_FORM: BlogFormState = {
  title: "",
  slug: "",
  category: "German Language",
  author: "Gyanshala Academy",
  cover_image: "",
  excerpt: "",
  content: "",
  tagsText: "",
  meta_title: "",
  meta_description: "",
  is_published: true,
};

export default function AdminBlogPage() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Modal / Editor state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<BlogPost | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [editorMode, setEditorMode] = useState<"write" | "preview">("write");
  const [showSeoFields, setShowSeoFields] = useState(false);
  const [formData, setFormData] = useState<BlogFormState>(EMPTY_FORM);
  const contentRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    let active = true;
    async function fetchInitialPosts() {
      try {
        const res = await fetch("/api/admin/blogs", { cache: "no-store" });
        const json = await res.json();
        if (active && json.success && Array.isArray(json.data)) {
          setPosts(json.data);
        }
      } catch (err) {
        console.error("Failed to load blog posts:", err);
        if (active) setError("Failed to load blog posts.");
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchInitialPosts();
    return () => {
      active = false;
    };
  }, []);

  function showToast(msg: string) {
    setError(null);
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  function openCreateModal() {
    setEditingPost(null);
    setSlugTouched(false);
    setEditorMode("write");
    setShowSeoFields(false);
    setFormData(EMPTY_FORM);
    setError(null);
    setIsModalOpen(true);
  }

  function openEditModal(post: BlogPost) {
    setEditingPost(post);
    setSlugTouched(true);
    setEditorMode("write");
    setShowSeoFields(Boolean(post.meta_title || post.meta_description));
    setFormData({
      title: post.title,
      slug: post.slug,
      category: post.category || "German Language",
      author: post.author || "Gyanshala Academy",
      cover_image: post.cover_image || "",
      excerpt: post.excerpt || "",
      content: post.content || "",
      tagsText: Array.isArray(post.tags) ? post.tags.join(", ") : "",
      meta_title: post.meta_title || "",
      meta_description: post.meta_description || "",
      is_published: post.is_published !== false,
    });
    setError(null);
    setIsModalOpen(true);
  }

  function insertFormatting(before: string, after = "", placeholder = "text") {
    const textarea = contentRef.current;
    if (!textarea) {
      setFormData((prev) => ({
        ...prev,
        content: `${prev.content}${prev.content ? "\n" : ""}${before}${placeholder}${after}`,
      }));
      return;
    }

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = formData.content.slice(start, end) || placeholder;
    const updated =
      formData.content.slice(0, start) +
      before +
      selected +
      after +
      formData.content.slice(end);

    setFormData((prev) => ({ ...prev, content: updated }));
    setTimeout(() => {
      textarea.focus();
      const cursorStart = start + before.length;
      const cursorEnd = cursorStart + selected.length;
      textarea.setSelectionRange(cursorStart, cursorEnd);
    }, 0);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!formData.title.trim() || !formData.content.trim()) {
      setError("Please enter both a blog title and article content.");
      return;
    }

    setSaving(true);
    setError(null);

    const tags = formData.tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const payload = {
      ...(editingPost ? { id: editingPost.id } : {}),
      title: formData.title.trim(),
      slug: formData.slug.trim() || slugify(formData.title),
      category: formData.category.trim() || "General",
      author: formData.author.trim() || "Gyanshala Academy",
      cover_image: formData.cover_image.trim(),
      excerpt: formData.excerpt.trim(),
      content: formData.content.trim(),
      tags,
      meta_title: formData.meta_title.trim(),
      meta_description: formData.meta_description.trim(),
      is_published: formData.is_published,
    };

    try {
      const res = await fetch("/api/admin/blogs", {
        method: editingPost ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (res.ok && json.success && json.data) {
        if (editingPost) {
          setPosts((prev) =>
            prev.map((p) => (p.id === editingPost.id ? json.data : p))
          );
          showToast("Blog post updated successfully!");
        } else {
          setPosts((prev) => [json.data, ...prev]);
          showToast(
            json.data.is_published
              ? "Blog post published to website!"
              : "Blog draft saved!"
          );
        }
        setIsModalOpen(false);
      } else {
        setError(json.message || "Failed to save blog post.");
      }
    } catch {
      setError("Network error while saving blog post.");
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublish(post: BlogPost) {
    setError(null);
    try {
      const res = await fetch("/api/admin/blogs", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: post.id,
          is_published: !post.is_published,
        }),
      });
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        setPosts((prev) => prev.map((p) => (p.id === post.id ? json.data : p)));
        showToast(
          json.data.is_published
            ? "Blog post is now live!"
            : "Blog post moved to drafts."
        );
      } else {
        setError(json.message || "Failed to update publish status.");
      }
    } catch {
      setError("Error updating publish status.");
    }
  }

  async function handleDelete(post: BlogPost) {
    if (!confirm(`Delete "${post.title}" permanently?`)) return;
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/blogs?id=${encodeURIComponent(post.id)}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (res.ok && json.success) {
        setPosts((prev) => prev.filter((p) => p.id !== post.id));
        showToast("Blog post deleted.");
      } else {
        setError(json.message || "Failed to delete blog post.");
      }
    } catch {
      setError("Error deleting blog post.");
    }
  }

  const publishedCount = posts.filter((p) => p.is_published).length;
  const draftCount = posts.length - publishedCount;

  const filteredPosts = posts.filter((p) => {
    const matchesStatus =
      statusFilter === "all"
        ? true
        : statusFilter === "published"
        ? p.is_published
        : !p.is_published;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.slug.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-[#BC0202]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="border-l-4 border-[#BC0202] pl-3.5">
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Blog Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium">
            Write articles, upload cover photos, and publish directly to your website blog
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <Link
            href="/blog"
            target="_blank"
            className="flex items-center gap-1.5 px-3.5 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs sm:text-sm font-bold rounded-xl transition"
          >
            <span>View Live Blog</span>
            <ExternalLink size={14} />
          </Link>
          <button
            type="button"
            onClick={openCreateModal}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#BC0202] hover:bg-[#990202] text-white text-xs sm:text-sm font-bold rounded-xl shadow-md transition cursor-pointer"
          >
            <Plus size={16} />
            <span>Write New Post</span>
          </button>
        </div>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Total Posts
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">{posts.length}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-600">
            Published
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">{publishedCount}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
          <div className="text-xs font-bold uppercase tracking-wider text-amber-600">
            Drafts
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">{draftCount}</div>
        </div>
      </div>

      {toast && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2">
          <Check size={16} className="text-emerald-600 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {error && !isModalOpen && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2">
          <AlertCircle size={16} className="text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {(["all", "published", "draft"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer capitalize ${
                statusFilter === tab
                  ? "bg-[#BC0202] text-white shadow-xs"
                  : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
              }`}
            >
              {tab === "all"
                ? `All (${posts.length})`
                : tab === "published"
                ? `Published (${publishedCount})`
                : `Drafts (${draftCount})`}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            size={15}
            className="text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, slug, category..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-[#BC0202]"
          />
        </div>
      </div>

      {/* Blog Posts List or Empty State */}
      {posts.length === 0 ? (
        <div className="bg-white rounded-2xl border-2 border-dashed border-slate-200 p-10 sm:p-14 text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-red-50 text-[#BC0202] flex items-center justify-center mb-4">
            <BookOpen size={28} />
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">
            No Blog Posts Yet
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto mt-1.5">
            Your public <code className="font-mono text-[#BC0202]">/blog</code> page is currently empty. Write and publish your first article whenever you are ready.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 bg-[#BC0202] hover:bg-[#990202] text-white text-xs sm:text-sm font-bold rounded-xl shadow-md transition cursor-pointer"
          >
            <Plus size={16} />
            <span>Write First Blog Post</span>
          </button>
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500 font-medium">
          No blog posts match your current search or filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredPosts.map((post) => (
            <div
              key={post.id}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col justify-between group"
            >
              <div>
                <div className="relative aspect-[16/10] bg-slate-900 overflow-hidden">
                  {post.cover_image ? (
                    <img
                      src={post.cover_image}
                      alt={post.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#9B0A11] to-slate-900 flex items-center justify-center p-4 text-center">
                      <FileText className="w-10 h-10 text-white/40" />
                    </div>
                  )}
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                    <span className="px-2.5 py-1 bg-black/65 backdrop-blur-xs text-white text-[10px] font-bold rounded-md">
                      {post.category}
                    </span>
                  </div>
                  <div className="absolute top-2.5 right-2.5">
                    <span
                      className={`px-2.5 py-1 text-[10px] font-bold rounded-md ${
                        post.is_published
                          ? "bg-emerald-500 text-white"
                          : "bg-amber-400 text-slate-900"
                      }`}
                    >
                      {post.is_published ? "Published" : "Draft"}
                    </span>
                  </div>
                </div>

                <div className="p-4 sm:p-5 space-y-2">
                  <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-400">
                    <Calendar size={12} />
                    <span>{formatDate(post.published_at || post.created_at)}</span>
                    <span>&bull;</span>
                    <span className="truncate font-mono">/blog/{post.slug}</span>
                  </div>

                  <h3 className="font-bold text-base text-slate-900 line-clamp-2 leading-snug">
                    {post.title}
                  </h3>

                  {post.excerpt && (
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                      {post.excerpt}
                    </p>
                  )}
                </div>
              </div>

              <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleTogglePublish(post)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    post.is_published
                      ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      : "bg-amber-50 text-amber-700 hover:bg-amber-100"
                  }`}
                  title={post.is_published ? "Move to Drafts" : "Publish Post"}
                >
                  {post.is_published ? <Eye size={13} /> : <EyeOff size={13} />}
                  <span>{post.is_published ? "Live" : "Draft"}</span>
                </button>

                <div className="flex items-center gap-1.5">
                  {post.is_published && (
                    <Link
                      href={`/blog/${post.slug}`}
                      target="_blank"
                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition"
                      title="Open live article"
                    >
                      <ExternalLink size={15} />
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => openEditModal(post)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-slate-700 text-xs font-bold transition cursor-pointer"
                  >
                    <Edit2 size={13} />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(post)}
                    className="p-1.5 rounded-lg text-red-500 hover:text-red-700 hover:bg-red-50 transition cursor-pointer"
                    title="Delete post"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* =====================================================================
          WRITE / EDIT BLOG POST MODAL
          ===================================================================== */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col">
            {/* Modal Header */}
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-lg sm:text-xl font-black text-slate-900">
                  {editingPost ? "Edit Blog Post" : "Write New Blog Post"}
                </h2>
                <p className="text-xs text-slate-500">
                  Fill in the details below and publish whenever ready.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                aria-label="Close editor"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Form Body */}
            <form
              onSubmit={handleSave}
              className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5"
            >
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2">
                  <AlertCircle size={16} className="text-red-600 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Title & Slug */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Article Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => {
                      const nextTitle = e.target.value;
                      setFormData((prev) => ({
                        ...prev,
                        title: nextTitle,
                        slug: slugTouched ? prev.slug : slugify(nextTitle),
                      }));
                    }}
                    placeholder="e.g. Complete Guide to Goethe B1 Exam Preparation"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-900 focus:outline-none focus:border-[#BC0202]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    URL Slug
                  </label>
                  <div className="flex items-center rounded-xl border border-slate-300 overflow-hidden focus-within:border-[#BC0202]">
                    <span className="px-3 py-2.5 bg-slate-50 border-r border-slate-200 text-xs font-mono text-slate-500 shrink-0">
                      /blog/
                    </span>
                    <input
                      type="text"
                      value={formData.slug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setFormData((prev) => ({
                          ...prev,
                          slug: slugify(e.target.value),
                        }));
                      }}
                      placeholder="auto-generated-from-title"
                      className="w-full px-3 py-2.5 text-xs sm:text-sm font-mono text-slate-800 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Category
                    </label>
                    <input
                      type="text"
                      list="blog-category-suggestions"
                      value={formData.category}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, category: e.target.value }))
                      }
                      placeholder="German Language"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-medium text-slate-900 focus:outline-none focus:border-[#BC0202]"
                    />
                    <datalist id="blog-category-suggestions">
                      {CATEGORY_SUGGESTIONS.map((cat) => (
                        <option key={cat} value={cat} />
                      ))}
                    </datalist>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Author
                    </label>
                    <input
                      type="text"
                      value={formData.author}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, author: e.target.value }))
                      }
                      placeholder="Gyanshala Academy"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-medium text-slate-900 focus:outline-none focus:border-[#BC0202]"
                    />
                  </div>
                </div>
              </div>

              {/* Cover Image */}
              <ImageUpload
                label="Cover Image (Optional)"
                value={formData.cover_image}
                onChange={(url) =>
                  setFormData((prev) => ({ ...prev, cover_image: url }))
                }
                aspectRatio="video"
              />

              {/* Short Excerpt */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Short Summary / Excerpt (Optional)
                </label>
                <textarea
                  rows={2}
                  value={formData.excerpt}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, excerpt: e.target.value }))
                  }
                  placeholder="Brief 1-2 line summary shown on the blog listing card (auto-generated if left blank)."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#BC0202]"
                />
              </div>

              {/* Article Content Editor with Formatting Toolbar & Live Preview */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                    Article Content *
                  </label>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                    <button
                      type="button"
                      onClick={() => setEditorMode("write")}
                      className={`px-3 py-1 rounded-md text-xs font-bold transition cursor-pointer ${
                        editorMode === "write"
                          ? "bg-white text-slate-900 shadow-2xs"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      Write
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditorMode("preview")}
                      className={`px-3 py-1 rounded-md text-xs font-bold transition cursor-pointer ${
                        editorMode === "preview"
                          ? "bg-white text-slate-900 shadow-2xs"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      Preview
                    </button>
                  </div>
                </div>

                {editorMode === "write" ? (
                  <div className="border border-slate-300 rounded-xl overflow-hidden focus-within:border-[#BC0202]">
                    <div className="flex flex-wrap items-center gap-1 px-2.5 py-2 bg-slate-50 border-b border-slate-200">
                      <button
                        type="button"
                        onClick={() => insertFormatting("## ", "", "Section Heading")}
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 transition cursor-pointer"
                        title="Heading 2"
                      >
                        <Heading2 size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertFormatting("### ", "", "Subheading")}
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 transition cursor-pointer"
                        title="Heading 3"
                      >
                        <Heading3 size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertFormatting("**", "**", "bold text")}
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 transition cursor-pointer"
                        title="Bold"
                      >
                        <Bold size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertFormatting("*", "*", "italic text")}
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 transition cursor-pointer"
                        title="Italic"
                      >
                        <Italic size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertFormatting("- ", "", "List item")}
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 transition cursor-pointer"
                        title="Bullet List"
                      >
                        <List size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertFormatting("> ", "", "Highlighted quote")}
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 transition cursor-pointer"
                        title="Quote"
                      >
                        <Quote size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          insertFormatting("[", "](https://gyanshala.in)", "link text")
                        }
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 transition cursor-pointer"
                        title="Insert Link"
                      >
                        <Link2 size={15} />
                      </button>
                      <span className="ml-auto text-[11px] text-slate-400 hidden sm:inline">
                        Supports headings (##), lists (-), **bold**, *italic*
                      </span>
                    </div>
                    <textarea
                      ref={contentRef}
                      required
                      rows={11}
                      value={formData.content}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, content: e.target.value }))
                      }
                      placeholder="Write your full blog article here..."
                      className="w-full px-4 py-3 text-sm text-slate-900 leading-relaxed focus:outline-none resize-y"
                    />
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded-xl p-5 bg-[#FCF9EA]/60 min-h-[260px]">
                    {formData.content.trim() ? (
                      <BlogContentRenderer content={formData.content} />
                    ) : (
                      <p className="text-sm text-slate-400 italic">
                        Nothing to preview yet. Switch to Write and type your article.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Tags & Publish Status */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Tags (Comma separated, Optional)
                  </label>
                  <input
                    type="text"
                    value={formData.tagsText}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, tagsText: e.target.value }))
                    }
                    placeholder="e.g. German A1, Goethe Exam, Jaipur"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#BC0202]"
                  />
                </div>

                <label className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                  <div>
                    <div className="text-xs font-bold text-slate-800">
                      Publish on Website
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Turn off to save as a hidden draft
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={formData.is_published}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        is_published: e.target.checked,
                      }))
                    }
                    className="w-5 h-5 accent-[#BC0202] cursor-pointer"
                  />
                </label>
              </div>

              {/* Collapsible SEO Fields */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowSeoFields(!showSeoFields)}
                  className="w-full px-4 py-2.5 bg-slate-50 hover:bg-slate-100 text-left text-xs font-bold text-slate-700 flex items-center justify-between transition cursor-pointer"
                >
                  <span>Optional SEO Settings (Meta Title &amp; Description)</span>
                  <span>{showSeoFields ? "Hide" : "Show"}</span>
                </button>
                {showSeoFields && (
                  <div className="p-4 space-y-3 bg-white">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        SEO Meta Title
                      </label>
                      <input
                        type="text"
                        value={formData.meta_title}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            meta_title: e.target.value,
                          }))
                        }
                        placeholder="Defaults to Article Title | Gyanshala Academy Blog"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:border-[#BC0202]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        SEO Meta Description
                      </label>
                      <textarea
                        rows={2}
                        value={formData.meta_description}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            meta_description: e.target.value,
                          }))
                        }
                        placeholder="Defaults to the article excerpt"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:border-[#BC0202]"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Sticky Footer Actions */}
              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs sm:text-sm font-bold hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#BC0202] hover:bg-[#990202] disabled:opacity-60 text-white text-xs sm:text-sm font-bold shadow-md transition cursor-pointer"
                >
                  {saving && <Loader2 size={15} className="animate-spin" />}
                  <span>
                    {editingPost
                      ? "Save Changes"
                      : formData.is_published
                      ? "Publish Post"
                      : "Save Draft"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
