/**
 * MATRIX LEARNING — Main Application Entry (Router & State Coordinator)
 */

import { MODULES } from "/data/learning-content.js";
import { loadProgress, saveProgress, resetProgressStorage, awardXpOnce, renderProgressPage } from "./progress.js";
import { initTheme, initSoundToggle, initSidebar, initSearchModal, updateSidebarProgressAndModules, showConfirm, showToast } from "./navigation.js";
import { renderHome, renderGuide, renderObjectives, renderModule } from "./content.js";
import { renderMatrixLab } from "./matrix-lab.js";
import { renderFlashcardPage } from "./flashcard.js";
import { renderQuizPage, renderEvaluationPage } from "./quiz.js";
import { renderAiTutorPage, initFloatingTutor } from "./ai-tutor.js";
import { launchConfetti, playSound, showXpBurst } from "./fun.js";

let progress = loadProgress();
let floatingTutor = null;

function parseHash() {
  const raw = window.location.hash || "#/beranda";
  const [pathPart, queryPart] = raw.replace(/^#/, "").split("?");
  const segments = pathPart.split("/").filter(Boolean);
  const params = {};
  if (queryPart) {
    new URLSearchParams(queryPart).forEach((v, k) => {
      params[k] = v;
    });
  }
  return { raw, path: segments[0] || "beranda", sub: segments[1] || null, params };
}

function setHeader(eyebrow, title) {
  const e = document.getElementById("topbar-eyebrow");
  const t = document.getElementById("topbar-title");
  if (e) e.textContent = eyebrow;
  if (t) t.textContent = title;
  document.title = `${title} — MATRIX LEARNING`;
}

function syncChrome() {
  const hash = window.location.hash || "#/beranda";
  updateSidebarProgressAndModules(progress, hash);
}

function route() {
  const container = document.getElementById("page-container");
  if (!container) return;
  const { path, sub, params } = parseHash();

  // Re-trigger subtle entrance animation
  container.style.animation = "none";
  void container.offsetHeight;
  container.style.animation = "";

  if (path === "beranda" || path === "") {
    setHeader("MATRIX LEARNING", "Beranda");
    renderHome(container, progress);
  } else if (path === "petunjuk") {
    setHeader("Panduan", "Petunjuk Belajar");
    renderGuide(container);
  } else if (path === "tujuan") {
    setHeader("Kompetensi", "Tujuan Pembelajaran");
    renderObjectives(container);
  } else if (path === "materi") {
    const id = Number(sub) || 1;
    const mod = MODULES.find((m) => m.id === id);
    if (mod) {
      progress.lastOpenedModule = mod.id;
      if (!Array.isArray(progress.visitedModules)) progress.visitedModules = [];
      if (!progress.visitedModules.includes(mod.id)) {
        progress.visitedModules.push(mod.id);
        progress.visitedModules.sort((a, b) => a - b);
      }
      progress.lastActivity = {
        route: `#/materi/${mod.id}`,
        label: `Modul ${mod.code}: ${mod.shortTitle}`,
        at: new Date().toISOString(),
      };
      saveProgress(progress);
      setHeader(`Modul ${mod.code} dari 06`, mod.title);
    } else {
      setHeader("Materi", "Tidak Ditemukan");
    }
    renderModule(container, id, progress, {
      onToggleComplete(moduleId) {
        const idx = progress.completedModules.indexOf(moduleId);
        const nowDone = idx === -1;
        if (nowDone) {
          progress.completedModules.push(moduleId);
          progress.completedModules.sort((a, b) => a - b);
          const gotXp = awardXpOnce(progress, `mod-${moduleId}`, 100);
          launchConfetti(80);
          playSound("celebrate");
          if (gotXp) showXpBurst(100, `Modul 0${moduleId} Selesai!`);
          showToast(`Modul 0${moduleId} ditandai selesai!`, "success");
        } else {
          progress.completedModules.splice(idx, 1);
          playSound("pop");
          showToast(`Tanda selesai Modul 0${moduleId} dibatalkan.`);
        }
        saveProgress(progress);
        syncChrome();
        return nowDone;
      },
      onToggleBookmark(moduleId) {
        const idx = progress.bookmarks.indexOf(moduleId);
        const nowSaved = idx === -1;
        if (nowSaved) {
          progress.bookmarks.push(moduleId);
          showToast(`Modul 0${moduleId} ditambahkan ke bookmark.`, "success");
        } else {
          progress.bookmarks.splice(idx, 1);
          showToast(`Modul 0${moduleId} dihapus dari bookmark.`);
        }
        saveProgress(progress);
        syncChrome();
        playSound("pop");
        return nowSaved;
      },
      onCheckpointCorrect(moduleId) {
        if (!progress.checkpointsDone.includes(moduleId)) {
          progress.checkpointsDone.push(moduleId);
        }
        const gotXp = awardXpOnce(progress, `cp-${moduleId}`, 25);
        playSound("success");
        if (gotXp) showXpBurst(25, "Checkpoint Tepat!");
        saveProgress(progress);
        syncChrome();
      },
    });
  } else if (path === "matrix-lab") {
    setHeader("Eksplorasi", "Matrix Lab");
    renderMatrixLab(container, params, {
      onUseLab() {
        if (!progress.usedMatrixLab) {
          progress.usedMatrixLab = true;
          const gotXp = awardXpOnce(progress, "use-lab", 30);
          saveProgress(progress);
          syncChrome();
          playSound("success");
          if (gotXp) showXpBurst(30, "Penjelajah Lab!");
          showToast("Pencapaian terbuka: Penjelajah Lab!", "success");
        }
      },
    });
  } else if (path === "flashcard") {
    setHeader("Belajar Sambil Main", "Flashcard 3D");
    renderFlashcardPage(container, progress, {
      onToggleMasterCard(cardId) {
        const list = progress.masteredFlashcards;
        const idx = list.indexOf(cardId);
        if (idx === -1) {
          list.push(cardId);
          const gotXp = awardXpOnce(progress, `fc-${cardId}`, 10);
          playSound("success");
          if (gotXp) showXpBurst(10, "Kartu Hafal!");
          saveProgress(progress);
          syncChrome();
          return true;
        } else {
          list.splice(idx, 1);
          playSound("pop");
          saveProgress(progress);
          syncChrome();
          return false;
        }
      },
    });
  } else if (path === "kuis") {
    setHeader("Latihan Formatif", "Kuis Modul");
    renderQuizPage(container, params, progress, {
      onSaveQuiz(moduleId, percent, correct, total) {
        const prev = progress.quizScores[moduleId];
        progress.quizScores[moduleId] = {
          bestScore: prev ? Math.max(prev.bestScore, percent) : percent,
          lastScore: percent,
          attempts: prev ? prev.attempts + 1 : 1,
          correct,
          total,
          updatedAt: new Date().toISOString(),
        };
        let gained = 0;
        if (awardXpOnce(progress, `quiz-try-${moduleId}`, 50)) gained += 50;
        if (percent >= 80 && awardXpOnce(progress, `quiz-hi-${moduleId}`, 50)) gained += 50;
        if (percent === 100 && awardXpOnce(progress, `quiz-100-${moduleId}`, 50)) gained += 50;
        if (percent >= 80) { launchConfetti(75); playSound("celebrate"); }
        else playSound("pop");
        if (gained > 0) showXpBurst(gained, `Kuis Modul 0${moduleId}`);
        saveProgress(progress);
        syncChrome();
        showToast(`Skor Kuis Modul 0${moduleId}: ${percent}% tersimpan.`, "success");
      },
    });
  } else if (path === "evaluasi") {
    setHeader("Latihan Komprehensif", "Evaluasi Akhir");
    renderEvaluationPage(container, progress, {
      onSaveEvaluation(percent, correct, total) {
        progress.finalEvaluationScores.push({
          score: percent,
          correct,
          total,
          date: new Date().toISOString(),
        });
        const gotXp = awardXpOnce(progress, "eval-done", 150);
        launchConfetti(100);
        playSound("celebrate");
        if (gotXp) showXpBurst(150, "Evaluasi Selesai!");
        saveProgress(progress);
        syncChrome();
        showToast(`Hasil Evaluasi Akhir (${percent}%) tersimpan.`, "success");
      },
    });
  } else if (path === "progres") {
    setHeader("Dashboard", "Progres Belajar");
    renderProgressPage(container, progress, {
      onExportDone() {
        showToast("Cadangan progres (JSON) berhasil diunduh.", "success");
      },
      onImportProgress(result) {
        if (!result?.ok) {
          showToast(result?.error || "Gagal mengimpor file progres.", "error");
          return;
        }
        progress = result.progress;
        saveProgress(progress);
        showToast("Progres belajar berhasil dipulihkan!", "success");
        route();
      },
      async onRequestReset() {
        const confirmed = await showConfirm(
          "Reset Semua Progres?",
          "Tindakan ini akan menghapus seluruh status modul selesai, bookmark, nilai kuis, dan riwayat evaluasi akhir di browser ini. Tidak dapat dibatalkan."
        );
        if (confirmed) {
          progress = resetProgressStorage();
          showToast("Progres belajar berhasil direset.", "info");
          route();
        }
      },
    });
  } else if (path === "ai-tutor") {
    setHeader("Asisten Belajar", "AI Tutor");
    renderAiTutorPage(container, progress);
  } else {
    window.location.hash = "#/beranda";
    return;
  }

  syncChrome();
  floatingTutor?.syncRoute(path, sub);
  window.scrollTo({ top: 0, behavior: "instant" });
}

document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  initSoundToggle();
  initSidebar();
  initSearchModal();
  floatingTutor = initFloatingTutor(() => progress);
  window.addEventListener("hashchange", route);
  if (!window.location.hash) {
    window.location.hash = "#/beranda";
  } else {
    route();
  }
});
