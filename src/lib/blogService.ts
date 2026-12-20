import fs from "fs";
import path from "path";
import { isSupabaseConfigured } from "@/lib/supabase";
import { getSiteSettingJson, saveSiteSettingJson } from "@/lib/cmsService";

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  cover_image: string;
  cover_image_alt?: string;
  category: string;
  author: string;
  tags?: string[];
  meta_title?: string;
  meta_description?: string;
  is_published: boolean;
  published_at: string;
  created_at: string;
  updated_at: string;
}

const BLOGS_FILE_PATH = path.join(process.cwd(), "src", "data", "blogsData.json");
const SETTINGS_KEY = "cms_blogs";

function getLocalBlogs(): BlogPost[] {
  try {
    if (!fs.existsSync(BLOGS_FILE_PATH)) {
      return [];
    }
    const raw = fs.readFileSync(BLOGS_FILE_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error("Error reading blogsData.json:", err);
    return [];
  }
}

function saveLocalBlogs(data: BlogPost[]): boolean {
  try {
    fs.writeFileSync(BLOGS_FILE_PATH, JSON.stringify(data, null, 2), "utf8");
    return true;
  } catch (err) {
    console.warn(
      "Local blogsData.json write skipped:",
      err instanceof Error ? err.message : err
    );
    return false;
  }
}

export async function loadAllBlogs(): Promise<{ blogs: BlogPost[]; source: string }> {
  if (isSupabaseConfigured) {
    const remote = await getSiteSettingJson<BlogPost[]>(SETTINGS_KEY);
    if (Array.isArray(remote)) {
      return { blogs: sortBlogsByDate(remote), source: "supabase" };
    }
  }
  return { blogs: sortBlogsByDate(getLocalBlogs()), source: "local_database" };
}

export async function persistAllBlogs(
  blogs: BlogPost[]
): Promise<{ ok: boolean; error?: string }> {
  const sorted = sortBlogsByDate(blogs);
  const localSaved = saveLocalBlogs(sorted);

  if (isSupabaseConfigured) {
    const remote = await saveSiteSettingJson(SETTINGS_KEY, sorted);
    if (!remote.ok) {
      return {
        ok: false,
        error: remote.error || "Failed to save blog posts to database.",
      };
    }
    return { ok: true };
  }

  if (!localSaved) {
    return {
      ok: false,
      error: "Database is not configured and server filesystem is read-only.",
    };
  }

  return { ok: true };
}

export function sortBlogsByDate(blogs: BlogPost[]): BlogPost[] {
  return [...blogs].sort((a, b) => {
    const dateA = new Date(a.published_at || a.created_at || 0).getTime();
    const dateB = new Date(b.published_at || b.created_at || 0).getTime();
    return dateB - dateA;
  });
}

export function slugifyBlogTitle(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function ensureUniqueSlug(
  desired: string,
  existing: BlogPost[],
  ignoreId?: string
): string {
  const base = slugifyBlogTitle(desired) || `post-${Date.now()}`;
  const taken = new Set(
    existing
      .filter((b) => !ignoreId || String(b.id) !== String(ignoreId))
      .map((b) => b.slug.toLowerCase())
  );

  if (!taken.has(base)) return base;

  let counter = 2;
  while (taken.has(`${base}-${counter}`)) {
    counter += 1;
  }
  return `${base}-${counter}`;
}

export {
  type TocItem,
  type FaqItem,
  stripInlineMarkdown,
  slugifyHeading,
  extractTableOfContents,
  extractFaqItems,
} from "@/lib/blogMarkdown";

export function estimateReadingTimeMinutes(content: string): number {
  const words = (content || "").trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}
