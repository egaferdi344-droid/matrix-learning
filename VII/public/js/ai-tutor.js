/**
 * MATRIX LEARNING — Frontend AI Tutor & Asisten Robot Digital Lisan ("Maxi")
 * Menggunakan pengelola suara & mikrofon terpusat (`maxiVoice`) dengan state machine
 * eksplisit, 6 mode interaksi, pengaturan suara perempuan Indonesia, dan navigasi aman.
 * API key tidak pernah disimpan atau dikirim dari frontend.
 */

import { MODULES } from "/data/learning-content.js";
import { ICONS } from "./icons.js";
import {
  MAXI_STATES,
  VOICE_STYLES,
  GEMINI_MALE_VOICES,
  maxiVoice,
  getMaxiSvg,
  getVoicePrefs,
  saveVoicePrefs,
  cycleVoiceStyle,
  getIndonesianVoices,
  getVoiceQualityInfo,
  isSpeechInputSupported,
  isSpeechOutputSupported,
  testMaxiVoice,
} from "./fun.js";
import { renderMath, renderSafeAiText } from "./math-render.js";
import { getCompactLearningSummary } from "./progress.js";
import {
  initMaxiDebugger,
  isDebugMode,
  setDebugMode,
  getBugLogs,
  clearBugLogs,
  getCompactBugContext,
  onBugDetected,
} from "./debugger.js";

export const MAXI_MODES = [
  { id: "belajar", label: "Belajar Materi", placeholder: "Tanya konsep matriks yang ingin dipelajari pelan-pelan..." },
  { id: "tanya", label: "Ngobrol & Tanya", placeholder: "Ngobrol santai, bercanda, atau tanya apa aja ke Maxi..." },
  { id: "petunjuk", label: "Petunjuk Soal", placeholder: "Ceritakan soalnya, Maxi beri petunjuk tanpa bocorkan jawaban..." },
  { id: "periksa", label: "Periksa Jawaban", placeholder: "Tulis jawaban atau langkahmu agar Maxi periksa..." },
  { id: "latihan", label: "Latihan Bersama", placeholder: "Sebutkan topik latihan (mis. determinan 2x2) atau kirim jawabanmu..." },
  { id: "asisten", label: "Asisten Website", placeholder: "Mau cari modul, Matrix Lab, kuis, atau fitur tertentu?" },
];

const SAFE_NAV_ROUTE_RE = /^#\/(beranda|petunjuk|tujuan|materi\/[1-6]|matrix-lab|flashcard|kuis|evaluasi|progres|ai-tutor)$/;
const NAV_TAG_RE = /\[NAV:(#\/[a-z0-9/-]+)\|([^\]\n]{1,60})\]/g;

export async function checkTutorStatus() {
  try {
    const res = await fetch("/api/ai-tutor/status");
    if (!res.ok) return { configured: false, reason: "Tidak dapat menghubungi server." };
    return await res.json();
  } catch {
    return { configured: false, reason: "Server backend tidak terjangkau." };
  }
}

export async function askTutor(
  message,
  moduleId = "",
  history = [],
  screenContext = "",
  mode = "tanya",
  learningSummary = ""
) {
  const response = await fetch("/api/ai-tutor", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message,
      moduleId,
      history,
      screenContext,
      mode,
      learningSummary,
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "Gagal menghubungi AI Tutor.");
  }
  return data.answer;
}

/**
 * Memisahkan kalimat yang sudah utuh dari buffer teks streaming
 * (aman terhadap blok rumus $...$ dan tag [NAV:...]) agar TTS bisa langsung mulai bicara pada kalimat ke-1.
 */
function extractReadySentences(buffer) {
  const sentences = [];
  let start = 0;
  let inDollar = false;
  let bracketDepth = 0;

  for (let i = 0; i < buffer.length; i++) {
    const ch = buffer[i];
    if (ch === "$" && buffer[i - 1] !== "\\") {
      inDollar = !inDollar;
      continue;
    }
    if (!inDollar) {
      if (ch === "[") bracketDepth++;
      else if (ch === "]" && bracketDepth > 0) bracketDepth--;
    }
    if (inDollar || bracketDepth > 0) continue;

    const isEndPunct = (ch === "." || ch === "!" || ch === "?") && /\s/.test(buffer[i + 1] || "");
    const isNewline = ch === "\n";
    if (isEndPunct || isNewline) {
      // Hindari memotong angka desimal atau penomoran singkat seperti "1. "
      const candidate = buffer.slice(start, i + 1).trim();
      const isNumberPrefix = /^\d+\.$/.test(candidate);
      if (!isNumberPrefix && candidate.length >= 95) {
        sentences.push(candidate);
        start = i + 1;
      }
    }
  }

  return {
    sentences,
    remainder: buffer.slice(start),
  };
}

/**
 * Streaming percakapan ke /api/ai-tutor (NDJSON) agar kata pertama langsung tampil
 * dan kalimat pertama langsung dikirim ke TTS sebelum sisa kalimat selesai dibuat.
 */
export async function askTutorStream({
  message,
  moduleId = "",
  history = [],
  screenContext = "",
  mode = "tanya",
  learningSummary = "",
  onDelta,
}) {
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  let idleTimer = null;
  let timedOut = false;
  const armTimeout = (ms = 26000) => {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      timedOut = true;
      try { controller?.abort(); } catch {}
    }, ms);
  };
  armTimeout(26000);

  let response;
  try {
    response = await fetch("/api/ai-tutor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message,
        moduleId,
        history,
        screenContext,
        mode,
        learningSummary,
        stream: true,
      }),
      signal: controller?.signal,
    });
  } catch (err) {
    clearTimeout(idleTimer);
    if (timedOut || err?.name === "AbortError") {
      throw new Error("Waktu tunggu jawaban AI habis. Coba kirim ulang pertanyaanmu ya.");
    }
    throw err;
  }

  try {
    const ct = (response.headers?.get?.("content-type") || "").toLowerCase();
    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || "Gagal menghubungi AI Tutor.");
    }

    if (!ct.includes("application/x-ndjson") || !response.body?.getReader) {
      const data = await response.json().catch(() => ({}));
      if (data.error) throw new Error(data.error);
      const ans = data.answer || "";
      if (ans) onDelta?.(ans, ans);
      return ans;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let lineBuf = "";
    let fullText = "";

    const processLine = (line) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      let evt;
      try {
        evt = JSON.parse(trimmed);
      } catch {
        return;
      }
      if (evt.type === "error") {
        throw new Error(evt.error || "Kendala saat streaming jawaban AI.");
      }
      if (evt.type === "delta" && evt.text) {
        fullText += evt.text;
        onDelta?.(evt.text, fullText);
      } else if (evt.type === "done" && typeof evt.answer === "string" && !fullText) {
        fullText = evt.answer;
        onDelta?.(fullText, fullText);
      }
    };

    while (true) {
      armTimeout(20000);
      const { done, value } = await reader.read();
      if (done) break;
      lineBuf += decoder.decode(value, { stream: true });
      let nlIdx;
      while ((nlIdx = lineBuf.indexOf("\n")) !== -1) {
        const line = lineBuf.slice(0, nlIdx);
        lineBuf = lineBuf.slice(nlIdx + 1);
        processLine(line);
      }
    }
    lineBuf += decoder.decode();
    if (lineBuf.trim()) processLine(lineBuf);

    return fullText.trim() || "Maaf, aku belum berhasil menyusun jawaban. Coba tanyakan sekali lagi ya.";
  } catch (err) {
    if (timedOut || err?.name === "AbortError") {
      throw new Error("Koneksi jawaban AI terhenti di tengah jalan. Coba tanya sekali lagi ya.");
    }
    throw err;
  } finally {
    clearTimeout(idleTimer);
  }
}

/**
 * Merender teks jawaban AI secara aman (tanpa innerHTML mentah)
 * sekaligus mengubah tag navigasi [NAV:#/rute|Label] yang valid menjadi tombol navigasi.
 */
function renderAiMessageContent(targetEl, rawText) {
  const navActions = [];
  const cleaned = String(rawText || "").replace(NAV_TAG_RE, (_full, route, label) => {
    const safeRoute = String(route || "").trim();
    const safeLabel = String(label || "").trim();
    if (SAFE_NAV_ROUTE_RE.test(safeRoute) && safeLabel && navActions.length < 3) {
      navActions.push({ route: safeRoute, label: safeLabel });
    }
    return "";
  }).replace(/\n{3,}/g, "\n\n").trim();

  const textWrap = document.createElement("div");
  renderSafeAiText(textWrap, cleaned || rawText);
  targetEl.appendChild(textWrap);

  if (navActions.length) {
    const navBar = document.createElement("div");
    navBar.className = "ai-nav-actions";
    navActions.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ai-nav-btn";
      btn.textContent = item.label;
      btn.addEventListener("click", () => {
        window.location.hash = item.route;
      });
      navBar.appendChild(btn);
    });
    targetEl.appendChild(navBar);
  }
}

const STARTER_PROMPTS = [
  { mode: "belajar", text: "Jelaskan perbedaan matriks datar dan matriks baris dengan contoh gampang." },
  { mode: "tanya", text: "Kenapa perkalian dua matriks tidak selalu bisa dilakukan?" },
  { mode: "petunjuk", text: "Beri petunjuk bertahap cara menghitung determinan 3×3 pakai Metode Sarrus." },
  { mode: "latihan", text: "Kasih aku 1 soal latihan determinan matriks 2×2 dong!" },
  { mode: "asisten", text: "Aku bingung mulai belajar dari mana, bantu arahkan fitur di website ini." },
];

let unsubscribeFullPageVoice = null;

/* ==========================================================================
   Halaman Penuh AI Tutor (#/ai-tutor)
   ========================================================================== */

