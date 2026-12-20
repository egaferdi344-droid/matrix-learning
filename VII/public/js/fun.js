/**
 * MATRIX LEARNING — Maskot "Maxi", Confetti, Sound Effects & XP Burst
 * Ringan, 100% Vanilla JS + inline SVG + Canvas 2D + Web Audio API.
 */

const SOUND_KEY = "matrix_learning_sound";
let audioCtx = null;

export function isSoundEnabled() {
  const saved = window.localStorage.getItem(SOUND_KEY);
  return saved !== "off";
}

export function toggleSound() {
  const next = !isSoundEnabled();
  window.localStorage.setItem(SOUND_KEY, next ? "on" : "off");
  if (next) playSound("pop");
  return next;
}

function getAudioCtx() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playSound(type = "pop") {
  if (!isSoundEnabled()) return;
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const tone = (freq, start, dur, wave = "sine", gainVal = 0.08) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.exponentialRampToValueAtTime(gainVal, now + start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.02);
    };

    if (type === "pop") {
      tone(520, 0, 0.09, "sine", 0.06);
      tone(700, 0.04, 0.08, "sine", 0.05);
    } else if (type === "flip") {
      tone(380, 0, 0.07, "triangle", 0.05);
      tone(560, 0.04, 0.08, "triangle", 0.05);
    } else if (type === "success") {
      tone(523.25, 0, 0.14, "sine", 0.08);
      tone(659.25, 0.09, 0.14, "sine", 0.08);
      tone(783.99, 0.18, 0.22, "sine", 0.09);
    } else if (type === "celebrate") {
      tone(523.25, 0, 0.12, "triangle", 0.08);
      tone(659.25, 0.09, 0.12, "triangle", 0.08);
      tone(783.99, 0.18, 0.14, "triangle", 0.09);
      tone(1046.5, 0.28, 0.32, "sine", 0.1);
    } else if (type === "wrong") {
      tone(290, 0, 0.14, "triangle", 0.06);
      tone(220, 0.1, 0.18, "triangle", 0.06);
    }
  } catch {
    // Abaikan jika browser memblokir audio autoplay
  }
}

export function launchConfetti(count = 75) {
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

  const canvas = document.createElement("canvas");
  canvas.className = "confetti-canvas";
  canvas.setAttribute("aria-hidden", "true");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  const colors = ["#3B82F6", "#F59E0B", "#EC4899", "#10B981", "#8B5CF6", "#06B6D4", "#FBBF24"];
  const pieces = Array.from({ length: count }, () => ({
    x: canvas.width * (0.25 + Math.random() * 0.5),
    y: canvas.height * 0.28 + (Math.random() - 0.5) * 60,
    vx: (Math.random() - 0.5) * 14,
    vy: -6 - Math.random() * 11,
    size: 6 + Math.random() * 6,
    color: colors[Math.floor(Math.random() * colors.length)],
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 0.28,
    shape: Math.random() > 0.35 ? "rect" : "circle",
    alpha: 1,
  }));

  let frame = 0;
  function tick() {
    frame++;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    for (const p of pieces) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.34;
      p.vx *= 0.99;
      p.rot += p.vrot;
      if (frame > 70) p.alpha -= 0.02;
      if (p.alpha > 0 && p.y < canvas.height + 30) {
        alive = true;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === "rect") {
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
    if (alive && frame < 140) {
      requestAnimationFrame(tick);
    } else {
      canvas.remove();
    }
  }
  requestAnimationFrame(tick);
}

export function showXpBurst(amount, reason = "") {
  const el = document.createElement("div");
  el.className = "xp-burst";
  el.setAttribute("aria-live", "polite");
  el.textContent = reason ? `+${amount} XP · ${reason}` : `+${amount} XP!`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1900);
}

/**
 * Maskot Maxi — Robot Digital Mini Berartikulasi (Kepala, Visor LED, Lengan, Kaki Berjalan)
 * mood: "happy" | "walk" | "thinking" | "listening" | "speaking" | "cheer" | "encourage" | "wave"
 */
