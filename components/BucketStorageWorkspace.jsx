"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronRight,
  Cloud,
  CloudUpload,
  Database,
  Download,"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronRight,
  Cloud,
  CloudUpload,
  Database,
  Download,
  Eye,
  Folder,
  FolderPlus,
  HardDrive,
  Menu,
  Plus,
  Search,
  Trash2,
  X
} from "lucide-react";

function formatBytes(bytes) {
  const num = Number(bytes || 0);
  if (num === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(num) / Math.log(k));
  return `${parseFloat((num / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function formatDate(dateStr) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function getFileBadge(ext) {
  const clean = (ext || "").toLowerCase();
  if (clean === "pdf") {
    return {
      label: "PDF",
      bg: "bg-red-50 text-red-600 border-red-200",
      pill: "bg-red-600 text-white"
    };
  }
  if (clean === "docx") {
    return {
      label: "DOCX",
      bg: "bg-sky-50 text-sky-700 border-sky-200",
      pill: "bg-sky-700 text-white"
    };
  }
  if (clean === "xlsx") {
    return {
      label: "XLSX",
      bg: "bg-lime-50 text-lime-700 border-lime-200",
      pill: "bg-lime-700 text-white"
    };
  }
  return {
    label: "JPG",
    bg: "bg-orange-50 text-orange-600 border-orange-200",
    pill: "bg-orange-600 text-white"
  };
}

export default function BucketStorageWorkspace() {
  const fileInputRef = useRef(null);

  const [buckets, setBuckets] = useState([]);
  const [selectedBucketId, setSelectedBucketId] = useState(null);
  const [folderStack, setFolderStack] = useState([]);
  const [folders, setFolders] = useState([]);
  const [files, setFiles] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchAllBuckets, setSearchAllBuckets] = useState(false);

  const [loadingBuckets, setLoadingBuckets] = useState(true);
  const [loadingItems, setLoadingItems] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [showNewBucketModal, setShowNewBucketModal] = useState(false);
  const [newBucketName, setNewBucketName] = useState("");
  const [newBucketLabel, setNewBucketLabel] = useState("");

  const [showNewFolderModal, setShowNewFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");

  const [confirmDelete, setConfirmDelete] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3500);
  }, []);

  const activeBucket = useMemo(
    () => buckets.find((b) => String(b.id) === String(selectedBucketId)) || null,
    [buckets, selectedBucketId]
  );

  const currentFolder = folderStack.length > 0 ? folderStack[folderStack.length - 1] : null;
  const currentFolderId = currentFolder?.id ?? null;

  const totalUsedBytes = useMemo(
    () => buckets.reduce((acc, b) => acc + Number(b.total_bytes || 0), 0),
    [buckets]
  );

  const fetchBuckets = useCallback(async () => {
    try {
      const res = await fetch("/api/buckets", { cache: "no-store" });
      const data = await res.json();
      const list = data.buckets || [];
      setBuckets(list);
      setSelectedBucketId((prev) => {
        if (prev && list.some((b) => String(b.id) === String(prev))) return prev;
        return list.length > 0 ? list[0].id : null;
      });
    } catch {
      showToast("Gagal memuat daftar bucket.", "error");
    } finally {
      setLoadingBuckets(false);
    }
  }, [showToast]);

  const fetchStorageItems = useCallback(async () => {
    if (!selectedBucketId && !searchAllBuckets) {
      setFolders([]);
      setFiles([]);
      return;
    }
    setLoadingItems(true);
    try {
      const params = new URLSearchParams();
      if (!searchAllBuckets && selectedBucketId) {
        params.set("bucketId", String(selectedBucketId));
      }
      if (searchQuery.trim()) {
        params.set("q", searchQuery.trim());
      } else if (currentFolderId) {
        params.set("parentId", String(currentFolderId));
      }

      const res = await fetch(`/api/storage?${params.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal memuat isi penyimpanan.", "error");
        return;
      }
      setFolders(data.folders || []);
      setFiles(data.files || []);
    } catch {
      showToast("Gagal memuat isi penyimpanan.", "error");
    } finally {
      setLoadingItems(false);
    }
  }, [selectedBucketId, searchAllBuckets, searchQuery, currentFolderId, showToast]);

  useEffect(() => {
    fetchBuckets();
  }, [fetchBuckets]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchStorageItems();
    }, 120);
    return () => clearTimeout(timer);
  }, [fetchStorageItems]);

  function handleSelectBucket(bucketId) {
    setSelectedBucketId(bucketId);
    setFolderStack([]);
    setSearchQuery("");
    setSearchAllBuckets(false);
    setMobileSidebarOpen(false);
  }

  async function handleCreateBucket(e) {
    e.preventDefault();
    if (!newBucketName.trim()) return;
    try {
      const res = await fetch("/api/buckets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newBucketName,
          label: newBucketLabel || "Penyimpanan dokumen akademik"
        })
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal membuat bucket.", "error");
        return;
      }
      setNewBucketName("");
      setNewBucketLabel("");
      setShowNewBucketModal(false);
      await fetchBuckets();
      setSelectedBucketId(data.bucket.id);
      setFolderStack([]);
      showToast(`Bucket '${data.bucket.slug}' berhasil dibuat.`);
    } catch {
      showToast("Terjadi kesalahan saat membuat bucket.", "error");
    }
  }

  async function handleCreateFolder(e) {
    e.preventDefault();
    if (!newFolderName.trim() || !selectedBucketId) return;
    try {
      const res = await fetch("/api/folders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bucketId: selectedBucketId,
          parentId: currentFolderId,
          name: newFolderName
        })
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal membuat folder.", "error");
        return;
      }
      setNewFolderName("");
      setShowNewFolderModal(false);
      await Promise.all([fetchStorageItems(), fetchBuckets()]);
      showToast(`Folder '${data.folder.name}' berhasil dibuat.`);
    } catch {
      showToast("Terjadi kesalahan saat membuat folder.", "error");
    }
  }

  async function handleUploadFiles(fileList) {
    if (!fileList || fileList.length === 0 || !selectedBucketId) return;
    setUploading(true);
    let successCount = 0;
    const uploadedRecords = [];

    for (const file of Array.from(fileList)) {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("bucketId", String(selectedBucketId));
      if (currentFolderId) {
        formData.append("folderId", String(currentFolderId));
      }

      try {
        const res = await fetch("/api/files", {
          method: "POST",
          body: formData
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          showToast(`${file.name}: ${data.error || "Gagal diunggah"}`, "error");
        } else {
          successCount += 1;
          if (data.file) {
            uploadedRecords.push({
              ...data.file,
              bucket_slug: activeBucket?.slug || "",
              folder_name: currentFolder?.name || null
            });
          }
        }
      } catch {
        showToast(`Gagal mengunggah ${file.name}.`, "error");
      }
    }

    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = "";

    if (successCount > 0) {
      if (!searchQuery.trim() && uploadedRecords.length > 0) {
        setFiles((prev) => {
          const existingIds = new Set(prev.map((p) => String(p.id)));
          const fresh = uploadedRecords.filter((m) => !existingIds.has(String(m.id)));
          return [...fresh, ...prev];
        });
      }

      await fetchBuckets();
      const targetName = currentFolder?.name || activeBucket?.slug || "bucket";
      showToast(`${successCount} berkas berhasil diunggah ke ${targetName}.`);
    }
  }

  async function executeDelete() {
    if (!confirmDelete) return;
    const { type, id, name } = confirmDelete;
    setConfirmDelete(null);

    try {
      const endpoint =
        type === "bucket"
          ? `/api/buckets/${id}`
          : type === "folder"
          ? `/api/folders/${id}`
          : `/api/files/${id}`;

      const res = await fetch(endpoint, { method: "DELETE", cache: "no-store" });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        showToast(data.error || `Gagal menghapus ${name}.`, "error");
        return;
      }

      if (type === "file") {
        setFiles((prev) => prev.filter((item) => String(item.id) !== String(id)));
      } else if (type === "folder") {
        setFolders((prev) => prev.filter((item) => String(item.id) !== String(id)));
      } else if (type === "bucket") {
        setBuckets((prev) => prev.filter((item) => String(item.id) !== String(id)));
        if (String(selectedBucketId) === String(id)) {
          setSelectedBucketId(null);
          setFolderStack([]);
        }
      }

      await Promise.all([fetchBuckets(), fetchStorageItems()]);
      showToast(
        `${type === "bucket" ? "Bucket" : type === "folder" ? "Folder" : "File"} '${name}' dihapus.`
      );
    } catch {
      showToast("Gagal memproses penghapusan.", "error");
    }
  }

  const activePathString = useMemo(() => {
    if (!activeBucket) return "";
    const sub = folderStack.map((f) => f.name).join("/");
    return sub ? `${activeBucket.slug}/${sub}/` : `${activeBucket.slug}/`;
  }, [activeBucket, folderStack]);

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#FAF8F5] text-stone-900">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium transition-all ${
            toast.type === "error"
              ? "bg-red-600 text-white border-red-500"
              : "bg-stone-900 text-white border-stone-700"
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 text-orange-400" />
          <span>{toast.message}</span>
        </div>
      )}

      {mobileSidebarOpen && (
        <div
          onClick={() => setMobileSidebarOpen(false)}
          className="fixed inset-0 bg-stone-900/40 z-30 lg:hidden"
        />
      )}

      {/* Warm Stone Sidebar + Terracotta Accent */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-72 bg-[#F5F5F4] border-r border-stone-200 flex flex-col justify-between transition-transform duration-200 ${
          mobileSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="p-5 flex-1 flex flex-col overflow-hidden">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-600 flex items-center justify-center text-white shadow-sm shadow-orange-600/25">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg font-extrabold tracking-tight text-stone-900 leading-tight">
                  Bucket Storage
                </h1>
                <p className="text-[11px] text-stone-500">
                  Cloud Akademik • Akses Publik
                </p>
              </div>
            </div>
            <button
              onClick={() => setMobileSidebarOpen(false)}
              className="lg:hidden text-stone-500 hover:text-stone-800 p-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <button
            onClick={() => setShowNewBucketModal(true)}
            className="w-full py-2.5 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold shadow-sm shadow-orange-600/20 flex items-center justify-center gap-2 transition-all active:scale-[0.99] mb-5"
          >
            <Plus className="w-4 h-4" />
            <span>Buat bucket</span>
          </button>

          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-stone-500 px-2 mb-2">
            <span>Daftar Bucket ({buckets.length})</span>
            <HardDrive className="w-3.5 h-3.5 text-orange-600" />
          </div>

          <nav className="flex-1 overflow-y-auto space-y-1.5 pr-1">
            {loadingBuckets ? (
              <div className="text-xs text-stone-400 px-3 py-4">Memuat daftar bucket...</div>
            ) : (
              buckets.map((bucket) => {
                const isActive =
                  String(bucket.id) === String(selectedBucketId) && !searchAllBuckets;
                const itemTotal = Number(bucket.folder_count || 0) + Number(bucket.file_count || 0);
                return (
                  <button
                    key={bucket.id}
                    onClick={() => handleSelectBucket(bucket.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 transition-all ${
                      isActive
                        ? "bg-orange-50 border border-orange-300 text-stone-900 shadow-2xs"
                        : "hover:bg-stone-200/60 text-stone-700 border border-transparent"
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <HardDrive
                        className={`w-4 h-4 mt-0.5 shrink-0 ${
                          isActive ? "text-orange-600" : "text-stone-400"
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-bold truncate">{bucket.slug}</div>
                        <div className="text-[11px] text-stone-500 truncate">
                          {bucket.label}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                        isActive
                          ? "bg-orange-600 text-white"
                          : "bg-stone-200 text-stone-700"
                      }`}
                    >
                      {itemTotal}
                    </span>
                  </button>
                );
              })
            )}
          </nav>
        </div>

        <div className="p-4 m-4 rounded-xl bg-white border border-stone-200">
          <div className="flex items-center justify-between text-xs text-stone-500 mb-1">
            <span>Total terpakai:</span>
            <Cloud className="w-3.5 h-3.5 text-orange-600" />
          </div>
          <div className="text-xs font-bold text-stone-900 mb-2">
            {formatBytes(totalUsedBytes)} di {buckets.length} bucket
          </div>
          <div className="w-full h-1.5 bg-stone-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-orange-600 rounded-full transition-all duration-300"
              style={{
                width: `${Math.min(100, Math.max(6, (totalUsedBytes / (10 * 1024 * 1024 * 1024)) * 100))}%`
              }}
            />
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-stone-200 px-4 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-1.5 text-sm font-bold text-stone-800 flex-wrap">
              <button
                onClick={() => {
                  setFolderStack([]);
                  setSearchQuery("");
                  setSearchAllBuckets(false);
                }}
                className="inline-flex items-center gap-1.5 text-orange-700 hover:text-orange-800"
              >
                <Database className="w-4 h-4" />
                <span>{activeBucket ? activeBucket.slug : "Pilih Bucket"}</span>
              </button>

              {folderStack.map((folder, index) => (
                <div key={folder.id} className="flex items-center gap-1.5">
                  <ChevronRight className="w-4 h-4 text-stone-400" />
                  <button
                    onClick={() => setFolderStack(folderStack.slice(0, index + 1))}
                    className={`hover:text-orange-700 transition ${
                      index === folderStack.length - 1 ? "text-stone-900" : "text-stone-600"
                    }`}
                  >
                    {folder.name}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="relative w-56 sm:w-64">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama..."
                className="w-full pl-9 pr-7 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:bg-white focus:ring-2 focus:ring-orange-500/20 focus:border-orange-600 transition"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {searchQuery.trim() && (
              <button
                onClick={() => setSearchAllBuckets(!searchAllBuckets)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                  searchAllBuckets
                    ? "bg-orange-50 text-orange-700 border-orange-200"
                    : "bg-white text-stone-600 border-stone-200 hover:bg-stone-50"
                }`}
              >
                {searchAllBuckets ? "Semua bucket" : "Bucket ini"}
              </button>
            )}

            <button
              disabled={!activeBucket}
              onClick={() => setShowNewFolderModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-stone-200 hover:bg-stone-50 disabled:opacity-50 text-xs font-semibold text-stone-700 transition"
            >
              <FolderPlus className="w-4 h-4 text-orange-600" />
              <span>Folder baru</span>
            </button>

            <button
              disabled={!activeBucket || uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-xs font-semibold text-white shadow-2xs transition"
            >
              <CloudUpload className="w-4 h-4" />
              <span>{uploading ? "Mengunggah..." : "Unggah file"}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.docx,.xlsx,.jpg,.jpeg"
              onChange={(e) => handleUploadFiles(e.target.files)}
              className="hidden"
            />

            {activeBucket && (
              <button
                onClick={() =>
                  setConfirmDelete({
                    type: "bucket",
                    id: activeBucket.id,
                    name: activeBucket.slug
                  })
                }
                title="Hapus bucket"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-red-200 hover:bg-red-50 text-xs font-semibold text-red-600 transition"
              >
                <Trash2 className="w-4 h-4" />
                <span className="hidden sm:inline">Hapus bucket</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {activeBucket && !searchQuery.trim() && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-stone-200/90 rounded-2xl px-5 py-3.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-stone-900">{activeBucket.slug}</span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-orange-50 text-orange-700 border border-orange-200/70">
                    {activeBucket.label}
                  </span>
                </div>
                {activeBucket.description && (
                  <p className="text-xs text-stone-500 mt-0.5">{activeBucket.description}</p>
                )}
              </div>
              <div className="text-xs text-stone-400">
                Format: <span className="font-semibold text-stone-600">PDF, DOCX, XLSX, JPG</span>
              </div>
            </div>
          )}

          {activeBucket && !searchQuery.trim() && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleUploadFiles(e.dataTransfer.files);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition-all ${
                isDragging
                  ? "border-orange-600 bg-orange-50/90 scale-[1.005]"
                  : "border-orange-200 bg-orange-50/35 hover:bg-orange-50/70 hover:border-orange-400"
              }`}
            >
              <div className="w-11 h-11 rounded-full bg-white border border-orange-100 text-orange-600 flex items-center justify-center mx-auto mb-2.5 shadow-2xs">
                <CloudUpload className="w-5 h-5" />
              </div>
              <p className="text-xs sm:text-sm text-stone-700">
                Seret file ke sini untuk mengunggah ke{" "}
                <span className="font-bold text-orange-700">{activePathString}</span> atau klik{" "}
                <span className="font-semibold text-orange-600 underline">Unggah file</span>
              </p>
              <p className="text-[11px] text-stone-400 mt-1">
                Format file: PDF, DOCX, XLSX, atau JPG (maks. 8 MB)
              </p>
            </div>
          )}

          {searchQuery.trim() && (
            <div className="flex items-center justify-between bg-orange-50/80 border border-orange-200 rounded-xl px-4 py-2.5 text-xs">
              <span>
                Hasil pencarian untuk <strong className="text-orange-800">"{searchQuery}"</strong> (
                {searchAllBuckets ? "semua bucket" : activeBucket?.slug})
              </span>
              <button
                onClick={() => setSearchQuery("")}
                className="font-semibold text-orange-700 hover:underline"
              >
                Reset
              </button>
            </div>
          )}

          {loadingItems ? (
            <div className="py-12 text-center text-sm text-stone-400">
              Memuat folder dan file...
            </div>
          ) : (
            <>
              {folders.length > 0 && (
                <section>
                  <h2 className="text-sm font-bold text-stone-800 mb-3">
                    Folder ({folders.length})
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    {folders.map((folder) => (
                      <div
                        key={folder.id}
                        className="group bg-white border border-stone-200 hover:border-orange-300 rounded-xl p-3.5 flex items-center justify-between gap-2 transition-all hover:shadow-xs"
                      >
                        <button
                          onClick={() => {
                            setSearchQuery("");
                            setFolderStack((prev) => [...prev, { id: folder.id, name: folder.name }]);
                          }}
                          className="flex items-center gap-3 min-w-0 flex-1 text-left"
                        >
                          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                            <Folder className="w-5 h-5 fill-amber-400/25" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-bold text-stone-800 truncate group-hover:text-orange-700 transition-colors">
                              {folder.name}
                            </div>
                            <div className="text-[11px] text-stone-400">
                              {folder.file_count} file
                            </div>
                          </div>
                        </button>

                        <button
                          onClick={() =>
                            setConfirmDelete({
                              type: "folder",
                              id: folder.id,
                              name: folder.name
                            })
                          }
                          title="Hapus folder"
                          className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <section>
                <h2 className="text-sm font-bold text-stone-800 mb-3">
                  {searchQuery.trim() ? `Hasil Pencarian File (${files.length})` : `File (${files.length})`}
                </h2>

                {files.length === 0 && folders.length === 0 ? (
                  <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center">
                    <p className="text-sm font-medium text-stone-500">
                      {searchQuery.trim()
                        ? "Tidak ada file yang sesuai dengan kata kunci."
                        : "Folder ini kosong. Unggah file atau buat folder baru."}
                    </p>
                  </div>
                ) : files.length === 0 ? (
                  <div className="bg-white border border-stone-200 rounded-xl p-6 text-center text-xs text-stone-400">
                    Belum ada file di tingkat ini. Buka folder di atas atau unggah file baru.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {files.map((file) => {
                      const badge = getFileBadge(file.extension);
                      return (
                        <div
                          key={file.id}
                          className="bg-white border border-stone-200 hover:border-orange-200 rounded-xl px-4 py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 transition-all hover:shadow-xs"
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div
                              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 text-[11px] font-extrabold ${badge.bg}`}
                            >
                              {badge.label}
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-wider shrink-0 ${badge.pill}`}
                            >
                              {badge.label}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs sm:text-sm font-bold text-stone-900 truncate">
                                {file.name}
                              </div>
                              <div className="text-[11px] text-stone-400 flex items-center gap-2 flex-wrap">
                                <span>{formatBytes(file.size_bytes)}</span>
                                <span>•</span>
                                <span>{formatDate(file.created_at)}</span>
                                {(searchQuery.trim() || file.folder_name) && (
                                  <>
                                    <span>•</span>
                                    <span className="text-orange-700 font-medium">
                                      {file.bucket_slug}
                                      {file.folder_name ? ` / ${file.folder_name}` : ""}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <a
                              href={`/api/files/${file.id}?mode=download`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 hover:bg-stone-50 text-xs font-semibold text-stone-700 transition"
                            >
                              <Download className="w-3.5 h-3.5 text-stone-500" />
                              <span>Download</span>
                            </a>

                            <button
                              onClick={() => setPreviewFile(file)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 hover:bg-orange-50 hover:border-orange-200 hover:text-orange-700 text-xs font-semibold text-stone-700 transition"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Preview</span>
                            </button>

                            <button
                              onClick={() =>
                                setConfirmDelete({
                                  type: "file",
                                  id: file.id,
                                  name: file.name
                                })
                              }
                              title="Hapus file"
                              className="p-2 rounded-lg border border-red-100 bg-red-50/60 hover:bg-red-100 text-red-600 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      </div>

      {/* Modal Buat Bucket */}
      {showNewBucketModal && (
        <div className="fixed inset-0 z-50 bg-stone-900/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-stone-900">Buat Bucket Baru</h3>
              <button
                onClick={() => setShowNewBucketModal(false)}
                className="text-stone-400 hover:text-stone-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateBucket} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Nama Bucket
                </label>
                <input
                  type="text"
                  required
                  value={newBucketName}
                  onChange={(e) => setNewBucketName(e.target.value)}
                  placeholder="contoh: bucket-skripsi"
                  className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-xl focus:outline-none focus:border-orange-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Label / Kategori
                </label>
                <input
                  type="text"
                  value={newBucketLabel}
                  onChange={(e) => setNewBucketLabel(e.target.value)}
                  placeholder="contoh: Penyimpanan dokumen akademik"
                  className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-xl focus:outline-none focus:border-orange-600"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewBucketModal(false)}
                  className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-xs font-semibold text-white"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Buat Folder */}
      {showNewFolderModal && (
        <div className="fixed inset-0 z-50 bg-stone-900/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-stone-900">Buat Folder Baru</h3>
              <button
                onClick={() => setShowNewFolderModal(false)}
                className="text-stone-400 hover:text-stone-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateFolder} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Nama Folder
                </label>
                <input
                  type="text"
                  required
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="contoh: Semester_1"
                  className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-xl focus:outline-none focus:border-orange-600"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewFolderModal(false)}
                  className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-xs font-semibold text-white"
                >
                  Buat Folder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-stone-900/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-xl max-w-sm w-full p-6">
            <h3 className="text-base font-bold text-stone-900 mb-2">Konfirmasi Hapus</h3>
            <p className="text-xs text-stone-600 mb-5">
              Yakin ingin menghapus {confirmDelete.type}{" "}
              <strong className="text-stone-900">{confirmDelete.name}</strong>? Tindakan ini tidak
              dapat dibatalkan.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50"
              >
                Batal
              </button>
              <button
                onClick={executeDelete}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-xs font-semibold text-white"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Preview File */}
      {previewFile && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-2xl max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-stone-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-stone-900 truncate">{previewFile.name}</h3>
                <p className="text-[11px] text-stone-400">
                  {formatBytes(previewFile.size_bytes)} • {previewFile.mime_type || "Berkas"}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={`/api/files/${previewFile.id}?mode=download`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 hover:bg-stone-50 text-xs font-semibold text-stone-700"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>
                <button
                  onClick={() => setPreviewFile(null)}
                  className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-stone-50 p-4 overflow-auto flex items-center justify-center">
              {(previewFile.mime_type || "").startsWith("image/") ||
              ["jpg", "jpeg", "png", "webp"].includes((previewFile.extension || "").toLowerCase()) ? (
                <img
                  src={`/api/files/${previewFile.id}?mode=inline`}
                  alt={previewFile.name}
                  className="max-h-[65vh] w-auto rounded-xl shadow-sm object-contain"
                />
              ) : (previewFile.mime_type || "").includes("pdf") ||
                (previewFile.extension || "").toLowerCase() === "pdf" ? (
                <iframe
                  src={`/api/files/${previewFile.id}?mode=inline`}
                  title={previewFile.name}
                  className="w-full h-[65vh] rounded-xl border border-stone-200 bg-white"
                />
              ) : (
                <div className="text-center py-10">
                  <p className="text-sm font-medium text-stone-600 mb-3">
                    Pratinjau langsung belum tersedia untuk tipe file ini.
                  </p>
                  <a
                    href={`/api/files/${previewFile.id}?mode=download`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-xs font-semibold text-white"
                  >
                    <Download className="w-4 h-4" />
                    <span>Unduh Berkas</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
  Eye,
  Folder,
  FolderPlus,
  HardDrive,
  Menu,
  Plus,
  Search,
  Trash2,
  X
} from "lucide-react";

function formatBytes(bytes) {
  const num = Number(bytes || 0);
  if (num === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(num) / Math.log(k));
  return `${parseFloat((num / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function formatDate(dateStr) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function getFileBadge(ext) {
  const clean = (ext || "").toLowerCase();
  if (clean === "pdf") {
    return {
      label: "PDF",
      bg: "bg-red-50 text-red-600 border-red-200",
      pill: "bg-red-600 text-white"
    };
  }
  if (clean === "docx") {
    return {
      label: "DOCX",
      bg: "bg-sky-50 text-sky-700 border-sky-200",
      pill: "bg-sky-700 text-white"
    };
  }
  if (clean === "xlsx") {
    return {
      label: "XLSX",
      bg: "bg-lime-50 text-lime-700 border-lime-200",
      pill: "bg-lime-700 text-white"
    };
  }
  return {
    label: "JPG",
    bg: "bg-orange-50 text-orange-600 border-orange-200",
    pill: "bg-orange-600 text-white"
  };
}

export default function BucketStorageWorkspace() {
  const fileInputRef = useRef(null);

  const [buckets, setBuckets] = useState([]);
  const [selectedBucketId, setSelectedBucketId] = useState(null);
  const [folderStack, setFolderStack] = useState([]);
  const [folders, setFolders] = useState([]);
  const [files, setFiles] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchAllBuckets, setSearchAllBuckets] = useState(false);

  const [loadingBuckets, setLoadingBuckets] = useState(true);
  const [loadingItems, setLoadingItems] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [showNewBucketModal, setShowNewBucketModal] = useState(false);
  const [newBucketName, setNewBucketName] = useState("");
  const [newBucketLabel, setNewBucketLabel] = useState("");

  const [showNewFolderModal, setShowNewFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");

  const [confirmDelete, setConfirmDelete] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3500);
  }, []);

  const activeBucket = useMemo(
    () => buckets.find((b) => String(b.id) === String(selectedBucketId)) || null,
    [buckets, selectedBucketId]
  );

  const currentFolder = folderStack.length > 0 ? folderStack[folderStack.length - 1] : null;
  const currentFolderId = currentFolder?.id ?? null;

  const totalUsedBytes = useMemo(
    () => buckets.reduce((acc, b) => acc + Number(b.total_bytes || 0), 0),
    [buckets]
  );

  const fetchBuckets = useCallback(async () => {
    try {
      const res = await fetch("/api/buckets", { cache: "no-store" });
      const data = await res.json();
      const list = data.buckets || [];
      setBuckets(list);
      setSelectedBucketId((prev) => {
        if (prev && list.some((b) => String(b.id) === String(prev))) return prev;
        return list.length > 0 ? list[0].id : null;
      });
    } catch {
      showToast("Gagal memuat daftar bucket.", "error");
    } finally {
      setLoadingBuckets(false);
    }
  }, [showToast]);

  const fetchStorageItems = useCallback(async () => {
    if (!selectedBucketId && !searchAllBuckets) {
      setFolders([]);
      setFiles([]);
      return;
    }
    setLoadingItems(true);
    try {
      const params = new URLSearchParams();
      if (!searchAllBuckets && selectedBucketId) {
        params.set("bucketId", String(selectedBucketId));
      }
      if (searchQuery.trim()) {
        params.set("q", searchQuery.trim());
      } else if (currentFolderId) {
        params.set("parentId", String(currentFolderId));
      }

      const res = await fetch(`/api/storage?${params.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal memuat isi penyimpanan.", "error");
        return;
      }
      setFolders(data.folders || []);
      setFiles(data.files || []);
    } catch {
      showToast("Gagal memuat isi penyimpanan.", "error");
    } finally {
      setLoadingItems(false);
    }
  }, [selectedBucketId, searchAllBuckets, searchQuery, currentFolderId, showToast]);

  useEffect(() => {
    fetchBuckets();
  }, [fetchBuckets]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchStorageItems();
    }, 120);
    return () => clearTimeout(timer);
  }, [fetchStorageItems]);

  function handleSelectBucket(bucketId) {
    setSelectedBucketId(bucketId);
    setFolderStack([]);
    setSearchQuery("");
    setSearchAllBuckets(false);
    setMobileSidebarOpen(false);
  }

  async function handleCreateBucket(e) {
    e.preventDefault();
    if (!newBucketName.trim()) return;
    try {
      const res = await fetch("/api/buckets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newBucketName,
          label: newBucketLabel || "Penyimpanan dokumen akademik"
        })
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal membuat bucket.", "error");
        return;
      }
      setNewBucketName("");
      setNewBucketLabel("");
      setShowNewBucketModal(false);
      await fetchBuckets();
      setSelectedBucketId(data.bucket.id);
      setFolderStack([]);
      showToast(`Bucket '${data.bucket.slug}' berhasil dibuat.`);
    } catch {
      showToast("Terjadi kesalahan saat membuat bucket.", "error");
    }
  }

  async function handleCreateFolder(e) {
    e.preventDefault();
    if (!newFolderName.trim() || !selectedBucketId) return;
    try {
      const res = await fetch("/api/folders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bucketId: selectedBucketId,
          parentId: currentFolderId,
          name: newFolderName
        })
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal membuat folder.", "error");
        return;
      }
      setNewFolderName("");
      setShowNewFolderModal(false);
      await Promise.all([fetchStorageItems(), fetchBuckets()]);
      showToast(`Folder '${data.folder.name}' berhasil dibuat.`);
    } catch {
      showToast("Terjadi kesalahan saat membuat folder.", "error");
    }
  }

  async function handleUploadFiles(fileList) {
    if (!fileList || fileList.length === 0 || !selectedBucketId) return;
    setUploading(true);
    let successCount = 0;
    const uploadedRecords = [];

    for (const file of Array.from(fileList)) {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("bucketId", String(selectedBucketId));
      if (currentFolderId) {
        formData.append("folderId", String(currentFolderId));
      }

      try {
        const res = await fetch("/api/files", {
          method: "POST",
          body: formData
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          showToast(`${file.name}: ${data.error || "Gagal diunggah"}`, "error");
        } else {
          successCount += 1;
          if (data.file) {
            uploadedRecords.push({
              ...data.file,
              bucket_slug: activeBucket?.slug || "",
              folder_name: currentFolder?.name || null
            });
          }
        }
      } catch {
        showToast(`Gagal mengunggah ${file.name}.`, "error");
      }
    }

    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = "";

   if (successCount > 0) {
      if (!searchQuery.trim() && uploadedRecords.length > 0) {
        setFiles((prev) => {
          const existingIds = new Set(prev.map((p) => String(p.id)));
          const fresh = uploadedRecords.filter((m) => !existingIds.has(String(m.id)));
          return [...fresh, ...prev];
        });
      }

      await fetchBuckets();
      const targetName = currentFolder?.name || activeBucket?.slug || "bucket";
      showToast(`${successCount} berkas berhasil diunggah ke ${targetName}.`);
    }

  async function executeDelete() {
    if (!confirmDelete) return;
    const { type, id, name } = confirmDelete;
    setConfirmDelete(null);

    try {
      const endpoint =
        type === "bucket"
          ? `/api/buckets/${id}`
          : type === "folder"
          ? `/api/folders/${id}`
          : `/api/files/${id}`;

      const res = await fetch(endpoint, { method: "DELETE", cache: "no-store" });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        showToast(data.error || `Gagal menghapus ${name}.`, "error");
        return;
      }

      if (type === "file") {
        setFiles((prev) => prev.filter((item) => String(item.id) !== String(id)));
      } else if (type === "folder") {
        setFolders((prev) => prev.filter((item) => String(item.id) !== String(id)));
      } else if (type === "bucket") {
        setBuckets((prev) => prev.filter((item) => String(item.id) !== String(id)));
        if (String(selectedBucketId) === String(id)) {
          setSelectedBucketId(null);
          setFolderStack([]);
        }
      }

      await Promise.all([fetchBuckets(), fetchStorageItems()]);
      showToast(
        `${type === "bucket" ? "Bucket" : type === "folder" ? "Folder" : "File"} '${name}' dihapus.`
      );
    } catch {
      showToast("Gagal memproses penghapusan.", "error");
    }
  }

  const activePathString = useMemo(() => {
    if (!activeBucket) return "";
    const sub = folderStack.map((f) => f.name).join("/");
    return sub ? `${activeBucket.slug}/${sub}/` : `${activeBucket.slug}/`;
  }, [activeBucket, folderStack]);

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#FAF8F5] text-stone-900">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium transition-all ${
            toast.type === "error"
              ? "bg-red-600 text-white border-red-500"
              : "bg-stone-900 text-white border-stone-700"
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 text-orange-400" />
          <span>{toast.message}</span>
        </div>
      )}

      {mobileSidebarOpen && (
        <div
          onClick={() => setMobileSidebarOpen(false)}
          className="fixed inset-0 bg-stone-900/40 z-30 lg:hidden"
        />
      )}

      {/* Warm Stone Sidebar + Terracotta Accent */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-72 bg-[#F5F5F4] border-r border-stone-200 flex flex-col justify-between transition-transform duration-200 ${
          mobileSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="p-5 flex-1 flex flex-col overflow-hidden">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-600 flex items-center justify-center text-white shadow-sm shadow-orange-600/25">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg font-extrabold tracking-tight text-stone-900 leading-tight">
                  Bucket Storage
                </h1>
                <p className="text-[11px] text-stone-500">
                  Cloud Akademik • Akses Publik
                </p>
              </div>
            </div>
            <button
              onClick={() => setMobileSidebarOpen(false)}
              className="lg:hidden text-stone-500 hover:text-stone-800 p-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <button
            onClick={() => setShowNewBucketModal(true)}
            className="w-full py-2.5 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold shadow-sm shadow-orange-600/20 flex items-center justify-center gap-2 transition-all active:scale-[0.99] mb-5"
          >
            <Plus className="w-4 h-4" />
            <span>Buat bucket</span>
          </button>

          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-stone-500 px-2 mb-2">
            <span>Daftar Bucket ({buckets.length})</span>
            <HardDrive className="w-3.5 h-3.5 text-orange-600" />
          </div>

          <nav className="flex-1 overflow-y-auto space-y-1.5 pr-1">
            {loadingBuckets ? (
              <div className="text-xs text-stone-400 px-3 py-4">Memuat daftar bucket...</div>
            ) : (
              buckets.map((bucket) => {
                const isActive =
                  String(bucket.id) === String(selectedBucketId) && !searchAllBuckets;
                const itemTotal = Number(bucket.folder_count || 0) + Number(bucket.file_count || 0);
                return (
                  <button
                    key={bucket.id}
                    onClick={() => handleSelectBucket(bucket.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 transition-all ${
                      isActive
                        ? "bg-orange-50 border border-orange-300 text-stone-900 shadow-2xs"
                        : "hover:bg-stone-200/60 text-stone-700 border border-transparent"
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <HardDrive
                        className={`w-4 h-4 mt-0.5 shrink-0 ${
                          isActive ? "text-orange-600" : "text-stone-400"
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-bold truncate">{bucket.slug}</div>
                        <div className="text-[11px] text-stone-500 truncate">
                          {bucket.label}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                        isActive
                          ? "bg-orange-600 text-white"
                          : "bg-stone-200 text-stone-700"
                      }`}
                    >
                      {itemTotal}
                    </span>
                  </button>
                );
              })
            )}
          </nav>
        </div>

        <div className="p-4 m-4 rounded-xl bg-white border border-stone-200">
          <div className="flex items-center justify-between text-xs text-stone-500 mb-1">
            <span>Total terpakai:</span>
            <Cloud className="w-3.5 h-3.5 text-orange-600" />
          </div>
          <div className="text-xs font-bold text-stone-900 mb-2">
            {formatBytes(totalUsedBytes)} di {buckets.length} bucket
          </div>
          <div className="w-full h-1.5 bg-stone-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-orange-600 rounded-full transition-all duration-300"
              style={{
                width: `${Math.min(100, Math.max(6, (totalUsedBytes / (10 * 1024 * 1024 * 1024)) * 100))}%`
              }}
            />
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-stone-200 px-4 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-1.5 text-sm font-bold text-stone-800 flex-wrap">
              <button
                onClick={() => {
                  setFolderStack([]);
                  setSearchQuery("");
                  setSearchAllBuckets(false);
                }}
                className="inline-flex items-center gap-1.5 text-orange-700 hover:text-orange-800"
              >
                <Database className="w-4 h-4" />
                <span>{activeBucket ? activeBucket.slug : "Pilih Bucket"}</span>
              </button>

              {folderStack.map((folder, index) => (
                <div key={folder.id} className="flex items-center gap-1.5">
                  <ChevronRight className="w-4 h-4 text-stone-400" />
                  <button
                    onClick={() => setFolderStack(folderStack.slice(0, index + 1))}
                    className={`hover:text-orange-700 transition ${
                      index === folderStack.length - 1 ? "text-stone-900" : "text-stone-600"
                    }`}
                  >
                    {folder.name}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="relative w-56 sm:w-64">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama..."
                className="w-full pl-9 pr-7 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:bg-white focus:ring-2 focus:ring-orange-500/20 focus:border-orange-600 transition"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {searchQuery.trim() && (
              <button
                onClick={() => setSearchAllBuckets(!searchAllBuckets)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                  searchAllBuckets
                    ? "bg-orange-50 text-orange-700 border-orange-200"
                    : "bg-white text-stone-600 border-stone-200 hover:bg-stone-50"
                }`}
              >
                {searchAllBuckets ? "Semua bucket" : "Bucket ini"}
              </button>
            )}

            <button
              disabled={!activeBucket}
              onClick={() => setShowNewFolderModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-stone-200 hover:bg-stone-50 disabled:opacity-50 text-xs font-semibold text-stone-700 transition"
            >
              <FolderPlus className="w-4 h-4 text-orange-600" />
              <span>Folder baru</span>
            </button>

            <button
              disabled={!activeBucket || uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-xs font-semibold text-white shadow-2xs transition"
            >
              <CloudUpload className="w-4 h-4" />
              <span>{uploading ? "Mengunggah..." : "Unggah file"}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.docx,.xlsx,.jpg,.jpeg"
              onChange={(e) => handleUploadFiles(e.target.files)}
              className="hidden"
            />

            {activeBucket && (
              <button
                onClick={() =>
                  setConfirmDelete({
                    type: "bucket",
                    id: activeBucket.id,
                    name: activeBucket.slug
                  })
                }
                title="Hapus bucket"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-red-200 hover:bg-red-50 text-xs font-semibold text-red-600 transition"
              >
                <Trash2 className="w-4 h-4" />
                <span className="hidden sm:inline">Hapus bucket</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {activeBucket && !searchQuery.trim() && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-stone-200/90 rounded-2xl px-5 py-3.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-stone-900">{activeBucket.slug}</span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-orange-50 text-orange-700 border border-orange-200/70">
                    {activeBucket.label}
                  </span>
                </div>
                {activeBucket.description && (
                  <p className="text-xs text-stone-500 mt-0.5">{activeBucket.description}</p>
                )}
              </div>
              <div className="text-xs text-stone-400">
                Format: <span className="font-semibold text-stone-600">PDF, DOCX, XLSX, JPG</span>
              </div>
            </div>
          )}

          {activeBucket && !searchQuery.trim() && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleUploadFiles(e.dataTransfer.files);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition-all ${
                isDragging
                  ? "border-orange-600 bg-orange-50/90 scale-[1.005]"
                  : "border-orange-200 bg-orange-50/35 hover:bg-orange-50/70 hover:border-orange-400"
              }`}
            >
              <div className="w-11 h-11 rounded-full bg-white border border-orange-100 text-orange-600 flex items-center justify-center mx-auto mb-2.5 shadow-2xs">
                <CloudUpload className="w-5 h-5" />
              </div>
              <p className="text-xs sm:text-sm text-stone-700">
                Seret file ke sini untuk mengunggah ke{" "}
                <span className="font-bold text-orange-700">{activePathString}</span> atau klik{" "}
                <span className="font-semibold text-orange-600 underline">Unggah file</span>
              </p>
              <p className="text-[11px] text-stone-400 mt-1">
                Format file: PDF, DOCX, XLSX, atau JPG (maks. 8 MB)
              </p>
            </div>
          )}

          {searchQuery.trim() && (
            <div className="flex items-center justify-between bg-orange-50/80 border border-orange-200 rounded-xl px-4 py-2.5 text-xs">
              <span>
                Hasil pencarian untuk <strong className="text-orange-800">"{searchQuery}"</strong> (
                {searchAllBuckets ? "semua bucket" : activeBucket?.slug})
              </span>
              <button
                onClick={() => setSearchQuery("")}
                className="font-semibold text-orange-700 hover:underline"
              >
                Reset
              </button>
            </div>
          )}

          {loadingItems ? (
            <div className="py-12 text-center text-sm text-stone-400">
              Memuat folder dan file...
            </div>
          ) : (
            <>
              {folders.length > 0 && (
                <section>
                  <h2 className="text-sm font-bold text-stone-800 mb-3">
                    Folder ({folders.length})
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    {folders.map((folder) => (
                      <div
                        key={folder.id}
                        className="group bg-white border border-stone-200 hover:border-orange-300 rounded-xl p-3.5 flex items-center justify-between gap-2 transition-all hover:shadow-xs"
                      >
                        <button
                          onClick={() => {
                            setSearchQuery("");
                            setFolderStack((prev) => [...prev, { id: folder.id, name: folder.name }]);
                          }}
                          className="flex items-center gap-3 min-w-0 flex-1 text-left"
                        >
                          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                            <Folder className="w-5 h-5 fill-amber-400/25" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-bold text-stone-800 truncate group-hover:text-orange-700 transition-colors">
                              {folder.name}
                            </div>
                            <div className="text-[11px] text-stone-400">
                              {folder.file_count} file
                            </div>
                          </div>
                        </button>

                        <button
                          onClick={() =>
                            setConfirmDelete({
                              type: "folder",
                              id: folder.id,
                              name: folder.name
                            })
                          }
                          title="Hapus folder"
                          className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <section>
                <h2 className="text-sm font-bold text-stone-800 mb-3">
                  {searchQuery.trim() ? `Hasil Pencarian File (${files.length})` : `File (${files.length})`}
                </h2>

                {files.length === 0 && folders.length === 0 ? (
                  <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center">
                    <p className="text-sm font-medium text-stone-500">
                      {searchQuery.trim()
                        ? "Tidak ada file yang sesuai dengan kata kunci."
                        : "Folder ini kosong. Unggah file atau buat folder baru."}
                    </p>
                  </div>
                ) : files.length === 0 ? (
                  <div className="bg-white border border-stone-200 rounded-xl p-6 text-center text-xs text-stone-400">
                    Belum ada file di tingkat ini. Buka folder di atas atau unggah file baru.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {files.map((file) => {
                      const badge = getFileBadge(file.extension);
                      return (
                        <div
                          key={file.id}
                          className="bg-white border border-stone-200 hover:border-orange-200 rounded-xl px-4 py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 transition-all hover:shadow-xs"
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div
                              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 text-[11px] font-extrabold ${badge.bg}`}
                            >
                              {badge.label}
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-wider shrink-0 ${badge.pill}`}
                            >
                              {badge.label}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs sm:text-sm font-bold text-stone-900 truncate">
                                {file.name}
                              </div>
                              <div className="text-[11px] text-stone-400 flex items-center gap-2 flex-wrap">
                                <span>{formatBytes(file.size_bytes)}</span>
                                <span>•</span>
                                <span>{formatDate(file.created_at)}</span>
                                {(searchQuery.trim() || file.folder_name) && (
                                  <>
                                    <span>•</span>
                                    <span className="text-orange-700 font-medium">
                                      {file.bucket_slug}
                                      {file.folder_name ? ` / ${file.folder_name}` : ""}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <a
                              href={`/api/files/${file.id}?mode=download`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 hover:bg-stone-50 text-xs font-semibold text-stone-700 transition"
                            >
                              <Download className="w-3.5 h-3.5 text-stone-500" />
                              <span>Download</span>
                            </a>

                            <button
                              onClick={() => setPreviewFile(file)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 hover:bg-orange-50 hover:border-orange-200 hover:text-orange-700 text-xs font-semibold text-stone-700 transition"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Preview</span>
                            </button>

                            <button
                              onClick={() =>
                                setConfirmDelete({
                                  type: "file",
                                  id: file.id,
                                  name: file.name
                                })
                              }
                              title="Hapus file"
                              className="p-2 rounded-lg border border-red-100 bg-red-50/60 hover:bg-red-100 text-red-600 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      </div>

      {/* Modal Buat Bucket */}
      {showNewBucketModal && (
        <div className="fixed inset-0 z-50 bg-stone-900/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-stone-900">Buat Bucket Baru</h3>
              <button
                onClick={() => setShowNewBucketModal(false)}
                className="text-stone-400 hover:text-stone-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateBucket} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Nama Bucket
                </label>
                <input
                  type="text"
                  required
                  value={newBucketName}
                  onChange={(e) => setNewBucketName(e.target.value)}
                  placeholder="contoh: bucket-skripsi"
                  className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-xl focus:outline-none focus:border-orange-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Label / Kategori
                </label>
                <input
                  type="text"
                  value={newBucketLabel}
                  onChange={(e) => setNewBucketLabel(e.target.value)}
                  placeholder="contoh: Penyimpanan dokumen akademik"
                  className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-xl focus:outline-none focus:border-orange-600"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewBucketModal(false)}
                  className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-xs font-semibold text-white"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Buat Folder */}
      {showNewFolderModal && (
        <div className="fixed inset-0 z-50 bg-stone-900/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-stone-900">Buat Folder Baru</h3>
              <button
                onClick={() => setShowNewFolderModal(false)}
                className="text-stone-400 hover:text-stone-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateFolder} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Nama Folder
                </label>
                <input
                  type="text"
                  required
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="contoh: Semester_1"
                  className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-xl focus:outline-none focus:border-orange-600"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewFolderModal(false)}
                  className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-xs font-semibold text-white"
                >
                  Buat Folder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-stone-900/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-xl max-w-sm w-full p-6">
            <h3 className="text-base font-bold text-stone-900 mb-2">Konfirmasi Hapus</h3>
            <p className="text-xs text-stone-600 mb-5">
              Yakin ingin menghapus {confirmDelete.type}{" "}
              <strong className="text-stone-900">{confirmDelete.name}</strong>? Tindakan ini tidak
              dapat dibatalkan.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50"
              >
                Batal
              </button>
              <button
                onClick={executeDelete}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-xs font-semibold text-white"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Preview File */}
      {previewFile && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-2xl max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-stone-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-stone-900 truncate">{previewFile.name}</h3>
                <p className="text-[11px] text-stone-400">
                  {formatBytes(previewFile.size_bytes)} • {previewFile.mime_type || "Berkas"}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={`/api/files/${previewFile.id}?mode=download`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 hover:bg-stone-50 text-xs font-semibold text-stone-700"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>
                <button
                  onClick={() => setPreviewFile(null)}
                  className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-stone-50 p-4 overflow-auto flex items-center justify-center">
              {(previewFile.mime_type || "").startsWith("image/") ||
              ["jpg", "jpeg", "png", "webp"].includes((previewFile.extension || "").toLowerCase()) ? (
                <img
                  src={`/api/files/${previewFile.id}?mode=inline`}
                  alt={previewFile.name}
                  className="max-h-[65vh] w-auto rounded-xl shadow-sm object-contain"
                />
              ) : (previewFile.mime_type || "").includes("pdf") ||
                (previewFile.extension || "").toLowerCase() === "pdf" ? (
                <iframe
                  src={`/api/files/${previewFile.id}?mode=inline`}
                  title={previewFile.name}
                  className="w-full h-[65vh] rounded-xl border border-stone-200 bg-white"
                />
              ) : (
                <div className="text-center py-10">
                  <p className="text-sm font-medium text-stone-600 mb-3">
                    Pratinjau langsung belum tersedia untuk tipe file ini.
                  </p>
                  <a
                    href={`/api/files/${previewFile.id}?mode=download`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-xs font-semibold text-white"
                  >
                    <Download className="w-4 h-4" />
                    <span>Unduh Berkas</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
