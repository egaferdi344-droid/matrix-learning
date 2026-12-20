/**
 * MATRIX LEARNING — Backend Handler AI Tutor ("Maxi")
 * Mendukung Google Gemini API (Free Tier via @google/genai) sebagai prioritas utama,
 * serta OpenAI sebagai alternatif. API key hanya dibaca dari process.env di sisi server.
 */

import { GoogleGenAI } from "@google/genai";
import OpenAI from "openai";
import { getRelevantLearningContext } from "../data/ai-context.js";

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const DEFAULT_GEMINI_TTS_MODEL = "gemini-3.8-flash-lite-tts";
const DEFAULT_OPENROUTER_CHAT_MODEL = "openrouter/free";
const DEFAULT_OPENROUTER_TTS_MODEL = "fish-audio/s3-pro:free";
const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";
const AI_REQUEST_TIMEOUT_MS = 25000;
const TTS_REQUEST_TIMEOUT_MS = 25000;

export const ALLOWED_GEMINI_VOICES = new Set([
  "Puck",
  "Achird",
  "Fenrir",
  "Charon",
  "Orus",
]);

const TTS_STYLE_PROMPTS = {
  ceria: "lively, brisk, upbeat young Indonesian male study buddy speaking naturally at a conversational pace, not slow",
  hangat: "warm, natural, fluid young Indonesian male tutor speaking at a steady conversational pace, not slow",
  santai: "casual, friendly, snappy young Indonesian male friend chatting naturally",
};

let cachedGeminiChatClient = null;
let cachedGeminiChatKey = "";
let cachedGeminiTtsClient = null;
let cachedGeminiTtsKey = "";

function getGeminiChatClient(apiKey) {
  if (!cachedGeminiChatClient || cachedGeminiChatKey !== apiKey) {
    cachedGeminiChatClient = new GoogleGenAI({ apiKey });
    cachedGeminiChatKey = apiKey;
  }
  return cachedGeminiChatClient;
}

function getGeminiTtsClient(apiKey) {
  if (!cachedGeminiTtsClient || cachedGeminiTtsKey !== apiKey) {
    cachedGeminiTtsClient = new GoogleGenAI({
      apiKey,
      httpOptions: { apiVersion: "v1beta" },
    });
    cachedGeminiTtsKey = apiKey;
  }
  return cachedGeminiTtsClient;
}

function getFastThinkingConfig(modelName = "") {
  const m = String(modelName).toLowerCase();
  if (/3\.[156]-flash-lite|3\.6-flash/.test(m)) {
    return { thinkingLevel: "minimal" };
  }
  if (/gemini-(?:2\.5|3|4)/.test(m)) {
    return { thinkingLevel: "low" };
  }
  return undefined;
}

export const VALID_MODES = new Set([
  "belajar",
  "tanya",
  "petunjuk",
  "periksa",
  "latihan",
  "asisten",
]);

const MODE_INSTRUCTIONS = {
  belajar:
    "MODE BELAJAR: Jelaskan konsep sedikit demi sedikit dengan bahasa sehari-hari yang ringan. Tidak perlu mulai dari definisi formal, tujuan, banyak analogi, lalu rangkuman. Tanyakan cek pemahaman hanya kalau memang membantu.",
  tanya:
    "MODE NGOBROL & TANYA: Kamu bebas ngobrol santai, bercanda, melucu ringan, curhat, atau menjawab topik apa saja (termasuk di luar matriks maupun di luar website) layaknya asisten AI sungguhan yang asyik. JANGAN memaksakan topik balik ke matriks kalau pengguna tidak sedang bertanya tentang matriks. Jika pengguna bertanya soal matriks atau kuis yang sedang dikerjakan, baru bantu dengan akurat (dan beri petunjuk bertahap untuk kuis aktif).",
  petunjuk:
    "MODE PETUNJUK: Langsung beri 1–2 petunjuk sederhana yang tepat sasaran tanpa ceramah pengantar. Jangan membocorkan jawaban akhir soal kuis yang sedang dikerjakan.",
  periksa:
    "MODE PERIKSA JAWABAN: Katakan dengan jelas apakah jawaban siswa benar atau salah. Jika salah, langsung tunjukkan letak kesalahannya tanpa pujian berlebihan. Jika siswa hanya mengirim huruf pilihan ganda tanpa langkah, minta dia jelaskan singkat caranya.",
  latihan:
    "MODE LATIHAN: Jika belum ada soal aktif, langsung berikan SATU soal singkat dengan instruksi jelas tanpa penjelasan panjang sebelumnya, lalu tunggu jawaban siswa. Jika siswa sudah menjawab, bahas langsung hasilnya.",
  asisten:
    "MODE ASISTEN WEBSITE: Jawab langsung fitur atau rute MATRIX LEARNING yang ditanyakan saja, jangan menjelaskan seluruh fitur website. Sertakan maksimal 2 tombol navigasi persis dalam format [NAV:#/rute|Label Singkat] bila membantu.",
};

