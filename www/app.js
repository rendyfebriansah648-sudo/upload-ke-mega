const MEGA_SESSION_KEY = "cloud-photo-uploader-mega-session";
let megaStorage = null;
let selectedPhoto = null;
let previewUrl = null;

const elements = {
  photoInput: document.querySelector("#photo-input"),
  dropzone: document.querySelector("#dropzone"),
  dropTitle: document.querySelector("#drop-title"),
  dropHint: document.querySelector("#drop-hint"),
  preview: document.querySelector("#photo-preview"),
  uploadButton: document.querySelector("#upload-button"),
  uploadHint: document.querySelector("#upload-hint"),
  results: document.querySelector("#results"),
  megaToggle: document.querySelector("#mega-toggle"),
  megaEmail: document.querySelector("#mega-email"),
  megaPassword: document.querySelector("#mega-password"),
  rememberMegaSession: document.querySelector("#remember-mega-session"),
  megaStatus: document.querySelector("#mega-status"),
  megaConnect: document.querySelector("#mega-connect"),
  megaCard: document.querySelector(".mega-card")
};

elements.photoInput.addEventListener("change", () => setPhoto(elements.photoInput.files?.[0]));
elements.dropzone.addEventListener("dragover", event => {
  event.preventDefault();
  elements.dropzone.classList.add("drag-over");
});
elements.dropzone.addEventListener("dragleave", () => elements.dropzone.classList.remove("drag-over"));
elements.dropzone.addEventListener("drop", event => {
  event.preventDefault();
  elements.dropzone.classList.remove("drag-over");
  setPhoto(event.dataTransfer?.files?.[0]);
});
elements.megaConnect.addEventListener("click", connectMega);
elements.rememberMegaSession.addEventListener("change", updateRememberedSession);
elements.megaToggle.addEventListener("change", updateUploadButton);
elements.uploadButton.addEventListener("click", uploadToMega);

updateUploadButton();
if (readSavedSession()) restoreMegaSession();

function readSavedSession() {
  try {
    const saved = localStorage.getItem(MEGA_SESSION_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    clearSavedSession();
    return null;
  }
}

function saveMegaSession(storage) {
  try {
    localStorage.setItem(MEGA_SESSION_KEY, JSON.stringify(storage.toJSON()));
    return true;
  } catch {
    showResult("MEGA", "error", "Sesi aktif, tetapi tidak dapat disimpan di perangkat ini.");
    return false;
  }
}

function clearSavedSession() {
  try { localStorage.removeItem(MEGA_SESSION_KEY); } catch {}
}

async function updateRememberedSession() {
  if (!elements.rememberMegaSession.checked) {
    clearSavedSession();
    return;
  }
  if (megaStorage) saveMegaSession(megaStorage);
}

function setConnected(storage) {
  megaStorage = storage;
  elements.megaCard.classList.add("connected");
  elements.megaStatus.textContent = "Terhubung untuk sesi ini";
  elements.megaConnect.textContent = "Terhubung";
  elements.megaConnect.disabled = true;
  updateUploadButton();
}

async function restoreMegaSession() {
  elements.megaStatus.textContent = "Memulihkan sesi...";
  elements.megaConnect.disabled = true;
  try {
    const saved = readSavedSession();
    if (!saved) throw new Error("Sesi MEGA tidak ditemukan.");
    const mega = await loadMega();
    const storage = mega.Storage.fromJSON(saved);
    await storage.ready;
    await storage.reload();
    storage.status = "ready";
    elements.rememberMegaSession.checked = true;
    setConnected(storage);
  } catch (error) {
    clearSavedSession();
    elements.megaCard.classList.remove("connected");
    elements.megaStatus.textContent = "Sesi berakhir, hubungkan ulang";
    elements.megaConnect.textContent = "Hubungkan";
    elements.megaConnect.disabled = false;
    showResult("MEGA", "error", "Sesi tersimpan tidak bisa dipulihkan. Hubungkan akun kembali.");
    updateUploadButton();
  }
}

function setPhoto(file) {
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    showResult("Foto", "error", "Pilih file gambar.");
    return;
  }
  selectedPhoto = file;
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = URL.createObjectURL(file);
  elements.preview.src = previewUrl;
  elements.preview.hidden = false;
  elements.dropTitle.textContent = file.name;
  elements.dropHint.textContent = formatBytes(file.size);
  updateUploadButton();
}

