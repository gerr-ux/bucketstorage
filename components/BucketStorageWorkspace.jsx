async function handleUploadFiles(fileList) {
    if (!fileList || fileList.length === 0 || !selectedBucketId) return;
    setUploading(true);
    let successCount = 0;

    for (const file of Array.from(fileList)) {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("bucketId", String(selectedBucketId));
      if (currentFolder?.id) {
        formData.append("folderId", String(currentFolder.id));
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
        }
      } catch {
        showToast(`Gagal mengunggah ${file.name}.`, "error");
      }
    }

    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (successCount > 0) {
      await Promise.all([fetchStorageItems(), fetchBuckets()]);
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

      const res = await fetch(endpoint, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        showToast(data.error || `Gagal menghapus ${name}.`, "error");
        return;
      }

      if (type === "bucket" && selectedBucketId === id) {
        setSelectedBucketId(null);
        setFolderStack([]);
      }

      await Promise.all([fetchBuckets(), fetchStorageItems()]);
      showToast(`${type === "bucket" ? "Bucket" : type === "folder" ? "Folder" : "File"} '${name}' dihapus.`);
    } catch {
      showToast("Gagal memproses penghapusan.", "error");
    }
  }
