/**
 * MATRIX LEARNING — Pure Learning Engine
 * Schema versioning (v3), 5-level Learning Mastery, Adaptive Recommendations,
 * Export/Import validasi progres, dan ringkasan konteks belajar untuk AI Tutor Maxi.
 * Bebas DOM agar dapat diuji langsung di Node.js test runner.
 */

export const PROGRESS_SCHEMA_VERSION = 3;

export const MODULE_CATALOG = [
  { id: 1, code: "01", shortTitle: "Konsep Dasar", prereqs: [] },
  { id: 2, code: "02", shortTitle: "Identitas & Jenis", prereqs: [1] },
  { id: 3, code: "03", shortTitle: "Penjumlahan & Pengurangan", prereqs: [1] },
  { id: 4, code: "04", shortTitle: "Perkalian Matriks", prereqs: [1, 3] },
  { id: 5, code: "05", shortTitle: "Determinan Matriks", prereqs: [2, 4] },
  { id: 6, code: "06", shortTitle: "Invers Matriks", prereqs: [5] },
];

export const MASTERY_LEVELS = {
  NOT_STARTED: { level: 0, key: "not-started", label: "Belum Dipelajari", badgeClass: "badge" },
  LEARNING: { level: 1, key: "learning", label: "Sedang Dipelajari", badgeClass: "badge badge-soft" },
  DEVELOPING: { level: 2, key: "developing", label: "Mulai Berkembang", badgeClass: "badge badge-warning" },
  PROFICIENT: { level: 3, key: "proficient", label: "Cukup Menguasai", badgeClass: "badge badge-blue" },
  MASTERED: { level: 4, key: "mastered", label: "Menguasai", badgeClass: "badge badge-success" },
};

export function createDefaultProgress() {
  return {
    schemaVersion: PROGRESS_SCHEMA_VERSION,
    completedModules: [],
    visitedModules: [],
    lastOpenedModule: null,
    lastActivity: null,
    bookmarks: [],
    quizScores: {},
    finalEvaluationScores: [],
    usedMatrixLab: false,
    xp: 0,
    masteredFlashcards: [],
    checkpointsDone: [],
    xpAwardedKeys: [],
    updatedAt: new Date().toISOString(),
  };
}

function sanitizeModuleIdList(arr) {
  if (!Array.isArray(arr)) return [];
  return [...new Set(arr.map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 6))].sort((a, b) => a - b);
}

function sanitizeQuizScores(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out = {};
  for (const [k, v] of Object.entries(raw)) {
    const id = Number(k);
    if (!Number.isInteger(id) || id < 1 || id > 6 || !v || typeof v !== "object") continue;
    const best = Number.isFinite(v.bestScore) ? Math.min(100, Math.max(0, Math.round(v.bestScore))) : 0;
    const last = Number.isFinite(v.lastScore) ? Math.min(100, Math.max(0, Math.round(v.lastScore))) : best;
    const attempts = Number.isFinite(v.attempts) && v.attempts >= 0 ? Math.floor(v.attempts) : 1;
    out[id] = {
      bestScore: best,
      lastScore: last,
      attempts,
      correct: Number.isFinite(v.correct) ? Math.max(0, Math.floor(v.correct)) : 0,
      total: Number.isFinite(v.total) ? Math.max(0, Math.floor(v.total)) : 5,
      updatedAt: typeof v.updatedAt === "string" ? v.updatedAt : new Date().toISOString(),
    };
  }
  return out;
}

function sanitizeFinalEvals(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((e) => e && typeof e === "object" && Number.isFinite(e.score))
    .slice(-30)
    .map((e) => ({
      score: Math.min(100, Math.max(0, Math.round(e.score))),
      correct: Number.isFinite(e.correct) ? Math.max(0, Math.floor(e.correct)) : 0,
      total: Number.isFinite(e.total) ? Math.max(1, Math.floor(e.total)) : 20,
      date: typeof e.date === "string" ? e.date : new Date().toISOString(),
    }));
}

/**
 * Memigrasikan dan menormalkan progres v1/v2/v3 tanpa menghapus data lama siswa.
 */