export function renderAiTutorPage(container, progress = null) {
  // Hentikan sesi mic/suara sebelumnya agar halaman penuh & floating tidak bentrok
  if (unsubscribeFullPageVoice) {
    unsubscribeFullPageVoice();
    unsubscribeFullPageVoice = null;
  }
  maxiVoice.stopAll();

  let isLoading = false;
  let activeMode = "tanya";
  let lastFailedMessage = null;
  let statusInfo = { configured: null, reason: "Memeriksa status..." };
  let prefs = getVoicePrefs();
  const chatHistory = [];

  container.innerHTML = `
    <div class="page-banner bg-matrix-grid" style="--mod-accent:var(--sky);--mod-tint:var(--sky-soft);">
      <div class="banner-grid">
        <div>
          <div class="banner-meta">
            <span class="badge badge-blue">Guru Virtual &amp; Asisten Website</span>
            <span class="badge" id="tutor-status-badge">Memeriksa koneksi...</span>
          </div>
          <h2>AI Tutor — Belajar Bareng Maxi</h2>
          <p>Pilih mode belajar di bawah, lalu ketik atau tekan <strong>Bicara</strong>. Maxi siap menjelaskan materi, memberi petunjuk soal tanpa membocorkan jawaban, memeriksa langkahmu, dan membantu navigasi website.</p>
        </div>
        <div style="display:flex;justify-content:center;" id="tutor-banner-maxi">${getMaxiSvg("happy", 104)}</div>
      </div>
    </div>

    <div id="tutor-config-alert" hidden class="callout-definition warning" style="margin-bottom:20px;">
      <div class="callout-label">${ICONS.alert} AI Tutor Belum Dikonfigurasi</div>
      <p id="tutor-config-msg">Pengelola belum mengatur <code>GEMINI_API_KEY</code> pada file <code>.env</code> di server (mendukung Google AI Studio Free Tier). Fitur ini tidak menggunakan chatbot palsu.</p>
    </div>

    <div class="robot-stage" id="tutor-robot-stage">
      <div id="tutor-stage-avatar">${getMaxiSvg("happy", 64)}</div>
      <div class="robot-stage-status">
        <div class="robot-stage-title" id="tutor-robot-title">Maxi siap menemani belajar!</div>
        <div class="robot-stage-sub" id="tutor-robot-sub">Pilih mode, lalu klik Bicara atau ketik pertanyaanmu di bawah.</div>
      </div>
      <div class="voice-eq" id="tutor-voice-eq" aria-hidden="true">
        <span></span><span></span><span></span><span></span>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
        <button type="button" class="btn btn-secondary btn-sm" id="tutor-stop-voice-btn" hidden>Hentikan Suara</button>
        <button type="button" class="voice-toggle-pill ${prefs.wakeModeEnabled ? "on" : ""}" id="tutor-wake-toggle" aria-pressed="${prefs.wakeModeEnabled}" title="Tetap menyimak setelah Maxi selesai menjawab">
          ${ICONS.mic}<span>Mic Lanjut: ${prefs.wakeModeEnabled ? "Aktif" : "Mati"}</span>
        </button>
        <button type="button" class="voice-toggle-pill ${prefs.autoSpeak ? "on" : ""}" id="tutor-voice-toggle" aria-pressed="${prefs.autoSpeak}">
          ${ICONS.volumeOn}<span>Suara: ${prefs.autoSpeak ? "Aktif" : "Mati"}</span>
        </button>
      </div>
    </div>

    <details class="voice-settings-panel" id="tutor-voice-settings">
      <summary>Pengaturan Suara Maxi <span class="badge" id="tutor-voice-summary-badge">${prefs.ttsEngine === "gemini" ? `Gemini · ${prefs.geminiVoice}` : "Browser"} · ${VOICE_STYLES[prefs.voiceStyle]?.label || "Ceria"}</span></summary>
      <div class="voice-settings-body">
        <div class="voice-setting-row">
          <label for="tutor-voice-select">Pilihan Suara Maxi (Gemini Cowok / Browser)</label>
          <select id="tutor-voice-select" class="dim-select"></select>
          <small id="tutor-voice-note" style="color:var(--text-secondary);"></small>
        </div>
        <div class="voice-setting-grid">
          <div class="voice-setting-row">
            <label for="tutor-style-select">Gaya Bicara</label>
            <select id="tutor-style-select" class="dim-select">
              ${Object.entries(VOICE_STYLES)
                .map(([k, v]) => `<option value="${k}" ${prefs.voiceStyle === k ? "selected" : ""}>${v.label}</option>`)
                .join("")}
            </select>
          </div>
          <div class="voice-setting-row">
            <label for="tutor-rate-range">Kecepatan Bicara (<span id="tutor-rate-val">${prefs.rate.toFixed(2)}×</span>)</label>
            <input type="range" id="tutor-rate-range" min="0.85" max="1.4" step="0.05" value="${prefs.rate}" />
          </div>
        </div>
        <div class="voice-setting-checks">
          <label class="voice-check-label">
            <input type="checkbox" id="tutor-proactive-voice-check" ${prefs.proactiveVoice ? "checked" : ""} />
            <span>Izinkan suara proaktif Maxi saat muncul notifikasi belajar (default: mati)</span>
          </label>
          <label class="voice-check-label">
            <input type="checkbox" id="tutor-fallback-browser-check" ${prefs.allowBrowserFallback ? "checked" : ""} />
            <span>Izinkan fallback ke suara browser bila Gemini TTS sibuk/offline (default: mati)</span>
          </label>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
          <button type="button" class="btn btn-secondary btn-sm" id="tutor-test-voice-btn">${ICONS.volumeOn}<span>Uji Suara</span></button>
          <button type="button" class="btn btn-secondary btn-sm" id="tutor-settings-stop-btn">Hentikan Suara</button>
        </div>
      </div>
    </details>

    <div class="tutor-shell">
      <div class="chat-panel">
        <div class="chat-status-bar">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <label for="tutor-module-select" style="font-weight:600;">Fokus modul:</label>
            <select id="tutor-module-select" class="dim-select">
              <option value="">Semua modul (otomatis)</option>
              ${MODULES.map((m) => `<option value="${m.id}">Modul ${m.code}: ${m.shortTitle}</option>`).join("")}
            </select>
          </div>
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn btn-secondary btn-sm" id="tutor-clear-btn">Bersihkan</button>
          </div>
        </div>

        <div class="mode-chip-bar" id="tutor-mode-bar" role="group" aria-label="Mode interaksi Maxi">
          ${MAXI_MODES.map(
            (m) =>
              `<button type="button" class="mode-chip ${m.id === activeMode ? "active" : ""}" data-mode="${m.id}" aria-pressed="${m.id === activeMode}">${m.label}</button>`
          ).join("")}
        </div>

        <div class="chat-messages" id="chat-messages" aria-live="polite">
          <div class="empty-state" id="chat-empty">
            ${ICONS.message}
            <p style="margin:6px 0 0;font-size:0.88rem;">Belum ada percakapan. Pilih mode di atas, lalu tekan <strong>Bicara</strong> atau ketik pertanyaanmu!</p>
          </div>
        </div>

        <form class="chat-input-form" id="chat-form">
          <button type="button" class="mic-btn" id="tutor-mic-btn" aria-label="Tanya dengan suara" title="Tanya secara lisan">
            ${ICONS.mic}<span>Bicara</span>
          </button>
          <label for="chat-input" class="sr-only">Tulis pertanyaan untuk AI Tutor</label>
          <textarea id="chat-input" rows="1" maxlength="4000" placeholder="${MAXI_MODES[1].placeholder}"></textarea>
          <button type="submit" class="btn btn-primary" id="chat-send-btn">${ICONS.send}<span>Kirim</span></button>
        </form>
      </div>

      <aside class="visual-box">
        <div class="visual-box-title"><span>Contoh Pertanyaan</span></div>
        ${STARTER_PROMPTS.map(
          (p) => `<button type="button" class="prompt-chip" data-mode="${p.mode}">${p.text}</button>`
        ).join("")}
        <div style="margin-top:16px;padding-top:12px;border-top:1px solid var(--border);">
          <div style="font-size:0.78rem;font-weight:700;color:var(--text);margin-bottom:6px;">Contekan Rumus Cepat <span class="badge" style="font-size:0.65rem;">Offline · Bukan AI</span></div>
          <details class="reveal-box" style="margin-top:6px;"><summary style="font-size:0.78rem;">Ordo &amp; Indeks</summary><div class="reveal-body" style="font-size:0.8rem;">Ordo $(b \\times k)$ = baris × kolom. Elemen $m_{b,k}$ ada di baris $b$, kolom $k$.</div></details>
          <details class="reveal-box" style="margin-top:6px;"><summary style="font-size:0.78rem;">Syarat Perkalian $AB$</summary><div class="reveal-body" style="font-size:0.8rem;">Kolom $A$ = baris $B$. Hasil $A_{a\\times b} B_{b\\times c} = AB_{a\\times c}$.</div></details>
          <details class="reveal-box" style="margin-top:6px;"><summary style="font-size:0.78rem;">Determinan 2×2 &amp; Sarrus</summary><div class="reveal-body" style="font-size:0.8rem;">$2\\times 2$: $ad - bc$.<br/>$3\\times 3$: $(aei+bfg+cdh)-(ceg+bdi+afh)$.</div></details>
          <details class="reveal-box" style="margin-top:6px;"><summary style="font-size:0.78rem;">Invers &amp; Adjoin</summary><div class="reveal-body" style="font-size:0.8rem;">$P^{-1} = \\frac{1}{\\det(P)}\\text{Adj}(P)$, syarat $\\det(P)\\neq 0$. $\\text{Adj}(P)=(K_{ij})^T$.</div></details>
        </div>
        <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border);font-size:0.76rem;color:var(--text-secondary);">
          Verifikasi perhitungan numerik langsung di <a href="#/matrix-lab">Matrix Lab</a>.
        </div>
      </aside>
    </div>
  `;

  const msgList = container.querySelector("#chat-messages");
  const form = container.querySelector("#chat-form");
  const input = container.querySelector("#chat-input");
  const sendBtn = container.querySelector("#chat-send-btn");
  const micBtn = container.querySelector("#tutor-mic-btn");
  const modSelect = container.querySelector("#tutor-module-select");
  const modeBar = container.querySelector("#tutor-mode-bar");
  const statusBadge = container.querySelector("#tutor-status-badge");
  const configAlert = container.querySelector("#tutor-config-alert");
  const configMsg = container.querySelector("#tutor-config-msg");
  const stageAvatar = container.querySelector("#tutor-stage-avatar");
  const bannerMaxi = container.querySelector("#tutor-banner-maxi");
  const robotTitle = container.querySelector("#tutor-robot-title");
  const robotSub = container.querySelector("#tutor-robot-sub");
  const voiceEq = container.querySelector("#tutor-voice-eq");
  const wakeToggle = container.querySelector("#tutor-wake-toggle");
  const voiceToggle = container.querySelector("#tutor-voice-toggle");
  const stopVoiceBtn = container.querySelector("#tutor-stop-voice-btn");
  const voiceSelect = container.querySelector("#tutor-voice-select");
  const voiceNote = container.querySelector("#tutor-voice-note");
  const styleSelect = container.querySelector("#tutor-style-select");
  const rateRange = container.querySelector("#tutor-rate-range");
  const rateVal = container.querySelector("#tutor-rate-val");
  const summaryBadge = container.querySelector("#tutor-voice-summary-badge");
  const proactiveCheck = container.querySelector("#tutor-proactive-voice-check");
  const fallbackBrowserCheck = container.querySelector("#tutor-fallback-browser-check");
  const testVoiceBtn = container.querySelector("#tutor-test-voice-btn");
  const settingsStopBtn = container.querySelector("#tutor-settings-stop-btn");

  function setRobotMood(mood, title, sub) {
    if (!container.isConnected) return;
    stageAvatar.innerHTML = getMaxiSvg(mood, 64);
    bannerMaxi.innerHTML = getMaxiSvg(mood, 104);
    if (title) robotTitle.textContent = title;
    if (sub) robotSub.textContent = sub;
    voiceEq.classList.remove("active", "listening");
    if (mood === "speaking") voiceEq.classList.add("active");
    if (mood === "listening") voiceEq.classList.add("listening");
    stopVoiceBtn.hidden = mood !== "speaking";
  }

  function populateVoiceList() {
    if (!container.isConnected) return;
    prefs = getVoicePrefs();
    const idVoices = getIndonesianVoices();
    const quality = getVoiceQualityInfo();
    voiceSelect.innerHTML = "";

    const geminiGroup = document.createElement("optgroup");
    geminiGroup.label = "Model Suara Gemini (Cowok Natural)";
    GEMINI_MALE_VOICES.forEach((gv) => {
      const opt = document.createElement("option");
      opt.value = `gemini:${gv.id}`;
      opt.textContent = gv.label;
      if (prefs.ttsEngine === "gemini" && prefs.geminiVoice === gv.id) opt.selected = true;
      geminiGroup.appendChild(opt);
    });
    voiceSelect.appendChild(geminiGroup);

    const browserGroup = document.createElement("optgroup");
    browserGroup.label = "Fallback Suara Perangkat (Offline)";
    const autoOpt = document.createElement("option");
    autoOpt.value = "browser:";
    autoOpt.textContent = quality.chosenName
      ? `Browser Otomatis (${quality.chosenName})`
      : "Browser Default";
    if (prefs.ttsEngine === "browser" && !prefs.voiceName) autoOpt.selected = true;
    browserGroup.appendChild(autoOpt);

    idVoices.forEach((v) => {
      const opt = document.createElement("option");
      opt.value = `browser:${v.name}`;
      opt.textContent = `${v.name} (${v.lang})`;
      if (prefs.ttsEngine === "browser" && prefs.voiceName === v.name) opt.selected = true;
      browserGroup.appendChild(opt);
    });
    voiceSelect.appendChild(browserGroup);

    voiceNote.textContent =
      prefs.ttsEngine === "gemini"
        ? `Menggunakan model Gemini TTS suara cowok (${prefs.geminiVoice}). Otomatis fallback ke suara browser jika offline.`
        : quality.note;
  }

  function updateSummaryBadge() {
    prefs = getVoicePrefs();
    const engineLabel = prefs.ttsEngine === "gemini" ? `Gemini · ${prefs.geminiVoice}` : "Browser";
    summaryBadge.textContent = `${engineLabel} · ${VOICE_STYLES[prefs.voiceStyle]?.label || "Ceria"}`;
  }

  populateVoiceList();
  if (typeof window !== "undefined" && window.speechSynthesis) {
    const onVoicesChanged = () => {
      if (!container.isConnected) {
        window.speechSynthesis.removeEventListener?.("voiceschanged", onVoicesChanged);
        return;
      }
      populateVoiceList();
    };
    window.speechSynthesis.addEventListener?.("voiceschanged", onVoicesChanged);
  }

  // Sinkronisasi UI dengan state machine `maxiVoice`
  unsubscribeFullPageVoice = maxiVoice.subscribe((state) => {
    if (!container.isConnected) {
      if (unsubscribeFullPageVoice) {
        unsubscribeFullPageVoice();
        unsubscribeFullPageVoice = null;
      }
      return;
    }
    const isLiveMic = maxiVoice.isWakeListening?.() || state === MAXI_STATES.LISTENING;
    if (state === MAXI_STATES.SPEAKING) {
      const dbg = maxiVoice.getTtsDebugStatus?.();
      const subMsg =
        dbg?.mode === "browser-fallback"
          ? `Fallback suara browser (${dbg.detail}).`
          : dbg?.mode === "gemini"
          ? `Suara Gemini (${dbg.detail}) aktif.`
          : "Kamu bisa klik Hentikan Suara kapan saja.";
      if (voiceNote && dbg?.mode === "browser-fallback") {
        voiceNote.textContent = `Catatan: Gemini TTS gagal (${dbg.detail}), sementara memakai suara browser.`;
      } else if (voiceNote && dbg?.mode === "gemini") {
        voiceNote.textContent = `Aktif menggunakan suara cowok Gemini (${getVoicePrefs().geminiVoice} · ${dbg.detail}).`;
      }
      setRobotMood("speaking", "Maxi sedang berbicara...", subMsg);
      micBtn.classList.toggle("recording", Boolean(isLiveMic));
      micBtn.querySelector("span").textContent = isLiveMic ? "Mic Aktif" : "Bicara";
    } else if (state === MAXI_STATES.LISTENING) {
      setRobotMood("listening", "Maxi sedang mendengarkan...", "Ucapkan pertanyaanmu dengan jelas (Bahasa Indonesia).");
      micBtn.classList.add("recording");
      micBtn.querySelector("span").textContent = "Dengar...";
    } else if (state === MAXI_STATES.THINKING) {
      setRobotMood("thinking", "Maxi sedang berpikir...", "Menyusun penjelasan sesuai mode & materi matriks...");
      micBtn.classList.toggle("recording", Boolean(isLiveMic));
      micBtn.querySelector("span").textContent = isLiveMic ? "Mic Aktif" : "Bicara";
    } else if (state === MAXI_STATES.ERROR) {
      setRobotMood("encourage", "Ups, ada kendala sebentar.", "Coba lagi atau ketik pertanyaanmu di bawah.");
      micBtn.classList.toggle("recording", Boolean(isLiveMic));
      micBtn.querySelector("span").textContent = isLiveMic ? "Mic Aktif" : "Bicara";
    } else if (isLiveMic) {
      const dbg = maxiVoice.getTtsDebugStatus?.();
      if (voiceNote && dbg?.mode === "gemini-error") {
        voiceNote.textContent = `Suara Gemini belum bisa diputar (${dbg.detail}). Teks tetap muncul, klik Bacakan untuk coba ulang.`;
      }
      setRobotMood("listening", "Mic aktif — silakan lanjut bicara!", "Langsung ucapkan pertanyaan berikutnya, atau klik Mic Aktif untuk berhenti.");
      micBtn.classList.add("recording");
      micBtn.querySelector("span").textContent = "Mic Aktif";
    } else {
      const dbg = maxiVoice.getTtsDebugStatus?.();
      if (voiceNote && dbg?.mode === "gemini-error") {
        voiceNote.textContent = `Suara Gemini belum bisa diputar (${dbg.detail}). Teks tetap muncul, klik Bacakan untuk coba ulang.`;
      }
      setRobotMood("happy", "Maxi siap menemani belajar!", "Pilih mode, lalu klik Bicara atau ketik pertanyaanmu di bawah.");
      micBtn.classList.remove("recording");
      micBtn.querySelector("span").textContent = "Bicara";
    }
  });

  function setActiveMode(nextMode) {
    const found = MAXI_MODES.find((m) => m.id === nextMode);
    if (!found) return;
    activeMode = found.id;
    modeBar.querySelectorAll(".mode-chip").forEach((btn) => {
      const isAct = btn.dataset.mode === activeMode;
      btn.classList.toggle("active", isAct);
      btn.setAttribute("aria-pressed", String(isAct));
    });
    input.placeholder = found.placeholder;
  }

  modeBar.addEventListener("click", (e) => {
    const btn = e.target.closest(".mode-chip");
    if (!btn) return;
    setActiveMode(btn.dataset.mode);
  });

  function speakReply(text) {
    if (!isSpeechOutputSupported()) return;
    maxiVoice.speak(text);
  }

  function appendMessage(role, text, showRetry = false) {
    container.querySelector("#chat-empty")?.remove();
    const div = document.createElement("div");
    div.className = `chat-msg ${role}`;
    if (role === "assistant") {
      renderAiMessageContent(div, text);

      if (isSpeechOutputSupported() && text && text !== "Sedang menyusun jawaban...") {
        const speakBtn = document.createElement("button");
        speakBtn.type = "button";
        speakBtn.className = "msg-speak-btn";
        speakBtn.innerHTML = `${ICONS.volumeOn}<span>Bacakan</span>`;
        speakBtn.addEventListener("click", () => speakReply(text));
        div.appendChild(speakBtn);
      }
    } else {
      div.textContent = text;
    }
    if (showRetry) {
      const retryBtn = document.createElement("button");
      retryBtn.type = "button";
      retryBtn.className = "btn btn-secondary btn-sm";
      retryBtn.style.marginTop = "8px";
      retryBtn.style.display = "block";
      retryBtn.textContent = "Coba Lagi";
      retryBtn.addEventListener("click", () => {
        if (lastFailedMessage) submitMessage(lastFailedMessage, false);
      });
      div.appendChild(retryBtn);
    }
    msgList.appendChild(div);
    msgList.scrollTop = msgList.scrollHeight;
    return div;
  }

  async function submitMessage(text, fromVoice = false) {
    const trimmed = String(text || "").trim();
    if (!trimmed || isLoading) return;
    if (trimmed.length > 4000) {
      appendMessage("error", "Pesan terlalu panjang. Maksimal 4000 karakter.");
      return;
    }

    maxiVoice.stopSpeech();
    maxiVoice.stopManualRecognition();
    isLoading = true;
    sendBtn.disabled = true;
    sendBtn.querySelector("span").textContent = "Mengirim...";
    lastFailedMessage = null;
    maxiVoice.setState(MAXI_STATES.THINKING);

    appendMessage("user", trimmed);
    input.value = "";

    const selectedMod = MODULES.find((m) => String(m.id) === String(modSelect.value));
    const basePageContext = selectedMod
      ? `Halaman: AI Tutor Penuh · Fokus: Modul ${selectedMod.code} (${selectedMod.shortTitle})`
      : "Halaman: AI Tutor Penuh (Semua Modul)";
    const bugCtx = isDebugMode() ? getCompactBugContext() : "";
    const pageContext = bugCtx ? `${basePageContext}\n${bugCtx}` : basePageContext;
    const learningSummary = progress ? getCompactLearningSummary(progress) : "";

    const loadingEl = appendMessage("assistant", "Sedang menyusun jawaban...");
    prefs = getVoicePrefs();
    const shouldSpeak = (prefs.autoSpeak || fromVoice) && isSpeechOutputSupported();
    const speechPipeline = shouldSpeak ? maxiVoice.createSpeechPipeline() : null;
    let ttsSentenceBuf = "";

    try {
      const answer = await askTutorStream({
        message: trimmed,
        moduleId: modSelect.value,
        history: chatHistory,
        screenContext: pageContext,
        mode: activeMode,
        learningSummary,
        onDelta: (delta, partialText) => {
          loadingEl.textContent = partialText.replace(/\[NAV:[^\]]+\]/g, "").trim();
          msgList.scrollTop = msgList.scrollHeight;
          if (speechPipeline) {
            ttsSentenceBuf += delta;
            const { sentences, remainder } = extractReadySentences(ttsSentenceBuf);
            ttsSentenceBuf = remainder;
            for (const s of sentences) {
              speechPipeline.pushText(s);
            }
          }
        },
      });

      loadingEl.textContent = "";
      renderAiMessageContent(loadingEl, answer);
      if (isSpeechOutputSupported() && answer) {
        const speakBtn = document.createElement("button");
        speakBtn.type = "button";
        speakBtn.className = "msg-speak-btn";
        speakBtn.innerHTML = `${ICONS.volumeOn}<span>Bacakan</span>`;
        speakBtn.addEventListener("click", () => speakReply(answer));
        loadingEl.appendChild(speakBtn);
      }
      msgList.scrollTop = msgList.scrollHeight;
      chatHistory.push({ role: "user", text: trimmed }, { role: "assistant", text: answer });
      if (chatHistory.length > 10) chatHistory.splice(0, chatHistory.length - 10);

      if (speechPipeline) {
        if (ttsSentenceBuf.trim()) {
          speechPipeline.pushText(ttsSentenceBuf.trim());
        }
        speechPipeline.finishInput();
        // Jika teks sudah tampil tetapi audio masih disiapkan, jangan biarkan status tampak macet di "berpikir"
        if (maxiVoice.getState() === MAXI_STATES.THINKING) {
          setMood("happy", "Menyiapkan suara...");
        }
      } else {
        maxiVoice.setState(MAXI_STATES.IDLE);
      }
    } catch (err) {
      speechPipeline?.cancel();
      loadingEl.remove();
      lastFailedMessage = trimmed;
      maxiVoice.setState(MAXI_STATES.ERROR);
      appendMessage("error", err.message, statusInfo.configured !== false);
    } finally {
      isLoading = false;
      sendBtn.disabled = false;
      sendBtn.querySelector("span").textContent = "Kirim";
    }
  }

  function startFullPageHandsFree() {
    if (!isSpeechInputSupported()) {
      appendMessage("error", "Browser ini belum mendukung pengenalan suara. Gunakan Chrome atau Edge terbaru.");
      saveVoicePrefs({ wakeModeEnabled: false });
      wakeToggle.classList.remove("on");
      wakeToggle.setAttribute("aria-pressed", "false");
      wakeToggle.querySelector("span").textContent = "Mic Lanjut: Mati";
      return;
    }
    maxiVoice.startWake({
      onInterim: (txt) => {
        if (!isLoading) input.value = txt;
      },
      onFinal: (transcript) => {
        if (isLoading || !container.isConnected) return;
        const clean = transcript.replace(/^(?:hai\s+|halo\s+|hey\s+|oi\s+)?(?:maxi|maksi|maxy)\b[\s,.:!?]*/i, "").trim() || transcript;
        if (clean.length >= 2) {
          input.value = clean;
          submitMessage(clean, true);
        }
      },
      onFatalError: (msg) => {
        wakeToggle.classList.remove("on");
        wakeToggle.setAttribute("aria-pressed", "false");
        wakeToggle.querySelector("span").textContent = "Mic Lanjut: Mati";
        appendMessage("error", msg);
      },
    });
  }

  wakeToggle.addEventListener("click", () => {
    const next = !getVoicePrefs().wakeModeEnabled;
    prefs = saveVoicePrefs({ wakeModeEnabled: next });
    wakeToggle.classList.toggle("on", next);
    wakeToggle.setAttribute("aria-pressed", String(next));
    wakeToggle.querySelector("span").textContent = `Mic Lanjut: ${next ? "Aktif" : "Mati"}`;
    if (next) {
      startFullPageHandsFree();
    } else {
      maxiVoice.stopActiveRecognition({ keepWakeDesired: false });
    }
  });

  if (prefs.wakeModeEnabled && isSpeechInputSupported()) {
    startFullPageHandsFree();
  }

  voiceToggle.addEventListener("click", () => {
    prefs = saveVoicePrefs({ autoSpeak: !getVoicePrefs().autoSpeak });
    voiceToggle.classList.toggle("on", prefs.autoSpeak);
    voiceToggle.setAttribute("aria-pressed", String(prefs.autoSpeak));
    voiceToggle.querySelector("span").textContent = `Suara: ${prefs.autoSpeak ? "Aktif" : "Mati"}`;
    if (!prefs.autoSpeak) {
      maxiVoice.stopSpeech();
    }
  });

  stopVoiceBtn.addEventListener("click", () => maxiVoice.stopSpeech());
  settingsStopBtn.addEventListener("click", () => maxiVoice.stopSpeech());

  voiceSelect.addEventListener("change", () => {
    const val = voiceSelect.value || "";
    if (val.startsWith("gemini:")) {
      const gVoice = val.slice("gemini:".length) || "Puck";
      saveVoicePrefs({ ttsEngine: "gemini", geminiVoice: gVoice });
      voiceNote.textContent = `Menggunakan model Gemini TTS suara cowok (${gVoice}). Otomatis fallback ke suara browser jika offline.`;
    } else {
      const bName = val.startsWith("browser:") ? val.slice("browser:".length) : val;
      saveVoicePrefs({ ttsEngine: "browser", voiceName: bName });
      voiceNote.textContent = getVoiceQualityInfo().note;
    }
    updateSummaryBadge();
  });

  styleSelect.addEventListener("change", () => {
    saveVoicePrefs({ voiceStyle: styleSelect.value });
    updateSummaryBadge();
  });

  rateRange.addEventListener("input", () => {
    const val = Number(rateRange.value) || 1.0;
    rateVal.textContent = `${val.toFixed(2)}×`;
    saveVoicePrefs({ rate: val });
    updateSummaryBadge();
  });

  proactiveCheck.addEventListener("change", () => {
    saveVoicePrefs({ proactiveVoice: proactiveCheck.checked });
  });

  fallbackBrowserCheck?.addEventListener("change", () => {
    saveVoicePrefs({ allowBrowserFallback: fallbackBrowserCheck.checked });
  });

  testVoiceBtn.addEventListener("click", () => {
    if (!isSpeechOutputSupported()) {
      appendMessage("error", "Browser ini belum mendukung pembacaan suara (Speech Synthesis).");
      return;
    }
    testMaxiVoice();
  });

  micBtn.addEventListener("click", () => {
    maxiVoice.unlockAudio?.();
    if (!isSpeechInputSupported()) {
      appendMessage(
        "error",
        "Browser ini belum mendukung input suara (Speech Recognition). Gunakan Chrome atau Edge terbaru, atau ketik pertanyaanmu."
      );
      return;
    }
    if (maxiVoice.isWakeListening?.() || maxiVoice.getState() === MAXI_STATES.LISTENING) {
      maxiVoice.stopActiveRecognition({ keepWakeDesired: false });
      return;
    }
    // Gunakan mode ngobrol berkelanjutan agar setelah Maxi menjawab, mic tetap menyimak tanpa harus klik lagi
    startFullPageHandsFree();
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    maxiVoice.unlockAudio?.();
    submitMessage(input.value, false);
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      maxiVoice.unlockAudio?.();
      submitMessage(input.value, false);
    }
  });

  container.querySelectorAll(".prompt-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      if (chip.dataset.mode) setActiveMode(chip.dataset.mode);
      input.value = chip.textContent;
      input.focus();
    });
  });

  container.querySelector("#tutor-clear-btn").addEventListener("click", () => {
    maxiVoice.stopAll();
    chatHistory.length = 0;
    msgList.innerHTML = `<div class="empty-state" id="chat-empty">${ICONS.message}<p style="margin:6px 0 0;font-size:0.88rem;">Percakapan dibersihkan. Pilih mode lalu tekan <strong>Bicara</strong> atau ajukan pertanyaan baru.</p></div>`;
  });

  checkTutorStatus().then((st) => {
    if (!container.isConnected) return;
    statusInfo = st;
    if (st.configured) {
      const provLabel =
        st.provider === "gemini"
          ? st.dualApi
            ? "Gemini + OpenRouter"
            : "Google Gemini"
          : st.provider === "openrouter"
          ? "OpenRouter"
          : "OpenAI";
      statusBadge.textContent = `Siap (${provLabel})`;
      statusBadge.className = "badge badge-success";
      configAlert.hidden = true;
    } else {
      statusBadge.textContent = "Belum dikonfigurasi";
      statusBadge.className = "badge badge-warning";
      configAlert.hidden = false;
      if (st.reason) configMsg.textContent = st.reason;
    }
    renderMath(container);
  });
}

