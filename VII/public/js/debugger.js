/**
 * MATRIX LEARNING — Maxi Debugger (Pemantau Error Runtime Ringan)
 * Menangkap error JavaScript, Promise rejection, console.error, dan kegagalan fetch API
 * tanpa mengganggu fungsi utama website.
 */

const DEBUG_KEY = "matrix_learning_debug_mode";
const MAX_LOGS = 15;

let initialized = false;
const bugLogs = [];
const listeners = new Set();

function getStorage() {
  try {
    return typeof window !== "undefined" && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function isDebugMode() {
  if (typeof window !== "undefined" && window.location?.search?.includes("debug=1")) {
    return true;
  }
  const st = getStorage();
  return st ? st.getItem(DEBUG_KEY) === "on" : false;
}

export function setDebugMode(enabled) {
  const next = Boolean(enabled);
  getStorage()?.setItem(DEBUG_KEY, next ? "on" : "off");
  return next;
}

export function getBugLogs() {
  return [...bugLogs];
}

export function clearBugLogs() {
  bugLogs.length = 0;
}

export function onBugDetected(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function recordBug(type, message, source = "") {
  const cleanMsg = String(message || "Error tidak diketahui").replace(/\s+/g, " ").trim().slice(0, 220);
  const cleanSrc = String(source || "").replace(window?.location?.origin || "", "").trim().slice(0, 120);
  if (!cleanMsg) return;

  // Hindari spam duplikat persis dalam 3 detik terakhir
  const now = Date.now();
  const prev = bugLogs[bugLogs.length - 1];
  if (prev && prev.type === type && prev.message === cleanMsg && now - prev.ts < 3000) {
    return;
  }

  const entry = {
    ts: now,
    time: new Date(now).toLocaleTimeString("id-ID", { hour12: false }),
    type,
    message: cleanMsg,
    source: cleanSrc,
    shortMsg: cleanMsg.length > 68 ? `${cleanMsg.slice(0, 68)}...` : cleanMsg,
  };

  bugLogs.push(entry);
  if (bugLogs.length > MAX_LOGS) bugLogs.shift();

  listeners.forEach((cb) => {
    try {
      cb(entry);
    } catch {}
  });
}

export function getCompactBugContext() {
  if (!bugLogs.length) return "";
  const recent = bugLogs.slice(-4);
  const lines = recent.map(
    (b) => `- [${b.time}] (${b.type}) ${b.message}${b.source ? ` @ ${b.source}` : ""}`
  );
  return `[LOG BUG TERDETEKSI DI WEBSITE]\n${lines.join("\n")}`.slice(0, 560);
}

export function initMaxiDebugger() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;

  // 1. Uncaught JavaScript errors
  window.addEventListener("error", (ev) => {
    const loc = ev.filename ? `${ev.filename}:${ev.lineno || 0}` : "";
    recordBug("JS Error", ev.message || "Script error", loc);
  });

  // 2. Unhandled Promise rejections
  window.addEventListener("unhandledrejection", (ev) => {
    const reason = ev.reason;
    const msg = reason instanceof Error ? reason.message : String(reason || "Promise ditolak");
    recordBug("Promise Error", msg);
  });

  // 3. console.error
  if (typeof console !== "undefined" && typeof console.error === "function") {
    const origError = console.error.bind(console);
    console.error = (...args) => {
      origError(...args);
      try {
        const text = args
          .map((a) => (a instanceof Error ? a.message : typeof a === "object" ? JSON.stringify(a) : String(a)))
          .join(" ");
        if (text) recordBug("Console Error", text);
      } catch {}
    };
  }

  // 4. Failed fetch requests (khusus API/aset lokal agar langsung tahu kode HTTP error)
  if (typeof window.fetch === "function") {
    const origFetch = window.fetch.bind(window);
    window.fetch = async (...args) => {
      const url = typeof args[0] === "string" ? args[0] : args[0]?.url || "";
      const isLocal = url.startsWith("/") || url.startsWith(window.location.origin);
      try {
        const res = await origFetch(...args);
        if (isLocal && !res.ok) {
          let detail = "";
          try {
            const cloned = res.clone();
            const ct = (cloned.headers.get("content-type") || "").toLowerCase();
            if (ct.includes("application/json")) {
              const j = await cloned.json();
              detail = j?.error ? `: ${j.error}` : "";
            }
          } catch {}
          recordBug(`HTTP ${res.status}`, `${url}${detail}`);
        }
        return res;
      } catch (err) {
        if (isLocal && err?.name !== "AbortError") {
          recordBug("Network Error", `${url} — ${err?.message || "Gagal terhubung"}`);
        }
        throw err;
      }
    };
  }
}
