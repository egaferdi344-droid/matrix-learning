/**
 * MATRIX LEARNING — Frontend AI Tutor & Asisten Robot Digital Lisan ("Maxi")
 * Memanggil endpoint backend /api/ai-tutor (Google Gemini Free Tier / OpenAI).
 * Mendukung tanya lisan (SpeechRecognition) & jawab lisan (speechSynthesis) + animasi robot.
 * API key tidak pernah disimpan atau dikirim dari frontend.
 */

import { MODULES } from "/data/learning-content.js";
import { ICONS } from "./icons.js";
import {
  getMaxiSvg,
  getVoiceStyle,
  cycleVoiceStyle,
  VOICE_STYLES,
  isVoiceAutoSpeak,
  setVoiceAutoSpeak,
  isSpeechInputSupported,
  isSpeechOutputSupported,
  speakRobotText,
  stopRobotSpeech,
  createVoiceRecognizer,
} from "./fun.js";
import { renderMath, renderSafeAiText } from "./math-render.js";

export async function checkTutorStatus() {
  try {
    const res = await fetch("/api/ai-tutor/status");
    if (!res.ok) return { configured: false, reason: "Tidak dapat menghubungi server." };
    return await res.json();
  } catch {
    return { configured: false, reason: "Server backend tidak terjangkau." };
  }
}

export async function askTutor(message, moduleId = "", history = [], screenContext = "") {
  const response = await fetch("/api/ai-tutor", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, moduleId, history, screenContext }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "Gagal menghubungi AI Tutor.");
  }
  return data.answer;
}

const STARTER_PROMPTS = [
  "Apa perbedaan matriks datar dan matriks baris?",
  "Kenapa perkalian dua matriks tidak selalu bisa dilakukan?",
  "Berikan petunjuk bertahap untuk menghitung determinan 3×3 dengan Metode Sarrus.",
  "Bagaimana cara mencari invers matriks 2×2 dan memverifikasinya?",
];

/* ==========================================================================
   Halaman Penuh AI Tutor (#/ai-tutor)
   ========================================================================== */

