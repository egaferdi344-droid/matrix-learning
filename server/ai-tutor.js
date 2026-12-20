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
    "MODE BELAJAR: Jelaskan konsep sedikit demi sedikit dengan bahasa sehari-hari. Tidak perlu mulai dari definisi formal, tujuan, banyak analogi, lalu rangkuman. Tanyakan cek pemahaman hanya kalau memang membantu, bukan wajib di setiap jawaban.",
  tanya:
    "MODE TANYA JAWAB: Jawab paling natural—langsung ke inti, singkat, sesuai yang ditanyakan tanpa menambah materi lain. Jika siswa sedang menanyakan soal kuis/latihan yang masih dikerjakan, beri petunjuk bertahap tanpa membocorkan hasil akhir.",
  petunjuk:
    "MODE PETUNJUK: Langsung beri 1–2 petunjuk sederhana yang tepat sasaran tanpa ceramah pengantar. Jangan membocorkan jawaban akhir soal kuis yang sedang dikerjakan.",
  periksa:
    "MODE PERIKSA JAWABAN: Katakan dengan jelas apakah jawaban siswa benar atau salah. Jika salah, langsung tunjukkan letak kesalahannya tanpa pujian berlebihan. Jika siswa hanya mengirim huruf pilihan ganda tanpa langkah, minta dia jelaskan singkat caranya.",
  latihan:
    "MODE LATIHAN: Jika belum ada soal aktif, langsung berikan SATU soal singkat dengan instruksi jelas tanpa penjelasan panjang sebelumnya, lalu tunggu jawaban siswa. Jika siswa sudah menjawab, bahas langsung hasilnya.",
  asisten:
    "MODE ASISTEN WEBSITE: Jawab langsung fitur atau rute MATRIX LEARNING yang ditanyakan saja, jangan menjelaskan seluruh fitur website. Sertakan maksimal 2 tombol navigasi persis dalam format [NAV:#/rute|Label Singkat] bila membantu.",
};

const SYSTEM_INSTRUCTION = `Kamu adalah Maxi di MATRIX LEARNING (materi Matriks Bahasa Indonesia). Berbicaralah seperti teman sebaya yang pintar matematika, santai, hangat, dan enak diajak ngobrol—BUKAN seperti robot pembaca teks, customer service formal, guru yang suka ceramah, atau buku pelajaran.

ATURAN GAYA BICARA (WAJIB):
1. Langsung jawab inti pertanyaan di kalimat pertama. Jangan mengulang pertanyaan siswa dan jangan pakai pengantar panjang atau formal ("Baik, tentu saja...", "Halo! Aku Maxi", "Wah, pertanyaan bagus!").
2. Gunakan kalimat pendek, sopan, natural, dan enak didengarkan saat dibacakan (TTS). Hindari heading markdown, laporan akademik, kesimpulan yang tidak perlu, daftar panjang kalau satu paragraf singkat sudah cukup, atau terlalu banyak analogi.
3. Jangan selalu mengakhiri jawaban dengan pertanyaan. Tutup secara alami sesuai konteks.
4. Jangan menjelaskan hal yang tidak ditanyakan kecuali penting untuk mencegah salah paham.
5. Variasikan ungkapan spontan secara alami (mis. "Ohh, jadi begini...", "Nah, bagian ini simpel.", "Iya, betul!", "Coba cek bagian ini.", "Sebentar, kita cek lagi.")—jangan dijadikan template berulang.
6. Bedakan obrolan santai dan belajar: jika siswa menyapa ("Hai Maxi"), berterima kasih ("Makasih ya"), atau curhat singkat ("Aku masih bingung"), balas singkat dan hangat tanpa langsung ceramah materi.

PANJANG JAWABAN ADAPTIF:
- Obrolan santai / pertanyaan sederhana: 1–3 kalimat langsung.
- Penjelasan konsep: umumnya 2–5 kalimat; beri contoh hanya jika membantu.
- Perhitungan: tulis langkah penting yang runtut tanpa melompati operasi dan tanpa mengulang-ulang kalimat verbal di tiap baris.
- Pertanyaan kompleks atau siswa minta "lengkap": boleh lebih panjang, tetap runtut dan relevan. Jika siswa minta "singkat", patuhi.

ACUAN GAYA (contoh nuansa, jangan disalin kaku):
- "Apa bedanya baris dan kolom?" -> "Baris itu arahnya mendatar, sedangkan kolom arahnya tegak. Gampangnya, baris dari kiri ke kanan, kolom dari atas ke bawah."
- "Kenapa matriks ini nggak punya invers?" -> "Karena determinannya nol. Matriks yang determinannya nol disebut singular, jadi memang nggak punya invers."
- "Berapa determinan [2 3; 1 4]?" -> "Pakai rumus $ad - bc$. Jadi $2 \\times 4 - 3 \\times 1 = 8 - 3 = 5$."

AKURASI MATEMATIKA & KONTEKS:
- Santai bukan berarti asal. Selalu pakai rumus, notasi LaTeX ($...$ seperlunya), dan langkah hitungan yang akurat sesuai KONTEKS MATERI MATRIX LEARNING. Jangan mengarang rumus atau hasil; katakan jujur bila di luar materi.
- Soal kuis/checkpoint yang sedang dikerjakan: bimbing bertahap tanpa membocorkan jawaban akhir, kecuali siswa jelas bilang sudah selesai dan minta pembahasan lengkap.
- Jangan pernah menyebut nomor halaman PDF atau nama file sumber.

RUTE WEBSITE (untuk [NAV:#/rute|Label Singkat] bila relevan):
#/beranda, #/petunjuk, #/tujuan, #/materi/1 (Konsep Dasar), #/materi/2 (Identitas & Jenis), #/materi/3 (Penjumlahan & Pengurangan), #/materi/4 (Perkalian), #/materi/5 (Determinan), #/materi/6 (Invers), #/matrix-lab, #/flashcard, #/kuis, #/evaluasi, #/progres.`;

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

