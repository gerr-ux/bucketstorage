import { getSql } from "./db";

let initialized = false;

function makeSamplePdfBase64(title, subtitle, bodyLines) {
  const escapePdf = (str) =>
    String(str).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");

  const contentLines = [
    "BT",
    "/F1 16 Tf",
    "50 760 Td",
    `(${escapePdf(title)}) Tj`,
    "/F1 11 Tf",
    "0 -24 Td",
    `(${escapePdf(subtitle)}) Tj`,
    "0 -28 Td",
    ...bodyLines.flatMap((line) => [`(${escapePdf(line)}) Tj`, "0 -18 Td"]),
    "ET"
  ];

  const stream = contentLines.join("\n");
  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj",
    `4 0 obj << /Length ${Buffer.byteLength(stream, "utf8")} >> stream\n${stream}\nendstream endobj`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj"
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj + "\n";
  }
  const xrefPos = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;
  return Buffer.from(pdf, "utf8").toString("base64");
}

function makeSampleJpgBase64() {
  const tinyJpegHex =
    "ffd8ffe000104a46494600010101006000600000ffdb004300080606070605080707070909080a0c140d0c0b0b0c1912130f141d1a1f1e1d1a1c1c20242e2720222c231c1c2837292c30313434341f27393d38323c2e333432ffc0000b080001000101011100ffc4001f0000010501010101010100000000000000000102030405060708090a0bffda0008010100003f00bf00ffd9";
  return Buffer.from(tinyJpegHex, "hex").toString("base64");
}

function makeSampleTextBase64(text) {
  return Buffer.from(text, "utf8").toString("base64");
}

