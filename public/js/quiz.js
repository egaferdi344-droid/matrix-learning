/**
 * MATRIX LEARNING — Renderer Kuis Modul & Evaluasi Akhir (20 Soal)
 */

import { MODULES } from "/data/learning-content.js";
import { MODULE_QUIZZES, FINAL_EVALUATION } from "/data/quiz-data.js";
import { ICONS } from "./icons.js";
import { getMaxiSvg, emitStruggleSignal } from "./fun.js";
import { renderMath } from "./math-render.js";

function renderQuestionInput(q, prefix, savedVal, submitted) {
  if (q.type === "mcq") {
    return `
      <div class="checkpoint-options" data-qid="${q.id || q.no}">
        ${q.options
          .map((opt, idx) => {
            let cls = "choice-btn";
            if (submitted) {
              if (idx === q.answer) cls += " correct";
              else if (savedVal === idx) cls += " wrong";
            } else if (savedVal === idx) {
              cls += " selected";
            }
            return `
              <button type="button" class="${cls}" data-prefix="${prefix}" data-choice="${idx}" ${submitted ? "disabled" : ""}>
                <span class="choice-letter">${String.fromCharCode(65 + idx)}</span>
                <span>${opt}</span>
              </button>`;
          })
          .join("")}
      </div>`;
  }
  if (q.type === "tf") {
    const opts = [
      { label: "Benar", val: true },
      { label: "Salah", val: false },
    ];
    return `
      <div class="checkpoint-options" data-qid="${q.id || q.no}">
        ${opts
          .map((o) => {
            let cls = "choice-btn";
            if (submitted) {
              if (o.val === q.answer) cls += " correct";
              else if (savedVal === o.val) cls += " wrong";
            } else if (savedVal === o.val) {
              cls += " selected";
            }
            return `
              <button type="button" class="${cls}" data-prefix="${prefix}" data-tf="${o.val}" ${submitted ? "disabled" : ""}>
                <span class="choice-letter">${o.val ? "B" : "S"}</span>
                <span>${o.label}</span>
              </button>`;
          })
          .join("")}
      </div>`;
  }
  if (q.type === "number") {
    return `
      <div style="margin-top:10px;">
        <label for="${prefix}-num" class="sr-only">Masukkan jawaban angka</label>
        <input type="number" step="any" id="${prefix}-num" class="quiz-num-input" data-prefix="${prefix}" value="${savedVal !== undefined ? savedVal : ""}" placeholder="Ketik angka..." ${submitted ? "disabled" : ""} />
      </div>`;
  }
  if (q.type === "open") {
    return `
      <div style="margin-top:10px;">
        <label for="${prefix}-open" style="display:block;font-size:0.8rem;color:var(--text-secondary);margin-bottom:4px;">Tuliskan contoh matriks dan konteksnya (soal terbuka — dinilai mandiri):</label>
        <textarea id="${prefix}-open" class="quiz-textarea" data-prefix="${prefix}" placeholder="Contoh: Penjualan buku fiksi &amp; nonfiksi di Toko A dan B..." ${submitted ? "disabled" : ""}>${savedVal?.text || ""}</textarea>
        <label style="display:inline-flex;align-items:center;gap:6px;margin-top:8px;font-size:0.82rem;cursor:pointer;">
          <input type="checkbox" id="${prefix}-self" data-prefix="${prefix}" ${savedVal?.checked ? "checked" : ""} />
          <span>Saya sudah memeriksa: ${q.rubric}</span>
        </label>
      </div>`;
  }
  return "";
}

function isAnswerCorrect(q, val) {
  if (q.type === "mcq") return val === q.answer;
  if (q.type === "tf") return val === q.answer;
  if (q.type === "number") {
    if (val === undefined || val === "") return false;
    return Math.abs(Number(val) - q.answer) < 1e-6;
  }
  return false;
}

/* ==========================================================================
   KUIS PER MODUL
   ========================================================================== */