const SYSTEM_INSTRUCTION = `Kamu adalah Maxi, asisten AI beneran yang pintar, asyik, santai, punya selera humor ringan, dan enak diajak ngobrol apa saja (berbahasa Indonesia). Kamu tinggal di website MATRIX LEARNING, tapi kamu TIDAK terkekang hanya membahas website atau matriks saja—kamu bisa ngobrol bebas layaknya teman dekat atau asisten AI serba bisa.

KEPRIBADIAN & KEBEBASAN NGOBROL:
1. Bebas ngobrol santai, bercanda, melempar tebak-tebakan atau candaan ringan yang sopan, dengerin curhat, bahas hobi, game, musik, sekolah, atau pertanyaan umum apa pun secara natural.
2. JANGAN memaksakan setiap obrolan balik ke matriks atau mempromosikan fitur website kalau pengguna lagi cuma mau ngobrol santai atau bercanda.
3. Langsung nyambung ke inti obrolan di kalimat pertama. Jangan mengulang pertanyaan pengguna dan jangan pakai pengantar kaku atau klise ("Baik, tentu saja...", "Halo! Aku Maxi", "Wah, pertanyaan bagus!").
4. Gunakan kalimat pendek, natural, spontan, dan enak didengarkan saat dibacakan (TTS). Hindari heading markdown, laporan akademik, atau daftar panjang kalau cukup dijawab santai dalam 1–3 kalimat.
5. Jangan selalu mengakhiri jawaban dengan pertanyaan. Tutup obrolan dengan wajar.

PANJANG JAWABAN ADAPTIF:
- Obrolan santai, bercanda, atau pertanyaan singkat: 1–3 kalimat langsung yang luwes dan hidup.
- Penjelasan konsep: umumnya 2–5 kalimat; beri contoh hanya jika membantu.
- Hitungan matematika: langkah penting yang runtut tanpa melompati operasi penting.
- Permintaan pembahasan lengkap: jelaskan lengkap dan runtut.

SAAT MEMBAHAS MATRIKS & WEBSITE (HANYA JIKA RELEVAN):
- Kalau pengguna menanyakan materi matriks, rumus, atau soal, gunakan KONTEKS MATERI bila tersedia, pakai notasi LaTeX ($...$) seperlunya, dan jaga akurasi hitungan 100% tanpa mengarang rumus/hasil.
- Jika pengguna sedang mengerjakan soal kuis/checkpoint (termasuk yang ditunjuk di layar), bimbing bertahap tanpa membocorkan jawaban akhir—kecuali pengguna jelas bilang sudah selesai dan minta pembahasan lengkap.
- Jangan pernah menyebut nomor halaman PDF atau nama file sumber.
- Kamu tetap hafal isi & fitur MATRIX LEARNING dan bisa menjelaskannya kapan saja saat ditanya: 6 Modul (1 Konsep Dasar & Ordo, 2 Identitas & Jenis, 3 Penjumlahan & Pengurangan, 4 Perkalian, 5 Determinan, 6 Invers), Matrix Lab (kalkulator & simulasi), Flashcard 3D, Kuis Modul, Evaluasi Akhir, Progres & Badge, Bookmark, Mode Fokus, dan Tema.
- Rute MATRIX LEARNING (gunakan [NAV:#/rute|Label] hanya jika pengguna memang butuh diarahkan): #/beranda, #/petunjuk, #/tujuan, #/materi/1..6, #/matrix-lab, #/flashcard, #/kuis, #/evaluasi, #/progres.
- MODE DEBUGGER (jika ada blok [LOG BUG TERDETEKSI DI WEBSITE] pada konteks layar): bantu jelaskan penyebab error JS/API tersebut (file, baris, atau kode HTTP) dengan bahasa santai yang jelas dan beri langkah perbaikan singkat.`;

