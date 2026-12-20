import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getAdminSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { verifyAdminSession } from "@/lib/adminAuth";

const UPLOADS_BUCKET = "uploads";
const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024;
const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
  "image/avif",
];

function normalizeMimeType(rawType: string): string {
  const lower = (rawType || "").toLowerCase().trim();
  return lower === "image/jpg" ? "image/jpeg" : lower;
}

function getExtension(filename: string, normalizedMime: string): string {
  const rawExt = path.extname(filename || "").toLowerCase();
  if (rawExt && /^\.[a-z0-9]{1,8}$/.test(rawExt)) {
    return rawExt;
  }
  switch (normalizedMime) {
    case "image/jpeg":
      return ".jpg";
    case "image/png":
      return ".png";
    case "image/webp":
      return ".webp";
    case "image/gif":
      return ".gif";
    case "image/svg+xml":
      return ".svg";
    case "image/avif":
      return ".avif";
    default:
      return ".png";
  }
}

function buildUniqueFileName(filename: string, normalizedMime: string): string {
  const ext = getExtension(filename, normalizedMime);
  const cleanBase = path
    .basename(filename || "image", path.extname(filename || ""))
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 35) || "image";
  return `${Date.now()}_${cleanBase}${ext}`;
}

async function ensureUploadsBucket(supabase: SupabaseClient): Promise<string | null> {
  const { data: buckets, error: listError } = await supabase.storage.listBuckets();
  if (listError) {
    console.error("Supabase listBuckets error:", listError);
    return listError.message;
  }

  const exists = Array.isArray(buckets) && buckets.some((b) => b.name === UPLOADS_BUCKET);
  if (exists) {
    return null;
  }

  const { error: createError } = await supabase.storage.createBucket(UPLOADS_BUCKET, {
    public: true,
    fileSizeLimit: MAX_FILE_SIZE_BYTES,
    allowedMimeTypes: ALLOWED_MIME_TYPES,
  });

  if (createError && !createError.message.toLowerCase().includes("already exists")) {
    console.error("Supabase createBucket error:", createError);
    return createError.message;
  }

  return null;
}