/* ==========================================================================
   Floating Robot Companion ("Maxi") — Bersih, bisa diseret, terintegrasi
   dengan `maxiVoice` singleton tanpa loop suara atau konflik mikrofon.
   ========================================================================== */

export function initFloatingTutor(getProgress = null) {
  if (document.getElementById("floating-ai-wrap")) return { syncRoute() {} };
  initMaxiDebugger();

  let prefs = getVoicePrefs();
  let activeMode = "tanya";
  let currentRoute = "beranda";
  let isLoading = false;
  let statusChecked = false;
  let isConfigured = false;
  let currentModuleId = "";
  let currentPageLabel = "Beranda";
  let currentMood = "happy";
  let bubbleTimer = null;
  let lastStruggleAt = 0;
  let convoActiveUntil = 0;
  let wakeAwaitQuestion = false;
  let patrolPos = 0;
  let patrolDir = -1;
  const floatingHistory = [];

  const wrap = document.createElement("div");
  wrap.className = "floating-ai-wrap";
  wrap.id = "floating-ai-wrap";
  wrap.innerHTML = `
    <section class="floating-ai-panel" id="floating-ai-panel" role="dialog" aria-label="Ngobrol dengan Robot AI Maxi" hidden>
      <div class="floating-ai-head">
        <div class="floating-ai-head-info">
          <div id="floating-maxi-avatar">${getMaxiSvg("happy", 28)}</div>
          <div class="floating-ai-head-text">
            <div class="floating-ai-title">Maxi</div>
            <div class="floating-ai-sub" id="floating-ai-sub">Memeriksa...</div>
          </div>
        </div>
        <div class="floating-ai-head-actions">
          <button type="button" class="icon-btn floating-stop-mini" id="floating-stop-speech-chip" hidden title="Hentikan suara Maxi">Stop</button>
          <button type="button" class="icon-btn" id="floating-debug-btn" aria-label="Mode Debugger Maxi (pantau bug website)" aria-pressed="${isDebugMode()}" title="Mode Debugger (deteksi bug otomatis)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2l1.88 1.88"/><path d="M14.12 3.88L16 2"/><path d="M9 7.13v-1a3.003 3.003 0 1 1 6 0v1"/><path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6"/><path d="M12 20v-9"/><path d="M6.53 9C4.6 8.8 3 7.1 3 5"/><path d="M6 13H2"/><path d="M3 21c0-2.1 1.7-3.9 3.8-4"/><path d="M20.97 5c0 2.1-1.6 3.8-3.5 4"/><path d="M22 13h-4"/><path d="M17.2 17c2.1.1 3.8 1.9 3.8 4"/></svg>
          </button>
          <button type="button" class="icon-btn" id="floating-point-btn" aria-label="Tunjuk bagian layar agar Maxi melihatnya" aria-pressed="false" title="Tunjuk bagian layar">
            ${ICONS.target}
          </button>
          <button type="button" class="icon-btn floating-pill-btn" id="floating-wake-btn" aria-label="Toggle mode panggil nama Maxi" aria-pressed="${prefs.wakeModeEnabled}" title="Mode Panggil 'Maxi'">
            ${prefs.wakeModeEnabled ? "Panggil" : "Panggil"}
          </button>
          <button type="button" class="icon-btn floating-pill-btn" id="floating-style-btn" aria-label="Ganti gaya suara Maxi" title="Ganti gaya suara (Ceria / Hangat / Santai)">
            ${VOICE_STYLES[prefs.voiceStyle]?.label || "Ceria"}
          </button>
          <button type="button" class="icon-btn" id="floating-voice-toggle" aria-label="Toggle suara robot" aria-pressed="${prefs.autoSpeak}" title="Suara lisan otomatis">
            ${prefs.autoSpeak ? ICONS.volumeOn : ICONS.volumeOff}
          </button>
          <button type="button" class="icon-btn" id="floating-ai-clear" aria-label="Bersihkan obrolan" title="Bersihkan">
            ${ICONS.refresh}
          </button>
          <button type="button" class="icon-btn" id="floating-ai-close" aria-label="Tutup asisten AI" title="Tutup">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
      </div>

      <div class="floating-ai-notice" id="floating-ai-notice" hidden>
        <strong>AI Tutor belum dikonfigurasi.</strong> Pengelola perlu mengisi <code>GEMINI_API_KEY</code> di file <code>.env</code> server (Google AI Studio Free Tier). Tidak ada jawaban palsu.
      </div>

      <div class="mode-chip-bar compact" id="floating-mode-bar" role="group" aria-label="Mode interaksi Maxi">
        ${MAXI_MODES.map(
          (m) =>
            `<button type="button" class="mode-chip ${m.id === activeMode ? "active" : ""}" data-mode="${m.id}" aria-pressed="${m.id === activeMode}">${m.label}</button>`
        ).join("")}
      </div>

      <div class="floating-screen-bar" id="floating-screen-bar" hidden>
        <span class="floating-screen-text" id="floating-screen-text"></span>
        <button type="button" class="floating-screen-clear" id="floating-screen-clear" aria-label="Hapus sorotan layar">×</button>
      </div>

      <div class="floating-ai-messages" id="floating-ai-messages" aria-live="polite">
        <div class="chat-msg assistant" id="floating-ai-welcome">
          Hai! Aku Maxi. Kamu bebas ngobrol santai, bercanda, tanya apa aja, atau klik ikon target di atas buat bahas soal di layar!
        </div>
      </div>

      <form class="floating-ai-form" id="floating-ai-form">
        <button type="button" class="mic-btn" id="floating-mic-btn" aria-label="Tanya dengan suara" title="Tanya lisan">
          ${ICONS.mic}
        </button>
        <label for="floating-ai-input" class="sr-only">Tanya Maxi</label>
        <textarea id="floating-ai-input" rows="1" maxlength="4000" placeholder="Tanya lisan atau ketik di sini..."></textarea>
        <button type="submit" class="btn btn-primary btn-sm" id="floating-ai-send" aria-label="Kirim pertanyaan">${ICONS.send}</button>
      </form>
    </section>

    <div class="robot-companion-dock" id="robot-companion-dock">
      <div class="robot-bubble" id="robot-bubble">Hi aku Maxi</div>
      <button type="button" class="robot-avatar-btn" id="floating-ai-btn" aria-expanded="false" aria-controls="floating-ai-panel" aria-label="Robot Maxi — seret untuk memindahkan, klik untuk mengobrol">
        <div id="floating-btn-maxi">${getMaxiSvg("happy", 84)}</div>
      </button>
    </div>
  `;

  document.body.appendChild(wrap);

  const dock = wrap.querySelector("#robot-companion-dock");
  const panel = wrap.querySelector("#floating-ai-panel");
  const toggleBtn = wrap.querySelector("#floating-ai-btn");
  const bubbleEl = wrap.querySelector("#robot-bubble");
  const closeBtn = wrap.querySelector("#floating-ai-close");
  const clearBtn = wrap.querySelector("#floating-ai-clear");
  const debugBtn = wrap.querySelector("#floating-debug-btn");
  const pointBtn = wrap.querySelector("#floating-point-btn");
  const wakeBtn = wrap.querySelector("#floating-wake-btn");
  const styleBtn = wrap.querySelector("#floating-style-btn");
  const modeBar = wrap.querySelector("#floating-mode-bar");
  const screenBar = wrap.querySelector("#floating-screen-bar");
  const screenTextEl = wrap.querySelector("#floating-screen-text");
  const screenClearBtn = wrap.querySelector("#floating-screen-clear");
  const voiceBtn = wrap.querySelector("#floating-voice-toggle");
  const micBtn = wrap.querySelector("#floating-mic-btn");
  const stopSpeechChip = wrap.querySelector("#floating-stop-speech-chip");
  const notice = wrap.querySelector("#floating-ai-notice");
  const subEl = wrap.querySelector("#floating-ai-sub");
  const avatarEl = wrap.querySelector("#floating-maxi-avatar");
  const btnAvatarEl = wrap.querySelector("#floating-btn-maxi");
  const msgList = wrap.querySelector("#floating-ai-messages");
  const form = wrap.querySelector("#floating-ai-form");
  const input = wrap.querySelector("#floating-ai-input");
  const sendBtn = wrap.querySelector("#floating-ai-send");

  // Mode "Tunjuk di Layar" agar Maxi bisa melihat soal/rumus/teks yang ditunjuk pengguna
  let isPointingMode = false;
  let hoveredPointEl = null;
  let lockedPointEl = null;
  let pointedScreenContext = "";

  const POINTABLE_SELECTOR =
    ".quiz-card, .checkpoint-card, .example-card, .formula-panel, .callout-definition, .lab-card, .type-card, .table-wrap, .visual-box, .module-card, .flow-card, .content-section > p, .content-section li";

  function extractReadableElementText(el) {
    if (!el) return "";
    const clone = el.cloneNode(true);
    clone.querySelectorAll(".katex").forEach((k) => {
      const ann = k.querySelector('annotation[encoding="application/x-tex"]');
      if (ann && ann.textContent) {
        k.replaceWith(document.createTextNode(` $${ann.textContent.trim()}$ `));
      }
    });
    clone.querySelectorAll("details:not([open])").forEach((d) => d.remove());
    return (clone.textContent || "").replace(/\s+/g, " ").trim().slice(0, 1000);
  }

  function clearPointedTarget() {
    if (lockedPointEl) {
      lockedPointEl.classList.remove("maxi-pointed-target");
      lockedPointEl = null;
    }
    pointedScreenContext = "";
    screenBar.hidden = true;
    screenTextEl.textContent = "";
  }

  function setPointedTarget(el) {
    if (lockedPointEl) lockedPointEl.classList.remove("maxi-pointed-target");
    lockedPointEl = el;
    el.classList.add("maxi-pointed-target");
    const isQuizOrEval = Boolean(el.closest(".quiz-card, .checkpoint-card"));
    const raw = extractReadableElementText(el);
    pointedScreenContext = isQuizOrEval
      ? `[SOAL KUIS/LATIHAN YANG DITUNJUK — BIMBING BERTAHAP, JANGAN BOCORKAN JAWABAN AKHIR]\n${raw}`
      : raw;
    if (isQuizOrEval) setActiveMode("petunjuk");
    const preview = raw.length > 72 ? `${raw.slice(0, 72)}...` : raw;
    screenTextEl.textContent = `Maxi melihat: "${preview}"`;
    screenBar.hidden = false;
    showBubble("Oke, aku lihat bagian ini! Mau tanya apa?", 3500);
  }

  function stopPointingMode() {
    isPointingMode = false;
    document.body.classList.remove("maxi-pointing");
    pointBtn.setAttribute("aria-pressed", "false");
    if (hoveredPointEl) {
      hoveredPointEl.classList.remove("maxi-point-hover");
      hoveredPointEl = null;
    }
  }

  function findPointable(target) {
    if (!target || wrap.contains(target)) return null;
    const page = document.getElementById("page-container");
    if (!page || !page.contains(target)) return null;
    return target.closest(POINTABLE_SELECTOR);
  }

  document.addEventListener("pointermove", (e) => {
    if (!isPointingMode) return;
    const candidate = findPointable(e.target);
    if (candidate !== hoveredPointEl) {
      if (hoveredPointEl) hoveredPointEl.classList.remove("maxi-point-hover");
      hoveredPointEl = candidate;
      if (hoveredPointEl) hoveredPointEl.classList.add("maxi-point-hover");
    }
  });

  document.addEventListener(
    "click",
    (e) => {
      if (!isPointingMode) return;
      if (wrap.contains(e.target)) return;
      const candidate = findPointable(e.target);
      if (candidate) {
        e.preventDefault();
        e.stopPropagation();
        setPointedTarget(candidate);
        stopPointingMode();
        openPanel();
      } else {
        stopPointingMode();
      }
    },
    true
  );

  document.addEventListener("mouseup", () => {
    if (isPointingMode || wrap.hidden) return;
    const sel = window.getSelection?.();
    const txt = sel ? sel.toString().trim() : "";
    if (txt.length >= 6 && txt.length <= 600 && !wrap.contains(sel.anchorNode)) {
      const anchorEl = sel.anchorNode?.nodeType === 1 ? sel.anchorNode : sel.anchorNode?.parentElement;
      const isQuiz = Boolean(anchorEl?.closest?.(".quiz-card, .checkpoint-card"));
      pointedScreenContext = isQuiz
        ? `[TEKS SOAL KUIS YANG DISOROT — BIMBING BERTAHAP, JANGAN BOCORKAN JAWABAN]\n${txt}`
        : `[TEKS YANG DISOROT SISWA]\n${txt}`;
      const preview = txt.length > 72 ? `${txt.slice(0, 72)}...` : txt;
      screenTextEl.textContent = `Maxi melihat sorotan: "${preview}"`;
      screenBar.hidden = false;
    }
  });

  pointBtn.addEventListener("click", () => {
    if (isPointingMode) {
      stopPointingMode();
      return;
    }
    isPointingMode = true;
    document.body.classList.add("maxi-pointing");
    pointBtn.setAttribute("aria-pressed", "true");
    panel.hidden = true;
    toggleBtn.setAttribute("aria-expanded", "false");
    showBubble("Klik soal, rumus, atau teks di layar ya!", 0);
  });

  screenClearBtn.addEventListener("click", clearPointedTarget);

  // Drag & drop posisi bebas
  const POS_KEY = "matrix_learning_maxi_pos";
  let customPos = null;

  function applyCustomPos(pos) {
    if (!pos) return;
    const maxL = Math.max(8, window.innerWidth - 96);
    const maxT = Math.max(68, window.innerHeight - 104);
    const left = Math.min(maxL, Math.max(8, pos.left));
    const top = Math.min(maxT, Math.max(68, pos.top));
    customPos = { left, top };
    dock.style.right = "auto";
    dock.style.bottom = "auto";
    dock.style.left = `${left}px`;
    dock.style.top = `${top}px`;
  }

  try {
    const savedPos = JSON.parse(window.localStorage.getItem(POS_KEY) || "null");
    if (savedPos && Number.isFinite(savedPos.left) && Number.isFinite(savedPos.top)) {
      applyCustomPos(savedPos);
    }
  } catch {}

  window.addEventListener("resize", () => {
    if (customPos) applyCustomPos(customPos);
  });

  let dragState = null;
  let justDragged = false;

  toggleBtn.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const rect = dock.getBoundingClientRect();
    dragState = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origLeft: rect.left,
      origTop: rect.top,
      moved: false,
    };
    dock.style.transform = "translateX(0px)";
    patrolPos = 0;
    try { toggleBtn.setPointerCapture(e.pointerId); } catch {}
  });

  toggleBtn.addEventListener("pointermove", (e) => {
    if (!dragState || e.pointerId !== dragState.id) return;
    const dx = e.clientX - dragState.startX;
    const dy = e.clientY - dragState.startY;
    if (!dragState.moved && Math.hypot(dx, dy) > 6) {
      dragState.moved = true;
      dock.classList.add("dragging");
    }
    if (dragState.moved) {
      applyCustomPos({
        left: dragState.origLeft + dx,
        top: dragState.origTop + dy,
      });
    }
  });

  const finishDrag = (e) => {
    if (!dragState || e.pointerId !== dragState.id) return;
    const wasMoved = dragState.moved;
    try { toggleBtn.releasePointerCapture(e.pointerId); } catch {}
    dock.classList.remove("dragging");
    dragState = null;
    if (wasMoved) {
      justDragged = true;
      setTimeout(() => { justDragged = false; }, 120);
      if (customPos) {
        try { window.localStorage.setItem(POS_KEY, JSON.stringify(customPos)); } catch {}
      }
    }
  };

  toggleBtn.addEventListener("pointerup", finishDrag);
  toggleBtn.addEventListener("pointercancel", finishDrag);

  function defaultSub() {
    return isConfigured ? currentPageLabel : "Belum dikonfigurasi";
  }

  function showBubble(text, ms = 4200, helpTopic = "", extraAction = null) {
    if (!bubbleEl) return;
    bubbleEl.textContent = "";
    const msgSpan = document.createElement("span");
    msgSpan.textContent = text;
    bubbleEl.appendChild(msgSpan);

    if (helpTopic) {
      const br = document.createElement("br");
      const helpBtn = document.createElement("button");
      helpBtn.type = "button";
      helpBtn.className = "robot-bubble-help-btn";
      helpBtn.textContent = "Minta Bantuan Maxi";
      helpBtn.addEventListener("click", () => {
        openPanel();
        setActiveMode("belajar");
        send(`Aku agak kesulitan di bagian ${helpTopic}. Bisa bantu jelaskan pelan-pelan?`, false);
      });
      bubbleEl.appendChild(br);
      bubbleEl.appendChild(helpBtn);
    } else if (extraAction && extraAction.label && typeof extraAction.onClick === "function") {
      const br = document.createElement("br");
      const actBtn = document.createElement("button");
      actBtn.type = "button";
      actBtn.className = "robot-bubble-help-btn";
      actBtn.textContent = extraAction.label;
      actBtn.addEventListener("click", extraAction.onClick);
      bubbleEl.appendChild(br);
      bubbleEl.appendChild(actBtn);
    }

    bubbleEl.hidden = false;
    clearTimeout(bubbleTimer);
    if (ms > 0) {
      bubbleTimer = setTimeout(() => {
        if (currentMood === "happy" || currentMood === "listening") bubbleEl.hidden = true;
      }, ms);
    }
  }

  function setMood(mood, subText) {
    if (currentMood !== mood) {
      currentMood = mood;
      avatarEl.innerHTML = getMaxiSvg(mood, 28);
      btnAvatarEl.innerHTML = getMaxiSvg(mood, 82);
    }
    if (subText) subEl.textContent = subText;
  }

  function setActiveMode(nextMode) {
    const found = MAXI_MODES.find((m) => m.id === nextMode);
    if (!found) return;
    activeMode = found.id;
    modeBar.querySelectorAll(".mode-chip").forEach((btn) => {
      const isAct = btn.dataset.mode === activeMode;
      btn.classList.toggle("active", isAct);
      btn.setAttribute("aria-pressed", String(isAct));
    });
    input.placeholder = found.placeholder;
  }

  modeBar.addEventListener("click", (e) => {
    const btn = e.target.closest(".mode-chip");
    if (!btn) return;
    setActiveMode(btn.dataset.mode);
  });

  function syncVoiceButtons() {
    prefs = getVoicePrefs();
    voiceBtn.setAttribute("aria-pressed", String(prefs.autoSpeak));
    voiceBtn.innerHTML = prefs.autoSpeak ? ICONS.volumeOn : ICONS.volumeOff;
    styleBtn.textContent = VOICE_STYLES[prefs.voiceStyle]?.label || "Ceria";
    wakeBtn.setAttribute("aria-pressed", String(prefs.wakeModeEnabled));
    wakeBtn.textContent = "Panggil";
  }

  // Sinkronisasi state machine `maxiVoice` untuk Floating Maxi
  maxiVoice.subscribe((state) => {
    if (wrap.hidden) return;
    stopSpeechChip.hidden = state !== MAXI_STATES.SPEAKING;
    const isLiveMic = maxiVoice.isWakeListening?.() || state === MAXI_STATES.LISTENING;
    if (state === MAXI_STATES.SPEAKING) {
      const dbg = maxiVoice.getTtsDebugStatus?.();
      const subText =
        dbg?.mode === "browser-fallback"
          ? `Suara browser (${dbg.detail})`
          : dbg?.mode === "gemini"
          ? `Maxi berbicara (${dbg.detail})`
          : "Maxi sedang berbicara...";
      setMood("speaking", subText);
      micBtn.classList.toggle("recording", Boolean(isLiveMic));
    } else if (state === MAXI_STATES.LISTENING) {
      setMood("listening", "Maxi sedang mendengarkan...");
      micBtn.classList.add("recording");
    } else if (state === MAXI_STATES.THINKING) {
      setMood("thinking", "Maxi sedang berpikir...");
      micBtn.classList.toggle("recording", Boolean(isLiveMic));
    } else if (state === MAXI_STATES.ERROR) {
      setMood("encourage", defaultSub());
      micBtn.classList.toggle("recording", Boolean(isLiveMic));
    } else if (isLiveMic) {
      setMood("listening", !panel.hidden ? "Mic aktif · silakan lanjut bicara" : defaultSub());
      micBtn.classList.add("recording");
    } else {
      setMood("happy", defaultSub());
      micBtn.classList.remove("recording");
    }
  });

  // Patroli jalan santai saat panel tertutup & tidak sedang dalam sesi obrolan suara aktif
  setInterval(() => {
    const inActiveVoiceConvo = Date.now() < convoActiveUntil && maxiVoice.isConversationDesired?.();
    const canWalk =
      !wrap.hidden &&
      panel.hidden &&
      !isLoading &&
      !dragState &&
      !inActiveVoiceConvo &&
      currentMood === "happy" &&
      maxiVoice.getState() === MAXI_STATES.IDLE &&
      window.innerWidth > 540;
    if (!canWalk) {
      if (!dragState && dock.style.transform && dock.style.transform !== "translateX(0px)") {
        dock.style.transform = "translateX(0px)";
      }
      return;
    }

    const step = patrolDir * 48;
    patrolPos = Math.max(-96, Math.min(0, patrolPos + step));
    if (patrolPos <= -96) patrolDir = 1;
    if (patrolPos >= 0) patrolDir = -1;

    btnAvatarEl.innerHTML = getMaxiSvg("walk", 84);
    dock.style.transform = `translateX(${patrolPos}px)`;

    setTimeout(() => {
      if (currentMood === "happy" && !isLoading && panel.hidden && !dragState) {
        const pose = Math.random() > 0.65 ? "wave" : "happy";
        btnAvatarEl.innerHTML = getMaxiSvg(pose, 84);
        if (pose === "wave") {
          setTimeout(() => {
            if (currentMood === "happy" && !isLoading && !dragState) {
              btnAvatarEl.innerHTML = getMaxiSvg("happy", 84);
            }
          }, 1800);
        }
      }
    }, 2400);
  }, 5500);

  // Notifikasi proaktif VISUAL saja secara default (TIDAK berbicara sendiri tanpa izin eksplisit!)
  const proactiveLines = [
    "Lagi pelajari matriks nih! Klik aku kalau ada yang bikin bingung.",
    "Butuh petunjuk soal tanpa bocoran jawaban? Aku siap bantu!",
    "Semangat belajar! Mau latihan bareng atau cek jawaban?",
  ];
  let proIdx = 0;
  setInterval(() => {
    if (
      wrap.hidden ||
      !panel.hidden ||
      isLoading ||
      maxiVoice.getState() !== MAXI_STATES.IDLE ||
      currentMood !== "happy"
    ) {
      return;
    }
    const line = proactiveLines[proIdx % proactiveLines.length];
    proIdx++;
    showBubble(line, 4800);
    // Suara proaktif HANYA jika pengguna mengaktifkannya secara eksplisit di Pengaturan Suara
    if (getVoicePrefs().proactiveVoice && isSpeechOutputSupported()) {
      maxiVoice.speak(line);
    }
  }, 35000);

  // Deteksi otomatis saat siswa mengalami kesulitan (visual bubble + tombol bantuan)
  window.addEventListener("maxi:struggle", (ev) => {
    if (wrap.hidden || isLoading) return;
    const now = Date.now();
    if (now - lastStruggleAt < 10000) return;
    lastStruggleAt = now;

    const topic = ev.detail?.topic || currentPageLabel;
    const promptMsg = "Kelihatannya ada bagian yang tricky! Mau aku bantu jelasin pelan-pelan?";
    setMood("encourage", defaultSub());
    dock.style.transform = "translateX(0px)";
    showBubble(promptMsg, 8000, topic);
    if (getVoicePrefs().proactiveVoice && isSpeechOutputSupported()) {
      maxiVoice.speak(promptMsg);
    } else {
      setTimeout(() => {
        if (currentMood === "encourage" && !isLoading) setMood("happy", defaultSub());
      }, 3200);
    }
  });

  // Sembunyikan bubble awal "Hi aku Maxi" setelah 5 detik agar rapi
  bubbleTimer = setTimeout(() => {
    if (currentMood === "happy") bubbleEl.hidden = true;
  }, 5000);

  function appendMsg(role, text) {
    const div = document.createElement("div");
    div.className = `chat-msg ${role}`;
    if (role === "assistant") {
      renderAiMessageContent(div, text);
      if (isSpeechOutputSupported() && text && text !== "Maxi sedang berpikir...") {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "msg-speak-btn";
        b.innerHTML = `${ICONS.volumeOn}<span>Bacakan</span>`;
        b.addEventListener("click", () => maxiVoice.speak(text));
        div.appendChild(b);
      }
    } else {
      div.textContent = text;
    }
    msgList.appendChild(div);
    msgList.scrollTop = msgList.scrollHeight;
    return div;
  }

  function refreshStatus() {
    if (statusChecked) return;
    statusChecked = true;
    checkTutorStatus().then((st) => {
      isConfigured = Boolean(st.configured);
      notice.hidden = isConfigured;
      subEl.textContent = defaultSub();
    });
  }

  function openPanel() {
    dock.style.transform = "translateX(0px)";
    panel.hidden = false;
    toggleBtn.setAttribute("aria-expanded", "true");
    syncVoiceButtons();
    refreshStatus();
    setTimeout(() => input.focus(), 40);
  }

  function closePanel() {
    panel.hidden = true;
    toggleBtn.setAttribute("aria-expanded", "false");
    maxiVoice.stopManualRecognition();
    const hasActiveVoiceConvo = Date.now() < convoActiveUntil && maxiVoice.isConversationDesired?.();
    if (!getVoicePrefs().wakeModeEnabled && !hasActiveVoiceConvo) {
      maxiVoice.stopActiveRecognition({ keepWakeDesired: false });
    } else if (hasActiveVoiceConvo && !getVoicePrefs().wakeModeEnabled) {
      // Jaga obrolan suara tetap hidup saat user menutup jendela chat di tengah percakapan, disertai kontrol matikan 1 klik
      showBubble("Masih nyimak obrolanmu! Langsung tanya lagi aja.", 5500, "", {
        label: "Matikan Mic",
        onClick: () => {
          convoActiveUntil = 0;
          maxiVoice.stopActiveRecognition({ keepWakeDesired: false });
          showBubble("Mic dimatikan.", 2000);
        },
      });
    }
  }

  toggleBtn.addEventListener("click", () => {
    if (justDragged) return;
    if (panel.hidden) openPanel();
    else closePanel();
  });
  closeBtn.addEventListener("click", closePanel);

  // Mode Panggil "Maxi" (Opt-in eksplisit oleh pengguna, default MATI!)
  function enableWakeListening() {
    if (!isSpeechInputSupported()) {
      openPanel();
      appendMsg("error", "Browser ini belum mendukung pengenalan suara. Gunakan Chrome atau Edge terbaru.");
      saveVoicePrefs({ wakeModeEnabled: false });
      syncVoiceButtons();
      return;
    }
    if (currentRoute === "ai-tutor") return;

    maxiVoice.startWake({
      onInterim: (txt) => {
        if (!panel.hidden) {
          if (!isLoading) input.value = txt;
          return;
        }
        // Tampilkan tangkapan suara langsung di balon kata saat obrolan aktif walau jendela chat tertutup
        if (Date.now() < convoActiveUntil || /\b(?:maxi|maksi|maxy)\b/i.test(txt)) {
          setMood("listening", defaultSub());
          showBubble(`"${txt.slice(0, 48)}${txt.length > 48 ? "..." : ""}"`, 2800);
        }
      },
      onFinal: (transcript) => {
        if (isLoading || wrap.hidden) return;
        const wakeMatch = transcript.match(/\b(?:hai\s+|halo\s+|hey\s+|oi\s+)?(?:maxi|maksi|maxy)\b[\s,.:!?]*(.*)$/i);
        if (wakeMatch) {
          const rest = (wakeMatch[1] || "").trim();
          convoActiveUntil = Date.now() + 120000;
          if (rest.length >= 2) {
            // Biarkan panel tetap pada kondisi yang dipilih user (jangan buka paksa jendela AI Tutor)
            send(rest, true);
          } else {
            showBubble("Iya, ada apa nih? Langsung tanya aja!", 5000);
            if (getVoicePrefs().autoSpeak && isSpeechOutputSupported()) {
              maxiVoice.speak("Iya, ada apa nih? Langsung tanya aja!", {
                onEnd: () => {
                  convoActiveUntil = Date.now() + 120000;
                },
              });
            }
          }
          return;
        }
        // Selama panel terbuka ATAU jendela obrolan aktif (120 detik rolling setelah dipanggil/dijawab), lanjutkan respons untuk pertanyaan ke-2, ke-3, dst. walau jendela chat tertutup!
        if ((!panel.hidden || Date.now() < convoActiveUntil) && transcript.length >= 2) {
          convoActiveUntil = Date.now() + 120000;
          send(transcript, true);
        }
      },
      onFatalError: (msg) => {
        syncVoiceButtons();
        showBubble(msg, 5000);
        if (!panel.hidden) appendMsg("error", msg);
      },
    });
  }

  wakeBtn.addEventListener("click", () => {
    maxiVoice.unlockAudio?.();
    const next = !getVoicePrefs().wakeModeEnabled;
    saveVoicePrefs({ wakeModeEnabled: next });
    syncVoiceButtons();
    if (next) {
      convoActiveUntil = Date.now() + 120000;
      enableWakeListening();
      showBubble('Mode panggil aktif! Langsung ngobrol atau panggil "Hai Maxi".', 4000);
    } else {
      wakeAwaitQuestion = false;
      convoActiveUntil = 0;
      maxiVoice.stopActiveRecognition({ keepWakeDesired: false });
      showBubble('Mode panggil "Maxi" dimatikan.', 2500);
    }
  });

  styleBtn.addEventListener("click", () => {
    const next = cycleVoiceStyle();
    const label = VOICE_STYLES[next]?.label || next;
    syncVoiceButtons();
    const curPrefs = getVoicePrefs();
    if (curPrefs.ttsEngine === "gemini") {
      showBubble(`Gaya suara: ${label} (Gemini · ${curPrefs.geminiVoice})`, 3500);
    } else {
      const info = getVoiceQualityInfo();
      showBubble(`Gaya suara: ${label} (${info.chosenName || "Browser"})`, 3500);
    }
  });

  voiceBtn.addEventListener("click", () => {
    const next = !getVoicePrefs().autoSpeak;
    saveVoicePrefs({ autoSpeak: next });
    syncVoiceButtons();
    if (!next) maxiVoice.stopSpeech();
  });

  stopSpeechChip.addEventListener("click", () => {
    maxiVoice.stopSpeech();
  });

  // Mode Debugger Maxi: deteksi bug JS / API secara real-time & beri tahu pengguna
  let lastBugAlertAt = 0;
  debugBtn?.addEventListener("click", () => {
    const next = setDebugMode(!isDebugMode());
    debugBtn.setAttribute("aria-pressed", String(next));
    if (next) {
      const existing = getBugLogs();
      if (existing.length) {
        showBubble(`Mode Debugger aktif! Ada ${existing.length} catatan error.`, 6500, "", {
          label: "Analisis Bug",
          onClick: () => {
            openPanel();
            send("Tolong analisis bug/error yang baru saja terdeteksi di website ini dan jelaskan cara memperbaikinya secara singkat.", false);
          },
        });
      } else {
        showBubble("Mode Debugger aktif! Kalau ada bug/error, aku langsung kasih tahu ya.", 4200);
      }
    } else {
      showBubble("Mode Debugger dimatikan.", 2200);
    }
  });

  onBugDetected((entry) => {
    if (!isDebugMode() || wrap.hidden || isLoading) return;
    const now = Date.now();
    if (now - lastBugAlertAt < 5000) return;
    lastBugAlertAt = now;

    setMood("encourage", `Bug terdeteksi (${entry.type})`);
    showBubble(`Eh, aku nemu bug (${entry.type}): ${entry.shortMsg}`, 9000, "", {
      label: "Analisis Bug",
      onClick: () => {
        openPanel();
        send(`Aku baru nemu bug (${entry.type}): "${entry.message}". Jelaskan penyebabnya dan cara memperbaikinya secara singkat!`, false);
      },
    });
  });

  clearBtn.addEventListener("click", () => {
    maxiVoice.stopSpeech();
    if (maxiVoice.getState() === MAXI_STATES.THINKING) {
      maxiVoice.setState(MAXI_STATES.IDLE);
    }
    clearBugLogs();
    floatingHistory.length = 0;
    msgList.innerHTML = `<div class="chat-msg assistant">Obrolan dibersihkan. Yuk ngobrol atau tanya apa aja!</div>`;
  });

  async function send(rawText, fromVoice = false) {
    const text = String(rawText || "").trim();
    if (!text || isLoading) return;
    if (text.length > 4000) {
      appendMsg("error", "Pesan terlalu panjang (maksimal 4000 karakter).");
      return;
    }

    maxiVoice.stopSpeech();
    maxiVoice.stopManualRecognition();
    isLoading = true;
    sendBtn.disabled = true;
    maxiVoice.setState(MAXI_STATES.THINKING);
    showBubble("Sebentar ya, lagi dipikirkan...", 0);
    appendMsg("user", text);
    input.value = "";

    const baseScreen = pointedScreenContext
      ? `Halaman aktif: ${currentPageLabel}\n${pointedScreenContext}`
      : `Halaman aktif: ${currentPageLabel}`;
    const bugCtx = isDebugMode() ? getCompactBugContext() : "";
    const combinedScreen = bugCtx ? `${baseScreen}\n${bugCtx}` : baseScreen;
    const progressData = typeof getProgress === "function" ? getProgress() : null;
    const learningSummary = progressData ? getCompactLearningSummary(progressData) : "";

    if (fromVoice) {
      convoActiveUntil = Date.now() + 120000;
    }

    const loadingEl = appendMsg("assistant", "Maxi sedang berpikir...");
    const shouldSpeak = (getVoicePrefs().autoSpeak || fromVoice) && isSpeechOutputSupported();
    const speechPipeline = shouldSpeak
      ? maxiVoice.createSpeechPipeline({
          onEnd: () => {
            if (fromVoice || Date.now() < convoActiveUntil) {
              convoActiveUntil = Date.now() + 120000;
            }
            const ttsDbg = maxiVoice.getTtsDebugStatus?.();
            if (ttsDbg?.mode === "gemini-error") {
              const reason = ttsDbg.detail ? ` (${ttsDbg.detail})` : "";
              showBubble(`Suara Gemini belum keluar${reason}.`, 4800);
            }
          },
        })
      : null;
    let ttsSentenceBuf = "";

    try {
      const answer = await askTutorStream({
        message: text,
        moduleId: currentModuleId,
        history: floatingHistory,
        screenContext: combinedScreen,
        mode: activeMode,
        learningSummary,
        onDelta: (delta, partialText) => {
          const cleanPartial = partialText.replace(/\[NAV:[^\]]+\]/g, "").trim();
          loadingEl.textContent = cleanPartial;
          msgList.scrollTop = msgList.scrollHeight;
          if (panel.hidden) {
            if (cleanPartial) {
              showBubble(cleanPartial.length > 96 ? `${cleanPartial.slice(0, 96)}...` : cleanPartial, 8000);
            }
          } else {
            bubbleEl.hidden = true;
          }
          if (speechPipeline) {
            ttsSentenceBuf += delta;
            const { sentences, remainder } = extractReadySentences(ttsSentenceBuf);
            ttsSentenceBuf = remainder;
            for (const s of sentences) {
              speechPipeline.pushText(s);
            }
          }
        },
      });

      loadingEl.textContent = "";
      renderAiMessageContent(loadingEl, answer);
      if (isSpeechOutputSupported() && answer) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "msg-speak-btn";
        b.innerHTML = `${ICONS.volumeOn}<span>Bacakan</span>`;
        b.addEventListener("click", () => maxiVoice.speak(answer));
        loadingEl.appendChild(b);
      }
      msgList.scrollTop = msgList.scrollHeight;
      floatingHistory.push({ role: "user", text }, { role: "assistant", text: answer });
      if (floatingHistory.length > 10) floatingHistory.splice(0, floatingHistory.length - 10);

      if (fromVoice || Date.now() < convoActiveUntil) {
        convoActiveUntil = Date.now() + 120000;
      }

      if (panel.hidden) {
        const snippet = answer.replace(/\[NAV:[^\]]+\]/g, "").trim();
        showBubble(snippet.length > 96 ? `${snippet.slice(0, 96)}...` : snippet, 7500);
      } else {
        bubbleEl.hidden = true;
      }

      if (speechPipeline) {
        if (ttsSentenceBuf.trim()) {
          speechPipeline.pushText(ttsSentenceBuf.trim());
        }
        speechPipeline.finishInput();
        // Jika teks sudah tampil tetapi audio masih disiapkan, jangan biarkan status tampak macet di "berpikir"
        if (maxiVoice.getState() === MAXI_STATES.THINKING) {
          setMood("happy", "Menyiapkan suara...");
        }
      } else {
        maxiVoice.setState(MAXI_STATES.IDLE);
      }
    } catch (err) {
      speechPipeline?.cancel();
      loadingEl.remove();
      if (fromVoice || Date.now() < convoActiveUntil) {
        convoActiveUntil = Date.now() + 120000;
      }
      maxiVoice.setState(MAXI_STATES.ERROR);
      showBubble("Ups, ada kendala koneksi! Coba tanya sekali lagi ya.", 4000);
      appendMsg("error", err.message);
    } finally {
      isLoading = false;
      sendBtn.disabled = false;
    }
  }

  micBtn.addEventListener("click", () => {
    maxiVoice.unlockAudio?.();
    if (!isSpeechInputSupported()) {
      appendMsg(
        "error",
        "Browser ini belum mendukung tanya lisan (Speech Recognition). Gunakan Chrome/Edge terbaru atau ketik pertanyaanmu."
      );
      return;
    }
    if (maxiVoice.isWakeListening?.() || maxiVoice.getState() === MAXI_STATES.LISTENING) {
      convoActiveUntil = 0;
      maxiVoice.stopActiveRecognition({ keepWakeDesired: false });
      return;
    }
    // Mulai sesi obrolan suara aktif (tetap lanjut untuk pertanyaan ke-2, ke-3 dst. meski panel ditutup)
    convoActiveUntil = Date.now() + 120000;
    enableWakeListening();
    maxiVoice.setState(MAXI_STATES.IDLE);
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    maxiVoice.unlockAudio?.();
    send(input.value, false);
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      maxiVoice.unlockAudio?.();
      send(input.value, false);
    }
  });

  // Jika pengguna sebelumnya sengaja menyalakan Wake Mode, aktifkan saat bukan di halaman AI Tutor
  if (prefs.wakeModeEnabled && currentRoute !== "ai-tutor") {
    enableWakeListening();
  }

  return {
    syncRoute(path, sub) {
      currentRoute = path || "beranda";
      clearPointedTarget();
      stopPointingMode();
      syncVoiceButtons();

      const hideFloating = path === "ai-tutor";
      wrap.hidden = hideFloating;

      if (hideFloating) {
        panel.hidden = true;
        toggleBtn.setAttribute("aria-expanded", "false");
        convoActiveUntil = 0;
        maxiVoice.stopAll();
      } else {
        // Hentikan suara yang sedang berjalan saat pindah halaman, tetapi pertahankan mic jika Mode Panggil atau sesi obrolan suara masih aktif
        maxiVoice.stopSpeech();
        const keepConvoAlive =
          getVoicePrefs().wakeModeEnabled ||
          (Date.now() < convoActiveUntil && maxiVoice.isConversationDesired?.());
        if (keepConvoAlive) {
          enableWakeListening();
        } else {
          maxiVoice.stopActiveRecognition({ keepWakeDesired: false });
        }
      }

      if (path === "materi") {
        const modNum = Number(sub) || 1;
        currentModuleId = String(modNum);
        const mod = MODULES.find((m) => m.id === modNum);
        currentPageLabel = mod ? `Modul ${mod.code}: ${mod.shortTitle}` : "Materi";
      } else {
        currentModuleId = "";
        const labels = {
          beranda: "Beranda",
          petunjuk: "Petunjuk Belajar",
          tujuan: "Tujuan Pembelajaran",
          "matrix-lab": "Matrix Lab",
          flashcard: "Flashcard 3D",
          kuis: "Kuis Modul",
          evaluasi: "Evaluasi Akhir",
          progres: "Progres Belajar",
        };
        currentPageLabel = labels[path] || "MATRIX LEARNING";
      }
      if (statusChecked) {
        subEl.textContent = defaultSub();
      }
    },
  };
}