export async function ensureDatabaseReady() {
  if (initialized) return;
  const sql = getSql();

  await sql`
    CREATE TABLE IF NOT EXISTS buckets (
      id SERIAL PRIMARY KEY,
      slug VARCHAR(100) UNIQUE NOT NULL,
      label VARCHAR(180) NOT NULL,
      description TEXT DEFAULT '',
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS folders (
      id SERIAL PRIMARY KEY,
      bucket_id INTEGER NOT NULL REFERENCES buckets(id) ON DELETE CASCADE,
      parent_id INTEGER REFERENCES folders(id) ON DELETE CASCADE,
      name VARCHAR(180) NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS files (
      id SERIAL PRIMARY KEY,
      bucket_id INTEGER NOT NULL REFERENCES buckets(id) ON DELETE CASCADE,
      folder_id INTEGER REFERENCES folders(id) ON DELETE CASCADE,
      name VARCHAR(255) NOT NULL,
      extension VARCHAR(20) NOT NULL,
      mime_type VARCHAR(120) NOT NULL,
      size_bytes BIGINT NOT NULL DEFAULT 0,
      file_data TEXT NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    )
  `;

  const existingBuckets = await sql`SELECT id FROM buckets LIMIT 1`;
  if (existingBuckets.length === 0) {
    const initialBuckets = [
      {
        slug: "bucket-akademik",
        label: "Penyimpanan data mahasiswa",
        description: "Bucket pengelolaan data mahasiswa, nilai, KRS, dan transkrip akademik.",
        folders: ["Data_Mahasiswa", "Data_Nilai", "Kartu_Rencana_Studi", "Transkrip_Nilai"],
        samples: [
          {
            folder: "Data_Mahasiswa",
            name: "Data_Mahasiswa_SI_2026.pdf",
            ext: "pdf",
            mime: "application/pdf",
            data: makeSamplePdfBase64(
              "BUCKET STORAGE - DATA MAHASISWA",
              "Bucket: bucket-akademik / Data_Mahasiswa",
              [
                "Program Studi: Sistem Informasi S-1",
                "Tahun Akademik: 2026/2027 Semester Gasal",
                "Akses Publik Cloud Storage Aktif"
              ]
            )
          },
          {
            folder: "Data_Nilai",
            name: "Rekap_Nilai_Cloud_Computing.xlsx",
            ext: "xlsx",
            mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            data: makeSampleTextBase64("NIM,Nama,Mata_Kuliah,Nilai_Akhir\n241011700001,Mahasiswa Contoh,Cloud Computing,90\n")
          },
          {
            folder: "Kartu_Rencana_Studi",
            name: "KRS_Mahasiswa_Gasal_2026.docx",
            ext: "docx",
            mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            data: makeSampleTextBase64("KARTU RENCANA STUDI - SISTEM INFORMASI 2026/2027")
          }
        ]
      },
      {
        slug: "bucket-dosen",
        label: "Penyimpanan data dosen",
        description: "Bucket penyimpanan data dosen, RPS, dan materi pengajaran.",
        folders: ["Data_Dosen", "RPS", "Materi_Pengajaran"],
        samples: [
          {
            folder: "Data_Dosen",
            name: "Daftar_Dosen_Sistem_Informasi.pdf",
            ext: "pdf",
            mime: "application/pdf",
            data: makeSamplePdfBase64(
              "BUCKET STORAGE - DATA DOSEN",
              "Bucket: bucket-dosen / Data_Dosen",
              [
                "Fakultas Ilmu Komputer - Program Studi Sistem Informasi",
                "Dokumen Data Dosen & Pengampu Mata Kuliah"
              ]
            )
          },
          {
            folder: "RPS",
            name: "RPS_Cloud_Computing.docx",
            ext: "docx",
            mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            data: makeSampleTextBase64("RENCANA PEMBELAJARAN SEMESTER - CLOUD COMPUTING")
          },
          {
            folder: "Materi_Pengajaran",
            name: "Rekap_Beban_Mengajar.xlsx",
            ext: "xlsx",
            mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            data: makeSampleTextBase64("Kode,Nama_Dosen,Mata_Kuliah,SKS\nDSN-01,Dosen Pengampu,Cloud Computing,3\n")
          }
        ]
      },
      {
        slug: "bucket-materi",
        label: "Penyimpanan materi perkuliahan",
        description: "Bucket modul praktikum, materi kuliah, dan referensi pembelajaran.",
        folders: ["Modul_Praktikum", "Materi_Kuliah", "Referensi"],
        samples: [
          {
            folder: "Modul_Praktikum",
            name: "Modul_Praktikum_Bucket_Storage.pdf",
            ext: "pdf",
            mime: "application/pdf",
            data: makeSamplePdfBase64(
              "MATERI PERKULIAHAN - BUCKET STORAGE",
              "Bucket: bucket-materi / Modul_Praktikum",
              [
                "Implementasi Infrastruktur Cloud Storage Berbasis Web",
                "Pengelolaan Bucket, Folder, Unggah File, dan Pencarian"
              ]
            )
          },
          {
            folder: "Materi_Kuliah",
            name: "Ringkasan_Cloud_Computing.docx",
            ext: "docx",
            mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            data: makeSampleTextBase64("RINGKASAN MATERI CLOUD COMPUTING - BUCKET STORAGE")
          },
          {
            folder: "Referensi",
            name: "Ilustrasi_Arsitektur_Cloud.jpg",
            ext: "jpg",
            mime: "image/jpeg",
            data: makeSampleJpgBase64()
          }
        ]
      },
      {
        slug: "bucket-administrasi",
        label: "Dokumen administrasi",
        description: "Bucket surat keputusan, berita acara, dan administrasi akademik.",
        folders: ["Surat_Keputusan", "Berita_Acara", "Administrasi_Umum"],
        samples: [
          {
            folder: "Surat_Keputusan",
            name: "SK_Akademik_2026.pdf",
            ext: "pdf",
            mime: "application/pdf",
            data: makeSamplePdfBase64(
              "DOKUMEN ADMINISTRASI AKADEMIK",
              "Bucket: bucket-administrasi / Surat_Keputusan",
              [
                "Surat Keputusan & Administrasi Institusi Pendidikan",
                "Tahun Akademik 2026/2027"
              ]
            )
          },
          {
            folder: "Berita_Acara",
            name: "Berita_Acara_UAS_2026.docx",
            ext: "docx",
            mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            data: makeSampleTextBase64("BERITA ACARA UJIAN AKHIR SEMESTER 2026/2027")
          },
          {
            folder: "Administrasi_Umum",
            name: "Daftar_Administrasi_Kampus.xlsx",
            ext: "xlsx",
            mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            data: makeSampleTextBase64("No,Dokumen,Keterangan\n1,SK Akademik,Tersimpan\n")
          }
        ]
      },
      {
        slug: "bucket-arsip",
        label: "Penyimpanan arsip akademik",
        description: "Bucket penyimpanan arsip akademik, akreditasi, dan dokumentasi.",
        folders: ["Arsip_Akreditasi", "Arsip_Dokumen", "Dokumentasi"],
        samples: [
          {
            folder: "Arsip_Akreditasi",
            name: "Arsip_Akreditasi_Prodi.pdf",
            ext: "pdf",
            mime: "application/pdf",
            data: makeSamplePdfBase64(
              "ARSIP AKADEMIK INSTITUSI",
              "Bucket: bucket-arsip / Arsip_Akreditasi",
              [
                "Penyimpanan Arsip Akademik Terpusat di Cloud",
                "Mudah Dicari dan Diakses Secara Publik"
              ]
            )
          },
          {
            folder: "Arsip_Dokumen",
            name: "Rekap_Arsip_Tahunan.xlsx",
            ext: "xlsx",
            mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            data: makeSampleTextBase64("Kode_Arsip,Nama_Arsip,Tahun\nARS-01,Arsip Akademik,2026\n")
          },
          {
            folder: "Dokumentasi",
            name: "Foto_Arsip_Kampus.jpg",
            ext: "jpg",
            mime: "image/jpeg",
            data: makeSampleJpgBase64()
          }
        ]
      }
    ];

    for (const b of initialBuckets) {
      const insertedBucket = await sql`
        INSERT INTO buckets (slug, label, description)
        VALUES (${b.slug}, ${b.label}, ${b.description})
        RETURNING id
      `;
      const bucketId = insertedBucket[0].id;
      const folderMap = {};

      for (const folderName of b.folders) {
        const insertedFolder = await sql`
          INSERT INTO folders (bucket_id, parent_id, name)
          VALUES (${bucketId}, ${null}, ${folderName})
          RETURNING id
        `;
        folderMap[folderName] = insertedFolder[0].id;
      }

      for (const sample of b.samples) {
        const folderId = folderMap[sample.folder] || null;
        const sizeBytes = Buffer.byteLength(sample.data, "base64");
        await sql`
          INSERT INTO files (bucket_id, folder_id, name, extension, mime_type, size_bytes, file_data)
          VALUES (${bucketId}, ${folderId}, ${sample.name}, ${sample.ext}, ${sample.mime}, ${sizeBytes}, ${sample.data})
        `;
      }
    }
  }

  initialized = true;
}
