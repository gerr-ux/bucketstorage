import { NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { ensureDatabaseReady } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureDatabaseReady();
    const sql = getSql();

    const buckets = await sql`
      SELECT
        b.id,
        b.slug,
        b.label,
        b.description,
        b.created_at,
        COALESCE((SELECT COUNT(*)::int FROM folders fo WHERE fo.bucket_id = b.id), 0) AS folder_count,
        COALESCE((SELECT COUNT(*)::int FROM files fi WHERE fi.bucket_id = b.id), 0) AS file_count,
        COALESCE((SELECT SUM(fi.size_bytes)::bigint FROM files fi WHERE fi.bucket_id = b.id), 0) AS total_bytes
      FROM buckets b
      ORDER BY b.id ASC
    `;

    return NextResponse.json({ buckets });
  } catch (error) {
    console.error("GET /api/buckets error:", error);
    return NextResponse.json({ error: "Gagal memuat daftar bucket." }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    await ensureDatabaseReady();
    const body = await request.json();
    let rawName = (body.name || "").toLowerCase().trim();
    const label = (body.label || "").trim() || "Penyimpanan dokumen akademik";
    const description = (body.description || "").trim();

    if (!rawName) {
      return NextResponse.json({ error: "Nama bucket wajib diisi." }, { status: 400 });
    }

    rawName = rawName.replace(/^bucket-+/, "").replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
    if (!rawName) {
      return NextResponse.json({ error: "Nama bucket tidak valid." }, { status: 400 });
    }
    const slug = `bucket-${rawName}`;

    const sql = getSql();
    const existing = await sql`SELECT id FROM buckets WHERE slug = ${slug} LIMIT 1`;
    if (existing.length > 0) {
      return NextResponse.json({ error: `Bucket '${slug}' sudah ada.` }, { status: 409 });
    }

    const inserted = await sql`
      INSERT INTO buckets (slug, label, description)
      VALUES (${slug}, ${label}, ${description})
      RETURNING id, slug, label, description, created_at
    `;

    return NextResponse.json({ bucket: inserted[0] }, { status: 201 });
  } catch (error) {
    console.error("POST /api/buckets error:", error);
    return NextResponse.json({ error: "Gagal membuat bucket baru." }, { status: 500 });
  }
}