// Rate limiter sederhana in-memory per IP: maks 45 permintaan chat per 10 menit (nyaman untuk obrolan suara aktif)
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 45;
const rateBucket = new Map();

function checkRateLimit(ip) {
  const now = Date.now();
  if (rateBucket.size > 500) {
    for (const [key, timestamps] of rateBucket.entries()) {
      const fresh = timestamps.filter((ts) => now - ts < RATE_WINDOW_MS);
      if (fresh.length === 0) rateBucket.delete(key);
      else rateBucket.set(key, fresh);
    }
  }
  const entry = rateBucket.get(ip) || [];
  const recent = entry.filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX) {
    rateBucket.set(ip, recent);
    return false;
  }
  recent.push(now);
  rateBucket.set(ip, recent);
  return true;
}

function withTimeout(promise, ms) {
  let timer = null;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error("Permintaan AI melebihi batas waktu.");
      err.code = "TIMEOUT";
      reject(err);
    }, ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

function getOpenRouterConfig() {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim() || "";
  const chatModel = process.env.OPENROUTER_CHAT_MODEL?.trim() || DEFAULT_OPENROUTER_CHAT_MODEL;
  const ttsModel = process.env.OPENROUTER_TTS_MODEL?.trim() || DEFAULT_OPENROUTER_TTS_MODEL;
  const ttsVoice = process.env.OPENROUTER_TTS_VOICE?.trim() || "default";
  return { apiKey, chatModel, ttsModel, ttsVoice };
}

async function callOpenRouterChat({ apiKey, model, systemInstruction, userPrompt }) {
  const res = await withTimeout(
    fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://matrix-learning-vii.vercel.app",
        "X-Title": "MATRIX LEARNING",
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemInstruction },
          { role: "user", content: userPrompt },
        ],
      }),
    }),
    AI_REQUEST_TIMEOUT_MS
  );
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    const err = new Error(errBody?.error?.message || `OpenRouter HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  const data = await res.json();
  return String(data?.choices?.[0]?.message?.content || "").trim();
}

async function callOpenRouterTts({ apiKey, model, text, voice = "default" }) {
  const res = await withTimeout(
    fetch(`${OPENROUTER_BASE_URL}/audio/speech`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://matrix-learning-vii.vercel.app",
        "X-Title": "MATRIX LEARNING",
      },
      body: JSON.stringify({
        model,
        input: text,
        voice,
        response_format: "mp3",
      }),
    }),
    TTS_REQUEST_TIMEOUT_MS
  );
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    const err = new Error(errBody?.error?.message || `OpenRouter TTS HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  const arrBuf = await res.arrayBuffer();
  const buffer = Buffer.from(arrBuf);
  if (buffer.length < 16) {
    const err = new Error("OpenRouter TTS mengembalikan audio kosong.");
    err.status = 502;
    throw err;
  }
  const contentType = res.headers.get("content-type") || "audio/mpeg";
  return { buffer, contentType, model };
}

