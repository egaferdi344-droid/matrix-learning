/**
 * MATRIX LEARNING — Penyimpanan Progres Lokal (localStorage) & Dashboard Progres
 * Menggunakan `learning-engine.js` untuk schema versioning v3, 5-level Mastery,
 * rekomendasi adaptif, serta ekspor/impor cadangan progres JSON.
 */

import { MODULES } from "/data/learning-content.js";
import { ICONS } from "./icons.js";
import { getMaxiSvg } from "./fun.js";
import {
  createDefaultProgress,
  normalizeProgress,
  getModuleMastery,
  getAdaptiveRecommendation,
  getCompactLearningSummary,
  createProgressExportPayload,
  parseImportedProgress,
} from "./learning-engine.js";

export {
  createDefaultProgress,
  normalizeProgress,
  getModuleMastery,
  getAdaptiveRecommendation,
  getCompactLearningSummary,
  createProgressExportPayload,
  parseImportedProgress,
};

const STORAGE_KEY = "matrix_learning_progress_v1";

export function loadProgress() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProgress();
    const parsed = JSON.parse(raw);
    return normalizeProgress(parsed);
  } catch {
    return createDefaultProgress();
  }
}

export const LEVELS = [
  { level: 1, title: "Penjelajah Baru", minXp: 0 },
  { level: 2, title: "Pemburu Ordo", minXp: 150 },
  { level: 3, title: "Jagoan Operasi", minXp: 400 },
  { level: 4, title: "Master Sarrus", minXp: 750 },
  { level: 5, title: "Legenda Matriks", minXp: 1200 },
];

export function getLevelInfo(xp = 0) {
  let current = LEVELS[0];
  for (const lv of LEVELS) {
    if (xp >= lv.minXp) current = lv;
  }
  const next = LEVELS.find((lv) => lv.level === current.level + 1) || null;
  if (!next) {
    return { ...current, xp, nextMinXp: current.minXp, pct: 100, isMax: true };
  }
  const span = next.minXp - current.minXp;
  const pct = Math.min(100, Math.round(((xp - current.minXp) / span) * 100));
  return { ...current, xp, nextMinXp: next.minXp, pct, isMax: false };
}

export function awardXpOnce(progress, key, amount) {
  if (!Array.isArray(progress.xpAwardedKeys)) progress.xpAwardedKeys = [];
  if (progress.xpAwardedKeys.includes(key)) return false;
  progress.xpAwardedKeys.push(key);
  progress.xp = (progress.xp || 0) + amount;
  return true;
}

export function saveProgress(progress) {
  progress.updatedAt = new Date().toISOString();
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch (err) {
    console.warn("Gagal menyimpan progres ke localStorage:", err);
  }
}

export function resetProgressStorage() {
  const fresh = createDefaultProgress();
  saveProgress(fresh);
  return fresh;
}

export function getCompletionPercent(progress, totalModules = MODULES.length) {
  if (!totalModules) return 0;
  return Math.round((progress.completedModules.length / totalModules) * 100);
}

export function getAchievements(progress) {
  const quizVals = Object.values(progress.quizScores || {});
  const hasPerfectQuiz = quizVals.some((q) => q.bestScore === 100);
  const hasHighEval = (progress.finalEvaluationScores || []).some((e) => e.score >= 80);

  return [
    {
      id: "first-step",
      title: "Langkah Pertama",
      desc: "Menyelesaikan 1 modul pembelajaran.",
      unlocked: progress.completedModules.length >= 1,
    },
    {
      id: "halfway",
      title: "Separuh Perjalanan",
      desc: "Menyelesaikan minimal 3 dari 6 modul.",
      unlocked: progress.completedModules.length >= 3,
    },
    {
      id: "all-modules",
      title: "Penakluk Bab Matriks",
      desc: "Menyelesaikan seluruh 6 modul materi.",
      unlocked: progress.completedModules.length >= 6,
    },
    {
      id: "lab-explorer",
      title: "Penjelajah Lab",
      desc: "Mencoba simulasi atau kalkulator di Matrix Lab.",
      unlocked: Boolean(progress.usedMatrixLab),
    },
    {
      id: "quiz-starter",
      title: "Siap Diuji",
      desc: "Mengerjakan minimal 1 kuis modul.",
      unlocked: quizVals.length >= 1,
    },
    {
      id: "perfect-quiz",
      title: "Nilai Sempurna",
      desc: "Meraih skor 100% pada salah satu kuis modul.",
      unlocked: hasPerfectQuiz,
    },
    {
      id: "eval-done",
      title: "Tuntas Evaluasi",
      desc: "Menyelesaikan Evaluasi Akhir.",
      unlocked: (progress.finalEvaluationScores || []).length >= 1,
    },
    {
      id: "master-eval",
      title: "Master Matriks",
      desc: "Meraih skor ≥ 80% pada Evaluasi Akhir.",
      unlocked: hasHighEval,
    },
    {
      id: "fc-fan",
      title: "Rajin Flashcard",
      desc: "Menghafal minimal 5 kartu di Flashcard 3D.",
      unlocked: (progress.masteredFlashcards?.length || 0) >= 5,
    },
    {
      id: "fc-master",
      title: "Juara Flashcard",
      desc: "Menghafal seluruh 16 kartu di Flashcard 3D.",
      unlocked: (progress.masteredFlashcards?.length || 0) >= 16,
    },
  ];
}

