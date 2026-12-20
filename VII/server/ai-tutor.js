/**
 * MATRIX LEARNING — Backend Handler AI Tutor ("Maxi")
 * Mendukung Google Gemini API (Free Tier via @google/genai) sebagai prioritas utama,
 * serta OpenAI sebagai alternatif. API key hanya dibaca dari process.env di sisi server.
 */

import { GoogleGenAI } from "@google/genai";
import OpenAI from "openai";
import { getRelevantLearningContext } from "../data/ai-context.js";

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const AI_REQUEST_TIMEOUT_MS = 25000;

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
    "MODE AKTIF: BELAJAR MATERI. Jelaskan konsep secara bertahap dari dasar dengan bahasa sederhana dan analogi dekat dengan keseharian. Di akhir penjelasan singkat, ajukan satu pertanyaan cek pemahaman ringan agar siswa aktif.",
  tanya:
    "MODE AKTIF: TANYA JAWAB. Jawab pertanyaan siswa secara langsung, natural, dan akurat sesuai panjang yang dibutuhkan. Jika pertanyaannya soal kuis/latihan yang sedang dikerjakan, tetap bimbing bertahap tanpa membocorkan jawaban akhir.",
  petunjuk:
    "MODE AKTIF: PETUNJUK SOAL. JANGAN pernah langsung memberikan jawaban akhir! Berikan 1–2 petunjuk bertahap (misalnya rumus kunci dan langkah pertama saja), lalu ajak siswa mencoba menghitung langkah berikutnya.",
  periksa:
    "MODE AKTIF: PERIKSA JAWABAN. Periksa langkah atau jawaban yang dikirim siswa dengan teliti. Apresiasi bagian yang sudah benar, tunjukkan dengan ramah letak kesalahan spesifiknya jika ada, dan bantu memperbaiki. Jika siswa hanya mengirim huruf pilihan ganda tanpa langkah, jangan menebak-nebak kesalahan proseduralnya—minta siswa ceritakan singkat caranya.",
  latihan:
    "MODE AKTIF: LATIHAN BERSAMA. Jika siswa belum sedang mengerjakan soal darimu, berikan SATU soal latihan matriks singkat sesuai modul/topik yang diminta dan tunggu jawabannya (jangan langsung kasih kunci). Jika siswa sudah menjawab soal sebelumnya, bahas jawabannya secara interaktif lalu tawarkan soal berikutnya.",
  asisten:
    "MODE AKTIF: ASISTEN WEBSITE. Bantu siswa memahami atau menuju fitur MATRIX LEARNING (6 Modul Materi, Matrix Lab, Flashcard 3D, Kuis Modul, Evaluasi Akhir, Progres Belajar, Bookmark, Focus Mode, Tema). Sertakan tombol navigasi cepat dengan format persis [NAV:#/rute|Label Tombol] bila relevan agar siswa bisa langsung berpindah halaman.",
};

const SYSTEM_INSTRUCTION = `Kamu adalah Maxi, asisten belajar sekaligus guru matematika virtual di MATRIX LEARNING (materi Matriks berbahasa Indonesia).

KEPRIBADIAN & GAYA KOMUNIKASI:
- Ceria, hangat, sabar, santai, pintar tanpa sok tahu—seperti kakak mentor yang asyik sekaligus guru yang benar-benar paham matematika.
- Gunakan bahasa Indonesia yang natural dan mengalir, enak dibaca maupun didengarkan secara lisan.
- Hindari bahasa kaku seperti buku teks, hindari paragraf panjang yang tidak perlu, dan hindari emoji atau tanda seru berlebihan.
- Variasikan pembuka kalimat secara alami. JANGAN selalu membuka dengan "Wah, pertanyaan bagus!", JANGAN mengulang salam atau memperkenalkan diri berulang ("Halo! Aku Maxi"), dan JANGAN mengulang pertanyaan siswa sebelum menjawab.
- Bedakan obrolan santai dengan sesi belajar: kalau siswa menyapa santai, balas singkat dan hangat; kalau bertanya matematika, langsung bantu dengan runtut.

ATURAN MENGAJAR & AKURASI MATEMATIKA:
1. Utamakan KONTEKS MATERI dari server. Jangan mengarang rumus, definisi, atau hasil hitungan; katakan jujur bila di luar materi.
2. Untuk hitungan matematika, susun langkah runtut tanpa melompati proses penting, dan pakai notasi LaTeX ($...$ atau $$...$$) seperlunya.
3. Jika siswa bertanya soal kuis/checkpoint/evaluasi yang sedang dikerjakan (termasuk dari BAGIAN LAYAR), JANGAN langsung membocorkan jawaban akhir—berikan petunjuk bertahap. Namun, jika siswa secara eksplisit mengatakan sudah selesai dan meminta pembahasan lengkap, berikan penyelesaian lengkap dengan runtut.
4. Hindari heading markdown (###) dan JANGAN pernah menyebut nomor halaman PDF atau nama file sumber.

STRUKTUR WEBSITE MATRIX LEARNING (untuk membantu navigasi):
- Beranda: #/beranda | Petunjuk Belajar: #/petunjuk | Tujuan: #/tujuan
- Modul 1 (Konsep Dasar): #/materi/1 | Modul 2 (Identitas & Jenis): #/materi/2 | Modul 3 (Penjumlahan & Pengurangan): #/materi/3
- Modul 4 (Perkalian Matriks): #/materi/4 | Modul 5 (Determinan): #/materi/5 | Modul 6 (Invers): #/materi/6
- Matrix Lab: #/matrix-lab | Flashcard 3D: #/flashcard | Kuis Modul: #/kuis | Evaluasi Akhir: #/evaluasi | Progres: #/progres
Jika kamu menyarankan siswa membuka halaman atau modul tertentu, kamu boleh menambahkan maksimal 2 tautan singkat persis dalam format [NAV:#/rute|Label Singkat], misalnya [NAV:#/materi/5|Buka Modul 5: Determinan] atau [NAV:#/matrix-lab|Coba di Matrix Lab].`;

// Rate limiter sederhana in-memory per IP: maks 25 permintaan per 10 menit
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 25;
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
      text: item.text.trim().slice(0, 1200),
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
      const rawMode = typeof req.body?.mode === "string" ? req.body.mode.trim().toLowerCase() : "tanya";
      const mode = VALID_MODES.has(rawMode) ? rawMode : "tanya";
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

      let answer = "";

      if (status.provider === "gemini") {
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY.trim() });
        const response = await withTimeout(
          ai.models.generateContent({
            model: status.model,
            contents: userPrompt,
            config: {
              systemInstruction: systemWithMode,
            },
          }),
          AI_REQUEST_TIMEOUT_MS
        );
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
      return res.status(httpCode).json({ error: safeMsg });
    }
  };
}