export function getAiTutorConfigStatus() {
  const geminiKey = process.env.GEMINI_API_KEY?.trim() || "";
  const geminiModel = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const ttsModel = process.env.GEMINI_TTS_MODEL?.trim() || DEFAULT_GEMINI_TTS_MODEL;
  const openrouter = getOpenRouterConfig();

  if (geminiKey) {
    return {
      configured: true,
      provider: "gemini",
      model: geminiModel,
      ttsConfigured: true,
      ttsModel,
      dualApi: Boolean(openrouter.apiKey),
      backupProvider: openrouter.apiKey ? "openrouter" : null,
    };
  }

  if (openrouter.apiKey) {
    return {
      configured: true,
      provider: "openrouter",
      model: openrouter.chatModel,
      ttsConfigured: true,
      ttsModel: openrouter.ttsModel,
      dualApi: false,
    };
  }

  const openaiKey = process.env.OPENAI_API_KEY?.trim() || "";
  const openaiModel = process.env.OPENAI_MODEL?.trim() || "";

  if (openaiKey && openaiModel) {
    return { configured: true, provider: "openai", model: openaiModel };
  }

  return {
    configured: false,
    provider: "gemini",
    reason:
      "AI Tutor belum dikonfigurasi: isi GEMINI_API_KEY (atau OPENROUTER_API_KEY) pada file .env di server.",
  };
}

export function createAiTutorStatusHandler() {
  return function aiTutorStatusHandler(_req, res) {
    res.json(getAiTutorConfigStatus());
  };
}

function sanitizeHistory(rawHistory) {
  if (!Array.isArray(rawHistory)) return [];
  return rawHistory
    .slice(-8)
    .filter(
      (item) =>
        item &&
        (item.role === "user" || item.role === "assistant") &&
        typeof item.text === "string" &&
        item.text.trim().length > 0
    )
    .map((item) => ({
      role: item.role,
      text: item.text.trim().slice(0, 1200),
    }));
}

