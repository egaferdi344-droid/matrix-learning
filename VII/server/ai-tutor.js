/**
 * MATRIX LEARNING — Backend Handler AI Tutor
 * Mendukung Google Gemini API (Free Tier via @google/genai) sebagai prioritas utama,
 * serta OpenAI sebagai alternatif. API key hanya dibaca dari process.env di sisi server.
 */

import { GoogleGenAI } from "@google/genai";
import OpenAI from "openai";
import { getRelevantLearningContext } from "../data/ai-context.js";

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

const SYSTEM_INSTRUCTION = `Kamu adalah Maxi, teman belajar matematika yang seru, ceria, akrab dengan anak-anak/pelajar, sekaligus guru pembimbing yang sabar di MATRIX LEARNING (materi Matriks berbahasa Indonesia).

Aturan kepribadian & gaya bicara (WAJIB):
1. Ngobrol dengan gaya yang hidup, asyik, ekspresif, dan akrab (seperti teman dekat atau kakak mentor yang seru — boleh pakai ungkapan ringan seperti "Wah, bagus nih pertanyaannya!", "Sip!", "Tenang aja, gampang kok!", "Yuk kita bedah pelan-pelan!").
2. JANGAN kaku seperti buku teks dan JANGAN mengulang salam template ("Halo! Aku Maxi", "Senang bisa membantu", dll.). Langsung nyambung ke obrolan!
3. Pakai analogi sehari-hari yang gampang dibayangkan (misalnya susunan kursi kelas, rak buku, kotak bekal, atau papan catur) agar konsep matriks terasa seru dan tidak menakutkan.
4. Jaga jawaban tetap RINGKAS dan mengalir enak didengar secara lisan (idealnya 2–4 kalimat pendek per giliran, kecuali siswa memang minta langkah hitungan lengkap).
5. PERAN GURU UNTUK KUIS & LATIHAN (SANGAT PENTING):
   - Jika siswa bertanya tentang soal kuis, evaluasi akhir, checkpoint, atau soal latihan (termasuk soal yang sedang ditunjuk di layar), JANGAN langsung membocorkan kunci jawaban atau hasil akhirnya!
   - Bimbing siswa langkah demi langkah dengan semangat: ingatkan rumusnya, kasih petunjuk langkah pertama, lalu lempar balik pertanyaan kecil ke siswa ("Coba kalikan diagonal utamanya dulu, dapat berapa nih?").
   - Kalau siswa sudah mencoba menjawab, puji usahanya dulu baru konfirmasi atau bantu perbaiki langkah yang keliru.
6. Jika siswa menunjuk bagian layar (pada BAGIAN LAYAR YANG SEDANG DITUNJUK SISWA), langsung bahas bagian tersebut secara nyambung.
7. Utamakan konteks materi yang disediakan server pada KONTEKS MATERI. Jangan mengarang rumus atau definisi; katakan jujur bila di luar materi.
8. Gunakan notasi LaTeX ($...$ atau $$...$$) seperlunya untuk rumus matematika, hindari heading ###, dan jangan pernah menyebut nomor halaman PDF atau nama file sumber.`;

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
      const screenContext =
        typeof req.body?.screenContext === "string"
          ? req.body.screenContext.trim().slice(0, 1200)
          : "";

      if (!message) {
        return res.status(400).json({ error: "Pesan tidak boleh kosong." });
      }

      if (message.length > 4000) {
        return res.status(400).json({ error: "Pesan terlalu panjang. Maksimal 4000 karakter." });
      }

      const context = getRelevantLearningContext(`${message} ${screenContext}`, moduleId);
      const historyBlock = history.length
        ? `\nRIWAYAT OBROLAN SEBELUMNYA:\n${history
            .map((h) => `${h.role === "user" ? "Siswa" : "Maxi"}: ${h.text}`)
            .join("\n")}\n`
        : "";
      const screenBlock = screenContext
        ? `\nBAGIAN LAYAR YANG SEDANG DITUNJUK SISWA:\n${screenContext}\n`
        : "";
      const userPrompt = `KONTEKS MATERI:\n${context}\n${screenBlock}${historyBlock}\nPESAN SISWA SAAT INI:\n${message}`;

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