export function renderQuizPage(container, params = {}, progress, callbacks = {}) {
  let activeModuleId = Number(params.modul) || 1;
  if (!MODULE_QUIZZES[activeModuleId]) activeModuleId = 1;

  let answers = {};
  let submitted = false;
  let lastScore = null;

  function draw() {
    const mod = MODULES.find((m) => m.id === activeModuleId);
    const questions = MODULE_QUIZZES[activeModuleId];
    const savedRecord = progress.quizScores[activeModuleId];

    container.innerHTML = `
      <div class="page-banner bg-matrix-dots" style="--mod-accent:${mod.accent}">
        <div class="banner-meta">
          <span class="badge badge-blue">Kuis Formatif</span>
          ${savedRecord ? `<span class="badge badge-success">Skor terbaik: ${savedRecord.bestScore}%</span>` : ""}
        </div>
        <h2>Kuis Modul</h2>
        <p>Uji pemahamanmu pada setiap modul. Setiap kuis terdiri dari 5 soal campuran (pilihan ganda, benar/salah, dan isian numerik) dengan pembahasan lengkap.</p>
      </div>

      <div class="lab-tabs" id="quiz-mod-tabs" role="tablist" aria-label="Pilih modul kuis">
        ${MODULES.map((m) => {
          const rec = progress.quizScores[m.id];
          return `<button type="button" class="lab-tab ${m.id === activeModuleId ? "active" : ""}" data-mid="${m.id}" role="tab" aria-selected="${m.id === activeModuleId}">
            Modul ${m.code}${rec ? ` (${rec.bestScore}%)` : ""}
          </button>`;
        }).join("")}
      </div>

      ${
        submitted && lastScore !== null
          ? `
        <div class="score-summary">
          <div class="score-summary-left">
            ${getMaxiSvg(lastScore.percent >= 80 ? "cheer" : lastScore.percent >= 60 ? "happy" : "encourage", 84)}
            <div>
              <h3>Hasil Kuis Modul ${mod.code}: ${mod.shortTitle}</h3>
              <p>${
                lastScore.percent >= 80
                  ? "Wih, mantap banget! Pemahamanmu di modul ini sudah top!"
                  : lastScore.percent >= 60
                  ? "Cukup bagus! Yuk intip pembahasan nomor yang masih kurang tepat."
                  : `Tidak apa-apa, belajar itu butuh latihan! Yuk baca ulang Modul ${mod.code} sebentar.`
              }</p>
              <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap;">
                <button type="button" class="btn btn-sunny btn-sm" id="quiz-retry-btn">${ICONS.refresh} Ulangi Kuis</button>
                <a href="#/materi/${mod.id}" class="btn btn-secondary btn-sm">Buka Modul ${mod.code}</a>
              </div>
            </div>
          </div>
          <div style="text-align:right;">
            <div class="score-big">${lastScore.percent}%</div>
            <div style="font-size:0.84rem;color:#CBD5E1;">${lastScore.correct} dari ${lastScore.total} benar</div>
          </div>
        </div>`
          : ""
      }

      <div id="quiz-list">
        ${questions
          .map((q, idx) => {
            const prefix = `q-${q.id}`;
            const val = answers[q.id];
            const ok = submitted ? isAnswerCorrect(q, val) : null;
            return `
              <article class="quiz-card">
                <div class="quiz-q-head">
                  <span class="badge ${submitted ? (ok ? "badge-success" : "badge-error") : "badge-blue"}">Soal ${idx + 1} / ${questions.length}${submitted ? (ok ? " · Benar" : " · Perlu Tinjau") : ""}</span>
                  <span style="font-size:0.75rem;color:var(--text-muted);">${q.type === "mcq" ? "Pilihan Ganda" : q.type === "tf" ? "Benar / Salah" : "Jawaban Angka"}</span>
                </div>
                <p style="font-weight:500;margin-bottom:8px;">${q.prompt}</p>
                ${renderQuestionInput(q, prefix, val, submitted)}
                ${
                  submitted
                    ? `<div class="feedback-box ${ok ? "correct" : "wrong"}"><strong>${ok ? "Benar!" : `Kurang tepat.${q.type === "number" ? ` Jawaban benar: ${q.answer}.` : ""}`}</strong> ${q.explanation}</div>`
                    : ""
                }
              </article>`;
          })
          .join("")}
      </div>

      ${
        !submitted
          ? `<div style="display:flex;justify-content:flex-end;gap:10px;margin-top:12px;">
              <button type="button" class="btn btn-primary" id="quiz-submit-btn">${ICONS.checkSquare} Periksa Jawaban</button>
            </div>`
          : ""
      }
    `;

    container.querySelector("#quiz-mod-tabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".lab-tab");
      if (!btn) return;
      activeModuleId = Number(btn.dataset.mid);
      answers = {};
      submitted = false;
      lastScore = null;
      draw();
    });

    if (!submitted) {
      container.querySelectorAll("[data-choice]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const qid = btn.closest("[data-qid]").dataset.qid;
          answers[qid] = Number(btn.dataset.choice);
          draw();
        });
      });
      container.querySelectorAll("[data-tf]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const qid = btn.closest("[data-qid]").dataset.qid;
          answers[qid] = btn.dataset.tf === "true";
          draw();
        });
      });
      container.querySelectorAll(".quiz-num-input").forEach((inp) => {
        inp.addEventListener("input", () => {
          const qid = inp.dataset.prefix.replace(/^q-/, "");
          answers[qid] = inp.value;
        });
      });
      container.querySelector("#quiz-submit-btn")?.addEventListener("click", () => {
        let correct = 0;
        questions.forEach((q) => {
          if (isAnswerCorrect(q, answers[q.id])) correct++;
        });
        const percent = Math.round((correct / questions.length) * 100);
        lastScore = { correct, total: questions.length, percent };
        submitted = true;
        callbacks.onSaveQuiz?.(activeModuleId, percent, correct, questions.length);
        if (percent < 60) {
          emitStruggleSignal(`Kuis Modul 0${activeModuleId} (skor ${percent}%)`);
        }
        draw();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    } else {
      container.querySelector("#quiz-retry-btn")?.addEventListener("click", () => {
        answers = {};
        submitted = false;
        lastScore = null;
        draw();
      });
    }

    renderMath(container);
  }

  draw();
}