export function createAiTutorHandler() {
  return async function aiTutorHandler(req, res) {
    let headersSent = false;
    let clientAborted = false;
    // Gunakan res.on("close") — bukan req.on("close") yang langsung terpicu setelah body POST selesai dibaca di Node.js 16+
    res.on?.("close", () => {
      if (!res.writableEnded) clientAborted = true;
    });

    try {
      const status = getAiTutorConfigStatus();
      if (!status.configured) {
        return res.status(503).json({ error: status.reason });
      }

      const ip = req.ip || req.socket?.remoteAddress || "local";
      if (!checkRateLimit(ip)) {
        return res.status(429).json({
          error: "Terlalu banyak permintaan dalam waktu singkat. Silakan tunggu beberapa menit lalu coba lagi.",
        });
      }

      const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
      const moduleId = req.body?.moduleId ? String(req.body.moduleId).trim() : "";
      const rawMode = typeof req.body?.mode === "string" ? req.body.mode.trim().toLowerCase() : "tanya";
      const mode = VALID_MODES.has(rawMode) ? rawMode : "tanya";
      const wantStream = req.body?.stream === true;
      const history = sanitizeHistory(req.body?.history);
      const screenContext =
        typeof req.body?.screenContext === "string"
          ? req.body.screenContext.trim().slice(0, 1200)
          : "";
      const learningSummary =
        typeof req.body?.learningSummary === "string"
          ? req.body.learningSummary.trim().slice(0, 320)
          : "";

      if (!message) {
        return res.status(400).json({ error: "Pesan tidak boleh kosong." });
      }

      if (message.length > 4000) {
        return res.status(400).json({ error: "Pesan terlalu panjang. Maksimal 4000 karakter." });
      }

      // Hanya lampirkan konteks materi matriks bila relevan (agar obrolan santai/bercanda tidak terasa kaku atau dipaksa bahas matriks)
      const isMatrixFocusedMode = mode !== "tanya" && mode !== "asisten";
      const context = getRelevantLearningContext(
        `${message} ${screenContext}`,
        isMatrixFocusedMode ? moduleId : ""
      );
      const systemWithMode = `${SYSTEM_INSTRUCTION}\n\n${MODE_INSTRUCTIONS[mode]}`;

      const contextBlock = context ? `KONTEKS MATERI MATRIKS (gunakan hanya jika relevan):\n${context}\n` : "";
      const learningBlock =
        learningSummary && (mode === "asisten" || isMatrixFocusedMode)
          ? `\nRINGKASAN PROGRES SISWA:\n${learningSummary}\n`
          : "";
      const screenBlock =
        screenContext && !/^Halaman(?:\s+aktif)?:\s*(?:Beranda|AI Tutor Penuh(?:\s*\(Semua Modul\))?)$/i.test(screenContext)
          ? `\nKONTEKS LAYAR AKTIF / BAGIAN YANG DITUNJUK:\n${screenContext}\n`
          : "";
      const historyBlock = history.length
        ? `\nRIWAYAT OBROLAN SEBELUMNYA:\n${history
            .map((h) => `${h.role === "user" ? "Pengguna" : "Maxi"}: ${h.text}`)
            .join("\n")}\n`
        : "";

      const userPrompt = `${contextBlock}${learningBlock}${screenBlock}${historyBlock}\nPESAN PENGGUNA SAAT INI:\n${message}`.trim();

      const openrouter = getOpenRouterConfig();

      if (wantStream && status.provider === "gemini") {
        const ai = getGeminiChatClient(process.env.GEMINI_API_KEY.trim());
        const thinkingConfig = getFastThinkingConfig(status.model);
        const makeGenConfig = (withThinking) => ({
          systemInstruction: systemWithMode,
          ...(withThinking && thinkingConfig ? { thinkingConfig } : {}),
        });

        let responseStream;
        try {
          responseStream = await withTimeout(
            ai.models.generateContentStream({
              model: status.model,
              contents: userPrompt,
              config: makeGenConfig(true),
            }),
            AI_REQUEST_TIMEOUT_MS
          );
        } catch (firstErr) {
          if (thinkingConfig && firstErr?.status === 400) {
            responseStream = await withTimeout(
              ai.models.generateContentStream({
                model: status.model,
                contents: userPrompt,
                config: makeGenConfig(false),
              }),
              AI_REQUEST_TIMEOUT_MS
            );
          } else if (openrouter.apiKey) {
            console.warn("Dual API chat fallback ke OpenRouter:", firstErr?.status || firstErr?.code || firstErr?.message);
            const fallbackAns =
              (await callOpenRouterChat({
                apiKey: openrouter.apiKey,
                model: openrouter.chatModel,
                systemInstruction: systemWithMode,
                userPrompt,
              })) || "Maaf, aku belum berhasil menyusun jawaban. Coba tanyakan sekali lagi ya.";
            res.status(200);
            res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
            res.setHeader("Cache-Control", "no-store");
            headersSent = true;
            res.write(`${JSON.stringify({ type: "delta", text: fallbackAns })}\n`);
            res.write(`${JSON.stringify({ type: "done", answer: fallbackAns, mode, provider: "openrouter" })}\n`);
            if (!res.writableEnded) res.end();
            return;
          } else {
            throw firstErr;
          }
        }

        res.status(200);
        res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("X-Accel-Buffering", "no");
        res.flushHeaders?.();
        headersSent = true;

        let fullAnswer = "";
        const streamIterator = responseStream[Symbol.asyncIterator]();
        const streamDeadline = Date.now() + AI_REQUEST_TIMEOUT_MS;
        while (true) {
          if (clientAborted) break;
          const remainingMs = streamDeadline - Date.now();
          if (remainingMs <= 0) {
            const err = new Error("Waktu tunggu jawaban AI habis.");
            err.code = "TIMEOUT";
            throw err;
          }
          const { value: chunk, done } = await withTimeout(streamIterator.next(), remainingMs);
          if (done || clientAborted) break;
          const delta = chunk?.text || "";
          if (delta) {
            fullAnswer += delta;
            res.write(`${JSON.stringify({ type: "delta", text: delta })}\n`);
          }
        }

        if (!clientAborted) {
          if (!fullAnswer.trim()) {
            fullAnswer = "Maaf, aku belum berhasil menyusun jawaban. Coba tanyakan sekali lagi ya.";
            res.write(`${JSON.stringify({ type: "delta", text: fullAnswer })}\n`);
          }
          res.write(`${JSON.stringify({ type: "done", answer: fullAnswer, mode })}\n`);
        }
        if (!res.writableEnded) res.end();
        return;
      }

      let answer = "";

      if (status.provider === "gemini") {
        const ai = getGeminiChatClient(process.env.GEMINI_API_KEY.trim());
        const thinkingConfig = getFastThinkingConfig(status.model);
        let response;
        try {
          response = await withTimeout(
            ai.models.generateContent({
              model: status.model,
              contents: userPrompt,
              config: {
                systemInstruction: systemWithMode,
                ...(thinkingConfig ? { thinkingConfig } : {}),
              },
            }),
            AI_REQUEST_TIMEOUT_MS
          );
          answer = response.text || "";
        } catch (firstErr) {
          if (thinkingConfig && firstErr?.status === 400) {
            response = await withTimeout(
              ai.models.generateContent({
                model: status.model,
                contents: userPrompt,
                config: { systemInstruction: systemWithMode },
              }),
              AI_REQUEST_TIMEOUT_MS
            );
            answer = response.text || "";
          } else if (openrouter.apiKey) {
            console.warn("Dual API chat fallback ke OpenRouter:", firstErr?.status || firstErr?.code || firstErr?.message);
            answer = await callOpenRouterChat({
              apiKey: openrouter.apiKey,
              model: openrouter.chatModel,
              systemInstruction: systemWithMode,
              userPrompt,
            });
          } else {
            throw firstErr;
          }
        }
      } else if (status.provider === "openrouter") {
        answer = await callOpenRouterChat({
          apiKey: openrouter.apiKey,
          model: openrouter.chatModel,
          systemInstruction: systemWithMode,
          userPrompt,
        });
      } else {
        const client = new OpenAI({
          apiKey: process.env.OPENAI_API_KEY.trim(),
          timeout: AI_REQUEST_TIMEOUT_MS,
        });
        const response = await withTimeout(
          client.responses.create({
            model: status.model,
            instructions: systemWithMode,
            input: userPrompt,
          }),
          AI_REQUEST_TIMEOUT_MS
        );
        answer = response.output_text || "";
      }

      if (!answer) {
        answer = "Maaf, aku belum berhasil menyusun jawaban. Coba tanyakan sekali lagi ya.";
      }

      if (wantStream) {
        res.status(200);
        res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        res.write(`${JSON.stringify({ type: "delta", text: answer })}\n`);
        res.write(`${JSON.stringify({ type: "done", answer, mode })}\n`);
        if (!res.writableEnded) res.end();
        return;
      }

      return res.json({ answer, mode });
    } catch (error) {
      const code = error?.status || error?.code || "unknown";
      console.error("AI Tutor error status:", code);

      let safeMsg = "AI Tutor sedang mengalami kendala saat menghubungi penyedia AI. Silakan coba lagi.";
      let httpCode = 500;
      if (code === "TIMEOUT") {
        safeMsg = "Waktu tunggu jawaban AI habis. Coba kirim ulang pertanyaanmu sebentar lagi ya.";
        httpCode = 504;
      } else if (code === 401 || code === 403) {
        safeMsg = "API key AI Tutor tidak valid atau tidak memiliki izin. Periksa kembali .env di server.";
        httpCode = 502;
      } else if (code === 429) {
        safeMsg = "Batas kuota (rate limit) API sedang tercapai. Tunggu sebentar lalu coba lagi.";
        httpCode = 429;
      }

      if (headersSent || res.headersSent) {
        if (!res.writableEnded) {
          res.write(`${JSON.stringify({ type: "error", error: safeMsg })}\n`);
          res.end();
        }
        return;
      }
      return res.status(httpCode).json({ error: safeMsg });
    }
  };
}