export function getMaxiSvg(mood = "happy", size = 96) {
  let visorEyes = `
    <g class="robot-eyes-blink">
      <rect x="40" y="34" width="11" height="13" rx="5.5" fill="#38BDF8"/>
      <circle cx="43.5" cy="38" r="2.2" fill="#E0F2FE"/>
      <rect x="69" y="34" width="11" height="13" rx="5.5" fill="#38BDF8"/>
      <circle cx="72.5" cy="38" r="2.2" fill="#E0F2FE"/>
    </g>
  `;
  let visorMouth = `<path d="M51 52 Q60 59 69 52" stroke="#38BDF8" stroke-width="3" stroke-linecap="round" fill="none"/>`;
  let antennaColor = "#FBBF24";
  let coreColor = "#38BDF8";
  let extra = ``;

  if (mood === "cheer" || mood === "wave") {
    visorEyes = `
      <path d="M39 42 Q45.5 34 52 42" stroke="#FDE047" stroke-width="3.4" stroke-linecap="round" fill="none"/>
      <path d="M68 42 Q74.5 34 81 42" stroke="#FDE047" stroke-width="3.4" stroke-linecap="round" fill="none"/>
    `;
    visorMouth = `<path d="M50 50 Q60 61 70 50 Z" fill="#F472B6"/>`;
    antennaColor = "#34D399";
    coreColor = "#FDE047";
    extra = `
      <path d="M16 18 L18 23 L23 25 L18 27 L16 32 L14 27 L9 25 L14 23 Z" fill="#FBBF24"/>
      <path d="M104 16 L106 21 L111 23 L106 25 L104 30 L102 25 L97 23 L102 21 Z" fill="#EC4899"/>
    `;
  } else if (mood === "thinking") {
    visorEyes = `
      <circle cx="46" cy="38" r="5" fill="#FBBF24"/>
      <circle cx="47.8" cy="36" r="1.8" fill="#FFFBEB"/>
      <ellipse cx="74" cy="36.5" rx="6" ry="3.2" fill="#FBBF24"/>
    `;
    visorMouth = `<path d="M53 53 Q57 50 61 53 Q65 56 68 52" stroke="#FBBF24" stroke-width="2.6" stroke-linecap="round" fill="none"/>`;
    antennaColor = "#F59E0B";
    coreColor = "#FBBF24";
    extra = `
      <g class="maxi-think-dots">
        <circle cx="96" cy="24" r="3" fill="#F59E0B"/>
        <circle cx="104" cy="17" r="4" fill="#FBBF24"/>
        <circle cx="113" cy="9" r="5" fill="#FDE047"/>
      </g>
    `;
  } else if (mood === "listening") {
    visorEyes = `
      <g class="robot-eyes-blink">
        <circle cx="45.5" cy="40" r="6.5" fill="#22D3EE"/>
        <circle cx="43.5" cy="37.5" r="2.2" fill="#FFFFFF"/>
        <circle cx="74.5" cy="40" r="6.5" fill="#22D3EE"/>
        <circle cx="72.5" cy="37.5" r="2.2" fill="#FFFFFF"/>
      </g>
    `;
    visorMouth = `<circle cx="60" cy="53" r="3.8" fill="#22D3EE"/>`;
    antennaColor = "#22D3EE";
    coreColor = "#22D3EE";
    extra = `
      <circle class="maxi-listen-ring" cx="60" cy="10" r="9" stroke="#22D3EE" stroke-width="2.2" fill="none"/>
      <circle class="maxi-listen-ring" cx="60" cy="10" r="14" stroke="#22D3EE" stroke-width="1.6" fill="none" opacity="0.5"/>
    `;
  } else if (mood === "speaking") {
    visorEyes = `
      <path d="M40 40 Q45.5 35 51 40" stroke="#34D399" stroke-width="3.2" stroke-linecap="round" fill="none"/>
      <path d="M69 40 Q74.5 35 80 40" stroke="#34D399" stroke-width="3.2" stroke-linecap="round" fill="none"/>
    `;
    visorMouth = `
      <g class="maxi-mouth-talk">
        <rect x="49" y="49" width="4" height="8" rx="2" fill="#34D399"/>
        <rect x="55" y="47" width="4" height="12" rx="2" fill="#34D399"/>
        <rect x="61" y="48" width="4" height="10" rx="2" fill="#34D399"/>
        <rect x="67" y="49" width="4" height="8" rx="2" fill="#34D399"/>
      </g>
    `;
    antennaColor = "#34D399";
    coreColor = "#34D399";
    extra = `
      <path d="M104 38 Q111 46 104 54" stroke="#34D399" stroke-width="2.4" stroke-linecap="round" fill="none"/>
      <path d="M109 33 Q118 46 109 59" stroke="#34D399" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.6"/>
    `;
  } else if (mood === "encourage") {
    visorEyes = `
      <circle cx="45.5" cy="40" r="5.5" fill="#F472B6"/>
      <circle cx="43.5" cy="38" r="2" fill="#FFFFFF"/>
      <circle cx="74.5" cy="40" r="5.5" fill="#F472B6"/>
      <circle cx="72.5" cy="38" r="2" fill="#FFFFFF"/>
    `;
    visorMouth = `<path d="M53 52 Q60 57 67 52" stroke="#F472B6" stroke-width="3" stroke-linecap="round" fill="none"/>`;
    coreColor = "#F472B6";
    extra = `<path d="M101 22 C101 18 96 18 96 22 C96 26 101 29 101 29 C101 29 106 26 106 22 C106 18 101 18 101 22 Z" fill="#EC4899"/>`;
  }

  return `
    <svg class="maxi-svg maxi-${mood}" width="${size}" height="${size}" viewBox="0 0 120 128" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="robotShellGrad" x1="25" y1="16" x2="95" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#F8FAFC"/>
          <stop offset="55%" stop-color="#DBEAFE"/>
          <stop offset="100%" stop-color="#93C5FD"/>
        </linearGradient>
        <linearGradient id="robotChestGrad" x1="36" y1="68" x2="84" y2="104" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#3B82F6"/>
          <stop offset="100%" stop-color="#4F46E5"/>
        </linearGradient>
      </defs>

      <!-- Ground hover shadow -->
      <ellipse class="robot-shadow" cx="60" cy="121" rx="25" ry="5" fill="rgba(15, 23, 42, 0.22)"/>

      <!-- Articulated Body Wrapper -->
      <g class="robot-body-float">
        <!-- Left & Right Legs (articulated separately for walking) -->
        <g class="robot-leg-l">
          <rect x="42" y="99" width="12" height="14" rx="6" fill="#1E3A8A"/>
          <rect x="40" y="108" width="16" height="7" rx="3.5" fill="#3B82F6"/>
        </g>
        <g class="robot-leg-r">
          <rect x="66" y="99" width="12" height="14" rx="6" fill="#1E3A8A"/>
          <rect x="64" y="108" width="16" height="7" rx="3.5" fill="#3B82F6"/>
        </g>

        <!-- Left Arm (articulated) -->
        <g class="robot-arm-l">
          <circle cx="31" cy="76" r="5" fill="#1E3A8A"/>
          <path d="M29 76 Q14 78 16 92" stroke="#93C5FD" stroke-width="7.5" stroke-linecap="round" fill="none"/>
          <circle cx="16" cy="94" r="5.5" fill="#3B82F6" stroke="#1E3A8A" stroke-width="1.5"/>
        </g>

        <!-- Right Arm (articulated) -->
        <g class="robot-arm-r">
          <circle cx="89" cy="76" r="5" fill="#1E3A8A"/>
          <path d="M91 76 Q106 78 104 92" stroke="#93C5FD" stroke-width="7.5" stroke-linecap="round" fill="none"/>
          <circle cx="104" cy="94" r="5.5" fill="#3B82F6" stroke="#1E3A8A" stroke-width="1.5"/>
        </g>

        <!-- Torso -->
        <rect x="36" y="67" width="48" height="36" rx="15" fill="url(#robotChestGrad)" stroke="#1E3A8A" stroke-width="2.2"/>
        <!-- Matrix Core Panel on Chest -->
        <rect x="47" y="74" width="26" height="18" rx="6" fill="#0F172A" stroke="#60A5FA" stroke-width="1.5"/>
        <rect x="52" y="78" width="5.5" height="4.5" rx="1.2" fill="${coreColor}"/>
        <rect x="62.5" y="78" width="5.5" height="4.5" rx="1.2" fill="#FFFFFF"/>
        <rect x="52" y="84.5" width="5.5" height="4.5" rx="1.2" fill="#FFFFFF"/>
        <rect x="62.5" y="84.5" width="5.5" height="4.5" rx="1.2" fill="${coreColor}"/>

        <!-- Neck -->
        <rect x="53" y="61" width="14" height="8" rx="3" fill="#1E3A8A"/>

        <!-- Head Group (tilts & nods) -->
        <g class="robot-head">
          <!-- Antenna -->
          <line x1="60" y1="22" x2="60" y2="12" stroke="#3B82F6" stroke-width="3.5" stroke-linecap="round"/>
          <circle cx="60" cy="10" r="5.5" fill="${antennaColor}" stroke="#FFFFFF" stroke-width="1.8"/>

          <!-- Headset / Bracket Ears -->
          <rect x="20" y="34" width="9" height="20" rx="4.5" fill="#F59E0B" stroke="#1E3A8A" stroke-width="1.8"/>
          <rect x="91" y="34" width="9" height="20" rx="4.5" fill="#F59E0B" stroke="#1E3A8A" stroke-width="1.8"/>

          <!-- 3D Rounded Helmet -->
          <rect x="26" y="21" width="68" height="44" rx="19" fill="url(#robotShellGrad)" stroke="#1E3A8A" stroke-width="2.2"/>
          <!-- Visor Glossy Screen -->
          <rect x="33" y="28" width="54" height="32" rx="13" fill="#0F172A"/>
          <!-- Subtle glass shine -->
          <path d="M38 31 H64" stroke="rgba(255,255,255,0.22)" stroke-width="2.2" stroke-linecap="round"/>

          <!-- LED Cheeks -->
          <ellipse cx="40" cy="49" rx="3.5" ry="2" fill="#F472B6" opacity="0.7"/>
          <ellipse cx="80" cy="49" rx="3.5" ry="2" fill="#F472B6" opacity="0.7"/>

          <!-- LED Eyes & Mouth -->
          ${visorEyes}
          ${visorMouth}
        </g>
      </g>

      ${extra}
    </svg>
  `;
}