export function normalizeProgress(parsed) {
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return createDefaultProgress();
  }
  const completedModules = sanitizeModuleIdList(parsed.completedModules);
  const lastOpenedModule =
    Number.isInteger(Number(parsed.lastOpenedModule)) &&
    Number(parsed.lastOpenedModule) >= 1 &&
    Number(parsed.lastOpenedModule) <= 6
      ? Number(parsed.lastOpenedModule)
      : null;

  const rawVisited = sanitizeModuleIdList(parsed.visitedModules);
  const visitedSet = new Set([...rawVisited, ...completedModules]);
  if (lastOpenedModule) visitedSet.add(lastOpenedModule);

  const lastActivity =
    parsed.lastActivity && typeof parsed.lastActivity === "object" && typeof parsed.lastActivity.route === "string"
      ? {
          route: String(parsed.lastActivity.route).slice(0, 80),
          label: String(parsed.lastActivity.label || "").slice(0, 80),
          at: typeof parsed.lastActivity.at === "string" ? parsed.lastActivity.at : new Date().toISOString(),
        }
      : null;

  return {
    schemaVersion: PROGRESS_SCHEMA_VERSION,
    completedModules,
    visitedModules: [...visitedSet].sort((a, b) => a - b),
    lastOpenedModule,
    lastActivity,
    bookmarks: sanitizeModuleIdList(parsed.bookmarks),
    quizScores: sanitizeQuizScores(parsed.quizScores),
    finalEvaluationScores: sanitizeFinalEvals(parsed.finalEvaluationScores),
    usedMatrixLab: Boolean(parsed.usedMatrixLab),
    xp: Number.isFinite(parsed.xp) && parsed.xp >= 0 ? Math.floor(parsed.xp) : 0,
    masteredFlashcards: Array.isArray(parsed.masteredFlashcards)
      ? [...new Set(parsed.masteredFlashcards.map(String))].slice(0, 64)
      : [],
    checkpointsDone: sanitizeModuleIdList(parsed.checkpointsDone),
    xpAwardedKeys: Array.isArray(parsed.xpAwardedKeys)
      ? [...new Set(parsed.xpAwardedKeys.map(String))].slice(0, 200)
      : [],
    updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : new Date().toISOString(),
  };
}

/**
 * Menghitung tingkat penguasaan (Learning Mastery) 5 level berbasis bukti nyata
 * (bukan sekadar membuka halaman atau menjawab 1 soal).
 */
export function getModuleMastery(progress, moduleId) {
  const id = Number(moduleId);
  const completed = Array.isArray(progress?.completedModules) && progress.completedModules.includes(id);
  const visited =
    (Array.isArray(progress?.visitedModules) && progress.visitedModules.includes(id)) ||
    progress?.lastOpenedModule === id;
  const checkpoint = Array.isArray(progress?.checkpointsDone) && progress.checkpointsDone.includes(id);
  const quiz = progress?.quizScores?.[id] || null;
  const bestScore = quiz ? Number(quiz.bestScore || 0) : null;

  // Menguasai: materi selesai + bukti kuis kuat (>= 85%) + (checkpoint atau skor >= 90%)
  if (completed && bestScore !== null && bestScore >= 85 && (checkpoint || bestScore >= 90)) {
    return MASTERY_LEVELS.MASTERED;
  }
  // Cukup Menguasai: skor kuis >= 75%, atau materi selesai + skor kuis >= 60%
  if ((bestScore !== null && bestScore >= 75) || (completed && bestScore !== null && bestScore >= 60)) {
    return MASTERY_LEVELS.PROFICIENT;
  }
  // Mulai Berkembang: sudah menyelesaikan materi, atau mengerjakan checkpoint, atau sudah mencoba kuis
  if (completed || checkpoint || quiz) {
    return MASTERY_LEVELS.DEVELOPING;
  }
  // Sedang Dipelajari: baru membuka/mengunjungi modul
  if (visited) {
    return MASTERY_LEVELS.LEARNING;
  }
  return MASTERY_LEVELS.NOT_STARTED;
}

/**
 * Menghasilkan rekomendasi belajar adaptif berbasis progres nyata,
 * nilai kuis yang lemah, dan prasyarat antar modul.
 */