function formatDate(iso) {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso || "-";
  }
}

export function renderProgressPage(container, progress, callbacks = {}) {
  const pct = getCompletionPercent(progress);
  const quizKeys = Object.keys(progress.quizScores || {});
  const avgQuiz = quizKeys.length
    ? Math.round(quizKeys.reduce((s, k) => s + (progress.quizScores[k]?.bestScore || 0), 0) / quizKeys.length)
    : null;
  const bestEval = progress.finalEvaluationScores.length
    ? Math.max(...progress.finalEvaluationScores.map((e) => e.score))
    : null;
  const achievements = getAchievements(progress);
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const bookmarkedModules = MODULES.filter((m) => progress.bookmarks.includes(m.id));
  const lv = getLevelInfo(progress.xp || 0);
  const rec = getAdaptiveRecommendation(progress);
  const masteredCount = MODULES.filter((m) => getModuleMastery(progress, m.id).level >= 4).length;

  container.innerHTML = `
    <div class="page-banner bg-matrix-dots" style="--mod-accent:var(--blue)">
      <div class="banner-meta">
        <span class="badge badge-blue">Penyimpanan Lokal · v${progress.schemaVersion || 3}</span>
        <span class="badge">Diperbarui: ${formatDate(progress.updatedAt)}</span>
      </div>
      <h2>Progres &amp; Penguasaan Materimu</h2>
      <p>Pantau tingkat penguasaan tiap modul berdasarkan bukti nyata (bacaan, checkpoint, dan kuis), serta ekspor cadangan progres kapan saja.</p>
      <div class="banner-actions">
        <button type="button" class="btn btn-secondary btn-sm" id="export-progress-btn">Ekspor Progres (JSON)</button>
        <button type="button" class="btn btn-secondary btn-sm" id="import-progress-btn">Impor Progres</button>
        <input type="file" id="import-progress-file" accept="application/json,.json" hidden />
        <button type="button" class="btn btn-danger btn-sm" id="reset-progress-btn">${ICONS.trash}<span>Reset Progres</span></button>
      </div>
    </div>

    <section class="adaptive-card" aria-label="Rekomendasi langkah belajar adaptif">
      <div class="adaptive-card-body">
        <div class="badge badge-blue" style="margin-bottom:6px;">Rekomendasi Langkah Berikutnya</div>
        <h3 style="margin:0 0 4px;">${rec.title}</h3>
        <p style="margin:0;color:var(--text-secondary);font-size:0.9rem;">${rec.reason}</p>
      </div>
      <div class="adaptive-card-actions">
        <a href="${rec.route}" class="btn btn-primary btn-sm">${rec.actionLabel}</a>
        ${rec.secondaryRoute ? `<a href="${rec.secondaryRoute}" class="btn btn-secondary btn-sm">${rec.secondaryLabel}</a>` : ""}
      </div>
    </section>

    <section class="level-banner" aria-label="Level dan XP">
      ${getMaxiSvg(lv.level >= 4 ? "cheer" : "happy", 82)}
      <div class="level-banner-info">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <h3 style="margin:0;font-size:1.25rem;">Level ${lv.level} · ${lv.title}</h3>
          <span class="badge badge-warning" style="font-family:var(--font-display);font-size:0.84rem;">${lv.xp} XP</span>
        </div>
        <div class="xp-bar-track"><div class="xp-bar-fill" style="width:${lv.pct}%"></div></div>
        <div style="font-size:0.8rem;color:var(--text-secondary);margin-top:6px;">
          ${lv.isMax ? "Keren! Kamu sudah mencapai level tertinggi!" : `${lv.nextMinXp - lv.xp} XP lagi menuju Level ${lv.level + 1}`}
        </div>
      </div>
    </section>

    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-label">Penyelesaian Modul</div>
        <div class="stat-value">${pct}%</div>
        <div style="font-size:0.78rem;color:var(--text-secondary);">${progress.completedModules.length} / ${MODULES.length} selesai · ${masteredCount} Menguasai</div>
        <div class="progress-bar-track"><div class="progress-bar-fill" style="width:${pct}%"></div></div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Rata-rata Kuis Terbaik</div>
        <div class="stat-value">${avgQuiz !== null ? `${avgQuiz}%` : "—"}</div>
        <div style="font-size:0.78rem;color:var(--text-secondary);">${quizKeys.length} dari 6 kuis dikerjakan</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Evaluasi Akhir Terbaik</div>
        <div class="stat-value">${bestEval !== null ? `${bestEval}%` : "—"}</div>
        <div style="font-size:0.78rem;color:var(--text-secondary);">${progress.finalEvaluationScores.length} percobaan</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Pencapaian Terbuka</div>
        <div class="stat-value">${unlockedCount}/${achievements.length}</div>
        <div style="font-size:0.78rem;color:var(--text-secondary);">Badge belajar</div>
      </div>
    </div>

    <section class="content-section">
      <h3>Status Penguasaan Tiap Modul &amp; Kuis</h3>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Modul</th>
              <th>Penguasaan (Mastery)</th>
              <th class="num">Kuis Terbaik</th>
              <th class="num">Percobaan</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${MODULES.map((m) => {
              const mastery = getModuleMastery(progress, m.id);
              const q = progress.quizScores[m.id];
              return `
                <tr>
                  <td><strong>${m.code}. ${m.title}</strong></td>
                  <td><span class="${mastery.badgeClass} mastery-badge">${mastery.label}</span></td>
                  <td class="num">${q ? `<strong>${q.bestScore}%</strong>` : "—"}</td>
                  <td class="num">${q ? q.attempts : 0}</td>
                  <td>
                    <a href="#/materi/${m.id}" class="btn btn-soft btn-sm">Materi</a>
                    <a href="#/kuis?modul=${m.id}" class="btn btn-secondary btn-sm">Kuis</a>
                  </td>
                </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
    </section>

    <div class="split-layout equal">
      <section class="content-section">
        <h3>Bookmark Materi (${bookmarkedModules.length})</h3>
        ${
          bookmarkedModules.length
            ? `<div style="display:flex;flex-direction:column;gap:8px;">
                ${bookmarkedModules
                  .map(
                    (m) => `
                  <div class="prop-item" style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
                    <div>
                      <strong>MODUL ${m.code}</strong>
                      <span>${m.title}</span>
                    </div>
                    <a href="#/materi/${m.id}" class="btn btn-soft btn-sm">Buka</a>
                  </div>`
                  )
                  .join("")}
              </div>`
            : `<div class="empty-state">${ICONS.bookmark}<p style="margin:6px 0 0;font-size:0.86rem;">Belum ada modul yang di-bookmark. Klik tombol <strong>Bookmark</strong> di halaman modul untuk menandai materi penting.</p></div>`
        }
      </section>

      <section class="content-section">
        <h3>Riwayat Evaluasi Akhir</h3>
        ${
          progress.finalEvaluationScores.length
            ? `<div class="table-wrap">
                <table class="data-table">
                  <thead><tr><th>Waktu</th><th class="num">Benar</th><th class="num">Skor</th></tr></thead>
                  <tbody>
                    ${[...progress.finalEvaluationScores]
                      .reverse()
                      .map(
                        (e) => `
                      <tr>
                        <td>${formatDate(e.date)}</td>
                        <td class="num">${e.correct}/${e.total}</td>
                        <td class="num"><strong>${e.score}%</strong></td>
                      </tr>`
                      )
                      .join("")}
                  </tbody>
                </table>
              </div>`
            : `<div class="empty-state">${ICONS.barChart}<p style="margin:6px 0 0;font-size:0.86rem;">Belum ada riwayat evaluasi akhir. <a href="#/evaluasi">Kerjakan Evaluasi Akhir →</a></p></div>`
        }
      </section>
    </div>

    <section class="content-section">
      <h3>Pencapaian Belajar (Achievements)</h3>
      <div class="achievement-grid">
        ${achievements
          .map(
            (a) => `
          <div class="achievement-card ${a.unlocked ? "unlocked" : ""}">
            <span class="achievement-medal">${ICONS.award}</span>
            <div>
              <div style="font-size:0.88rem;font-weight:700;">${a.title}</div>
              <div style="font-size:0.78rem;color:var(--text-secondary);">${a.desc}</div>
            </div>
          </div>`
          )
          .join("")}
      </div>
    </section>

    <div class="callout-definition" style="font-size:0.86rem;">
      <div class="callout-label">${ICONS.info} Tentang Penyimpanan Data &amp; Cadangan</div>
      <p>Data progres disimpan secara lokal di <strong>browser dan perangkat ini</strong> menggunakan <code>localStorage</code>. Kamu bisa menggunakan tombol <strong>Ekspor Progres (JSON)</strong> untuk menyimpan cadangan atau memindahkannya ke perangkat lain lewat <strong>Impor Progres</strong>.</p>
    </div>
  `;

  container.querySelector("#export-progress-btn")?.addEventListener("click", () => {
    const payload = createProgressExportPayload(progress);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `matrix-learning-progres-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    callbacks.onExportDone?.();
  });

  const fileInput = container.querySelector("#import-progress-file");
  container.querySelector("#import-progress-btn")?.addEventListener("click", () => {
    fileInput?.click();
  });

  fileInput?.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = parseImportedProgress(reader.result);
      callbacks.onImportProgress?.(result);
    };
    reader.onerror = () => {
      callbacks.onImportProgress?.({ ok: false, error: "Gagal membaca file progres." });
    };
    reader.readAsText(file);
    fileInput.value = "";
  });

  container.querySelector("#reset-progress-btn")?.addEventListener("click", () => {
    callbacks.onRequestReset?.();
  });
}
