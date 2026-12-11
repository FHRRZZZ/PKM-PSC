// Util validasi & sanitasi input di sisi frontend.
// Menampilkan peringatan alert bila input mengandung konten berbahaya.

const HTML_TAG = /<[^>]*>/gi;
const PROTO_LINK = /^\s*(?:javascript|data|vbscript):/i;

export function hasRiskyContent(value) {
  return (
    typeof value === "string" &&
    (HTML_TAG.test(value) || PROTO_LINK.test(value))
  );
}

export function sanitizeText(value) {
  if (typeof value !== "string") return value ?? "";
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(HTML_TAG, "")
    .replace(PROTO_LINK, "")
    .trim();
}

// Bersihkan seluruh objek form; bila ada input berbahaya tampilkan alert.
export function sanitizeForm(form, labels = {}) {
  const cleaned = {};
  let warned = false;
  const riskyFields = [];
  for (const [key, value] of Object.entries(form)) {
    if (typeof value === "string") {
      if (hasRiskyContent(value)) {
        warned = true;
        riskyFields.push(labels[key] || key);
      }
      cleaned[key] = sanitizeText(value);
    } else {
      cleaned[key] = value;
    }
  }
  if (warned) {
    window.alert(
      `Peringatan: input pada kolom "${riskyFields.join(", ")}" mengandung kode HTML/script yang tidak diizinkan dan telah otomatis dibersihkan.`,
    );
  }
  return cleaned;
}

// Validasi file foto: harus JPG/JPEG (revisi web: format image harus jpeg/jpg).
// Mengembalikan { ok, message } dan memakai alert bila tidak valid.
export function validateImageFile(file, { alert: showAlert = true } = {}) {
  if (!file) return { ok: true, message: "" };
  const isJpeg = file.type === "image/jpeg" || /\.(jpe?g)$/i.test(file.name);
  if (!isJpeg) {
    const message =
      "Format gambar harus JPG/JPEG. Silakan pilih file foto berformat .jpg atau .jpeg.";
    if (showAlert) window.alert(message);
    return { ok: false, message };
  }
  if (file.size > 5 * 1024 * 1024) {
    const message = "Ukuran foto maksimal 5 MB.";
    if (showAlert) window.alert(message);
    return { ok: false, message };
  }
  return { ok: true, message: "" };
}