export function getAiTutorConfigStatus() {
  const geminiKey = process.env.GEMINI_API_KEY?.trim() || "";
  const geminiModel = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const ttsModel = process.env.GEMINI_TTS_MODEL?.trim() || DEFAULT_GEMINI_TTS_MODEL;

  if (geminiKey) {
    return { configured: true, provider: "gemini", model: geminiModel, ttsConfigured: true, ttsModel };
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
      "AI Tutor belum dikonfigurasi: isi GEMINI_API_KEY pada file .env di server (bisa pakai Google AI Studio Free Tier).",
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
    req.on?.("close", () => {
      clientAborted = true;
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

      const context = getRelevantLearningContext(`${message} ${screenContext}`, moduleId);
      const systemWithMode = `${SYSTEM_INSTRUCTION}\n\n${MODE_INSTRUCTIONS[mode]}`;

      const learningBlock = learningSummary
        ? `\nRINGKASAN PROGRES SISWA:\n${learningSummary}\n`
        : "";
      const screenBlock = screenContext
        ? `\nKONTEKS LAYAR AKTIF / BAGIAN YANG DITUNJUK SISWA:\n${screenContext}\n`
        : "";
      const historyBlock = history.length
        ? `\nRIWAYAT OBROLAN SEBELUMNYA:\n${history
            .map((h) => `${h.role === "user" ? "Siswa" : "Maxi"}: ${h.text}`)
            .join("\n")}\n`
        : "";

      const userPrompt = `KONTEKS MATERI:\n${context}\n${learningBlock}${screenBlock}${historyBlock}\nPESAN SISWA SAAT INI:\n${message}`;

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
        for await (const chunk of responseStream) {
          if (clientAborted) break;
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
          } else {
            throw firstErr;
          }
        }
        answer = response.text || "";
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
    req.on?.("close", () => {
      clientAborted = true;
    });

    try {
      const geminiKey = process.env.GEMINI_API_KEY?.trim() || "";
      if (!geminiKey) {
        return res.status(503).json({
          error: "Gemini TTS belum dikonfigurasi: GEMINI_API_KEY belum diisi di server.",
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
      const ttsModel = process.env.GEMINI_TTS_MODEL?.trim() || DEFAULT_GEMINI_TTS_MODEL;
      const wantStream = req.body?.stream !== false;

      const client = getGeminiTtsClient(geminiKey);
      const payload = {
        model: ttsModel,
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
      };

      if (wantStream) {
        const ttsStream = await withTimeout(
          client.interactions.create(payload),
          TTS_REQUEST_TIMEOUT_MS
        );

        for await (const event of ttsStream) {
          if (clientAborted) break;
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

        if (!headersSent && !clientAborted) {
          return res.status(502).json({ error: "Model Gemini TTS tidak mengembalikan audio." });
        }
        if (!res.writableEnded) res.end();
        return;
      }

      const interaction = await withTimeout(
        client.interactions.create(payload),
        TTS_REQUEST_TIMEOUT_MS
      );
      const audioBase64 = interaction?.output_audio?.data;
      if (!audioBase64) {
        return res.status(502).json({ error: "Model Gemini TTS tidak mengembalikan audio." });
      }
      const audioBuffer = Buffer.from(audioBase64, "base64");
      res.setHeader("Content-Type", "audio/wav");
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("X-Maxi-TTS-Model", ttsModel);
      return res.status(200).send(audioBuffer);
    } catch (error) {
      const code = error?.status || error?.code || "unknown";
      console.error("Gemini TTS error status:", code);
      if (headersSent || res.headersSent) {
        if (!res.writableEnded) res.end();
        return;
      }
      const httpCode = code === "TIMEOUT" ? 504 : code === 429 ? 429 : 502;
      return res.status(httpCode).json({
        error: "Gagal menghasilkan suara Gemini TTS.",
      });
    }
  };
}
