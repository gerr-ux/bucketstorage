import "./globals.css";

export const metadata = {
  title: "Bucket Storage — Penyimpanan Cloud Akademik",
  description: "Aplikasi Bucket Storage berbasis web dengan akses publik untuk pengelolaan dokumen akademik."
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-[#FAF8F5] text-stone-900">
        {children}
      </body>
    </html>
  );
}