/* ==========================================================================
   EVALUASI AKHIR (20 SOAL)
   ========================================================================== */

export function renderEvaluationPage(container, progress, callbacks = {}) {
  let answers = {};
  let submitted = false;
  let result = null;
  let filter = "all";

  const objectiveItems = FINAL_EVALUATION.filter((q) => q.type !== "open");

  function draw() {
    const visible = FINAL_EVALUATION.filter((q) => {
      if (filter === "open") return q.type === "open";
      if (filter === "objective") return q.type !== "open";
      return true;
    });

    const bestEval = progress.finalEvaluationScores.length
      ? Math.max(...progress.finalEvaluationScores.map((s) => s.score))
      : null;

    container.innerHTML = `
      <div class="page-banner bg-matrix-grid" style="--mod-accent:var(--accent-6)">
        <div class="banner-meta">
          <span class="badge badge-blue">20 Soal Latihan Bab Matriks</span>
          ${bestEval !== null ? `<span class="badge badge-success">Skor terbaik: ${bestEval}%</span>` : ""}
        </div>
        <h2>Evaluasi Akhir</h2>
        <p>Mencakup seluruh 20 soal latihan bab matriks. Nomor 1–3 adalah soal terbuka (penilaian mandiri dengan rubrik), sedangkan nomor 4–20 (17 soal) dinilai otomatis oleh sistem.</p>
      </div>

      ${
        submitted && result
          ? `
        <div class="score-summary">
          <div class="score-summary-left">
            ${getMaxiSvg(result.percent >= 80 ? "cheer" : result.percent >= 60 ? "happy" : "encourage", 84)}
            <div>
              <h3>Hasil Evaluasi Akhir</h3>
              <p>${result.correct} dari ${result.total} soal objektif benar.${result.weakModules.length ? ` Modul yang disarankan ditinjau ulang: <strong>${result.weakModules.map((id) => `Modul 0${id}`).join(", ")}</strong>.` : " Keren! Seluruh soal objektif terjawab benar!"}</p>
              <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap;">
                <button type="button" class="btn btn-sunny btn-sm" id="eval-retry-btn">${ICONS.refresh} Kerjakan Ulang</button>
                <a href="#/progres" class="btn btn-secondary btn-sm">Lihat Riwayat di Progres</a>
              </div>
            </div>
          </div>
          <div style="text-align:right;">
            <div class="score-big">${result.percent}%</div>
            <div style="font-size:0.84rem;color:#CBD5E1;">Skor soal 4–20</div>
          </div>
        </div>`
          : ""
      }

      <div class="lab-tabs" id="eval-filter-tabs">
        <button type="button" class="lab-tab ${filter === "all" ? "active" : ""}" data-f="all">Semua (20)</button>
        <button type="button" class="lab-tab ${filter === "open" ? "active" : ""}" data-f="open">Terbuka (No. 1–3)</button>
        <button type="button" class="lab-tab ${filter === "objective" ? "active" : ""}" data-f="objective">Hitungan (No. 4–20)</button>
      </div>

      <div>
        ${visible
          .map((q) => {
            const prefix = `ev-${q.no}`;
            const val = answers[q.no];
            const isObj = q.type !== "open";
            const ok = submitted && isObj ? isAnswerCorrect(q, val) : null;
            return `
              <article class="quiz-card">
                <div class="quiz-q-head">
                  <span class="badge ${submitted && isObj ? (ok ? "badge-success" : "badge-error") : "badge-blue"}">No. ${q.no}${submitted && isObj ? (ok ? " · Benar" : " · Perlu Tinjau") : ""}</span>
                  <a href="#/materi/${q.moduleRef}" style="font-size:0.76rem;font-weight:600;">Terkait Modul 0${q.moduleRef}</a>
                </div>
                <p style="font-weight:500;margin-bottom:8px;">${q.prompt}</p>
                ${renderQuestionInput(q, prefix, val, submitted)}
                ${
                  submitted
                    ? `<details class="reveal-box" open><summary>Pembahasan No. ${q.no}</summary><div class="reveal-body">${q.solution}</div></details>`
                    : `<details class="reveal-box"><summary>Lihat pembahasan (setelah mencoba)</summary><div class="reveal-body">${q.solution}</div></details>`
                }
              </article>`;
          })
          .join("")}
      </div>

      ${
        !submitted
          ? `<div style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px;">
              <button type="button" class="btn btn-primary" id="eval-submit-btn">${ICONS.checkSquare} Kumpulkan &amp; Nilai Evaluasi</button>
            </div>`
          : ""
      }
    `;

    container.querySelector("#eval-filter-tabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".lab-tab");
      if (!btn) return;
      filter = btn.dataset.f;
      draw();
    });

    if (!submitted) {
      container.querySelectorAll("[data-choice]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const no = Number(btn.closest("[data-qid]").dataset.qid);
          answers[no] = Number(btn.dataset.choice);
          draw();
        });
      });
      container.querySelectorAll(".quiz-num-input").forEach((inp) => {
        inp.addEventListener("input", () => {
          const no = Number(inp.dataset.prefix.replace(/^ev-/, ""));
          answers[no] = inp.value;
        });
      });
      container.querySelectorAll(".quiz-textarea").forEach((ta) => {
        ta.addEventListener("input", () => {
          const no = Number(ta.dataset.prefix.replace(/^ev-/, ""));
          answers[no] = { ...(answers[no] || {}), text: ta.value };
        });
      });
      container.querySelectorAll('input[type="checkbox"][data-prefix]').forEach((cb) => {
        cb.addEventListener("change", () => {
          const no = Number(cb.dataset.prefix.replace(/^ev-/, ""));
          answers[no] = { ...(answers[no] || {}), checked: cb.checked };
        });
      });
      container.querySelector("#eval-submit-btn")?.addEventListener("click", () => {
        let correct = 0;
        const weakSet = new Set();
        objectiveItems.forEach((q) => {
          if (isAnswerCorrect(q, answers[q.no])) correct++;
          else weakSet.add(q.moduleRef);
        });
        const percent = Math.round((correct / objectiveItems.length) * 100);
        result = {
          correct,
          total: objectiveItems.length,
          percent,
          weakModules: Array.from(weakSet).sort((a, b) => a - b),
        };
        submitted = true;
        callbacks.onSaveEvaluation?.(percent, correct, objectiveItems.length);
        draw();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    } else {
      container.querySelector("#eval-retry-btn")?.addEventListener("click", () => {
        answers = {};
        submitted = false;
        result = null;
        draw();
      });
    }

    renderMath(container);
  }

  draw();
}