export function getAdaptiveRecommendation(progress, catalog = MODULE_CATALOG) {
  const p = progress || createDefaultProgress();

  // 1. Cek prasyarat jika siswa sedang/pernah membuka modul lanjutan tapi prasyaratnya lemah
  if (p.lastOpenedModule) {
    const activeMod = catalog.find((m) => m.id === p.lastOpenedModule);
    if (activeMod?.prereqs?.length) {
      for (const preId of activeMod.prereqs) {
        const preQuiz = p.quizScores?.[preId];
        const preMastery = getModuleMastery(p, preId);
        if (preQuiz && preQuiz.bestScore < 70) {
          const preMod = catalog.find((m) => m.id === preId);
          return {
            type: "prerequisite",
            moduleId: preId,
            title: `Perkuat Prasyarat: Modul ${preMod.code} (${preMod.shortTitle})`,
            reason: `Skor kuis Modul ${preMod.code} masih ${preQuiz.bestScore}%. Menguasai ${preMod.shortTitle} akan membuat Modul ${activeMod.code} (${activeMod.shortTitle}) jauh lebih mudah.`,
            actionLabel: `Ulangi Kuis Modul ${preMod.code}`,
            route: `#/kuis?modul=${preId}`,
            secondaryLabel: `Buka Materi ${preMod.code}`,
            secondaryRoute: `#/materi/${preId}`,
          };
        }
        if (preMastery.level === 0 && activeMod.id >= 5) {
          const preMod = catalog.find((m) => m.id === preId);
          return {
            type: "prerequisite",
            moduleId: preId,
            title: `Pelajari Prasyarat Dulu: Modul ${preMod.code} (${preMod.shortTitle})`,
            reason: `Sebelum mendalami Modul ${activeMod.code} (${activeMod.shortTitle}), ada baiknya kuasai Modul ${preMod.code} terlebih dahulu.`,
            actionLabel: `Buka Modul ${preMod.code}`,
            route: `#/materi/${preId}`,
          };
        }
      }
    }
  }

  // 2. Cek modul dengan nilai kuis terendah di bawah 75%
  const weakQuizEntries = Object.entries(p.quizScores || {})
    .map(([id, q]) => ({ id: Number(id), bestScore: q?.bestScore ?? 0 }))
    .filter((item) => item.bestScore < 75)
    .sort((a, b) => a.bestScore - b.bestScore);

  if (weakQuizEntries.length) {
    const weakest = weakQuizEntries[0];
    const mod = catalog.find((m) => m.id === weakest.id);
    if (mod) {
      return {
        type: "remedial",
        moduleId: mod.id,
        title: `Latih Ulang Modul ${mod.code}: ${mod.shortTitle}`,
        reason: `Nilai terbaik kuis Modul ${mod.code} saat ini ${weakest.bestScore}%. Review singkat lalu coba kuis lagi supaya naik ke Cukup Menguasai atau Menguasai.`,
        actionLabel: `Buka Materi ${mod.code}`,
        route: `#/materi/${mod.id}`,
        secondaryLabel: `Ulangi Kuis ${mod.code}`,
        secondaryRoute: `#/kuis?modul=${mod.id}`,
      };
    }
  }

  // 3. Modul yang sudah selesai dibaca tetapi belum pernah diuji kuis
  const completedNoQuiz = (p.completedModules || []).find((id) => !p.quizScores?.[id]);
  if (completedNoQuiz) {
    const mod = catalog.find((m) => m.id === completedNoQuiz);
    if (mod) {
      return {
        type: "verify-quiz",
        moduleId: mod.id,
        title: `Uji Pemahaman Modul ${mod.code}: ${mod.shortTitle}`,
        reason: `Kamu sudah menyelesaikan bacaan Modul ${mod.code}. Kerjakan kuis 5 soal untuk membuktikan penguasaanmu!`,
        actionLabel: `Kerjakan Kuis ${mod.code}`,
        route: `#/kuis?modul=${mod.id}`,
      };
    }
  }

  // 4. Lanjutkan modul terakhir jika belum selesai, atau modul berikutnya yang belum selesai
  if (p.lastOpenedModule && !p.completedModules.includes(p.lastOpenedModule)) {
    const mod = catalog.find((m) => m.id === p.lastOpenedModule);
    if (mod) {
      return {
        type: "continue",
        moduleId: mod.id,
        title: `Lanjutkan Modul ${mod.code}: ${mod.shortTitle}`,
        reason: `Terakhir kamu sedang mempelajari Modul ${mod.code}. Selesaikan materinya beserta checkpoint agar progres makin mantap.`,
        actionLabel: `Lanjutkan Modul ${mod.code}`,
        route: `#/materi/${mod.id}`,
      };
    }
  }

  const nextUnfinished = catalog.find((m) => !p.completedModules.includes(m.id));
  if (nextUnfinished) {
    return {
      type: "next-module",
      moduleId: nextUnfinished.id,
      title: `Mulai Modul ${nextUnfinished.code}: ${nextUnfinished.shortTitle}`,
      reason: `Langkah berikutnya dalam jalur belajar mandiri adalah Modul ${nextUnfinished.code}.`,
      actionLabel: `Buka Modul ${nextUnfinished.code}`,
      route: `#/materi/${nextUnfinished.id}`,
    };
  }

  // 5. Semua modul selesai -> arahkan ke Matrix Lab atau Evaluasi Akhir
  if (!p.usedMatrixLab) {
    return {
      type: "lab",
      moduleId: null,
      title: "Eksplorasi Operasi di Matrix Lab",
      reason: "Semua 6 modul sudah selesai! Coba verifikasi determinan, perkalian, dan invers secara langsung di Matrix Lab.",
      actionLabel: "Buka Matrix Lab",
      route: "#/matrix-lab",
    };
  }

  const bestEval = p.finalEvaluationScores?.length
    ? Math.max(...p.finalEvaluationScores.map((e) => e.score))
    : null;

  if (bestEval === null || bestEval < 80) {
    return {
      type: "evaluation",
      moduleId: null,
      title: bestEval === null ? "Siap untuk Evaluasi Akhir!" : `Tingkatkan Evaluasi Akhir (Saat ini ${bestEval}%)`,
      reason:
        bestEval === null
          ? "Seluruh modul telah kamu selesaikan. Kerjakan 20 soal Evaluasi Akhir untuk mengukur penguasaan menyeluruh."
          : "Coba Evaluasi Akhir sekali lagi untuk meraih skor ≥ 80% dan membuka badge Master Matriks!",
      actionLabel: "Kerjakan Evaluasi Akhir",
      route: "#/evaluasi",
    };
  }

  return {
    type: "mastered",
    moduleId: null,
    title: "Keren! Semua Materi & Evaluasi Tuntas",
    reason: "Pertahankan ketajamanmu lewat Flashcard 3D atau latihan soal bareng Maxi.",
    actionLabel: "Latihan Bareng Maxi",
    route: "#/ai-tutor",
  };
}