export async function POST(request: Request) {
  const isAuth = await verifyAdminSession(request);
  if (!isAuth) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const reqContentType = (request.headers.get("content-type") || "").toLowerCase();

    // JSON mode: issue a signed upload URL so the browser can upload up to 15 MB
    // directly to Supabase Storage without hitting serverless body size limits.
    if (reqContentType.includes("application/json")) {
      const body = (await request.json()) as {
        action?: string;
        filename?: string;
        contentType?: string;
        size?: number;
      };

      if (body?.action !== "sign") {
        return NextResponse.json(
          { success: false, message: "Unsupported upload action." },
          { status: 400 }
        );
      }

      const normalizedMime = normalizeMimeType(body.contentType || "");
      if (!ALLOWED_MIME_TYPES.includes(normalizedMime)) {
        return NextResponse.json(
          {
            success: false,
            message: "Please upload an image file (JPG, PNG, WebP, GIF, AVIF, or SVG).",
          },
          { status: 400 }
        );
      }

      if (typeof body.size === "number" && body.size > MAX_FILE_SIZE_BYTES) {
        return NextResponse.json(
          {
            success: false,
            message: "Image file is too large. Maximum allowed size is 15 MB.",
          },
          { status: 400 }
        );
      }

      if (!isSupabaseConfigured) {
        return NextResponse.json({
          success: true,
          mode: "server",
        });
      }

      const supabase = getAdminSupabase();
      if (!supabase) {
        return NextResponse.json({
          success: true,
          mode: "server",
        });
      }

      const bucketError = await ensureUploadsBucket(supabase);
      if (bucketError) {
        console.warn("Supabase bucket unavailable for signed upload, falling back:", bucketError);
        return NextResponse.json({
          success: true,
          mode: "server",
        });
      }

      const uniqueFileName = buildUniqueFileName(body.filename || "image", normalizedMime);
      const { data: signed, error: signError } = await supabase.storage
        .from(UPLOADS_BUCKET)
        .createSignedUploadUrl(uniqueFileName, { upsert: true });

      if (signError || !signed?.signedUrl) {
        console.error("Supabase createSignedUploadUrl error:", signError);
        return NextResponse.json({
          success: true,
          mode: "server",
        });
      }

      const { data: pub } = supabase.storage
        .from(UPLOADS_BUCKET)
        .getPublicUrl(uniqueFileName);

      if (!pub?.publicUrl) {
        return NextResponse.json({
          success: true,
          mode: "server",
        });
      }

      return NextResponse.json({
        success: true,
        mode: "signed",
        signedUrl: signed.signedUrl,
        publicUrl: pub.publicUrl,
        filename: uniqueFileName,
        contentType: normalizedMime,
      });
    }

    // Standard multipart/form-data upload path
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { success: false, message: "No file was selected for upload." },
        { status: 400 }
      );
    }

    const normalizedMime = normalizeMimeType(file.type);
    if (!ALLOWED_MIME_TYPES.includes(normalizedMime)) {
      return NextResponse.json(
        {
          success: false,
          message: "Please upload an image file (JPG, PNG, WebP, GIF, AVIF, or SVG).",
        },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        {
          success: false,
          message: "Image file is too large. Maximum allowed size is 15 MB.",
        },
        { status: 400 }
      );
    }

    const uniqueFileName = buildUniqueFileName(file.name, normalizedMime);
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    let supabaseError: string | null = null;

    // 1. Try Supabase Storage first when configured (persists across live serverless deployments)
    if (isSupabaseConfigured) {
      const supabase = getAdminSupabase();
      if (supabase) {
        try {
          supabaseError = await ensureUploadsBucket(supabase);
          if (!supabaseError) {
            const { error: uploadErr } = await supabase.storage
              .from(UPLOADS_BUCKET)
              .upload(uniqueFileName, buffer, {
                contentType: normalizedMime,
                upsert: true,
              });
            if (!uploadErr) {
              const { data: pub } = supabase.storage
                .from(UPLOADS_BUCKET)
                .getPublicUrl(uniqueFileName);
              if (pub?.publicUrl) {
                return NextResponse.json({
                  success: true,
                  url: pub.publicUrl,
                  filename: uniqueFileName,
                  message: "Image uploaded successfully",
                });
              }
            } else {
              supabaseError = uploadErr.message;
              console.error("Supabase storage upload error:", uploadErr);
            }
          }
        } catch (err) {
          supabaseError = err instanceof Error ? err.message : "Supabase storage error";
          console.error("Supabase storage upload exception:", err);
        }
      }
    }

    // 2. Try local public/uploads directory (works in local dev / writable servers)
    try {
      const uploadsDir = path.join(process.cwd(), "public", "uploads");
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }
      const targetFilePath = path.join(uploadsDir, uniqueFileName);
      fs.writeFileSync(targetFilePath, buffer);

      return NextResponse.json({
        success: true,
        url: `/uploads/${uniqueFileName}`,
        filename: uniqueFileName,
        message: "Image uploaded successfully",
      });
    } catch {
      // Read-only serverless filesystem fallback: inline data URL for images <= 2 MB
      if (buffer.length <= 2 * 1024 * 1024) {
        const dataUrl = `data:${normalizedMime};base64,${buffer.toString("base64")}`;
        return NextResponse.json({
          success: true,
          url: dataUrl,
          filename: uniqueFileName,
          message: "Image encoded successfully",
        });
      }
      const detail = supabaseError ? ` (Supabase Storage error: ${supabaseError})` : "";
      return NextResponse.json(
        {
          success: false,
          message: `Server filesystem is read-only and Supabase Storage upload failed${detail}. Create a public 'uploads' bucket in Supabase Storage or upload an image under 2 MB.`,
        },
        { status: 500 }
      );
    }
  } catch (error: unknown) {
    console.error("Admin image upload error:", error);
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Failed to upload image. Please try again.",
      },
      { status: 500 }
    );
  }
}
