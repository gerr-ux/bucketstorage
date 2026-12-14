import { NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { ensureDatabaseReady } from "@/lib/seed";

const ALLOWED_EXTENSIONS = ["pdf", "docx", "xlsx", "jpg", "jpeg"];
const MAX_SIZE_BYTES = 8 * 1024 * 1024;

export async function POST(request) {
  try {
    await ensureDatabaseReady();
    const formData = await request.formData();
    const file = formData.get("file");
    const bucketId = Number(formData.get("bucketId"));
    const folderIdRaw = formData.get("folderId");
    const folderId = folderIdRaw && folderIdRaw !== "null" && folderIdRaw !== "" ? Number(folderIdRaw) : null;

    if (!file || typeof file === "string") {
      return NextResponse.json({ error: "Berkas tidak ditemukan." }, { status: 400 });
    }

    if (!bucketId) {
      return NextResponse.json({ error: "Bucket tujuan wajib dipilih." }, { status: 400 });
    }

    const fileName = file.name || "dokumen";
    const ext = fileName.split(".").pop()?.toLowerCase() || "";

    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      return NextResponse.json(
        { error: "Format file tidak didukung. Gunakan PDF, DOCX, XLSX, atau JPG." },
        { status: 400 }
      );
    }

    if (file.size > MAX_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Ukuran file melebihi batas maksimal 8 MB." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const base64Data = Buffer.from(arrayBuffer).toString("base64");
    const normalizedExt = ext === "jpeg" ? "jpg" : ext;
    const mimeType = file.type || "application/octet-stream";

    const sql = getSql();
    const inserted = await sql`
      INSERT INTO files (bucket_id, folder_id, name, extension, mime_type, size_bytes, file_data)
      VALUES (${bucketId}, ${folderId}, ${fileName}, ${normalizedExt}, ${mimeType}, ${file.size}, ${base64Data})
      RETURNING id, bucket_id, folder_id, name, extension, mime_type, size_bytes, created_at
    `;

    return NextResponse.json({ file: inserted[0] }, { status: 201 });
  } catch (error) {
    console.error("POST /api/files error:", error);
    return NextResponse.json({ error: "Gagal mengunggah file ke bucket." }, { status: 500 });
  }
}