export function emitStruggleSignal(topic = "") {
  window.dispatchEvent(new CustomEvent("maxi:struggle", { detail: { topic } }));
}

/* ==========================================================================
   Web Speech API Helpers (Tanya Lisan & Jawab Lisan Bahasa Indonesia)
   ========================================================================== */

const VOICE_AUTO_KEY = "matrix_learning_voice_auto";

export function isVoiceAutoSpeak() {
  return window.localStorage.getItem(VOICE_AUTO_KEY) !== "off";
}

export function setVoiceAutoSpeak(enabled) {
  window.localStorage.setItem(VOICE_AUTO_KEY, enabled ? "on" : "off");
}

export function isSpeechInputSupported() {
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function isSpeechOutputSupported() {
  return Boolean(window.speechSynthesis && typeof window.SpeechSynthesisUtterance === "function");
}

export function cleanMathTextForSpeech(raw) {
  if (!raw || typeof raw !== "string") return "";
  return raw
    .replace(/\$\$/g, " ")
    .replace(/\$/g, " ")
    .replace(/\\det\(([^)]+)\)/g, "determinan $1")
    .replace(/\\text\{([^}]+)\}/g, "$1")
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, "$1 per $2")
    .replace(/\^\{-1\}|⁻¹/g, " invers")
    .replace(/\^T|ᵀ/g, " transpose")
    .replace(/\\times|×/g, " kali ")
    .replace(/\\neq|≠/g, " tidak sama dengan ")
    .replace(/\\approx|≈/g, " kira-kira ")
    .replace(/\\implies|⇒/g, " maka ")
    .replace(/\\begin\{[pb]?matrix\}|\\end\{[pb]?matrix\}/g, " matriks ")
    .replace(/\\\\/g, ", ")
    .replace(/&/g, " ")
    .replace(/^\s*[-•*]\s+/gm, "")
    .replace(/[*_`#]/g, "")
    .replace(/\\[a-zA-Z]+/g, " ")
    .replace(/\s*\n+\s*/g, ". ")
    .replace(/\.\s*\./g, ".")
    .replace(/\s+/g, " ")
    .trim();
}

let activeSpeechSeq = 0;
let cachedVoices = [];

const VOICE_STYLE_KEY = "matrix_learning_voice_style";
export const VOICE_STYLES = {
  ceria: { label: "Ceria", pitch: 1.22, rate: 1.05 },
  hangat: { label: "Hangat", pitch: 1.1, rate: 1.0 },
  santai: { label: "Santai", pitch: 0.96, rate: 0.98 },
};

export function getVoiceStyle() {
  const saved = window.localStorage.getItem(VOICE_STYLE_KEY);
  return VOICE_STYLES[saved] ? saved : "ceria";
}

export function cycleVoiceStyle() {
  const keys = Object.keys(VOICE_STYLES);
  const current = getVoiceStyle();
  const next = keys[(keys.indexOf(current) + 1) % keys.length];
  window.localStorage.setItem(VOICE_STYLE_KEY, next);
  return next;
}

if (typeof window !== "undefined" && window.speechSynthesis) {
  const refreshVoices = () => {
    try {
      cachedVoices = window.speechSynthesis.getVoices() || [];
    } catch {}
  };
  refreshVoices();
  window.speechSynthesis.addEventListener?.("voiceschanged", refreshVoices);
}

function pickBestIndonesianVoice() {
  const voices = cachedVoices.length ? cachedVoices : (window.speechSynthesis.getVoices() || []);
  const idVoices = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith("id"));
  if (!idVoices.length) return null;

  // Hindari suara Google Asisten yang kaku jika ada suara natural lain (Gadis / Ardi / Damayanti / Natural / Neural)
  const nonGoogle = idVoices.filter((v) => !/google/i.test(v.name));
  const preferredPool = nonGoogle.length ? nonGoogle : idVoices;

  return (
    preferredPool.find((v) => /gadis|damayanti|natural|neural|andika|ardi/i.test(v.name)) ||
    preferredPool[0]
  );
}

function splitIntoSpeechChunks(text, maxLen = 165) {
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const chunks = [];
  let current = "";
  for (const s of sentences) {
    if ((current + " " + s).trim().length <= maxLen) {
      current = current ? `${current} ${s}` : s;
    } else {
      if (current) chunks.push(current);
      if (s.length <= maxLen) {
        current = s;
      } else {
        // Pecah kalimat super panjang pada koma agar tidak tersendat
        const parts = s.split(/,\s*/);
        let sub = "";
        for (const p of parts) {
          if ((sub + ", " + p).length <= maxLen) {
            sub = sub ? `${sub}, ${p}` : p;
          } else {
            if (sub) chunks.push(sub);
            sub = p;
          }
        }
        current = sub;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

export function stopRobotSpeech() {
  activeSpeechSeq++;
  try {
    if (isSpeechOutputSupported()) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // Abaikan
  }
}

export function speakRobotText(text, { onStart, onEnd } = {}) {
  if (!isSpeechOutputSupported()) {
    onEnd?.();
    return false;
  }
  const spoken = cleanMathTextForSpeech(text);
  if (!spoken) {
    onEnd?.();
    return false;
  }

  try {
    const seq = ++activeSpeechSeq;
    window.speechSynthesis.cancel();

    const chunks = splitIntoSpeechChunks(spoken);
    const voice = pickBestIndonesianVoice();
    const style = VOICE_STYLES[getVoiceStyle()] || VOICE_STYLES.ceria;
    let idx = 0;
    let started = false;

    const speakNext = () => {
      if (seq !== activeSpeechSeq) return;
      if (idx >= chunks.length) {
        onEnd?.();
        return;
      }
      const utter = new SpeechSynthesisUtterance(chunks[idx]);
      utter.lang = "id-ID";
      utter.rate = style.rate;
      utter.pitch = style.pitch;
      if (voice) utter.voice = voice;

      utter.onstart = () => {
        if (seq !== activeSpeechSeq) return;
        if (!started) {
          started = true;
          onStart?.();
        }
      };
      utter.onend = () => {
        if (seq !== activeSpeechSeq) return;
        idx++;
        speakNext();
      };
      utter.onerror = () => {
        if (seq !== activeSpeechSeq) return;
        onEnd?.();
      };

      window.speechSynthesis.speak(utter);
    };

    speakNext();
    return true;
  } catch {
    onEnd?.();
    return false;
  }
}

export function createVoiceRecognizer({ onStart, onInterim, onResult, onError, onEnd }) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return null;
  const rec = new SR();
  rec.lang = "id-ID";
  rec.interimResults = true;
  rec.maxAlternatives = 1;
  rec.continuous = false;

  rec.onstart = () => onStart?.();
  rec.onresult = (event) => {
    let interim = "";
    let finalText = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const t = event.results[i][0].transcript;
      if (event.results[i].isFinal) finalText += t;
      else interim += t;
    }
    if (interim) onInterim?.(interim);
    if (finalText) onResult?.(finalText.trim());
  };
  rec.onerror = (event) => {
    const code = event?.error;
    let msg = "Gagal menangkap suara.";
    if (code === "not-allowed" || code === "service-not-allowed") {
      msg = "Izin mikrofon ditolak. Aktifkan izin mikrofon di browser untuk bertanya secara lisan.";
    } else if (code === "no-speech") {
      msg = "Tidak ada suara terdeteksi. Coba ucapkan pertanyaanmu lebih dekat ke mikrofon.";
    }
    onError?.(msg);
  };
  rec.onend = () => onEnd?.();
  return rec;
}
