import { NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { ensureDatabaseReady } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET(request, context) {
  try {
    await ensureDatabaseReady();
    const resolvedParams = await context.params;
    const fileId = Number(resolvedParams?.id);

    if (!Number.isInteger(fileId) || fileId <= 0) {
      return NextResponse.json({ error: "ID file tidak valid." }, { status: 400 });
    }

    const sql = getSql();
    const rows = await sql`
      SELECT id, name, extension, mime_type, size_bytes, file_data, created_at
      FROM files
      WHERE id = ${fileId}
      LIMIT 1
    `;

    if (rows.length === 0) {
      return NextResponse.json({ error: "File tidak ditemukan." }, { status: 404 });
    }

    const record = rows[0];
    const { searchParams } = new URL(request.url);
    const mode = searchParams.get("mode") || "download";

    const buffer = Buffer.from(record.file_data, "base64");
    const disposition = mode === "inline" ? "inline" : "attachment";
    const safeName = encodeURIComponent(record.name || "file");

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": record.mime_type || "application/octet-stream",
        "Content-Disposition": `${disposition}; filename="${safeName}"`,
        "Content-Length": String(buffer.length),
      },
    });
  } catch (error) {
    console.error("GET /api/files/[id] error:", error);
    return NextResponse.json({ error: "Gagal mengambil berkas." }, { status: 500 });
  }
}

export async function DELETE(request, context) {
  try {
    await ensureDatabaseReady();
    const resolvedParams = await context.params;
    const fileId = Number(resolvedParams?.id);

    if (!Number.isInteger(fileId) || fileId <= 0) {
      return NextResponse.json({ error: "ID file tidak valid." }, { status: 400 });
    }

    const sql = getSql();
    const deleted = await sql`
      DELETE FROM files
      WHERE id = ${fileId}
      RETURNING id
    `;

    if (deleted.length === 0) {
      return NextResponse.json({ error: "File tidak ditemukan atau sudah terhapus." }, { status: 404 });
    }

    return NextResponse.json({ message: "File berhasil dihapus.", id: deleted[0].id });
  } catch (error) {
    console.error("DELETE /api/files/[id] error:", error);
    return NextResponse.json({ error: "Gagal menghapus file." }, { status: 500 });
  }
}
