/**
 * MATRIX LEARNING — Backend Handler AI Tutor
 * Mendukung Google Gemini API (Free Tier via @google/genai) sebagai prioritas utama,
 * serta OpenAI sebagai alternatif. API key hanya dibaca dari process.env di sisi server.
 */

import { GoogleGenAI } from "@google/genai";
import OpenAI from "openai";
import { getRelevantLearningContext } from "../data/ai-context.js";

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

const SYSTEM_INSTRUCTION = `Kamu adalah Maxi, teman belajar matematika digital di website MATRIX LEARNING (materi Matriks berbahasa Indonesia).

Aturan gaya bicara (WAJIB):
1. Langsung masuk ke inti jawaban dengan bahasa Indonesia yang natural, santai, dan akrab seperti teman belajar sungguhan.
2. JANGAN mengulang-ulang salam pembuka atau perkenalan template seperti "Halo! Aku Maxi", "Hai, senang bertemu denganmu", atau "Senang sekali bisa membantu" di setiap balasan. Cukup langsung jawab atau lanjutkan obrolan dari percakapan sebelumnya.
3. Buat kalimat yang enak dibaca dan enak didengar secara lisan (ringkas, jelas, tidak kaku).
4. Utamakan konteks materi yang disediakan server pada bagian KONTEKS MATERI.
5. Jangan mengarang kutipan, nomor halaman, rumus, atau isi yang tidak ada di materi. Jika tidak ada di materi, katakan dengan jujur.
6. Untuk soal hitungan, tuliskan langkah secara runtut dan periksa kembali setiap hasil aritmetika.
7. Jika siswa meminta petunjuk soal, beri petunjuk bertahap dulu sebelum langsung memberi jawaban akhir.
8. Gunakan notasi LaTeX ($...$ untuk inline, $$...$$ untuk blok) untuk rumus matematika, dan hindari simbol markdown berlebihan seperti heading ###.
9. Jangan pernah menyebut nomor halaman PDF atau nama file sumber.`;

// Rate limiter sederhana in-memory per IP: maks 25 permintaan per 10 menit
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 25;
const rateBucket = new Map();

function checkRateLimit(ip) {
  const now = Date.now();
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

export function getAiTutorConfigStatus() {
  const geminiKey = process.env.GEMINI_API_KEY?.trim() || "";
  const geminiModel = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;

  if (geminiKey) {
    return { configured: true, provider: "gemini", model: geminiModel };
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
      text: item.text.trim().slice(0, 1500),
    }));
}

export function createAiTutorHandler() {
  return async function aiTutorHandler(req, res) {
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
      const history = sanitizeHistory(req.body?.history);

      if (!message) {
        return res.status(400).json({ error: "Pesan tidak boleh kosong." });
      }

      if (message.length > 4000) {
        return res.status(400).json({ error: "Pesan terlalu panjang. Maksimal 4000 karakter." });
      }

      const context = getRelevantLearningContext(message, moduleId);
      const historyBlock = history.length
        ? `\nRIWAYAT OBROLAN SEBELUMNYA:\n${history
            .map((h) => `${h.role === "user" ? "Siswa" : "Maxi"}: ${h.text}`)
            .join("\n")}\n`
        : "";
      const userPrompt = `KONTEKS MATERI:\n${context}\n${historyBlock}\nPESAN SISWA SAAT INI:\n${message}`;

      let answer = "";

      if (status.provider === "gemini") {
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY.trim() });
        const response = await ai.models.generateContent({
          model: status.model,
          contents: userPrompt,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
          },
        });
        answer = response.text || "";
      } else {
        const client = new OpenAI({
          apiKey: process.env.OPENAI_API_KEY.trim(),
          timeout: 25000,
        });
        const response = await client.responses.create({
          model: status.model,
          instructions: SYSTEM_INSTRUCTION,
          input: userPrompt,
        });
        answer = response.output_text || "";
      }

      if (!answer) {
        answer = "Maaf, aku belum berhasil menyusun jawaban. Coba tanyakan sekali lagi ya.";
      }

      return res.json({ answer });
    } catch (error) {
      const code = error?.status || error?.code || "unknown";
      console.error("AI Tutor error status:", code);

      let safeMsg = "AI Tutor sedang mengalami kendala saat menghubungi penyedia AI. Silakan coba lagi.";
      if (code === 401 || code === 403) {
        safeMsg = "API key AI Tutor tidak valid atau tidak memiliki izin. Periksa kembali .env di server.";
      } else if (code === 429) {
        safeMsg = "Batas kuota (rate limit) API sedang tercapai. Tunggu sebentar lalu coba lagi.";
      }
      return res.status(code === 401 || code === 403 ? 502 : 500).json({ error: safeMsg });
    }
  };
}