export function renderAiTutorPage(container) {
  let isLoading = false;
  let lastFailedMessage = null;
  let statusInfo = { configured: null, reason: "Memeriksa status..." };
  let autoSpeak = isVoiceAutoSpeak();
  let activeRecognizer = null;
  const chatHistory = [];

  container.innerHTML = `
    <div class="page-banner bg-matrix-grid" style="--mod-accent:var(--sky);--mod-tint:var(--sky-soft);">
      <div class="banner-grid">
        <div>
          <div class="banner-meta">
            <span class="badge badge-blue">Robot Asisten Lisan &amp; Teks</span>
            <span class="badge" id="tutor-status-badge">Memeriksa koneksi...</span>
          </div>
          <h2>AI Tutor — Ngobrol dengan Maxi</h2>
          <p>Kamu bisa mengetik atau menekan tombol <strong>Bicara</strong> untuk bertanya secara lisan. Maxi akan menjawab berdasarkan materi matriks dan membacakannya untukmu!</p>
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
        <div class="robot-stage-title" id="tutor-robot-title">Maxi siap mendengarkan!</div>
        <div class="robot-stage-sub" id="tutor-robot-sub">Klik tombol Mikrofon untuk bertanya lisan, atau ketik di bawah.</div>
      </div>
      <div class="voice-eq" id="tutor-voice-eq" aria-hidden="true">
        <span></span><span></span><span></span><span></span>
      </div>
      <button type="button" class="voice-toggle-pill ${autoSpeak ? "on" : ""}" id="tutor-voice-toggle" aria-pressed="${autoSpeak}">
        ${ICONS.volumeOn}<span>Suara: ${autoSpeak ? "Aktif" : "Mati"}</span>
      </button>
    </div>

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
            <button type="button" class="btn btn-secondary btn-sm" id="tutor-stop-voice-btn" hidden>Hentikan Suara</button>
            <button type="button" class="btn btn-secondary btn-sm" id="tutor-clear-btn">Bersihkan</button>
          </div>
        </div>

        <div class="chat-messages" id="chat-messages" aria-live="polite">
          <div class="empty-state" id="chat-empty">
            ${ICONS.message}
            <p style="margin:6px 0 0;font-size:0.88rem;">Belum ada percakapan. Tekan <strong>Bicara</strong> atau ketik pertanyaanmu di bawah!</p>
          </div>
        </div>

        <form class="chat-input-form" id="chat-form">
          <button type="button" class="mic-btn" id="tutor-mic-btn" aria-label="Tanya dengan suara" title="Tanya secara lisan">
            ${ICONS.mic}<span>Bicara</span>
          </button>
          <label for="chat-input" class="sr-only">Tulis pertanyaan untuk AI Tutor</label>
          <textarea id="chat-input" rows="1" maxlength="4000" placeholder="Tulis atau ucapkan pertanyaan tentang matriks..."></textarea>
          <button type="submit" class="btn btn-primary" id="chat-send-btn">${ICONS.send}<span>Kirim</span></button>
        </form>
      </div>

      <aside class="visual-box">
        <div class="visual-box-title"><span>Contoh Pertanyaan</span></div>
        ${STARTER_PROMPTS.map((p) => `<button type="button" class="prompt-chip">${p}</button>`).join("")}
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
  const statusBadge = container.querySelector("#tutor-status-badge");
  const configAlert = container.querySelector("#tutor-config-alert");
  const configMsg = container.querySelector("#tutor-config-msg");
  const stageAvatar = container.querySelector("#tutor-stage-avatar");
  const bannerMaxi = container.querySelector("#tutor-banner-maxi");
  const robotTitle = container.querySelector("#tutor-robot-title");
  const robotSub = container.querySelector("#tutor-robot-sub");
  const voiceEq = container.querySelector("#tutor-voice-eq");
  const voiceToggle = container.querySelector("#tutor-voice-toggle");
  const stopVoiceBtn = container.querySelector("#tutor-stop-voice-btn");

  function setRobotMood(mood, title, sub) {
    stageAvatar.innerHTML = getMaxiSvg(mood, 64);
    bannerMaxi.innerHTML = getMaxiSvg(mood, 104);
    if (title) robotTitle.textContent = title;
    if (sub) robotSub.textContent = sub;
    voiceEq.classList.remove("active", "listening");
    if (mood === "speaking") voiceEq.classList.add("active");
    if (mood === "listening") voiceEq.classList.add("listening");
    stopVoiceBtn.hidden = mood !== "speaking";
  }

  function speakReply(text) {
    if (!isSpeechOutputSupported()) return;
    speakRobotText(text, {
      onStart: () => setRobotMood("speaking", "Maxi sedang berbicara...", "Mendengarkan penjelasan lisan dari Maxi."),
      onEnd: () => setRobotMood("happy", "Maxi siap mendengarkan!", "Klik tombol Mikrofon untuk bertanya lisan, atau ketik di bawah."),
    });
  }

  function appendMessage(role, text, showRetry = false) {
    container.querySelector("#chat-empty")?.remove();
    const div = document.createElement("div");
    div.className = `chat-msg ${role}`;
    if (role === "assistant") {
      const textWrap = document.createElement("div");
      renderSafeAiText(textWrap, text);
      div.appendChild(textWrap);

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
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;
    if (trimmed.length > 4000) {
      appendMessage("error", "Pesan terlalu panjang. Maksimal 4000 karakter.");
      return;
    }
    stopRobotSpeech();
    isLoading = true;
    sendBtn.disabled = true;
    sendBtn.querySelector("span").textContent = "Mengirim...";
    lastFailedMessage = null;
    setRobotMood("thinking", "Maxi sedang berpikir...", "Mencocokkan pertanyaan dengan materi matriks...");

    appendMessage("user", trimmed);
    input.value = "";

    const loadingEl = appendMessage("assistant", "Sedang menyusun jawaban...");
    try {
      const answer = await askTutor(trimmed, modSelect.value, chatHistory);
      loadingEl.remove();
      appendMessage("assistant", answer);
      chatHistory.push({ role: "user", text: trimmed }, { role: "assistant", text: answer });
      if (chatHistory.length > 10) chatHistory.splice(0, chatHistory.length - 10);
      if (autoSpeak || fromVoice) {
        speakReply(answer);
      } else {
        setRobotMood("happy", "Maxi siap mendengarkan!", "Klik tombol Bacakan di pesan jika ingin mendengar suara Maxi.");
      }
    } catch (err) {
      loadingEl.remove();
      lastFailedMessage = trimmed;
      setRobotMood("encourage", "Ups, ada kendala sebentar.", err.message);
      appendMessage("error", err.message, statusInfo.configured !== false);
    } finally {
      isLoading = false;
      sendBtn.disabled = false;
      sendBtn.querySelector("span").textContent = "Kirim";
    }
  }

  voiceToggle.addEventListener("click", () => {
    autoSpeak = !autoSpeak;
    setVoiceAutoSpeak(autoSpeak);
    voiceToggle.classList.toggle("on", autoSpeak);
    voiceToggle.setAttribute("aria-pressed", String(autoSpeak));
    voiceToggle.querySelector("span").textContent = `Suara: ${autoSpeak ? "Aktif" : "Mati"}`;
    if (!autoSpeak) {
      stopRobotSpeech();
      setRobotMood("happy", "Suara otomatis dimatikan.", "Kamu tetap bisa menekan tombol Bacakan pada pesan tertentu.");
    }
  });

  stopVoiceBtn.addEventListener("click", () => {
    stopRobotSpeech();
    setRobotMood("happy", "Maxi siap mendengarkan!", "Klik tombol Mikrofon untuk bertanya lisan, atau ketik di bawah.");
  });

  micBtn.addEventListener("click", () => {
    if (!isSpeechInputSupported()) {
      appendMessage("error", "Browser ini belum mendukung input suara (Speech Recognition). Gunakan Chrome atau Edge terbaru, atau ketik pertanyaanmu.");
      return;
    }
    if (activeRecognizer) {
      activeRecognizer.stop();
      return;
    }
    stopRobotSpeech();
    let captured = "";
    activeRecognizer = createVoiceRecognizer({
      onStart: () => {
        micBtn.classList.add("recording");
        micBtn.querySelector("span").textContent = "Dengar...";
        setRobotMood("listening", "Maxi sedang mendengarkan...", "Silakan ucapkan pertanyaanmu dengan jelas (Bahasa Indonesia).");
      },
      onInterim: (txt) => {
        input.value = txt;
      },
      onResult: (txt) => {
        captured = txt;
        input.value = txt;
      },
      onError: (msg) => {
        appendMessage("error", msg);
        setRobotMood("encourage", "Suara belum tertangkap", msg);
      },
      onEnd: () => {
        micBtn.classList.remove("recording");
        micBtn.querySelector("span").textContent = "Bicara";
        activeRecognizer = null;
        if (captured) {
          submitMessage(captured, true);
        } else if (!isLoading) {
          setRobotMood("happy", "Maxi siap mendengarkan!", "Klik tombol Mikrofon untuk bertanya lisan, atau ketik di bawah.");
        }
      },
    });
    activeRecognizer?.start();
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    submitMessage(input.value, false);
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitMessage(input.value, false);
    }
  });

  container.querySelectorAll(".prompt-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      input.value = chip.textContent;
      input.focus();
    });
  });

  container.querySelector("#tutor-clear-btn").addEventListener("click", () => {
    stopRobotSpeech();
    chatHistory.length = 0;
    setRobotMood("happy", "Maxi siap mendengarkan!", "Percakapan dibersihkan. Yuk tanya lagi!");
    msgList.innerHTML = `<div class="empty-state" id="chat-empty">${ICONS.message}<p style="margin:6px 0 0;font-size:0.88rem;">Percakapan dibersihkan. Tekan <strong>Bicara</strong> atau ajukan pertanyaan baru.</p></div>`;
  });

  checkTutorStatus().then((st) => {
    statusInfo = st;
    if (st.configured) {
      const provLabel = st.provider === "gemini" ? "Google Gemini" : "OpenAI";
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
   Floating Robot Companion ("Maxi") — Berdiri bebas, bergerak otomatis,
   & mendukung panggil nama ("Hai Maxi") di halaman mana pun
   ========================================================================== */

export function initFloatingTutor() {
  if (document.getElementById("floating-ai-wrap")) return { syncRoute() {} };

  let autoSpeak = isVoiceAutoSpeak();
  let activeRecognizer = null;
  let wakeActive = false;
  let wakeRecognizer = null;
  let wakeAwaitQuestion = false;
  let lastWakeTriggerAt = 0;

  const wrap = document.createElement("div");
  wrap.className = "floating-ai-wrap";
  wrap.id = "floating-ai-wrap";
  wrap.innerHTML = `
    <section class="floating-ai-panel" id="floating-ai-panel" role="dialog" aria-label="Ngobrol dengan Robot AI Maxi" hidden>
      <div class="floating-ai-head">
        <div class="floating-ai-head-info">
          <div id="floating-maxi-avatar">${getMaxiSvg("happy", 40)}</div>
          <div>
            <div class="floating-ai-title">Robot Maxi</div>
            <div class="floating-ai-sub" id="floating-ai-sub">Memeriksa koneksi...</div>
          </div>
        </div>
        <div class="floating-ai-head-actions">
          <button type="button" class="icon-btn" id="floating-point-btn" aria-label="Tunjuk bagian layar agar Maxi melihatnya" aria-pressed="false" title="Tunjuk bagian layar">
            ${ICONS.target}
          </button>
          <button type="button" class="icon-btn" id="floating-style-btn" aria-label="Ganti gaya suara Maxi" title="Ganti gaya suara (Ceria / Hangat / Santai)" style="width:auto;padding:0 7px;font-size:0.68rem;font-weight:700;">
            ${VOICE_STYLES[getVoiceStyle()]?.label || "Ceria"}
          </button>
          <button type="button" class="icon-btn" id="floating-voice-toggle" aria-label="Toggle suara robot" aria-pressed="${autoSpeak}" title="Suara lisan otomatis">
            ${autoSpeak ? ICONS.volumeOn : ICONS.volumeOff}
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

      <div class="floating-screen-bar" id="floating-screen-bar" hidden>
        <span class="floating-screen-text" id="floating-screen-text"></span>
        <button type="button" class="floating-screen-clear" id="floating-screen-clear" aria-label="Hapus sorotan layar">×</button>
      </div>

      <div class="floating-ai-messages" id="floating-ai-messages" aria-live="polite">
        <div class="chat-msg assistant" id="floating-ai-welcome">
          Hai! Klik tombol target di atas untuk <strong>menunjuk soal/rumus di layar</strong>, atau langsung tanya lewat suara maupun teks!
        </div>
      </div>

      <div class="floating-ai-quick" id="floating-ai-quick">
        <button type="button" class="floating-quick-chip" data-q="Jelaskan materi di halaman ini dengan bahasa sederhana.">Jelaskan halaman ini</button>
        <button type="button" class="floating-quick-chip" data-q="Kasih contoh singkat soal matriks yang mudah dipahami.">Contoh soal singkat</button>
        <button type="button" class="floating-quick-chip" data-q="Beri petunjuk bertahap cara mengerjakannya tanpa langsung membocorkan jawaban.">Petunjuk bertahap</button>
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
  const pointBtn = wrap.querySelector("#floating-point-btn");
  const styleBtn = wrap.querySelector("#floating-style-btn");
  const screenBar = wrap.querySelector("#floating-screen-bar");
  const screenTextEl = wrap.querySelector("#floating-screen-text");
  const screenClearBtn = wrap.querySelector("#floating-screen-clear");
  const voiceBtn = wrap.querySelector("#floating-voice-toggle");
  const micBtn = wrap.querySelector("#floating-mic-btn");
  const notice = wrap.querySelector("#floating-ai-notice");
  const subEl = wrap.querySelector("#floating-ai-sub");
  const avatarEl = wrap.querySelector("#floating-maxi-avatar");
  const btnAvatarEl = wrap.querySelector("#floating-btn-maxi");
  const msgList = wrap.querySelector("#floating-ai-messages");
  const form = wrap.querySelector("#floating-ai-form");
  const input = wrap.querySelector("#floating-ai-input");
  const sendBtn = wrap.querySelector("#floating-ai-send");

  let isLoading = false;
  let isMaxiSpeaking = false;
  let convoActiveUntil = 0;
  let statusChecked = false;
  let isConfigured = false;
  let currentModuleId = "";
  let currentPageLabel = "Beranda";
  let currentMood = "happy";
  let bubbleTimer = null;
  let userHasInteracted = false;
  let lastStruggleAt = 0;
  let patrolPos = 0;
  let patrolDir = -1;
  const floatingHistory = [];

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
    // Ganti elemen KaTeX dengan sumber LaTeX aslinya agar Maxi membaca rumus dengan akurat
    clone.querySelectorAll(".katex").forEach((k) => {
      const ann = k.querySelector('annotation[encoding="application/x-tex"]');
      if (ann && ann.textContent) {
        k.replaceWith(document.createTextNode(` $${ann.textContent.trim()}$ `));
      }
    });
    // Jangan ikutkan kunci pembahasan yang masih tersembunyi (<details> tertutup)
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

  // Deteksi otomatis teks yang diblok/disorot pengguna di halaman
  document.addEventListener("mouseup", () => {
    if (isPointingMode) return;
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

  // Posisi bebas (drag & drop) tersimpan lokal
  const POS_KEY = "matrix_learning_maxi_pos";
  let customPos = null; // { left, top }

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
  } catch {
    // Abaikan posisi rusak
  }

  window.addEventListener("resize", () => {
    if (customPos) applyCustomPos(customPos);
  });

  // Pointer drag & drop (kiri, kanan, atas, bawah) + deteksi klik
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

  // Aktifkan interaksi suara & mode panggil "Maxi" otomatis pada interaksi pertama
  const onFirstInteract = () => {
    userHasInteracted = true;
    if (!wakeActive && isSpeechInputSupported()) {
      startWakeMode({ silent: true });
    }
  };
  document.addEventListener("pointerdown", onFirstInteract, { once: true });
  document.addEventListener("keydown", onFirstInteract, { once: true });

  function showBubble(text, ms = 4200, helpTopic = "") {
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
        send(`Aku agak kesulitan di bagian ${helpTopic}. Bisa bantu jelaskan pelan-pelan?`, false);
      });
      bubbleEl.appendChild(br);
      bubbleEl.appendChild(helpBtn);
    }

    bubbleEl.hidden = false;
    clearTimeout(bubbleTimer);
    if (ms > 0) {
      bubbleTimer = setTimeout(() => {
        if (!wakeActive && currentMood === "happy") bubbleEl.hidden = true;
      }, ms);
    }
  }

  function setMood(mood, subText) {
    if (currentMood !== mood) {
      currentMood = mood;
      avatarEl.innerHTML = getMaxiSvg(mood, 40);
      btnAvatarEl.innerHTML = getMaxiSvg(mood, 82);
    }
    if (subText) subEl.textContent = subText;
  }

  function defaultSub() {
    return isConfigured ? `Siap menemani · ${currentPageLabel}` : "Belum dikonfigurasi";
  }

  // Berjalan otomatis bolak-balik saat Maxi santai & panel tertutup (tanpa mengganggu saat sedang diseret)
  setInterval(() => {
    const canWalk =
      !wrap.hidden &&
      panel.hidden &&
      !isLoading &&
      !dragState &&
      currentMood === "happy" &&
      !wakeAwaitQuestion &&
      window.innerWidth > 540;
    if (!canWalk) {
      if (!dragState && dock.style.transform && dock.style.transform !== "translateX(0px)") {
        dock.style.transform = "translateX(0px)";
      }
      return;
    }

    // Mulai berjalan ke posisi baru di sekitar tempat Maxi berada
    const step = patrolDir * 48;
    patrolPos = Math.max(-96, Math.min(0, patrolPos + step));
    if (patrolPos <= -96) patrolDir = 1;
    if (patrolPos >= 0) patrolDir = -1;

    btnAvatarEl.innerHTML = getMaxiSvg("walk", 84);
    dock.style.transform = `translateX(${patrolPos}px)`;

    // Selesai berjalan -> kembali berdiri, kedip atau melambai halus
    setTimeout(() => {
      if (currentMood === "happy" && !isLoading && panel.hidden && !dragState) {
        const pose = Math.random() > 0.65 ? "wave" : "happy";
        btnAvatarEl.innerHTML = getMaxiSvg(pose, 84);
        if (pose === "wave") {
          setTimeout(() => {
            if (currentMood === "happy" && !isLoading && !dragState) btnAvatarEl.innerHTML = getMaxiSvg("happy", 84);
          }, 1800);
        }
      }
    }, 2400);
  }, 5500);

  // Maxi berbicara sendiri secara proaktif setiap ~22 detik untuk menanyakan kabar belajar
  const proactiveLines = [
    "Lagi pelajari matriks nih! Ada yang bikin bingung?",
    "Kalau butuh petunjuk soal, langsung ngomong aja ya, aku dengerin!",
    "Semangat! Ngobrol aja kapan saja kalau mau diskusi.",
  ];
  let proIdx = 0;
  setInterval(() => {
    if (wrap.hidden || !panel.hidden || isLoading || isMaxiSpeaking || currentMood !== "happy") return;
    const line = proactiveLines[proIdx % proactiveLines.length];
    proIdx++;
    showBubble(line, 4800);
    if (autoSpeak && userHasInteracted && isSpeechOutputSupported() && !window.speechSynthesis.speaking) {
      speakRobotText(line, {
        onStart: () => {
          isMaxiSpeaking = true;
          setMood("speaking", defaultSub());
        },
        onEnd: () => {
          setTimeout(() => { isMaxiSpeaking = false; }, 450);
          setMood("happy", defaultSub());
        },
      });
    }
  }, 22000);

  // Deteksi otomatis saat siswa mengalami kesulitan (salah checkpoint / error lab / skor kuis < 60%)
  window.addEventListener("maxi:struggle", (ev) => {
    if (wrap.hidden || isLoading) return;
    const now = Date.now();
    if (now - lastStruggleAt < 8000) return;
    lastStruggleAt = now;

    const topic = ev.detail?.topic || currentPageLabel;
    const promptMsg = "Eh, kelihatannya ada yang bikin bingung! Mau aku bantu jelasin?";
    setMood("encourage", defaultSub());
    dock.style.transform = "translateX(0px)";
    showBubble(promptMsg, 8000, topic);
    if (autoSpeak && userHasInteracted && isSpeechOutputSupported()) {
      speakRobotText(promptMsg, {
        onStart: () => {
          isMaxiSpeaking = true;
          setMood("speaking", defaultSub());
        },
        onEnd: () => {
          setTimeout(() => { isMaxiSpeaking = false; }, 450);
          setMood("happy", defaultSub());
        },
      });
    } else {
      setTimeout(() => {
        if (currentMood === "encourage" && !isLoading) setMood("happy", defaultSub());
      }, 3200);
    }
  });

  // Sembunyikan bubble awal setelah 5 detik agar tidak mengganggu
  bubbleTimer = setTimeout(() => {
    if (currentMood === "happy") bubbleEl.hidden = true;
  }, 5000);

  function speak(text) {
    if (!isSpeechOutputSupported()) return;
    speakRobotText(text, {
      onStart: () => {
        isMaxiSpeaking = true;
        setMood("speaking", "Maxi sedang berbicara...");
        showBubble("Sedang menjawab...", 0);
      },
      onEnd: () => {
        setTimeout(() => { isMaxiSpeaking = false; }, 450);
        convoActiveUntil = Date.now() + 60000;
        setMood("happy", defaultSub());
        bubbleEl.hidden = true;
      },
    });
  }

  function appendMsg(role, text) {
    const div = document.createElement("div");
    div.className = `chat-msg ${role}`;
    if (role === "assistant") {
      const span = document.createElement("div");
      renderSafeAiText(span, text);
      div.appendChild(span);
      if (isSpeechOutputSupported() && text && text !== "Maxi sedang berpikir...") {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "msg-speak-btn";
        b.innerHTML = `${ICONS.volumeOn}<span>Bacakan</span>`;
        b.addEventListener("click", () => speak(text));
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
    refreshStatus();
    setTimeout(() => input.focus(), 40);
  }

  function closePanel() {
    panel.hidden = true;
    toggleBtn.setAttribute("aria-expanded", "false");
    // Jangan hentikan suara Maxi saat kolom chat ditutup agar tetap bisa ngobrol lisan!
    if (!isMaxiSpeaking && !isLoading) {
      setMood("happy", defaultSub());
    }
  }

  const togglePanel = () => {
    if (justDragged) return;
    if (panel.hidden) openPanel();
    else closePanel();
  };

  toggleBtn.addEventListener("click", togglePanel);
  closeBtn.addEventListener("click", closePanel);

  styleBtn?.addEventListener("click", () => {
    const next = cycleVoiceStyle();
    const label = VOICE_STYLES[next]?.label || next;
    styleBtn.textContent = label;
    showBubble(`Gaya suara: ${label}!`, 2400);
    if (autoSpeak && isSpeechOutputSupported()) {
      speakRobotText(`Oke, sekarang aku pakai suara ${label} ya!`, {
        onStart: () => { isMaxiSpeaking = true; setMood("speaking", defaultSub()); },
        onEnd: () => { setTimeout(() => { isMaxiSpeaking = false; }, 350); setMood("happy", defaultSub()); },
      });
    }
  });

  voiceBtn.addEventListener("click", () => {
    autoSpeak = !autoSpeak;
    setVoiceAutoSpeak(autoSpeak);
    voiceBtn.setAttribute("aria-pressed", String(autoSpeak));
    voiceBtn.innerHTML = autoSpeak ? ICONS.volumeOn : ICONS.volumeOff;
    if (!autoSpeak) {
      stopRobotSpeech();
      setMood(wakeActive ? "listening" : "happy", defaultSub());
    }
  });

  clearBtn.addEventListener("click", () => {
    stopRobotSpeech();
    floatingHistory.length = 0;
    setMood(wakeActive ? "listening" : "happy", defaultSub());
    msgList.innerHTML = `<div class="chat-msg assistant">Obrolan dibersihkan. Yuk tanya lagi secara lisan atau teks!</div>`;
  });

  wrap.querySelector("#floating-ai-quick").addEventListener("click", (e) => {
    const chip = e.target.closest(".floating-quick-chip");
    if (!chip) return;
    input.value = chip.dataset.q;
    input.focus();
  });

  async function send(rawText, fromVoice = false) {
    const text = rawText.trim();
    if (!text || isLoading) return;
    if (text.length > 4000) {
      appendMsg("error", "Pesan terlalu panjang (maksimal 4000 karakter).");
      return;
    }
    stopRobotSpeech();
    isLoading = true;
    sendBtn.disabled = true;
    setMood("thinking", "Maxi sedang berpikir...");
    showBubble("Hmm, sebentar ya...", 0);
    appendMsg("user", text);
    input.value = "";

    const promptWithPage = currentPageLabel
      ? `[Konteks halaman aktif: ${currentPageLabel}]\n${text}`
      : text;

    const loadingEl = appendMsg("assistant", "Maxi sedang berpikir...");
    try {
      const answer = await askTutor(promptWithPage, currentModuleId, floatingHistory, pointedScreenContext);
      loadingEl.remove();
      appendMsg("assistant", answer);
      floatingHistory.push({ role: "user", text }, { role: "assistant", text: answer });
      if (floatingHistory.length > 10) floatingHistory.splice(0, floatingHistory.length - 10);
      if (autoSpeak || fromVoice) {
        speak(answer);
      } else {
        convoActiveUntil = Date.now() + 60000;
        setMood("happy", defaultSub());
        bubbleEl.hidden = true;
      }
    } catch (err) {
      loadingEl.remove();
      setMood("encourage", defaultSub());
      showBubble("Ups, cek konfigurasi dulu ya!", 3500);
      appendMsg("error", err.message);
    } finally {
      isLoading = false;
      sendBtn.disabled = false;
    }
  }

  // Mode Panggil Nama ("Hai Maxi" / "Halo Maxi" / "Maxi")
  function stopWakeMode() {
    wakeActive = false;
    wakeAwaitQuestion = false;
    if (wakeRecognizer) {
      try { wakeRecognizer.stop(); } catch {}
      wakeRecognizer = null;
    }
    setMood("happy", defaultSub());
  }

  function startWakeMode({ silent = false } = {}) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR || wakeActive) return;
    wakeActive = true;

    const rec = new SR();
    rec.lang = "id-ID";
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    wakeRecognizer = rec;

    let interimTimer = null;
    let pendingInterim = "";

    const dispatchSpoken = (rawTranscript) => {
      clearTimeout(interimTimer);
      pendingInterim = "";
      const transcript = (rawTranscript || "").trim();
      if (!transcript || isLoading || isMaxiSpeaking) return;

      const wakeMatch = transcript.match(/\b(?:hai\s+|halo\s+|hey\s+|oi\s+)?(?:maxi|maksi|maxy)\b[\s,.:!?]*(.*)$/i);
      if (wakeMatch) {
        const rest = (wakeMatch[1] || "").trim();
        convoActiveUntil = Date.now() + 90000;
        if (rest.length >= 2) {
          wakeAwaitQuestion = false;
          send(rest, true);
        } else {
          wakeAwaitQuestion = true;
          showBubble("Iya, kenapa? Ngobrol yuk!", 4000);
          if (autoSpeak && isSpeechOutputSupported()) {
            speakRobotText("Iya, ada apa nih? Yuk ngobrol!", {
              onStart: () => { isMaxiSpeaking = true; setMood("speaking", defaultSub()); },
              onEnd: () => { setTimeout(() => { isMaxiSpeaking = false; }, 350); setMood("happy", defaultSub()); },
            });
          }
        }
        return;
      }

      const inConversation = wakeAwaitQuestion || !panel.hidden || Date.now() < convoActiveUntil;
      const looksLikeSentence = transcript.split(/\s+/).length >= 2;
      if (inConversation || looksLikeSentence) {
        wakeAwaitQuestion = false;
        convoActiveUntil = Date.now() + 90000;
        send(transcript, true);
      }
    };

    rec.onresult = (event) => {
      if (isLoading || isMaxiSpeaking || window.speechSynthesis?.speaking) return;
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const transcript = (res[0]?.transcript || "").trim();
        if (!transcript) continue;

        if (!res.isFinal) {
          // Feedback visual instan begitu suara mulai masuk!
          pendingInterim = transcript;
          setMood("listening", "Maxi mendengarkan...");
          showBubble(`"${transcript.slice(0, 48)}${transcript.length > 48 ? "..." : ""}"`, 0);
          clearTimeout(interimTimer);
          interimTimer = setTimeout(() => {
            if (pendingInterim.length >= 3) {
              dispatchSpoken(pendingInterim);
            }
          }, 1100);
        } else {
          dispatchSpoken(transcript);
        }
      }
    };

    rec.onerror = (ev) => {
      if (ev?.error === "not-allowed" || ev?.error === "service-not-allowed") {
        stopWakeMode();
        if (!silent) {
          openPanel();
          appendMsg("error", "Izin mikrofon ditolak. Aktifkan izin mikrofon di browser agar bisa ngobrol langsung dengan Maxi.");
        }
      }
    };

    rec.onend = () => {
      if (wakeActive && wakeRecognizer === rec) {
        setTimeout(() => {
          if (wakeActive && wakeRecognizer === rec) {
            try { rec.start(); } catch {}
          }
        }, 120);
      }
    };

    try {
      rec.start();
    } catch {
      stopWakeMode();
    }
  }

  micBtn.addEventListener("click", () => {
    if (!isSpeechInputSupported()) {
      appendMsg("error", "Browser ini belum mendukung tanya lisan (Speech Recognition). Gunakan Chrome/Edge terbaru atau ketik pertanyaanmu.");
      return;
    }
    if (activeRecognizer) {
      activeRecognizer.stop();
      return;
    }
    stopRobotSpeech();
    let captured = "";
    activeRecognizer = createVoiceRecognizer({
      onStart: () => {
        micBtn.classList.add("recording");
        setMood("listening", "Maxi mendengarkan...");
        showBubble("Silakan bicara...", 0);
      },
      onInterim: (txt) => {
        input.value = txt;
      },
      onResult: (txt) => {
        captured = txt;
        input.value = txt;
      },
      onError: (msg) => {
        appendMsg("error", msg);
        setMood("encourage", defaultSub());
      },
      onEnd: () => {
        micBtn.classList.remove("recording");
        activeRecognizer = null;
        if (captured) {
          send(captured, true);
        } else if (!isLoading) {
          setMood(wakeActive ? "listening" : "happy", defaultSub());
        }
      },
    });
    activeRecognizer?.start();
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    send(input.value, false);
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send(input.value, false);
    }
  });

  return {
    syncRoute(path, sub) {
      clearPointedTarget();
      stopPointingMode();
      wrap.hidden = path === "ai-tutor";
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
