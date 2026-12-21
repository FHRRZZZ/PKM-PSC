// Sanitasi dasar untuk semua input teks dari client.
// - Menhilangkan karakter kontrol dan tag HTML/JS agar tidak ada XSS tersimpan.
// - Karena semua respons dikirim sebagai application/json dan dirender React
//   (auto-escape), sanitasi ini bertindak sebagai lapisan pertahanan tambahan.
const HTML_TAG = /<[^>]*>/g;
const HTML_TAG_DETECTION = /<[^>]*>/;
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const PROTO_LINK = /^\s*(?:javascript|data|vbscript):/i;

function sanitizeText(value) {
  if (value === null || value === undefined) return value;
  if (typeof value !== "string") return value;
  return value
    .replace(CONTROL_CHARS, "")
    .replace(HTML_TAG, "")
    .replace(PROTO_LINK, "")
    .trim();
}

// Menandai apakah string memuat karakter berbahaya sebelum dibersihkan,
// dipakai untuk mengirim peringatan ke client.
function hasRiskyContent(value) {
  return (
    typeof value === "string" &&
    (HTML_TAG_DETECTION.test(value) || PROTO_LINK.test(value))
  );
}

function containsRiskyContent(value) {
  if (typeof value === "string") return hasRiskyContent(value);
  if (Array.isArray(value)) return value.some(containsRiskyContent);
  if (value && typeof value === "object") {
    return Object.values(value).some(containsRiskyContent);
  }
  return false;
}

// Sanitasi mendalam: string dibersihkan, objek di-traversal.
function sanitizeDeep(value) {
  if (typeof value === "string") return sanitizeText(value);
  if (Array.isArray(value)) return value.map(sanitizeDeep);
  if (value && typeof value === "object") {
    const out = {};
    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith("$")) continue; // anti query-injection Mongo/SQL filter
      out[key] = sanitizeDeep(val);
    }
    return out;
  }
  return value;
}

// Middleware express: bersihkan body, dan beri tanda peringatan bila
// payload mengandung tag HTML/script yang dibuang.
function sanitizeRequest(req, res, next) {
  if (req.body && typeof req.body === "object") {
    const warned = containsRiskyContent(req.body);
    req.body = sanitizeDeep(req.body);
    req.sanitizationWarning = Boolean(req.sanitizationWarning || warned);
  }
  next();
}

module.exports = {
  sanitizeText,
  sanitizeDeep,
  sanitizeRequest,
  hasRiskyContent,
  containsRiskyContent,
};
