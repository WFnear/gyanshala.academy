import { NextResponse, connection } from "next/server";
import { verifyAdminSession } from "@/lib/adminAuth";
import {
  BlogPost,
  ensureUniqueSlug,
  loadAllBlogs,
  persistAllBlogs,
} from "@/lib/blogService";

export async function GET(request: Request) {
  await connection();
  const { searchParams } = new URL(request.url);
  const publishedOnly = searchParams.get("published") === "true";
  const slug = searchParams.get("slug")?.trim().toLowerCase();
  const category = searchParams.get("category")?.trim().toLowerCase();

  const { blogs, source } = await loadAllBlogs();

  let filtered = publishedOnly ? blogs.filter((b) => b.is_published) : blogs;

  if (slug) {
    const match = filtered.find((b) => b.slug.toLowerCase() === slug);
    if (!match) {
      return NextResponse.json(
        { success: false, message: "Blog post not found" },
        { status: 404, headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    }
    return NextResponse.json(
      { success: true, data: match, source },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }

  if (category && category !== "all") {
    filtered = filtered.filter((b) => b.category.toLowerCase() === category);
  }

  return NextResponse.json(
    { success: true, data: filtered, count: filtered.length, source },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function POST(request: Request) {
  const isAuth = await verifyAdminSession(request);
  if (!isAuth) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const title = String(body?.title || "").trim();
    const content = String(body?.content || "").trim();

    if (!title || !content) {
      return NextResponse.json(
        { success: false, message: "Blog title and content are required." },
        { status: 400 }
      );
    }

    const { blogs } = await loadAllBlogs();
    const now = new Date().toISOString();
    const slug = ensureUniqueSlug(String(body?.slug || title), blogs);

    const rawExcerpt = String(body?.excerpt || "").trim();
    const autoExcerpt =
      rawExcerpt ||
      content
        .replace(/[#>*_`\-]+/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 180);

    const newPost: BlogPost = {
      id: `blog-${Date.now()}`,
      title,
      slug,
      excerpt: autoExcerpt,
      content,
      cover_image: String(body?.cover_image || "").trim(),
      cover_image_alt: String(body?.cover_image_alt || "").trim() || undefined,
      category: String(body?.category || "General").trim() || "General",
      author: String(body?.author || "Gyanshala Academy").trim() || "Gyanshala Academy",
      tags: Array.isArray(body?.tags)
        ? body.tags.map((t: unknown) => String(t).trim()).filter(Boolean)
        : [],
      meta_title: String(body?.meta_title || "").trim() || `${title} | Gyanshala Academy Blog`,
      meta_description: String(body?.meta_description || "").trim() || autoExcerpt,
      is_published: body?.is_published !== false,
      published_at: String(body?.published_at || now),
      created_at: now,
      updated_at: now,
    };

    const next = [newPost, ...blogs];
    const saved = await persistAllBlogs(next);
    if (!saved.ok) {
      return NextResponse.json({ success: false, message: saved.error }, { status: 500 });
    }

    return NextResponse.json({ success: true, data: newPost });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Error creating blog post",
      },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const isAuth = await verifyAdminSession(request);
  if (!isAuth) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const id = body?.id;

    if (!id) {
      return NextResponse.json(
        { success: false, message: "Blog post ID is required." },
        { status: 400 }
      );
    }

    const { blogs } = await loadAllBlogs();
    const idx = blogs.findIndex((b) => String(b.id) === String(id));
    if (idx === -1) {
      return NextResponse.json(
        { success: false, message: "Blog post not found." },
        { status: 404 }
      );
    }

    const existing = blogs[idx];
    const nextTitle =
      body.title !== undefined ? String(body.title).trim() : existing.title;
    const nextContent =
      body.content !== undefined ? String(body.content).trim() : existing.content;

    if (!nextTitle || !nextContent) {
      return NextResponse.json(
        { success: false, message: "Blog title and content cannot be empty." },
        { status: 400 }
      );
    }

    const nextSlug =
      body.slug !== undefined && String(body.slug).trim() !== ""
        ? ensureUniqueSlug(String(body.slug), blogs, existing.id)
        : existing.slug;

    const updatedPost: BlogPost = {
      ...existing,
      title: nextTitle,
      slug: nextSlug,
      excerpt:
        body.excerpt !== undefined
          ? String(body.excerpt).trim()
          : existing.excerpt,
      content: nextContent,
      cover_image:
        body.cover_image !== undefined
          ? String(body.cover_image).trim()
          : existing.cover_image,
      cover_image_alt:
        body.cover_image_alt !== undefined
          ? String(body.cover_image_alt).trim() || undefined
          : existing.cover_image_alt,
      category:
        body.category !== undefined
          ? String(body.category).trim() || "General"
          : existing.category,
      author:
        body.author !== undefined
          ? String(body.author).trim() || "Gyanshala Academy"
          : existing.author,
      tags: Array.isArray(body.tags)
        ? body.tags.map((t: unknown) => String(t).trim()).filter(Boolean)
        : existing.tags,
      meta_title:
        body.meta_title !== undefined
          ? String(body.meta_title).trim()
          : existing.meta_title,
      meta_description:
        body.meta_description !== undefined
          ? String(body.meta_description).trim()
          : existing.meta_description,
      is_published:
        body.is_published !== undefined
          ? Boolean(body.is_published)
          : existing.is_published,
      published_at:
        body.published_at !== undefined
          ? String(body.published_at)
          : existing.published_at,
      updated_at: new Date().toISOString(),
    };

    const next = [...blogs];
    next[idx] = updatedPost;

    const saved = await persistAllBlogs(next);
    if (!saved.ok) {
      return NextResponse.json({ success: false, message: saved.error }, { status: 500 });
    }

    return NextResponse.json({ success: true, data: updatedPost });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Error updating blog post",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const isAuth = await verifyAdminSession(request);
  if (!isAuth) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        { success: false, message: "Blog post ID is required." },
        { status: 400 }
      );
    }

    const { blogs } = await loadAllBlogs();
    const next = blogs.filter((b) => String(b.id) !== String(id));

    const saved = await persistAllBlogs(next);
    if (!saved.ok) {
      return NextResponse.json({ success: false, message: saved.error }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: "Blog post deleted" });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Error deleting blog post",
      },
      { status: 500 }
    );
  }
}
