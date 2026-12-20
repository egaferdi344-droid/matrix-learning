/**
 * MATRIX LEARNING — Maskot "Maxi", Confetti, Sound Effects,
 * serta Pengelola Suara & Mikrofon Terpusat (Single Session + State Machine).
 * 100% Vanilla JS + inline SVG + Canvas 2D + Web Audio API + Web Speech API.
 */

const SOUND_KEY = "matrix_learning_sound";
const VOICE_PREFS_KEY = "matrix_learning_voice_prefs_v1";
const LEGACY_VOICE_AUTO_KEY = "matrix_learning_voice_auto";
const LEGACY_VOICE_STYLE_KEY = "matrix_learning_voice_style";
const LEGACY_VOICE_NAME_KEY = "matrix_learning_voice_name";

let audioCtx = null;

function getStorage() {
  try {
    return typeof window !== "undefined" && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

/* ==========================================================================
   Efek Suara UI (Web Audio API)
   ========================================================================== */

export function isSoundEnabled() {
  const st = getStorage();
  return st ? st.getItem(SOUND_KEY) !== "off" : true;
}

export function toggleSound() {
  const next = !isSoundEnabled();
  getStorage()?.setItem(SOUND_KEY, next ? "on" : "off");
  if (next) playSound("pop");
  return next;
}

function getAudioCtx() {
  if (typeof window === "undefined") return null;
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
    // Abaikan jika browser memblokir autoplay audio
  }
}

export function launchConfetti(count = 75) {
  if (typeof window === "undefined" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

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
  if (typeof document === "undefined") return;
  const el = document.createElement("div");
  el.className = "xp-burst";
  el.setAttribute("aria-live", "polite");
  el.textContent = reason ? `+${amount} XP · ${reason}` : `+${amount} XP!`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1900);
}

/* ==========================================================================
   Maskot Maxi — Robot Digital Mini Berartikulasi
   mood: "happy" | "walk" | "thinking" | "listening" | "speaking" | "cheer" | "encourage" | "wave"
   ========================================================================== */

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
      <ellipse class="robot-shadow" cx="60" cy="121" rx="25" ry="5" fill="rgba(15, 23, 42, 0.22)"/>
      <g class="robot-body-float">
        <g class="robot-leg-l">
          <rect x="42" y="99" width="12" height="14" rx="6" fill="#1E3A8A"/>
          <rect x="40" y="108" width="16" height="7" rx="3.5" fill="#3B82F6"/>
        </g>
        <g class="robot-leg-r">
          <rect x="66" y="99" width="12" height="14" rx="6" fill="#1E3A8A"/>
          <rect x="64" y="108" width="16" height="7" rx="3.5" fill="#3B82F6"/>
        </g>
        <g class="robot-arm-l">
          <circle cx="31" cy="76" r="5" fill="#1E3A8A"/>
          <path d="M29 76 Q14 78 16 92" stroke="#93C5FD" stroke-width="7.5" stroke-linecap="round" fill="none"/>
          <circle cx="16" cy="94" r="5.5" fill="#3B82F6" stroke="#1E3A8A" stroke-width="1.5"/>
        </g>
        <g class="robot-arm-r">
          <circle cx="89" cy="76" r="5" fill="#1E3A8A"/>
          <path d="M91 76 Q106 78 104 92" stroke="#93C5FD" stroke-width="7.5" stroke-linecap="round" fill="none"/>
          <circle cx="104" cy="94" r="5.5" fill="#3B82F6" stroke="#1E3A8A" stroke-width="1.5"/>
        </g>
        <rect x="36" y="67" width="48" height="36" rx="15" fill="url(#robotChestGrad)" stroke="#1E3A8A" stroke-width="2.2"/>
        <rect x="47" y="74" width="26" height="18" rx="6" fill="#0F172A" stroke="#60A5FA" stroke-width="1.5"/>
        <rect x="52" y="78" width="5.5" height="4.5" rx="1.2" fill="${coreColor}"/>
        <rect x="62.5" y="78" width="5.5" height="4.5" rx="1.2" fill="#FFFFFF"/>
        <rect x="52" y="84.5" width="5.5" height="4.5" rx="1.2" fill="#FFFFFF"/>
        <rect x="62.5" y="84.5" width="5.5" height="4.5" rx="1.2" fill="${coreColor}"/>
        <rect x="53" y="61" width="14" height="8" rx="3" fill="#1E3A8A"/>
        <g class="robot-head">
          <line x1="60" y1="22" x2="60" y2="12" stroke="#3B82F6" stroke-width="3.5" stroke-linecap="round"/>
          <circle cx="60" cy="10" r="5.5" fill="${antennaColor}" stroke="#FFFFFF" stroke-width="1.8"/>
          <rect x="20" y="34" width="9" height="20" rx="4.5" fill="#F59E0B" stroke="#1E3A8A" stroke-width="1.8"/>
          <rect x="91" y="34" width="9" height="20" rx="4.5" fill="#F59E0B" stroke="#1E3A8A" stroke-width="1.8"/>
          <rect x="26" y="21" width="68" height="44" rx="19" fill="url(#robotShellGrad)" stroke="#1E3A8A" stroke-width="2.2"/>
          <rect x="33" y="28" width="54" height="32" rx="13" fill="#0F172A"/>
          <path d="M38 31 H64" stroke="rgba(255,255,255,0.22)" stroke-width="2.2" stroke-linecap="round"/>
          <ellipse cx="40" cy="49" rx="3.5" ry="2" fill="#F472B6" opacity="0.7"/>
          <ellipse cx="80" cy="49" rx="3.5" ry="2" fill="#F472B6" opacity="0.7"/>
          ${visorEyes}
          ${visorMouth}
        </g>
      </g>
      ${extra}
    </svg>
  `;
}

export function emitStruggleSignal(topic = "") {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("maxi:struggle", { detail: { topic } }));
}

/* ==========================================================================
   Konfigurasi & Preferensi Suara Maxi (Web Speech API + Abstraksi Provider)
   ========================================================================== */

export const MAXI_STATES = Object.freeze({
  IDLE: "IDLE",
  LISTENING: "LISTENING",
  THINKING: "THINKING",
  SPEAKING: "SPEAKING",
  PAUSED: "PAUSED",
  ERROR: "ERROR",
});

export const GEMINI_MALE_VOICES = [
  { id: "Puck", label: "Puck — Cowok Ceria (Gemini)" },
  { id: "Achird", label: "Achird — Cowok Ramah (Gemini)" },
  { id: "Fenrir", label: "Fenrir — Cowok Antusias (Gemini)" },
  { id: "Charon", label: "Charon — Cowok Tenang (Gemini)" },
  { id: "Orus", label: "Orus — Cowok Tegas (Gemini)" },
];

export const VOICE_STYLES = {
  ceria: { label: "Ceria", pitch: 1.0, rateMultiplier: 1.0 },
  hangat: { label: "Hangat", pitch: 0.94, rateMultiplier: 1.0 },
  santai: { label: "Santai", pitch: 0.88, rateMultiplier: 0.96 },
};

let memoryVoicePrefs = null;

export function getVoicePrefs() {
  const st = getStorage();
  const defaults = {
    autoSpeak: true,
    proactiveVoice: false, // Default OFF: bubble visual saja agar Maxi tidak tiba-tiba bicara sendiri
    wakeModeEnabled: false, // Default OFF: diaktifkan eksplisit oleh pengguna
    allowBrowserFallback: false, // Default OFF: jangan tiba-tiba berubah jadi suara Google browser saat Gemini lambat/sibuk
    ttsEngine: "gemini", // "gemini" (suara cowok Gemini TTS) | "browser" (Web Speech API)
    geminiVoice: "Puck",
    voiceName: "",
    voiceStyle: "ceria",
    rate: 1.0,
  };
  if (!st) return memoryVoicePrefs ? { ...defaults, ...memoryVoicePrefs } : defaults;

  try {
    const raw = st.getItem(VOICE_PREFS_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      const validGemini = GEMINI_MALE_VOICES.some((v) => v.id === p.geminiVoice);
      return {
        autoSpeak: typeof p.autoSpeak === "boolean" ? p.autoSpeak : defaults.autoSpeak,
        proactiveVoice: Boolean(p.proactiveVoice),
        wakeModeEnabled: Boolean(p.wakeModeEnabled),
        allowBrowserFallback: Boolean(p.allowBrowserFallback),
        ttsEngine: p.ttsEngine === "browser" ? "browser" : "gemini",
        geminiVoice: validGemini ? p.geminiVoice : "Puck",
        voiceName: typeof p.voiceName === "string" ? p.voiceName : "",
        voiceStyle: VOICE_STYLES[p.voiceStyle] ? p.voiceStyle : "ceria",
        rate: Number.isFinite(p.rate) ? Math.min(1.3, Math.max(0.85, p.rate)) : 1.0,
      };
    }
    // Migrasi preferensi lama bila ada
    const legacyAuto = st.getItem(LEGACY_VOICE_AUTO_KEY);
    const legacyStyle = st.getItem(LEGACY_VOICE_STYLE_KEY);
    const legacyName = st.getItem(LEGACY_VOICE_NAME_KEY);
    return {
      ...defaults,
      autoSpeak: legacyAuto !== "off",
      voiceStyle: VOICE_STYLES[legacyStyle] ? legacyStyle : "ceria",
      voiceName: legacyName || "",
    };
  } catch {
    return memoryVoicePrefs ? { ...defaults, ...memoryVoicePrefs } : defaults;
  }
}

export function saveVoicePrefs(patch) {
  const next = { ...getVoicePrefs(), ...patch };
  if (!VOICE_STYLES[next.voiceStyle]) next.voiceStyle = "ceria";
  if (!GEMINI_MALE_VOICES.some((v) => v.id === next.geminiVoice)) next.geminiVoice = "Puck";
  next.ttsEngine = next.ttsEngine === "browser" ? "browser" : "gemini";
  next.rate = Math.min(1.4, Math.max(0.85, Number(next.rate) || 1.12));
  memoryVoicePrefs = next;
  getStorage()?.setItem(VOICE_PREFS_KEY, JSON.stringify(next));
  return next;
}

export function isVoiceAutoSpeak() {
  return getVoicePrefs().autoSpeak;
}

export function setVoiceAutoSpeak(enabled) {
  saveVoicePrefs({ autoSpeak: Boolean(enabled) });
}

export function getVoiceStyle() {
  return getVoicePrefs().voiceStyle;
}

export function cycleVoiceStyle() {
  const keys = Object.keys(VOICE_STYLES);
  const current = getVoiceStyle();
  const next = keys[(keys.indexOf(current) + 1) % keys.length];
  saveVoicePrefs({ voiceStyle: next });
  return next;
}

export function setSelectedVoiceName(name) {
  saveVoicePrefs({ voiceName: name || "" });
}

export function isSpeechInputSupported() {
  return typeof window !== "undefined" && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function isSpeechOutputSupported() {
  if (typeof window === "undefined") return false;
  return Boolean(
    window.Audio ||
      window.AudioContext ||
      window.webkitAudioContext ||
      (window.speechSynthesis && typeof window.SpeechSynthesisUtterance === "function")
  );
}

let cachedVoices = [];
if (typeof window !== "undefined" && window.speechSynthesis) {
  const refreshVoices = () => {
    try {
      cachedVoices = window.speechSynthesis.getVoices() || [];
    } catch {}
  };
  refreshVoices();
  window.speechSynthesis.addEventListener?.("voiceschanged", refreshVoices);
}

/**
 * Memberi skor setiap suara untuk memilih suara perempuan muda Indonesia paling natural.
 * Fungsi murni agar mudah diuji lewat unit test.
 */
export function scoreIndonesianFemaleVoice(voice) {
  if (!voice || !voice.name) return -1;
  const lang = String(voice.lang || "").toLowerCase();
  const name = String(voice.name || "");
  if (!lang.startsWith("id")) return -1;

  let score = 10;
  // Indikator suara perempuan Indonesia yang dikenal di Windows/Edge/macOS/Android
  if (/\b(gadis|damayanti|putri|siti|female|woman|perempuan)\b/i.test(name)) score += 45;
  // Indikator suara natural/neural
  if (/\b(natural|neural|online|enhanced|premium)\b/i.test(name)) score += 25;
  // Hindari suara laki-laki bila ada suara perempuan
  if (/\b(ardi|andika|male|man|laki)\b/i.test(name)) score -= 20;
  // Suara lokal OS mendukung pitch/intonasi lebih baik dibanding jaringan Google default
  if (voice.localService) score += 10;
  if (/google/i.test(name)) score -= 8;

  return score;
}

export function getIndonesianVoices(voiceListOverride = null) {
  const voices = Array.isArray(voiceListOverride)
    ? voiceListOverride
    : cachedVoices.length
    ? cachedVoices
    : typeof window !== "undefined" && window.speechSynthesis
    ? window.speechSynthesis.getVoices() || []
    : [];
  return voices
    .filter((v) => v && String(v.lang || "").toLowerCase().startsWith("id"))
    .sort((a, b) => scoreIndonesianFemaleVoice(b) - scoreIndonesianFemaleVoice(a));
}

export function pickBestIndonesianVoice(voiceListOverride = null, preferredName = null) {
  const idVoices = getIndonesianVoices(voiceListOverride);
  if (!idVoices.length) return null;

  const targetName = preferredName !== null ? preferredName : getVoicePrefs().voiceName;
  if (targetName) {
    const exact = idVoices.find((v) => v.name === targetName);
    if (exact) return exact;
  }
  return idVoices[0];
}

export function getVoiceQualityInfo(voiceListOverride = null) {
  const idVoices = getIndonesianVoices(voiceListOverride);
  const chosen = pickBestIndonesianVoice(voiceListOverride);
  if (!idVoices.length || !chosen) {
    return {
      hasIndonesian: false,
      hasNaturalFemale: false,
      chosenName: "",
      note: "Browser ini belum menyediakan suara Bahasa Indonesia bawaan. Maxi akan memakai suara sistem default.",
    };
  }
  const hasNaturalFemale = scoreIndonesianFemaleVoice(chosen) >= 50;
  return {
    hasIndonesian: true,
    hasNaturalFemale,
    chosenName: chosen.name,
    note: hasNaturalFemale
      ? `Menggunakan suara natural: ${chosen.name}.`
      : `Menggunakan suara perangkat: ${chosen.name}. Jika ingin suara perempuan Indonesia yang lebih natural, coba Microsoft Edge (Microsoft Gadis Natural).`,
  };
}

export function cleanMathTextForSpeech(raw) {
  if (!raw || typeof raw !== "string") return "";
  return raw
    .replace(/\[NAV:[^\]]+\]/g, " ")
    .replace(/\$\$/g, " ")
    .replace(/\$/g, " ")
    .replace(/\\det\(([^)]+)\)/g, "determinan $1")
    .replace(/\\text\{([^}]+)\}/g, "$1")
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, "$1 per $2")
    .replace(/\^\{-1\}|⁻¹/g, " invers")
    .replace(/\^T|ᵀ/g, " transpose")
    .replace(/\\times|\\cdot|×/g, " kali ")
    .replace(/\\neq|≠/g, " tidak sama dengan ")
    .replace(/\\approx|≈/g, " kira-kira ")
    .replace(/\\leq?|≤/g, " kurang dari atau sama dengan ")
    .replace(/\\geq?|≥/g, " lebih dari atau sama dengan ")
    .replace(/\\implies|⇒/g, " maka ")
    .replace(/=/g, " sama dengan ")
    .replace(/\+/g, " tambah ")
    // Hanya ubah tanda minus menjadi "dikurangi" untuk konteks matematika (BUKAN kata ulang seperti "sama-sama" / "pelan-pelan")
    .replace(/([a-zA-Z0-9)])\s*−\s*([a-zA-Z0-9(])/g, "$1 dikurangi $2")
    .replace(/(\d|\))\s*-\s*(\d|\()/g, "$1 dikurangi $2")
    .replace(/(\b[a-zA-Z]{1,2}\b|\d)\s+-\s+(\b[a-zA-Z]{1,2}\b|\d|\()/g, "$1 dikurangi $2")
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

export function splitIntoSpeechChunks(text, maxLen = 165) {
  const sentences = String(text || "")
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

export function isLikelySelfEcho(transcript, lastSpokenText, elapsedMs) {
  if (!transcript || !lastSpokenText || elapsedMs > 7000) return false;
  const norm = (s) =>
    String(s)
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .split(/\s+/)
      .filter((w) => w.length > 2);
  const words = norm(transcript);
  if (!words.length) return false;
  const spokenSet = new Set(norm(lastSpokenText));
  let hits = 0;
  for (const w of words) {
    if (spokenSet.has(w)) hits++;
  }
  return hits / words.length >= 0.45;
}

/* ==========================================================================
   Single Voice & Microphone Session Controller (Anti-Loop & Anti-Konflik)
   ========================================================================== */

export function createMaxiVoiceSession({
  speechSynthesisObj = null,
  synth: synthOpt = null,
  SpeechRecognitionCtor = null,
  RecognitionCtor = null,
  UtteranceCtor = null,
  fetchImpl = null,
  AudioCtor = null,
} = {}) {
  const synth = synthOpt || speechSynthesisObj || (typeof window !== "undefined" ? window.speechSynthesis : null);
  const SRCtor =
    RecognitionCtor ||
    SpeechRecognitionCtor ||
    (typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null);
  const UtterCtor =
    UtteranceCtor || (typeof SpeechSynthesisUtterance !== "undefined" ? SpeechSynthesisUtterance : null);
  const fetchFn = fetchImpl || (typeof window !== "undefined" && typeof window.fetch === "function" ? window.fetch.bind(window) : null);
  const AudioClass = AudioCtor || (typeof window !== "undefined" && typeof window.Audio === "function" ? window.Audio : null);

  let state = MAXI_STATES.IDLE;
  let speechSeq = 0;
  let pendingEndCb = null;
  let activeAudio = null;
  let activeAudioUrl = null;
  let activeTtsAbort = null;
  let activePcmSources = [];
  let pcmWatchdogTimer = null;
  let lastSpokenClean = "";
  let lastSpokenEndedAt = 0;
  let lastTtsDebugStatus = { mode: "idle", detail: "" };

  // Single recognizer lock: hanya boleh 1 recognizer aktif (manual ATAU wake)
  let activeRec = null;
  let activeRecKind = null; // "manual" | "wake" | null
  let wakeCallback = null;
  let wakeDesired = false;
  let wakeRetryCount = 0;
  let wakeRestartTimer = null;
  let manualStarting = false;

  const listeners = new Set();

  function setState(next, detail = "") {
    state = next;
    listeners.forEach((cb) => {
      try {
        cb(state, detail);
      } catch {}
    });
    // Pastikan mic obrolan/wake SELALU pulih jika sempat mati saat THINKING/SPEAKING/ERROR
    if (
      (next === MAXI_STATES.IDLE || next === MAXI_STATES.ERROR) &&
      !activeRec &&
      wakeCallback &&
      (wakeDesired || getVoicePrefs().wakeModeEnabled)
    ) {
      scheduleWakeResume(350);
    }
  }

  function getState() {
    return state;
  }

  function subscribe(cb) {
    listeners.add(cb);
    return () => listeners.delete(cb);
  }

  function stopActiveRecognition({ keepWakeDesired = false } = {}) {
    clearTimeout(wakeRestartTimer);
    wakeRestartTimer = null;
    if (!keepWakeDesired) {
      wakeCallback = null;
      wakeDesired = false;
      wakeRetryCount = 0;
    }
    if (activeRec) {
      const rec = activeRec;
      activeRec = null;
      activeRecKind = null;
      try {
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        rec.abort();
      } catch {}
    }
    if (state === MAXI_STATES.LISTENING) {
      setState(MAXI_STATES.IDLE);
    }
  }

  function stopManualRecognition() {
    if (activeRecKind === "manual" && activeRec) {
      const rec = activeRec;
      activeRec = null;
      activeRecKind = null;
      try {
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        rec.abort();
      } catch {}
    }
    if (state === MAXI_STATES.LISTENING) {
      setState(MAXI_STATES.IDLE);
    }
  }

  function cleanupAudio() {
    clearTimeout(pcmWatchdogTimer);
    pcmWatchdogTimer = null;
    if (activeTtsAbort) {
      try { activeTtsAbort.abort(); } catch {}
      activeTtsAbort = null;
    }
    if (activePcmSources.length) {
      for (const src of activePcmSources) {
        try {
          src.onended = null;
          src.stop();
          src.disconnect();
        } catch {}
      }
      activePcmSources = [];
    }
    if (activeAudio) {
      try {
        activeAudio.onplay = null;
        activeAudio.onended = null;
        activeAudio.onerror = null;
        activeAudio.pause();
        activeAudio.src = "";
      } catch {}
      activeAudio = null;
    }
    if (activeAudioUrl) {
      try { URL.revokeObjectURL(activeAudioUrl); } catch {}
      activeAudioUrl = null;
    }
  }

  function stopSpeech() {
    speechSeq++;
    const cb = pendingEndCb;
    pendingEndCb = null;
    cleanupAudio();
    try {
      synth?.cancel?.();
    } catch {}
    if (state === MAXI_STATES.SPEAKING) {
      lastSpokenEndedAt = Date.now();
      setState(MAXI_STATES.IDLE);
    }
    if (typeof cb === "function") {
      try {
        cb();
      } catch {}
    }
    // Pulihkan wake/conversation mode hanya jika browser menutupnya (activeRec === null); jika masih terbuka, jangan restart agar tidak bunyi notif mic
    if (!activeRec && wakeCallback && (wakeDesired || getVoicePrefs().wakeModeEnabled)) {
      scheduleWakeResume(800);
    }
  }

  function scheduleWakeResume(delayMs = 1100) {
    clearTimeout(wakeRestartTimer);
    if (!wakeCallback || (!wakeDesired && !getVoicePrefs().wakeModeEnabled)) return;
    wakeRestartTimer = setTimeout(() => {
      if (!wakeCallback || (!wakeDesired && !getVoicePrefs().wakeModeEnabled)) return;
      if (state === MAXI_STATES.SPEAKING || state === MAXI_STATES.THINKING || activeRecKind === "manual") return;
      startWake(wakeCallback);
    }, delayMs);
  }

  function unlockAudio() {
    try {
      const ctx = getAudioCtx();
      if (ctx && ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
    } catch {}
  }

  /**
   * Membuat pipeline pembacaan suara per kalimat secara real-time saat teks jawaban masih di-stream dari AI.
   * Kalimat ke-1 langsung dimintakan audio TTS tanpa menunggu kalimat ke-2/3 selesai ditulis AI,
   * sedangkan kalimat berikutnya di-prefetch paralel dan dijadwalkan rapat pada satu timeline Web Audio.
   */
  function createSpeechPipeline({ onStart, onEnd } = {}) {
    const prefs = getVoicePrefs();
    const canUseGemini = prefs.ttsEngine === "gemini" && Boolean(fetchFn && (AudioClass || getAudioCtx()));
    const canUseBrowser = Boolean(synth && UtterCtor);

    stopManualRecognition();
    stopSpeech();

    const seq = ++speechSeq;
    lastSpokenClean = "";
    pendingEndCb = onEnd || null;

    let finished = false;
    let startedOnce = false;
    let inputClosed = false;
    let startWatchdogTimer = null;

    const finish = () => {
      if (finished || seq !== speechSeq) return;
      finished = true;
      clearTimeout(startWatchdogTimer);
      startWatchdogTimer = null;
      cleanupAudio();
      const cb = pendingEndCb;
      pendingEndCb = null;
      lastSpokenEndedAt = Date.now();
      setState(MAXI_STATES.IDLE);
      cb?.();
      if (!activeRec && wakeCallback && (wakeDesired || getVoicePrefs().wakeModeEnabled)) {
        scheduleWakeResume(450);
      }
    };

    if (!canUseGemini && !canUseBrowser) {
      return {
        pushText() {},
        finishInput() {
          finish();
        },
        cancel() {
          stopSpeech();
        },
      };
    }

    // Mode Browser SpeechSynthesis (sinkron, juga dipakai di unit test Node)
    if (!canUseGemini) {
      const style = VOICE_STYLES[prefs.voiceStyle] || VOICE_STYLES.ceria;
      const voice = pickBestIndonesianVoice();
      const browserQueue = [];
      let speakingBrowser = false;

      const pumpBrowser = () => {
        if (seq !== speechSeq || speakingBrowser) return;
        if (browserQueue.length === 0) {
          if (inputClosed) finish();
          return;
        }
        speakingBrowser = true;
        const nextText = browserQueue.shift();
        const utter = new UtterCtor(nextText);
        utter.lang = "id-ID";
        utter.pitch = style.pitch;
        utter.rate = Math.min(1.3, Math.max(0.75, prefs.rate * style.rateMultiplier));
        if (voice) utter.voice = voice;

        utter.onstart = () => {
          if (seq !== speechSeq) return;
          if (!startedOnce) {
            startedOnce = true;
            setState(MAXI_STATES.SPEAKING);
            onStart?.();
          }
        };
        utter.onend = () => {
          if (seq !== speechSeq) return;
          speakingBrowser = false;
          pumpBrowser();
        };
        utter.onerror = () => {
          speakingBrowser = false;
          pumpBrowser();
        };

        try {
          synth.speak(utter);
        } catch {
          speakingBrowser = false;
          finish();
        }
      };

      return {
        pushText(rawSegment) {
          if (seq !== speechSeq || inputClosed) return;
          const cleaned = cleanMathTextForSpeech(rawSegment);
          if (!cleaned) return;
          lastSpokenClean = (lastSpokenClean ? `${lastSpokenClean} ${cleaned}` : cleaned).slice(-1600);
          const subChunks = splitIntoSpeechChunks(cleaned, 165);
          browserQueue.push(...subChunks);
          pumpBrowser();
        },
        finishInput() {
          if (seq !== speechSeq) return;
          inputClosed = true;
          if (!speakingBrowser && browserQueue.length === 0) finish();
        },
        cancel() {
          stopSpeech();
        },
      };
    }

    // Mode Gemini TTS Streaming + Jitter Buffer halus (anti putus-putus) + Prefetch 1 kalimat ke depan
    const rawRate = Number(prefs.rate) || 1.0;
    // Gunakan 1.0x secara default agar stream PCM tidak underrun & suara cowok tidak berubah cempreng
    const playbackRate = rawRate >= 0.95 && rawRate <= 1.15 ? 1.0 : Math.min(1.3, Math.max(0.85, rawRate));
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    activeTtsAbort = controller;

    const ctx = getAudioCtx();
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const items = [];
    let playIdx = 0;
    let pumping = false;
    let nextStartTime = 0;

    // Ambang jitter buffer: kumpulkan minimal ~220ms (10.560 byte @ 24kHz 16-bit mono) sebelum mulai putar,
    // lalu gabungkan potongan kecil minimal ~140ms (6.720 byte) agar bebas suara patah-patah/klik
    const INITIAL_PREBUFFER_BYTES = 10560;
    const COALESCE_CHUNK_BYTES = 6720;

    const raceWithTimeout = (promise, ms, label = "Timeout") =>
      new Promise((resolve, reject) => {
        const t = setTimeout(() => reject(new Error(label)), ms);
        Promise.resolve(promise).then(
          (v) => {
            clearTimeout(t);
            resolve(v);
          },
          (e) => {
            clearTimeout(t);
            reject(e);
          }
        );
      });

    const fetchTtsResponse = async (chunkText, attempt = 1) => {
      const res = await raceWithTimeout(
        fetchFn("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: chunkText.slice(0, 750),
            voice: prefs.geminiVoice || "Puck",
            style: prefs.voiceStyle || "ceria",
            stream: true,
          }),
          signal: controller?.signal,
        }),
        14000,
        "Suara Gemini timeout"
      );
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        if ((res.status === 429 || res.status >= 500) && attempt < 2 && seq === speechSeq) {
          await new Promise((r) => setTimeout(r, 400));
          if (seq === speechSeq) return fetchTtsResponse(chunkText, attempt + 1);
        }
        throw new Error(errJson.error || `TTS HTTP ${res.status}`);
      }
      return res;
    };

    const mergeByteArrays = (chunks, totalBytes) => {
      const out = new Uint8Array(totalBytes);
      let offset = 0;
      for (const c of chunks) {
        out.set(c, offset);
        offset += c.byteLength;
      }
      return out;
    };

    const schedulePcmBlock = (buf) => {
      if (!ctx || !buf || buf.byteLength < 2) return;
      const sampleCount = buf.byteLength >> 1;
      const floatData = new Float32Array(sampleCount);
      const view = new DataView(buf.buffer, buf.byteOffset, sampleCount * 2);
      for (let i = 0; i < sampleCount; i++) {
        floatData[i] = view.getInt16(i * 2, true) / 32768;
      }

      const audioBuffer = ctx.createBuffer(1, sampleCount, 24000);
      audioBuffer.getChannelData(0).set(floatData);

      const src = ctx.createBufferSource();
      src.buffer = audioBuffer;
      src.playbackRate.value = playbackRate;
      src.connect(ctx.destination);

      const now = ctx.currentTime;
      // Beri bantalan aman 90ms saat mulai atau setelah jeda jaringan agar tidak underrun
      if (nextStartTime < now + 0.04) {
        nextStartTime = now + 0.09;
      }
      src.start(nextStartTime);
      nextStartTime += audioBuffer.duration / playbackRate;
      activePcmSources.push(src);

      if (!startedOnce) {
        startedOnce = true;
        clearTimeout(startWatchdogTimer);
        startWatchdogTimer = null;
        setState(MAXI_STATES.SPEAKING);
        onStart?.();
      }

      src.onended = () => {
        const pos = activePcmSources.indexOf(src);
        if (pos !== -1) activePcmSources.splice(pos, 1);
        checkAllAudioFinished();
      };
    };

    const checkAllAudioFinished = () => {
      if (seq !== speechSeq || finished) return;
      if (inputClosed && playIdx >= items.length && !pumping) {
        if (activePcmSources.length === 0 && !activeAudio) {
          finish();
        } else if (ctx) {
          // Watchdog anti-macet: pastikan SPEAKING selalu kembali ke IDLE walau browser melewatkan onended
          clearTimeout(pcmWatchdogTimer);
          const remainMs = Math.max(120, Math.ceil((nextStartTime - ctx.currentTime) * 1000) + 320);
          pcmWatchdogTimer = setTimeout(() => {
            if (seq === speechSeq) finish();
          }, remainMs);
        }
      }
    };

    const kickPrefetch = () => {
      // Prefetch maksimal 1 kalimat berikutnya saja agar tidak kena throttling konkurensi Free Tier
      const maxIdx = Math.min(items.length - 1, playIdx + 1);
      for (let i = playIdx; i <= maxIdx; i++) {
        if (!items[i].resPromise) {
          items[i].resPromise = fetchTtsResponse(items[i].text);
          items[i].resPromise.catch(() => {});
        }
      }
    };

    const fallbackRemainingToBrowser = (fromIndex) => {
      if (!canUseBrowser || seq !== speechSeq) {
        finish();
        return;
      }
      const restText = items
        .slice(fromIndex)
        .map((it) => it.text)
        .join(" ");
      if (!restText) {
        finish();
        return;
      }
      const chunks = splitIntoSpeechChunks(restText, 165);
      const style = VOICE_STYLES[prefs.voiceStyle] || VOICE_STYLES.ceria;
      const voice = pickBestIndonesianVoice();
      let bIdx = 0;
      const nextUtter = () => {
        if (seq !== speechSeq) return;
        if (bIdx >= chunks.length) {
          finish();
          return;
        }
        const utter = new UtterCtor(chunks[bIdx]);
        utter.lang = "id-ID";
        utter.pitch = style.pitch;
        utter.rate = Math.min(1.3, Math.max(0.75, prefs.rate * style.rateMultiplier));
        if (voice) utter.voice = voice;
        utter.onstart = () => {
          if (seq !== speechSeq) return;
          if (!startedOnce) {
            startedOnce = true;
            setState(MAXI_STATES.SPEAKING);
            onStart?.();
          }
        };
        utter.onend = () => {
          bIdx++;
          nextUtter();
        };
        utter.onerror = () => finish();
        try {
          synth.speak(utter);
        } catch {
          finish();
        }
      };
      nextUtter();
    };

    const pump = async () => {
      if (pumping || seq !== speechSeq) return;
      pumping = true;
      try {
        while (playIdx < items.length && seq === speechSeq) {
          kickPrefetch();
          const currentIndex = playIdx;
          const item = items[currentIndex];

          const res = await item.resPromise;
          if (seq !== speechSeq) return;

          lastTtsDebugStatus = {
            mode: "gemini",
            detail: res.headers?.get?.("x-maxi-tts-model") || "gemini-3.8-flash-lite-tts",
          };

          const ct = (res.headers?.get?.("content-type") || "").toLowerCase();
          if (ct.includes("audio/l16") && res.body?.getReader && ctx) {
            if (ctx.state === "suspended") {
              // Batasi waktu resume agar AudioContext yang diblokir browser tidak membekukan Maxi di status berpikir
              try {
                await Promise.race([
                  ctx.resume(),
                  new Promise((r) => setTimeout(r, 350)),
                ]);
              } catch {}
            }
            const reader = res.body.getReader();
            let pendingChunks = [];
            let pendingBytes = 0;
            let leftoverByte = null;
            let sentencePrebuffered = false;

            const flushPending = () => {
              if (pendingBytes === 0 && leftoverByte === null) return;
              let merged = mergeByteArrays(pendingChunks, pendingBytes);
              pendingChunks = [];
              pendingBytes = 0;
              if (leftoverByte !== null) {
                const withPrev = new Uint8Array(1 + merged.byteLength);
                withPrev[0] = leftoverByte;
                withPrev.set(merged, 1);
                merged = withPrev;
                leftoverByte = null;
              }
              if (merged.byteLength % 2 === 1) {
                leftoverByte = merged[merged.byteLength - 1];
                merged = merged.subarray(0, merged.byteLength - 1);
              }
              if (merged.byteLength >= 2) {
                schedulePcmBlock(merged);
              }
            };

            while (true) {
              const { done, value } = await raceWithTimeout(
                reader.read(),
                10000,
                "Aliran audio terputus"
              );
              if (seq !== speechSeq) {
                try { reader.cancel(); } catch {}
                return;
              }
              if (done) {
                flushPending();
                break;
              }
              if (value && value.byteLength) {
                pendingChunks.push(value);
                pendingBytes += value.byteLength;
                const threshold = sentencePrebuffered ? COALESCE_CHUNK_BYTES : INITIAL_PREBUFFER_BYTES;
                if (pendingBytes >= threshold) {
                  sentencePrebuffered = true;
                  flushPending();
                }
              }
            }
            playIdx++;
            continue;
          }

          // Fallback apabila respons berupa WAV tunggal
          const blob = await res.blob();
          if (seq !== speechSeq) return;
          if (!blob || blob.size < 16) {
            throw new Error("Respons audio TTS kosong dari server");
          }
          if (AudioClass) {
            await new Promise((resolve, reject) => {
              const url = URL.createObjectURL(blob);
              activeAudioUrl = url;
              const audio = new AudioClass(url);
              audio.playbackRate = playbackRate;
              activeAudio = audio;
              audio.onplay = () => {
                if (seq !== speechSeq) return;
                if (!startedOnce) {
                  startedOnce = true;
                  setState(MAXI_STATES.SPEAKING);
                  onStart?.();
                }
              };
              audio.onended = () => {
                if (activeAudioUrl) {
                  try { URL.revokeObjectURL(activeAudioUrl); } catch {}
                  activeAudioUrl = null;
                }
                activeAudio = null;
                resolve();
              };
              audio.onerror = () => reject(new Error("Gagal memutar WAV"));
              const p = audio.play();
              if (p && typeof p.catch === "function") p.catch(reject);
            });
            playIdx++;
          } else {
            throw new Error("Audio player tidak tersedia");
          }
        }
      } catch (err) {
        if (seq !== speechSeq) return;
        const msg = err?.message || "Endpoint /api/tts gagal dihubungi";
        pumping = false;
        if (getVoicePrefs().allowBrowserFallback && !startedOnce) {
          lastTtsDebugStatus = { mode: "browser-fallback", detail: msg };
          console.warn("[Maxi TTS] Fallback ke suara browser:", msg);
          cleanupAudio();
          fallbackRemainingToBrowser(playIdx);
          return;
        }
        lastTtsDebugStatus = { mode: "gemini-error", detail: msg };
        console.warn("[Maxi TTS] Suara Gemini belum berhasil:", msg);
        if (!startedOnce || activePcmSources.length === 0) {
          finish();
        } else {
          inputClosed = true;
          playIdx = items.length;
          checkAllAudioFinished();
        }
        return;
      }
      pumping = false;
      checkAllAudioFinished();
    };

    return {
      pushText(rawSegment) {
        if (seq !== speechSeq || inputClosed) return;
        const cleaned = cleanMathTextForSpeech(rawSegment);
        if (!cleaned) return;
        lastSpokenClean = (lastSpokenClean ? `${lastSpokenClean} ${cleaned}` : cleaned).slice(-1600);
        // Hemat kuota Free Tier: gabungkan hingga 260 karakter pada potongan pertama & 420 karakter berikutnya
        const maxLen = items.length === 0 ? 260 : 420;
        const subChunks = splitIntoSpeechChunks(cleaned, maxLen);
        for (const ch of subChunks) {
          items.push({ text: ch, resPromise: null });
        }
        kickPrefetch();
        pump();
      },
      finishInput() {
        if (seq !== speechSeq) return;
        inputClosed = true;
        if (items.length === 0) {
          finish();
          return;
        }
        // Watchdog startup: jika teks sudah selesai tapi audio tak kunjung mulai dalam 12 detik, pulihkan status agar Maxi tidak pernah macet di "berpikir"
        if (!startedOnce && !startWatchdogTimer) {
          startWatchdogTimer = setTimeout(() => {
            if (seq === speechSeq && !startedOnce) {
              lastTtsDebugStatus = { mode: "gemini-error", detail: "Suara terlalu lama merespons" };
              finish();
            }
          }, 12000);
        }
        checkAllAudioFinished();
      },
      cancel() {
        stopSpeech();
      },
    };
  }

  function speak(text, { onStart, onEnd } = {}) {
    const spoken = cleanMathTextForSpeech(text);
    if (!spoken) {
      onEnd?.();
      return false;
    }
    const prefs = getVoicePrefs();
    const canUseGemini = prefs.ttsEngine === "gemini" && Boolean(fetchFn && (AudioClass || getAudioCtx()));
    const canUseBrowser = Boolean(synth && UtterCtor);
    if (!canUseGemini && !canUseBrowser) {
      onEnd?.();
      return false;
    }
    const pipeline = createSpeechPipeline({ onStart, onEnd });
    pipeline.pushText(text);
    pipeline.finishInput();
    return true;
  }

  function mapSpeechError(code) {
    switch (code) {
      case "not-allowed":
      case "service-not-allowed":
        return "Izin mikrofon ditolak. Aktifkan izin mikrofon di browser untuk bertanya secara lisan.";
      case "no-speech":
        return "Tidak ada suara terdeteksi. Coba ucapkan pertanyaanmu lebih dekat ke mikrofon.";
      case "audio-capture":
        return "Mikrofon tidak ditemukan atau sedang dipakai aplikasi lain.";
      case "network":
        return "Koneksi untuk pengenalan suara terputus. Cek internet lalu coba lagi.";
      case "aborted":
        return "";
      default:
        return "Pengenalan suara berhenti tiba-tiba. Silakan coba lagi.";
    }
  }

  function startManualListening({ onInterim, onFinal, onError, onEnd } = {}) {
    if (!SRCtor) {
      const msg = "Browser ini belum mendukung input suara (Speech Recognition). Gunakan Chrome atau Edge terbaru.";
      setState(MAXI_STATES.ERROR, msg);
      onError?.(msg);
      return false;
    }
    if (manualStarting) return false;
    if (activeRecKind === "manual") {
      stopActiveRecognition({ keepWakeDesired: true });
      return false;
    }

    manualStarting = true;
    stopSpeech();
    stopActiveRecognition({ keepWakeDesired: true });

    try {
      const rec = new SRCtor();
      rec.lang = "id-ID";
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;

      activeRec = rec;
      activeRecKind = "manual";
      let finalCaptured = "";

      rec.onstart = () => {
        manualStarting = false;
        setState(MAXI_STATES.LISTENING);
      };

      rec.onresult = (event) => {
        if (activeRec !== rec) return;
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const t = (event.results[i][0]?.transcript || "").trim();
          if (event.results[i].isFinal) {
            finalCaptured = finalCaptured ? `${finalCaptured} ${t}` : t;
          } else {
            interim += t;
          }
        }
        if (interim) onInterim?.(interim);
      };

      rec.onerror = (ev) => {
        manualStarting = false;
        const msg = mapSpeechError(ev?.error);
        if (msg) {
          setState(MAXI_STATES.ERROR, msg);
          onError?.(msg);
        }
      };

      rec.onend = () => {
        manualStarting = false;
        if (activeRec === rec) {
          activeRec = null;
          activeRecKind = null;
        }
        if (state === MAXI_STATES.LISTENING) {
          setState(MAXI_STATES.IDLE);
        }
        const cleaned = finalCaptured.trim();
        if (cleaned && !isLikelySelfEcho(cleaned, lastSpokenClean, Date.now() - lastSpokenEndedAt)) {
          onFinal?.(cleaned);
        } else if (!activeRec && wakeCallback && getVoicePrefs().wakeModeEnabled) {
          scheduleWakeResume(600);
        }
        onEnd?.(cleaned);
      };

      rec.start();
      return true;
    } catch {
      manualStarting = false;
      activeRec = null;
      activeRecKind = null;
      const msg = "Gagal memulai mikrofon. Silakan coba tekan tombol mikrofon lagi.";
      setState(MAXI_STATES.ERROR, msg);
      onError?.(msg);
      return false;
    }
  }

  function startWake(callbacks) {
    if (!SRCtor || !callbacks) return false;
    wakeCallback = callbacks;
    wakeDesired = true;
    if (activeRecKind === "manual" || state === MAXI_STATES.SPEAKING || state === MAXI_STATES.THINKING) {
      return false;
    }
    if (activeRecKind === "wake" && activeRec) {
      setState(MAXI_STATES.IDLE);
      return true;
    }
    try {
      const rec = new SRCtor();
      rec.lang = "id-ID";
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      activeRec = rec;
      activeRecKind = "wake";

      rec.onstart = () => {
        wakeRetryCount = 0;
        if (state === MAXI_STATES.IDLE) setState(MAXI_STATES.IDLE);
      };

      rec.onresult = (event) => {
        if (activeRec !== rec || state === MAXI_STATES.SPEAKING || state === MAXI_STATES.THINKING) {
          return;
        }
        // Cooldown singkat 750ms setelah Maxi selesai bicara agar gema speaker diabaikan tanpa memotong balasan cepat pengguna
        if (Date.now() - lastSpokenEndedAt < 750) return;

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          const transcript = (res[0]?.transcript || "").trim();
          if (!transcript) continue;
          if (isLikelySelfEcho(transcript, lastSpokenClean, Date.now() - lastSpokenEndedAt)) continue;
          wakeRetryCount = 0;

          if (!res.isFinal) {
            callbacks.onInterim?.(transcript);
          } else {
            // Hanya hasil FINAL yang diteruskan untuk dievaluasi (mencegah pengiriman interim)
            callbacks.onFinal?.(transcript);
          }
        }
      };

      rec.onerror = (ev) => {
        const code = ev?.error;
        if (code === "not-allowed" || code === "service-not-allowed" || code === "audio-capture") {
          saveVoicePrefs({ wakeModeEnabled: false });
          stopActiveRecognition({ keepWakeDesired: false });
          callbacks.onFatalError?.(mapSpeechError(code));
        }
      };

      rec.onend = () => {
        if (activeRec === rec) {
          activeRec = null;
          activeRecKind = null;
        }
        // Pulihkan otomatis hanya jika browser menutup recognizer (bukan dibatalkan pengguna), dan tidak saat Maxi bicara
        if (
          wakeCallback &&
          (wakeDesired || getVoicePrefs().wakeModeEnabled) &&
          activeRecKind !== "manual" &&
          state !== MAXI_STATES.SPEAKING &&
          state !== MAXI_STATES.THINKING
        ) {
          if (wakeRetryCount < 6) {
            const backoffMs = Math.min(2000, 450 + wakeRetryCount * 350);
            wakeRetryCount++;
            scheduleWakeResume(backoffMs);
          } else {
            const cb = wakeCallback;
            saveVoicePrefs({ wakeModeEnabled: false });
            stopActiveRecognition({ keepWakeDesired: false });
            cb?.onFatalError?.("Sesi mikrofon terputus otomatis oleh browser. Klik tombol Mic atau Panggil untuk menyambung lagi.");
          }
        } else if (state === MAXI_STATES.IDLE) {
          setState(MAXI_STATES.IDLE);
        }
      };

      rec.start();
      return true;
    } catch {
      activeRec = null;
      activeRecKind = null;
      if (wakeCallback && (wakeDesired || getVoicePrefs().wakeModeEnabled) && wakeRetryCount < 6) {
        wakeRetryCount++;
        scheduleWakeResume(500);
      }
      return false;
    }
  }

  function stopAll() {
    stopActiveRecognition({ keepWakeDesired: false });
    stopSpeech();
    setState(MAXI_STATES.IDLE);
  }

  return {
    getState,
    setState,
    subscribe,
    speak,
    createSpeechPipeline,
    stopSpeech,
    startManualListening,
    startWake,
    unlockAudio,
    isWakeListening: () => Boolean(activeRec && activeRecKind === "wake"),
    isConversationDesired: () => Boolean(wakeDesired || getVoicePrefs().wakeModeEnabled),
    stopManualRecognition,
    stopActiveRecognition,
    stopAll,
    getTtsDebugStatus: () => ({ ...lastTtsDebugStatus }),
    isSelfEcho: (txt) => isLikelySelfEcho(txt, lastSpokenClean, Date.now() - lastSpokenEndedAt),
  };
}

// Singleton global agar Floating Maxi & halaman penuh AI Tutor berbagi 1 sesi audio & mic
export const maxiVoice = createMaxiVoiceSession();

export function stopRobotSpeech() {
  maxiVoice.stopSpeech();
}

export function speakRobotText(text, callbacks = {}) {
  return maxiVoice.speak(text, callbacks);
}

export function testMaxiVoice(callbacks = {}) {
  return maxiVoice.speak(
    "Sama-sama! Ini contoh suara cowok Maxi dari Gemini. Yuk belajar matriks pelan-pelan bareng aku!",
    callbacks
  );
}