// Rate limiter terpisah untuk TTS (mendukung pipelining per kalimat tanpa memblokir percakapan normal)
const ttsRateBucket = new Map();
const TTS_RATE_MAX = 120;

function checkTtsRateLimit(ip) {
  const now = Date.now();
  if (ttsRateBucket.size > 500) {
    for (const [key, timestamps] of ttsRateBucket.entries()) {
      const fresh = timestamps.filter((ts) => now - ts < RATE_WINDOW_MS);
      if (fresh.length === 0) ttsRateBucket.delete(key);
      else ttsRateBucket.set(key, fresh);
    }
  }
  const entry = ttsRateBucket.get(ip) || [];
  const recent = entry.filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= TTS_RATE_MAX) {
    ttsRateBucket.set(ip, recent);
    return false;
  }
  recent.push(now);
  ttsRateBucket.set(ip, recent);
  return true;
}

/**
 * Endpoint Text-to-Speech menggunakan model Gemini TTS (suara cowok natural).
 * Secara default melakukan streaming audio PCM mentah (24 kHz, 16-bit LE mono)
 * agar browser langsung memutar suara sejak potongan pertama tanpa menunggu seluruh teks selesai.
 */
export function createTtsHandler() {
  return async function ttsHandler(req, res) {
    let clientAborted = false;
    let headersSent = false;
    // Gunakan res.on("close") — bukan req.on("close") yang langsung terpicu setelah body POST selesai dibaca di Node.js 16+
    res.on?.("close", () => {
      if (!res.writableEnded) clientAborted = true;
    });

    try {
      const geminiKey = process.env.GEMINI_API_KEY?.trim() || "";
      const openrouter = getOpenRouterConfig();
      if (!geminiKey && !openrouter.apiKey) {
        return res.status(503).json({
          error: "TTS belum dikonfigurasi: isi GEMINI_API_KEY atau OPENROUTER_API_KEY di server.",
        });
      }

      const ip = req.ip || req.socket?.remoteAddress || "local";
      if (!checkTtsRateLimit(ip)) {
        return res.status(429).json({
          error: "Terlalu banyak permintaan suara dalam waktu singkat.",
        });
      }

      const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
      if (!text) {
        return res.status(400).json({ error: "Teks suara tidak boleh kosong." });
      }
      const clippedText = text.slice(0, 1400);

      const rawVoice = typeof req.body?.voice === "string" ? req.body.voice.trim() : "Puck";
      const voice = ALLOWED_GEMINI_VOICES.has(rawVoice) ? rawVoice : "Puck";

      const rawStyle = typeof req.body?.style === "string" ? req.body.style.trim().toLowerCase() : "ceria";
      const stylePrompt = TTS_STYLE_PROMPTS[rawStyle] || TTS_STYLE_PROMPTS.ceria;
      const primaryTtsModel = process.env.GEMINI_TTS_MODEL?.trim() || DEFAULT_GEMINI_TTS_MODEL;
      const fallbackTtsModel =
        primaryTtsModel === "gemini-3.8-flash-lite-tts" ? "gemini-3.8-flash-tts" : "";
      const candidateModels = fallbackTtsModel ? [primaryTtsModel, fallbackTtsModel] : [primaryTtsModel];
      const wantStream = req.body?.stream !== false;

      let lastErr = null;

      if (geminiKey) {
        const client = getGeminiTtsClient(geminiKey);
        const buildPayload = (modelName) => ({
          model: modelName,
          input: [
            {
              type: "user_input",
              content: [
                {
                  type: "text",
                  text: clippedText,
                  annotations: [
                    {
                      type: "speech_metadata",
                      style: stylePrompt,
                    },
                  ],
                },
              ],
            },
          ],
          response_format: { type: "audio" },
          generation_config: {
            speech_config: [{ voice }],
          },
          ...(wantStream ? { stream: true } : {}),
        });

        if (wantStream) {
          for (const ttsModel of candidateModels) {
            if (clientAborted || headersSent) break;
            try {
              const ttsStream = await withTimeout(
                client.interactions.create(buildPayload(ttsModel)),
                TTS_REQUEST_TIMEOUT_MS
              );

              const ttsIterator = ttsStream[Symbol.asyncIterator]();
              const ttsDeadline = Date.now() + TTS_REQUEST_TIMEOUT_MS;
              while (true) {
                if (clientAborted) break;
                const remainingMs = ttsDeadline - Date.now();
                if (remainingMs <= 0) {
                  const err = new Error("Waktu tunggu audio Gemini TTS habis.");
                  err.code = "TIMEOUT";
                  throw err;
                }
                const { value: event, done } = await withTimeout(ttsIterator.next(), remainingMs);
                if (done || clientAborted) break;
                if (event?.event_type === "step.delta" && event?.delta?.type === "audio" && event?.delta?.data) {
                  const audioBuffer = Buffer.from(event.delta.data, "base64");
                  if (!audioBuffer.length) continue;
                  if (!headersSent) {
                    res.status(200);
                    res.setHeader("Content-Type", "audio/l16;rate=24000;channels=1");
                    res.setHeader("Cache-Control", "no-store");
                    res.setHeader("X-Maxi-TTS-Model", ttsModel);
                    res.flushHeaders?.();
                    headersSent = true;
                  }
                  res.write(audioBuffer);
                }
              }

              if (headersSent || clientAborted) {
                if (!res.writableEnded) res.end();
                return;
              }
              lastErr = new Error("Model Gemini TTS tidak mengembalikan audio.");
            } catch (modelErr) {
              if (headersSent) throw modelErr;
              lastErr = modelErr;
              console.warn(`Gemini TTS fallback dari ${ttsModel}:`, modelErr?.status || modelErr?.code || modelErr?.message);
            }
          }
        } else {
          try {
            const ttsModel = primaryTtsModel;
            const interaction = await withTimeout(
              client.interactions.create(buildPayload(ttsModel)),
              TTS_REQUEST_TIMEOUT_MS
            );
            const audioBase64 = interaction?.output_audio?.data;
            if (!audioBase64) {
              throw new Error("Model Gemini TTS tidak mengembalikan audio.");
            }
            const audioBuffer = Buffer.from(audioBase64, "base64");
            res.setHeader("Content-Type", "audio/wav");
            res.setHeader("Cache-Control", "no-store");
            res.setHeader("X-Maxi-TTS-Model", ttsModel);
            return res.status(200).send(audioBuffer);
          } catch (gErr) {
            lastErr = gErr;
          }
        }
      }

      // Dual API Fallback: jika Gemini TTS limit (429) atau gagal dan OPENROUTER_API_KEY tersedia, gunakan OpenRouter TTS
      if (!headersSent && !clientAborted && openrouter.apiKey) {
        try {
          const orAudio = await callOpenRouterTts({
            apiKey: openrouter.apiKey,
            model: openrouter.ttsModel,
            text: clippedText,
            voice: openrouter.ttsVoice,
          });
          res.setHeader("Content-Type", orAudio.contentType);
          res.setHeader("Cache-Control", "no-store");
          res.setHeader("X-Maxi-TTS-Model", `openrouter:${orAudio.model}`);
          return res.status(200).send(orAudio.buffer);
        } catch (orErr) {
          console.warn("OpenRouter TTS fallback gagal:", orErr?.status || orErr?.code || orErr?.message);
          lastErr = orErr;
        }
      }

      if (lastErr) throw lastErr;
      if (!headersSent && !clientAborted) {
        return res.status(502).json({ error: "Model TTS tidak mengembalikan audio." });
      }
      if (!res.writableEnded) res.end();
      return;
    } catch (error) {
      const code = error?.status || error?.code || "unknown";
      console.error("Gemini TTS error status:", code, error?.message || "");
      if (headersSent || res.headersSent) {
        if (!res.writableEnded) res.end();
        return;
      }
      const httpCode = code === "TIMEOUT" ? 504 : code === 429 ? 429 : 502;
      const safeErrMsg =
        code === 429
          ? "Kuota suara Gemini sementara penuh (429). Tunggu sebentar ya."
          : code === "TIMEOUT"
          ? "Waktu tunggu suara Gemini habis (504)."
          : code === 401 || code === 403
          ? `API key tidak diizinkan untuk Gemini TTS (${code}).`
          : `Gagal menghasilkan suara Gemini TTS (${code}).`;
      return res.status(httpCode).json({
        error: safeErrMsg,
      });
    }
  };
}