/**
 * Ringkasan progres singkat (< 300 karakter) untuk dikirim ke backend AI Tutor Maxi.
 */
export function getCompactLearningSummary(progress) {
  if (!progress || typeof progress !== "object") return "";
  const done = Array.isArray(progress.completedModules) ? progress.completedModules.length : 0;
  const quizEntries = Object.entries(progress.quizScores || {});
  const weak = quizEntries
    .filter(([, q]) => (q?.bestScore ?? 100) < 75)
    .map(([id, q]) => `M${id}:${q.bestScore}%`);
  const rec = getAdaptiveRecommendation(progress);
  const parts = [`Modul selesai: ${done}/6`];
  if (weak.length) parts.push(`Kuis perlu latihan: ${weak.join(", ")}`);
  if (rec?.title) parts.push(`Rekomendasi: ${rec.title}`);
  return parts.join(" | ").slice(0, 300);
}

/**
 * Membuat payload JSON cadangan progres untuk diekspor.
 */
export function createProgressExportPayload(progress) {
  return {
    app: "MATRIX LEARNING",
    exportedAt: new Date().toISOString(),
    data: normalizeProgress(progress),
  };
}

/**
 * Memvalidasi & mem-parsing file JSON cadangan progres yang diimpor pengguna.
 */
export function parseImportedProgress(jsonString) {
  let parsed;
  try {
    parsed = JSON.parse(String(jsonString || ""));
  } catch {
    return { ok: false, error: "File bukan format JSON yang valid." };
  }
  const rawData = parsed?.app === "MATRIX LEARNING" && parsed?.data ? parsed.data : parsed;
  if (!rawData || typeof rawData !== "object" || Array.isArray(rawData)) {
    return { ok: false, error: "Struktur data progres tidak dikenali." };
  }
  const hasKnownKey =
    "completedModules" in rawData ||
    "quizScores" in rawData ||
    "xp" in rawData ||
    "schemaVersion" in rawData;
  if (!hasKnownKey) {
    return { ok: false, error: "File JSON tidak berisi data progres MATRIX LEARNING." };
  }
  return { ok: true, progress: normalizeProgress(rawData) };
}
