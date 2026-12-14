# Bucket Storage — Sistem Penyimpanan Cloud Akademik (Akses Publik)

Aplikasi **Bucket Storage** berbasis **Next.js App Router** dan **Neon Serverless PostgreSQL** dengan akses publik langsung (tanpa halaman login) untuk pengelolaan dokumen dan arsip akademik institusi pendidikan.

## Fitur Utama
- **Akses Publik Langsung (`/`)**: Langsung masuk ke halaman manajemen bucket, folder, dan file tanpa proses login.
- **Manajemen Bucket Storage**:
  - 5 Bucket wajib bawaan: `bucket-akademik`, `bucket-dosen`, `bucket-materi`, `bucket-administrasi`, `bucket-arsip`.
  - Buat bucket baru (format otomatis `bucket-<nama>`) dan hapus bucket menggunakan tombol ikon tong sampah.
- **Manajemen Struktur Folder**:
  - Folder bawaan (`Data_Mahasiswa`, `Data_Nilai`, `Kartu_Rencana_Studi`, `Transkrip_Nilai`, `Data_Dosen`, `RPS`, `Materi_Pengajaran`, dll.).
  - Buat folder/subfolder baru, hapus folder (ikon tong sampah), dan navigasi *breadcrumb*.
- **Unggah, Pratinjau & Unduh File**:
  - Mendukung **Drag-and-Drop** maupun tombol **Unggah File** untuk format **PDF, DOCX, XLSX, JPG** (maksimal 8 MB per file).
  - Tersedia minimal 3 file contoh pada setiap bucket di folder terkait.
  - Pratinjau langsung, unduh berkas, dan hapus file (ikon tong sampah).
- **Pencarian Dokumen Real-Time**:
  - Cari file berdasarkan nama atau kata kunci dokumen di bucket aktif maupun seluruh bucket.

## Cara Menjalankan di Lokal
1. Ekstrak folder project dan masuk ke direktori `bucket-storage-app`:
   ```bash
   cd bucket-storage-app
   npm install
   ```
2. Salin `.env.example` menjadi `.env.local` dan isi `DATABASE_URL` dari Neon PostgreSQL:
   ```bash
   cp .env.example .env.local
   ```
3. Jalankan server pengembangan:
   ```bash
   npm run dev
   ```
4. Buka `http://localhost:3000`.