async function connectMega() {
  const email = elements.megaEmail.value.trim();
  const password = elements.megaPassword.value;
  if (!email || !password) {
    showResult("MEGA", "error", "Masukkan email dan kata sandi akun MEGA.");
    return;
  }

  elements.megaConnect.disabled = true;
  elements.megaStatus.textContent = "Menghubungkan...";
  try {
    const mega = await loadMega();
    const storage = new mega.Storage({ email, password });
    await storage.ready;
    elements.megaPassword.value = "";
    setConnected(storage);
    if (elements.rememberMegaSession.checked) saveMegaSession(storage);
    showResult("MEGA", "success", "Akun MEGA siap menerima foto.");
  } catch (error) {
    megaStorage = null;
    elements.megaCard.classList.remove("connected");
    elements.megaStatus.textContent = "Belum terhubung";
    elements.megaConnect.textContent = "Hubungkan";
    elements.megaConnect.disabled = false;
    showResult("MEGA", "error", error.message || "Gagal menghubungkan akun MEGA.");
    updateUploadButton();
  }
}

async function uploadToMega() {
  if (!selectedPhoto || !megaStorage || !elements.megaToggle.checked) return;
  elements.uploadButton.disabled = true;
  elements.uploadButton.setAttribute("aria-busy", "true");
  elements.results.hidden = false;
  elements.results.replaceChildren();

  try {
    showResult("MEGA", "processing", "Mengunggah foto...");
    await uploadMegaFile(selectedPhoto);
    showResult("MEGA", "success", `${selectedPhoto.name} berhasil diunggah ke akun MEGA.`);
  } catch (error) {
    showResult("MEGA", "error", error.message || "Gagal mengunggah foto ke MEGA.");
  } finally {
    elements.uploadButton.removeAttribute("aria-busy");
    updateUploadButton();
  }
}

async function uploadMegaFile(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  bytes.copy = function (target, targetStart = 0, sourceStart = 0, sourceEnd = this.length) {
    target.set(this.subarray(sourceStart, sourceEnd), targetStart);
    return sourceEnd - sourceStart;
  };
  const upload = megaStorage.upload({ name: file.name, size: file.size }, bytes);
  await upload.complete;
}

async function loadMega() {
  if (window.mega?.Storage) return window.mega;
  const src = "https://cdn.jsdelivr.net/npm/megajs@1.3.10/dist/main.browser-umd.js";
  await new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = resolve;
    script.onerror = () => reject(new Error("Gagal memuat konektor MEGA. Periksa koneksi internet lalu coba lagi."));
    document.head.append(script);
  });
  if (!window.mega?.Storage) throw new Error("Konektor MEGA tidak tersedia.");
  return window.mega;
}

function updateUploadButton() {
  const ready = Boolean(selectedPhoto && megaStorage && elements.megaToggle.checked);
  elements.uploadButton.disabled = !ready || elements.uploadButton.getAttribute("aria-busy") === "true";
  if (!selectedPhoto) elements.uploadHint.textContent = "Pilih foto untuk diunggah ke MEGA.";
  else if (!megaStorage) elements.uploadHint.textContent = "Hubungkan akun MEGA sebelum mengunggah.";
  else if (!elements.megaToggle.checked) elements.uploadHint.textContent = "Pilih MEGA sebagai tujuan unggahan.";
  else elements.uploadHint.textContent = "Foto siap diunggah langsung ke akun MEGA.";
}

function showResult(title, status, message) {
  elements.results.hidden = false;
  const row = document.createElement("div");
  row.className = "result-row";
  row.dataset.status = status;
  const name = document.createElement("strong");
  name.textContent = title;
  const detail = document.createElement("small");
  detail.textContent = message;
  row.append(name, detail);
  elements.results.append(row);
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
