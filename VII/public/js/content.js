/**
 * MATRIX LEARNING — Renderer Halaman Beranda, Panduan, Tujuan, dan 6 Modul Materi
 */

import {
  MODULES,
  STUDY_GUIDE_STEPS,
  LEARNING_OBJECTIVES,
  LEARNING_OBJECTIVES_NOTE,
  CHAPTER_SUMMARY,
  MATRIX_TYPES_ORDER,
  MATRIX_TYPES_ELEMENTS,
} from "/data/learning-content.js";
import { ICONS, getModuleIllustration, getSarrusDiagramSvg, getOrderDiagramSvg } from "./icons.js";
import { getMaxiSvg, playSound, emitStruggleSignal } from "./fun.js";
import { renderMath } from "./math-render.js";
import { getCompletionPercent, getLevelInfo } from "./progress.js";

const MAXI_MODULE_TIPS = {
  1: { mood: "happy", text: "Tips Maxi: Ingat urutan ordo selalu Ba-Ko (Baris dulu, baru Kolom)! Coba klik angka di tabel tempat duduk untuk melatih matamu." },
  2: { mood: "thinking", text: "Tips Maxi: Bayangkan matriks datar seperti meja (lebar) dan matriks tegak seperti lemari (tinggi). Gampang diingat, kan?" },
  3: { mood: "happy", text: "Tips Maxi: Penjumlahan & pengurangan itu seperti mencocokkan keping puzzle — ukurannya harus sama persis dulu baru bisa digabung!" },
  4: { mood: "thinking", text: "Tips Maxi: Pada perkalian dua matriks, ingat gerakan tangan: baris mendatar (kiri) ketemu kolom tegak (kanan). Jangan lupa, A×B belum tentu sama dengan B×A!" },
  5: { mood: "happy", text: "Tips Maxi: Di Metode Sarrus, cukup salin 2 kolom pertama ke kanan. Garis miring ke kanan bawah ditambah (+), ke kiri bawah dikurang (−)!" },
  6: { mood: "cheer", text: "Tips Maxi: Yeay, kamu sudah sampai modul terakhir! Selalu cek determinan dulu ya — kalau det = 0, berarti tidak punya invers!" },
};

/* ==========================================================================
   BERANDA
   ========================================================================== */

export function renderHome(container, progress) {
  const pct = getCompletionPercent(progress, MODULES.length);
  const completedCount = progress.completedModules.length;
  const lastMod = progress.lastOpenedModule
    ? MODULES.find((m) => m.id === progress.lastOpenedModule)
    : null;
  const startHref = lastMod ? `#/materi/${lastMod.id}` : "#/materi/1";
  const startLabel = lastMod ? `Lanjutkan Modul ${lastMod.code}` : "Mulai Belajar";

  const ringCircumference = 2 * Math.PI * 24; // r=24 -> 150.796
  const ringOffset = ringCircumference * (1 - pct / 100);

  const heroMatrix = [
    [1, 2, 1],
    [2, 1, 1],
    [3, 1, 2],
  ];

  container.innerHTML = `
    <section class="hero" aria-label="Pengantar MATRIX LEARNING">
      <div class="hero-ornament-circle" aria-hidden="true"></div>
      <div class="hero-ornament-circle-2" aria-hidden="true"></div>
      <div class="hero-ornament-symbols" aria-hidden="true">[ b × k ] · det(P) · P · P⁻¹ = I · Adj(P) = (Kᵢⱼ)ᵀ</div>

      <div class="hero-grid">
        <div>
          <div class="hero-maxi-row">
            ${getMaxiSvg("happy", 68)}
            <div class="maxi-speech">Hai! Aku <strong>Maxi</strong>. Yuk seru-seruan taklukkan matriks bareng aku!</div>
          </div>
          <h2>Belajar <span class="text-accent">Matriks</span> Jadi Lebih Seru &amp; Interaktif!</h2>
          <p class="hero-desc">
            Mulai dari mengenal ordo, jenis-jenis matriks, operasi hitung, determinan, sampai invers. Mainkan Matrix Lab, balik kartu Flashcard 3D, kumpulkan XP, dan raih level tertinggi!
          </p>
          <div class="hero-actions">
            <a href="${startHref}" class="btn btn-sunny">${ICONS.play}<span>${startLabel}</span></a>
            <a href="#/matrix-lab" class="btn btn-secondary">${ICONS.grid}<span>Main di Matrix Lab</span></a>
            <a href="#/flashcard" class="btn btn-secondary">${ICONS.cards}<span>Flashcard 3D</span></a>
          </div>
          <div class="hero-stats">
            <div>
              <div class="hero-stat-val">6</div>
              <div class="hero-stat-lbl">Modul Terstruktur</div>
            </div>
            <div>
              <div class="hero-stat-val">6</div>
              <div class="hero-stat-lbl">Alat Matrix Lab</div>
            </div>
            <div>
              <div class="hero-stat-val">20</div>
              <div class="hero-stat-lbl">Soal Evaluasi Akhir</div>
            </div>
            <div>
              <div class="hero-stat-val">${progress.xp || 0}</div>
              <div class="hero-stat-lbl">XP · ${getLevelInfo(progress.xp || 0).title}</div>
            </div>
          </div>
        </div>

        <div class="hero-visual">
          <div class="hero-matrix-stage">
            <div class="hero-matrix-header">
              <span>R ∈ ℝ³ˣ³</span>
              <span>Klik elemen</span>
            </div>
            <div class="hero-matrix-grid" id="hero-matrix-grid" role="grid" aria-label="Contoh matriks interaktif R berordo 3 kali 3">
              ${heroMatrix
                .map((row, i) =>
                  row
                    .map(
                      (val, j) => `
                  <button type="button" class="hero-cell ${i === j ? "diag" : ""} ${i === 1 && j === 1 ? "active" : ""}" data-r="${i + 1}" data-c="${j + 1}" data-v="${val}" aria-label="Elemen baris ${i + 1} kolom ${j + 1} bernilai ${val}">
                    ${val}
                    <span class="idx">r${i + 1},${j + 1}</span>
                  </button>`
                    )
                    .join("")
                )
                .join("")}
            </div>
            <div class="hero-cell-caption" id="hero-cell-caption">r₂,₂ = 1 · Baris 2, Kolom 2 (diagonal utama)</div>
          </div>
          <div class="hero-float-pill">det(R) = −2 · Dapat diinvers</div>
        </div>
      </div>
    </section>

    ${
      completedCount > 0 || lastMod
        ? `
      <section class="resume-banner" aria-label="Ringkasan progres lokal">
        <div class="resume-left">
          <div class="progress-ring-md" aria-hidden="true">
            <svg viewBox="0 0 58 58">
              <circle class="ring-track" cx="29" cy="29" r="24" stroke-width="5"/>
              <circle class="ring-fill" cx="29" cy="29" r="24" stroke-width="5" stroke-dasharray="${ringCircumference.toFixed(2)}" stroke-dashoffset="${ringOffset.toFixed(2)}"/>
            </svg>
            <span>${pct}%</span>
          </div>
          <div>
            <h3 style="font-size:1rem;margin:0 0 2px;">Selamat datang kembali!</h3>
            <p style="font-size:0.86rem;color:var(--text-secondary);margin:0;">
              ${completedCount} dari ${MODULES.length} modul selesai.${lastMod ? ` Terakhir membuka <strong>Modul ${lastMod.code}: ${lastMod.shortTitle}</strong>.` : ""}
            </p>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <a href="${startHref}" class="btn btn-primary btn-sm">Lanjutkan</a>
          <a href="#/progres" class="btn btn-secondary btn-sm">Detail Progres</a>
        </div>
      </section>`
        : ""
    }

    <section aria-labelledby="fitur-heading">
      <div class="section-head">
        <div>
          <h2 id="fitur-heading">Fitur Utama Pembelajaran</h2>
          <p>Semua kebutuhan belajar mandiri matriks dalam satu tempat.</p>
        </div>
        <a href="#/petunjuk" class="btn btn-secondary btn-sm">Lihat Petunjuk Belajar ${ICONS.arrowRight}</a>
      </div>
      <div class="features-strip">
        <a href="#/materi/1" class="feature-tile ft-1">
          <span class="feature-icon">${ICONS.book}</span>
          <h4>Materi Seru</h4>
          <p>6 modul bergambar dengan contoh langkah demi langkah dan tips Maxi.</p>
        </a>
        <a href="#/matrix-lab" class="feature-tile ft-2">
          <span class="feature-icon">${ICONS.grid}</span>
          <h4>Matrix Lab</h4>
          <p>Coba langsung tambah, kurang, skalar, perkalian, determinan, dan invers.</p>
        </a>
        <a href="#/flashcard" class="feature-tile ft-3">
          <span class="feature-icon">${ICONS.cards}</span>
          <h4>Flashcard 3D</h4>
          <p>16 kartu bolak-balik untuk menghafal rumus sambil kumpulkan XP!</p>
        </a>
        <a href="#/kuis" class="feature-tile ft-4">
          <span class="feature-icon">${ICONS.checkSquare}</span>
          <h4>Kuis &amp; Evaluasi</h4>
          <p>Kuis per modul dengan koreksi otomatis + 20 soal evaluasi akhir.</p>
        </a>
        <a href="#/progres" class="feature-tile ft-5">
          <span class="feature-icon">${ICONS.barChart}</span>
          <h4>Level &amp; Badge</h4>
          <p>Naikkan level dari Penjelajah hingga Legenda Matriks dan kumpulkan 10 badge.</p>
        </a>
        <a href="#/ai-tutor" class="feature-tile ft-6">
          <span class="feature-icon">${ICONS.message}</span>
          <h4>AI Tutor</h4>
          <p>Tanya konsep, minta petunjuk bertahap, atau buka panduan rumus cepat.</p>
        </a>
      </div>
    </section>

    <section class="challenge-card" aria-labelledby="challenge-heading">
      <div class="challenge-grid">
        <div>
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;">
            <span class="badge badge-blue">Tantangan Cepat</span>
            <span class="badge badge-warning" id="challenge-streak">Streak: 0</span>
          </div>
          <h3 id="challenge-heading" style="margin-bottom:6px;">Latih Otak dengan 1 Soal Acak!</h3>
          <div id="challenge-prompt" style="font-size:0.95rem;margin-bottom:10px;"></div>
          <div id="challenge-feedback" style="font-size:0.84rem;min-height:1.4em;"></div>
        </div>
        <div>
          <div class="challenge-options" id="challenge-options"></div>
          <div style="margin-top:10px;display:flex;justify-content:flex-end;">
            <button type="button" class="btn btn-secondary btn-sm" id="challenge-next-btn">${ICONS.refresh} Soal Baru</button>
          </div>
        </div>
      </div>
    </section>

    <div class="section-divider" aria-hidden="true"><span class="section-divider-glyph">PETA MODUL</span></div>

    <section aria-labelledby="modul-heading">
      <div class="section-head">
        <div>
          <h2 id="modul-heading">Daftar Modul Pembelajaran</h2>
          <p>Disusun berurutan dari pengenalan konsep hingga invers matriks dan rangkuman bab.</p>
        </div>
        <a href="#/tujuan" class="btn btn-secondary btn-sm">Tujuan Pembelajaran</a>
      </div>
      <div class="module-grid">
        ${MODULES.map((m) => {
          const isDone = progress.completedModules.includes(m.id);
          const quizScore = progress.quizScores[m.id];
          return `
            <article class="module-card" style="--mod-accent:${m.accent};--mod-tint:var(--tint-${m.id});">
              <span class="module-card-ghost" aria-hidden="true">${m.code}</span>
              <div class="module-card-top">
                <span class="module-num-pill">MODUL ${m.code}</span>
                ${
                  isDone
                    ? `<span class="badge badge-success">${ICONS.check} Selesai</span>`
                    : `<span class="badge">${m.duration}</span>`
                }
              </div>
              <h3>${m.title}</h3>
              <p>${m.subtitle}</p>
              <div class="module-card-foot">
                <span>${quizScore ? `Skor kuis: <strong>${quizScore.bestScore}%</strong>` : m.topics.slice(0, 2).join(" · ")}</span>
                <a href="#/materi/${m.id}" class="btn btn-soft btn-sm">${isDone ? "Buka Ulang" : "Pelajari"} ${ICONS.arrowRight}</a>
              </div>
            </article>`;
        }).join("")}
      </div>
    </section>
  `;

  // Interactive hero matrix cells
  const grid = container.querySelector("#hero-matrix-grid");
  const caption = container.querySelector("#hero-cell-caption");
  const sub = ["", "₁", "₂", "₃"];
  grid?.addEventListener("click", (e) => {
    const btn = e.target.closest(".hero-cell");
    if (!btn) return;
    grid.querySelectorAll(".hero-cell").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    const r = Number(btn.dataset.r);
    const c = Number(btn.dataset.c);
    const v = btn.dataset.v;
    const note = r === c ? " (diagonal utama)" : "";
    caption.textContent = `r${sub[r]},${sub[c]} = ${v} · Baris ${r}, Kolom ${c}${note}`;
    playSound("pop");
  });

  // Interactive Quick Challenge Widget on Beranda
  const chPrompt = container.querySelector("#challenge-prompt");
  const chOpts = container.querySelector("#challenge-options");
  const chFeedback = container.querySelector("#challenge-feedback");
  const chStreak = container.querySelector("#challenge-streak");
  const chNext = container.querySelector("#challenge-next-btn");
  let streak = 0;

  const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

  function makeChallenge() {
    const kind = randInt(0, 2);
    if (kind === 0) {
      const a = randInt(1, 6), b = randInt(1, 5), c = randInt(1, 5), d = randInt(1, 6);
      const ans = a * d - b * c;
      const distractors = new Set([ans]);
      while (distractors.size < 4) distractors.add(ans + randInt(-6, 6) || ans + 3);
      return {
        prompt: `Hitung determinan dari $A = \\begin{bmatrix} ${a} & ${b} \\\\ ${c} & ${d} \\end{bmatrix}$!`,
        answer: String(ans),
        options: Array.from(distractors).map(String).sort(() => Math.random() - 0.5),
        explain: `$\\det(A) = (${a}\\times ${d}) - (${b}\\times ${c}) = ${a * d} - ${b * c} = ${ans}$.`,
      };
    } else if (kind === 1) {
      const s = randInt(2, 5), x = randInt(2, 8);
      const ans = s * x;
      const distractors = new Set([ans]);
      while (distractors.size < 4) distractors.add(ans + randInt(-5, 5) || ans + 2);
      return {
        prompt: `Jika skalar $s = ${s}$ dikalikan dengan elemen $p_{1,2} = ${x}$, berapa hasil elemen tersebut pada $sP$?`,
        answer: String(ans),
        options: Array.from(distractors).map(String).sort(() => Math.random() - 0.5),
        explain: `Perkalian skalar mengalikan tiap elemen: $${s} \\times ${x} = ${ans}$.`,
      };
    } else {
      const r = randInt(2, 5), c = randInt(2, 6);
      const ans = `${r} × ${c}`;
      const opts = new Set([ans, `${c} × ${r}`, `${r + 1} × ${c}`, `${r} × ${c + 1}`]);
      return {
        prompt: `Sebuah matriks punya <strong>${r} baris</strong> dan <strong>${c} kolom</strong>. Apa ordonya?`,
        answer: ans,
        options: Array.from(opts).sort(() => Math.random() - 0.5),
        explain: `Ordo selalu ditulis (banyak baris × banyak kolom) = ${r} × ${c}.`,
      };
    }
  }

  let currentCh = null;
  function loadChallenge() {
    currentCh = makeChallenge();
    chPrompt.innerHTML = currentCh.prompt;
    chFeedback.innerHTML = "";
    chOpts.innerHTML = currentCh.options
      .map(
        (opt, i) => `
      <button type="button" class="choice-btn" data-val="${opt}">
        <span class="choice-letter">${String.fromCharCode(65 + i)}</span>
        <span>${opt}</span>
      </button>`
      )
      .join("");
    renderMath(chPrompt);
  }

  chOpts?.addEventListener("click", (e) => {
    const btn = e.target.closest(".choice-btn");
    if (!btn || btn.disabled) return;
    const picked = btn.dataset.val;
    const ok = picked === currentCh.answer;
    chOpts.querySelectorAll(".choice-btn").forEach((b) => {
      b.disabled = true;
      if (b.dataset.val === currentCh.answer) b.classList.add("correct");
      else if (b === btn && !ok) b.classList.add("wrong");
    });
    if (ok) {
      streak++;
      playSound("success");
      chFeedback.innerHTML = `<span style="color:var(--success);font-weight:700;">Benar!</span> ${currentCh.explain}`;
    } else {
      streak = 0;
      playSound("wrong");
      chFeedback.innerHTML = `<span style="color:var(--error);font-weight:700;">Belum tepat.</span> ${currentCh.explain}`;
    }
    chStreak.textContent = `Streak: ${streak}`;
    renderMath(chFeedback);
  });

  chNext?.addEventListener("click", () => {
    playSound("pop");
    loadChallenge();
  });

  loadChallenge();
}

/* ==========================================================================
   PETUNJUK BELAJAR
   ========================================================================== */

export function renderGuide(container) {
  container.innerHTML = `
    <div class="page-banner bg-matrix-dots" style="--mod-accent:var(--blue)">
      <div class="banner-meta"><span class="badge badge-blue">Panduan</span></div>
      <h2>Petunjuk Belajar</h2>
      <p>Ikuti alur tujuh langkah berikut agar pengalaman belajar mandirimu lebih terstruktur, interaktif, dan efektif.</p>
    </div>

    <div class="flow-list">
      ${STUDY_GUIDE_STEPS.map(
        (s) => `
        <article class="flow-card">
          <span class="flow-index">LANGKAH ${s.step}</span>
          <h3 style="font-size:1.05rem;">${s.title}</h3>
          <p style="font-size:0.88rem;color:var(--text-secondary);margin-bottom:16px;">${s.desc}</p>
          <a href="${s.action}" class="btn btn-soft btn-sm">${s.actionLabel} ${ICONS.arrowRight}</a>
        </article>`
      ).join("")}
    </div>

    <div class="callout-definition" style="margin-top:28px;">
      <div class="callout-label">${ICONS.info} Tips Belajar Efektif</div>
      <p>Gunakan tombol <strong>Mode Fokus</strong> pada bilah atas saat membaca materi panjang agar sidebar tersembunyi sementara. Kamu tidak harus menyelesaikan seluruh modul dalam satu sesi — progresmu tersimpan otomatis di browser ini.</p>
    </div>
  `;
}

/* ==========================================================================
   TUJUAN PEMBELAJARAN
   ========================================================================== */

export function renderObjectives(container) {
  container.innerHTML = `
    <div class="page-banner bg-matrix-grid" style="--mod-accent:var(--accent-2)">
      <div class="banner-meta"><span class="badge badge-blue">Kompetensi</span><span class="badge badge-warning">Dirumuskan untuk Website</span></div>
      <h2>Tujuan Pembelajaran</h2>
      <p>${LEARNING_OBJECTIVES_NOTE}</p>
    </div>

    <div class="module-grid">
      ${LEARNING_OBJECTIVES.map(
        (obj, idx) => `
        <article class="module-card" style="--mod-accent:${MODULES[idx].accent}">
          <div class="module-card-top">
            <span class="module-num-pill">MODUL 0${obj.moduleId}</span>
            <a href="#/materi/${obj.moduleId}" class="btn btn-soft btn-sm">Buka Modul</a>
          </div>
          <h3>${obj.moduleTitle}</h3>
          <ul style="padding-left:18px;margin:8px 0 0;font-size:0.88rem;color:var(--text-secondary);display:flex;flex-direction:column;gap:6px;">
            ${obj.items.map((item) => `<li>${item}</li>`).join("")}
          </ul>
        </article>`
      ).join("")}
    </div>
  `;
  renderMath(container);
}

/* ==========================================================================
   MODUL MATERI (1–6)
   ========================================================================== */

function getModuleBodyHtml(id) {
  switch (id) {
    case 1:
      return `
        <section class="content-section">
          <h3><span class="heading-tag">A</span> Pengertian Matriks</h3>
          <div class="split-layout">
            <div class="prose">
              <p>Materi prasyarat yang perlu dipahami sebelum mempelajari matriks adalah <strong>sistem persamaan linier (SPL)</strong>. Matriks membantu memudahkan kita mencari penyelesaian dari sistem persamaan tersebut.</p>
              <p>Dalam kehidupan sehari-hari, kita sering menjumpai penyajian data dalam bentuk tabel. Misalnya data jumlah mahasiswa berdasarkan jenis kelamin pada <strong>Tabel 7.1</strong>.</p>
              <p>Jika kita mengambil angka-angkanya saja dan menyusunnya di dalam tanda kurung biasa <code>( )</code> atau kurung siku <code>[ ]</code>, terbentuklah sebuah matriks:</p>
              <div class="formula-panel">
                <div class="formula-body">
                  $$\\begin{pmatrix} 12 & 16 \\\\ 16 & 14 \\\\ 15 & 15 \\end{pmatrix} \\quad \\text{atau} \\quad \\begin{bmatrix} 12 & 16 \\\\ 16 & 14 \\\\ 15 & 15 \\end{bmatrix}$$
                </div>
              </div>
            </div>
            <div>
              <div class="table-caption">Tabel 7.1. Jumlah Mahasiswa</div>
              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th rowspan="2">Kelas</th>
                      <th colspan="2" class="num">Jenis Kelamin</th>
                    </tr>
                    <tr>
                      <th class="num">Laki-laki</th>
                      <th class="num">Perempuan</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr><td>A</td><td class="num">12</td><td class="num">16</td></tr>
                    <tr><td>B</td><td class="num">16</td><td class="num">14</td></tr>
                    <tr><td>C</td><td class="num">15</td><td class="num">15</td></tr>
                  </tbody>
                </table>
              </div>
              <div class="visual-box" style="margin-top:14px;">
                <div class="visual-box-title">
                  <span>Apersepsi: Nomor Urut Tempat Duduk (40 Siswa)</span>
                  <span class="badge">5 × 8</span>
                </div>
                <p style="font-size:0.82rem;color:var(--text-secondary);margin-bottom:8px;">Perhatikan contoh susunan acak nomor presensi pada 5 baris dan 8 kolom. Klik sel mana pun untuk melihat posisinya!</p>
                <div style="overflow-x:auto;text-align:center;">
                  <div class="interactive-matrix" id="mod1-seat-matrix" style="grid-template-columns:repeat(8,auto);">
                    ${[
                      [11, 15, 27, 31, 4, 10, 13, 5],
                      [14, 22, 1, 21, 17, 26, 33, 9],
                      [7, 20, 32, 3, 6, 19, 34, 29],
                      [28, 16, 2, 25, 18, 8, 23, 36],
                      [30, 24, 35, 12, 37, 38, 29, 40],
                    ]
                      .map((row, i) =>
                        row
                          .map(
                            (v, j) =>
                              `<button type="button" class="im-cell" data-r="${i}" data-c="${j}" data-v="${v}" style="min-width:34px;height:32px;font-size:0.78rem;">${v}</button>`
                          )
                          .join("")
                      )
                      .join("")}
                  </div>
                </div>
                <div id="mod1-seat-info" style="margin-top:10px;font-size:0.8rem;font-family:var(--font-mono);text-align:center;color:var(--blue);min-height:1.4em;">
                  Klik salah satu angka di atas untuk melihat indeks $m_{b,k}$
                </div>
              </div>
            </div>
          </div>

          <div class="callout-definition">
            <div class="callout-label">${ICONS.bulb} Definisi 7.1 — Matriks</div>
            <p><strong>Matriks</strong> adalah kumpulan bilangan (real atau imajiner) yang tersusun berdasarkan baris dan kolom dan membentuk persegi panjang. Banyaknya baris dan kolom pada matriks disebut <strong>ordo</strong>, ditulis $(b \\times k)$ dengan $b$ adalah banyak baris dan $k$ adalah banyak kolom. Masing-masing elemen mempunyai kedudukan berbeda yang ditunjukkan oleh <strong>indeks</strong>.</p>
          </div>
        </section>

        <div class="section-divider" aria-hidden="true"><span class="section-divider-glyph">b × k</span></div>

        <section class="content-section">
          <h3><span class="heading-tag">B</span> Ordo Matriks</h3>
          <div class="split-layout">
            <div class="prose">
              <p>Setiap matriks memiliki ukuran yang berbeda-beda; perbedaan ukuran inilah yang disebut <strong>ordo</strong>. Ordo juga digunakan untuk melihat apakah matriks tersebut berbentuk <em>persegi</em> atau <em>persegi panjang</em>.</p>
              <div class="callout-definition">
                <div class="callout-label">${ICONS.bulb} Definisi 7.2 — Bentuk Umum Matriks</div>
                <p>$M$ merupakan matriks yang terdiri dari $b$ baris dan $k$ kolom, atau matriks berordo $(b \\times k)$. Elemen $m_{b,k}$ menyatakan elemen pada baris ke-$b$ dan kolom ke-$k$.</p>
                <ul style="margin:8px 0 0;padding-left:18px;font-size:0.9rem;">
                  <li>Jika $b = k$, matriks berbentuk <strong>matriks persegi</strong>.</li>
                  <li>Jika $b > k$ atau $b < k$, matriks berbentuk <strong>matriks persegi panjang</strong>.</li>
                </ul>
              </div>
            </div>
            <div class="visual-box">
              <div class="visual-box-title"><span>Diagram Baris, Kolom, dan Indeks</span></div>
              ${getOrderDiagramSvg()}
            </div>
          </div>

          <div class="formula-panel">
            <div class="formula-title">Notasi Umum Matriks M Berordo (b × k)</div>
            <div class="formula-body">
              $$M = \\begin{bmatrix} m_{1,1} & m_{1,2} & m_{1,3} & \\cdots & m_{1,k} \\\\ m_{2,1} & m_{2,2} & m_{2,3} & \\cdots & m_{2,k} \\\\ \\vdots & \\vdots & \\vdots & \\ddots & \\vdots \\\\ m_{b,1} & m_{b,2} & m_{b,3} & \\cdots & m_{b,k} \\end{bmatrix}$$
            </div>
          </div>
        </section>
      `;

    case 2:
      return `
        <section class="content-section">
          <h3><span class="heading-tag">C.1</span> Matriks Identitas</h3>
          <p class="prose">Seperti pada bilangan biasa, operasi matriks juga memiliki elemen identitas yang disebut <strong>matriks identitas</strong>. Berikut dua jenis matriks identitas yang dibahas:</p>
          <div class="split-layout equal">
            <div class="formula-panel">
              <div class="formula-title">Identitas Penjumlahan &amp; Pengurangan (Contoh 5 × 5)</div>
              <div class="formula-body" style="font-size:0.92rem;">
                $$A = \\begin{bmatrix} 0&0&0&0&0 \\\\ 0&0&0&0&0 \\\\ 0&0&0&0&0 \\\\ 0&0&0&0&0 \\\\ 0&0&0&0&0 \\end{bmatrix}$$
              </div>
              <div class="formula-caption">Seluruh elemen bernilai $0$. Menambahkan matriks nol tidak mengubah matriks asal.</div>
            </div>
            <div class="formula-panel">
              <div class="formula-title">Identitas Perkalian Matriks (Contoh 5 × 5)</div>
              <div class="formula-body" style="font-size:0.92rem;">
                $$B = \\begin{bmatrix} 1&0&0&0&0 \\\\ 0&1&0&0&0 \\\\ 0&0&1&0&0 \\\\ 0&0&0&1&0 \\\\ 0&0&0&0&1 \\end{bmatrix}$$
              </div>
              <div class="formula-caption">Diagonal utama bernilai $1$, elemen lainnya $0$.</div>
            </div>
          </div>
        </section>

        <div class="section-divider" aria-hidden="true"><span class="section-divider-glyph">KLASIFIKASI</span></div>

        <section class="content-section">
          <h3><span class="heading-tag">C.2</span> Jenis-jenis Matriks</h3>
          <p class="prose">Matriks dikelompokkan berdasarkan dua sudut pandang: <strong>5 jenis berdasarkan ordonya</strong> dan <strong>9 jenis berdasarkan elemen penyusunnya</strong>. Gunakan tombol filter di bawah untuk menjelajahi setiap jenis.</p>

          <div class="type-tabs" id="mod2-type-tabs" role="tablist" aria-label="Filter jenis matriks">
            <button type="button" class="type-tab-btn active" data-filter="all" role="tab" aria-selected="true">Semua (14)</button>
            <button type="button" class="type-tab-btn" data-filter="order" role="tab" aria-selected="false">Berdasarkan Ordo (5)</button>
            <button type="button" class="type-tab-btn" data-filter="elements" role="tab" aria-selected="false">Berdasarkan Elemen (9)</button>
          </div>

          <div class="type-grid" id="mod2-type-grid">
            ${MATRIX_TYPES_ORDER.map(
              (t, i) => `
              <article class="type-card" data-group="order">
                <div class="type-card-head">
                  <h4>${String.fromCharCode(97 + i)}. ${t.name}</h4>
                  <span class="badge badge-blue">Ordo</span>
                </div>
                <div style="font-family:var(--font-mono);font-size:0.74rem;color:var(--blue);">${t.rule}</div>
                <p>${t.desc}</p>
                <div class="type-math">$$${t.latex}$$</div>
              </article>`
            ).join("")}
            ${MATRIX_TYPES_ELEMENTS.map(
              (t, i) => `
              <article class="type-card" data-group="elements">
                <div class="type-card-head">
                  <h4>${String.fromCharCode(97 + i)}. ${t.name}</h4>
                  <span class="badge badge-success">Elemen</span>
                </div>
                <div style="font-family:var(--font-mono);font-size:0.74rem;color:var(--success);">${t.rule}</div>
                <p>${t.desc}</p>
                <div class="type-math">$$${t.latex}$$</div>
              </article>`
            ).join("")}
          </div>
        </section>
      `;

    case 3:
      return `
        <section class="content-section">
          <h3><span class="heading-tag">D.1</span> Operasi Penjumlahan Matriks</h3>
          <p class="prose">Perhatikan ilustrasi survei jenis tabungan siswa di dua sekolah (SMA dan SMK) untuk kelas X, XI, dan XII berikut:</p>

          <div class="split-layout equal">
            <div>
              <div class="table-caption">Tabel 7.2. Jenis Tabungan Siswa SMA</div>
              <div class="table-wrap">
                <table class="data-table">
                  <thead><tr><th>Tabungan</th><th class="num">X</th><th class="num">XI</th><th class="num">XII</th></tr></thead>
                  <tbody>
                    <tr><td>Bank</td><td class="num">20</td><td class="num">25</td><td class="num">16</td></tr>
                    <tr><td>Tabungan Sekolah</td><td class="num">22</td><td class="num">27</td><td class="num">32</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div>
              <div class="table-caption">Tabel 7.3. Jenis Tabungan Siswa SMK</div>
              <div class="table-wrap">
                <table class="data-table">
                  <thead><tr><th>Tabungan</th><th class="num">X</th><th class="num">XI</th><th class="num">XII</th></tr></thead>
                  <tbody>
                    <tr><td>Bank</td><td class="num">20*</td><td class="num">25</td><td class="num">12</td></tr>
                    <tr><td>Tabungan Sekolah</td><td class="num">15</td><td class="num">30</td><td class="num">24</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div class="table-caption">Tabel 7.4 &amp; 7.5. Proses dan Hasil Penjumlahan Pengguna Tabungan</div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Tabungan</th><th class="num">X</th><th class="num">XI</th><th class="num">XII</th></tr></thead>
              <tbody>
                <tr><td>Bank</td><td class="num">20 + 20 = <strong>40</strong>*</td><td class="num">25 + 25 = <strong>50</strong></td><td class="num">16 + 12 = <strong>28</strong></td></tr>
                <tr><td>Tabungan Sekolah</td><td class="num">22 + 15 = <strong>37</strong></td><td class="num">27 + 30 = <strong>57</strong></td><td class="num">32 + 24 = <strong>56</strong></td></tr>
              </tbody>
            </table>
          </div>
          <div class="callout-definition warning" style="font-size:0.86rem;">
            <div class="callout-label">${ICONS.alert} Catatan Ketelitian Data (*)</div>
            <p>Berdasarkan Tabel 7.2 (20) dan Tabel 7.3 (20), jumlah siswa Bank kelas X adalah $20 + 20 = 40$. Pada cetakan asli tabel hasil, sempat tertulis $20 + 30 = 50$ (diduga perbedaan angka 20/30 pada data SMK). Prinsip matematisnya tetap sama: jumlahkan elemen yang seletak.</p>
          </div>

          <div class="callout-definition">
            <div class="callout-label">${ICONS.bulb} Definisi 7.3 — Penjumlahan Matriks</div>
            <p>Jika $P, Q,$ dan $R$ adalah matriks dengan $P + Q = R$, maka elemen $R$ diperoleh dari penjumlahan elemen $P$ dan $Q$ yang bersesuaian: $$p_{bk} + q_{bk} = r_{bk}$$ <strong>Syarat:</strong> matriks yang dioperasikan harus memiliki <strong>ordo yang sama</strong>.</p>
          </div>

          <div class="example-card">
            <div class="example-head">
              <h4 style="margin:0;">Contoh 7.1 — Penjumlahan Matriks 2 × 2</h4>
              <span class="badge badge-blue">Contoh Inti</span>
            </div>
            <p>Diketahui $P = \\begin{bmatrix} 2 & 4 \\\\ 1 & 5 \\end{bmatrix}$ dan $Q = \\begin{bmatrix} 3 & 4 \\\\ 5 & 1 \\end{bmatrix}$. Tentukan $P + Q$.</p>
            <ol class="step-list">
              <li class="step-item"><span class="step-num">1</span><div class="step-body">Periksa ordo: $P$ berordo $2 \\times 2$ dan $Q$ berordo $2 \\times 2$ (sama, dapat dijumlahkan).</div></li>
              <li class="step-item"><span class="step-num">2</span><div class="step-body">Jumlahkan elemen seletak: $P + Q = \\begin{bmatrix} 2+3 & 4+4 \\\\ 1+5 & 5+1 \\end{bmatrix}$</div></li>
              <li class="step-item"><span class="step-num">3</span><div class="step-body">Hasil akhir: $P + Q = \\begin{bmatrix} 5 & 8 \\\\ 6 & 6 \\end{bmatrix}$.</div></li>
            </ol>
          </div>

          <h4 style="margin-top:20px;">Sifat 7.1 — Sifat-sifat Operasi Penjumlahan</h4>
          <div class="props-grid">
            <div class="prop-item"><strong>1. Komutatif</strong>$P + Q = Q + P$</div>
            <div class="prop-item"><strong>2. Asosiatif</strong>$P + (Q + R) = (P + Q) + R$</div>
            <div class="prop-item"><strong>3. Identitas Penjumlahan</strong>$P + O = O + P = P$</div>
            <div class="prop-item"><strong>4. Transpose</strong>$(P + Q)^T = P^T + Q^T$</div>
            <div class="prop-item"><strong>5. Invers Penjumlahan</strong>Jika $P + Q = Q + P = O$, maka $Q = -P$</div>
          </div>
        </section>

        <div class="section-divider" aria-hidden="true"><span class="section-divider-glyph">P − Q</span></div>

        <section class="content-section">
          <h3><span class="heading-tag">D.2</span> Operasi Pengurangan Matriks</h3>
          <p class="prose">Pada pembuatan roti bolu kukus dan panggang, kita dapat mencari sisa bahan dengan mengurangkan matriks bahan yang terpakai dari matriks bahan yang disediakan (dalam gram):</p>
          <div class="split-layout equal">
            <div>
              <div class="table-caption">Tabel 7.6. Bahan Disediakan &amp; Tabel 7.7. Terpakai</div>
              <div class="table-wrap">
                <table class="data-table">
                  <thead><tr><th>Bahan (gr)</th><th class="num">Kukus (Sedia / Pakai)</th><th class="num">Panggang (Sedia / Pakai)</th></tr></thead>
                  <tbody>
                    <tr><td>Tepung</td><td class="num">340 / 300</td><td class="num">310 / 300</td></tr>
                    <tr><td>Telur</td><td class="num">350 / 250</td><td class="num">315 / 300</td></tr>
                    <tr><td>Gula</td><td class="num">375 / 300</td><td class="num">320 / 300</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div>
              <div class="table-caption">Tabel 7.8. Bahan Sisa (gr)</div>
              <div class="table-wrap">
                <table class="data-table">
                  <thead><tr><th>Bahan (gr)</th><th class="num">Kukus</th><th class="num">Panggang</th></tr></thead>
                  <tbody>
                    <tr><td>Tepung</td><td class="num">340 − 300 = <strong>40</strong></td><td class="num">310 − 300 = <strong>10</strong></td></tr>
                    <tr><td>Telur</td><td class="num">350 − 250 = <strong>100</strong></td><td class="num">315 − 300 = <strong>15</strong></td></tr>
                    <tr><td>Gula</td><td class="num">375 − 300 = <strong>75</strong></td><td class="num">320 − 300 = <strong>20</strong></td></tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div class="callout-definition">
            <div class="callout-label">${ICONS.bulb} Definisi 7.4 — Pengurangan Matriks</div>
            <p>Jika $P - Q = R$, maka $p_{bk} - q_{bk} = r_{bk}$. Matriks yang dioperasikan harus memiliki <strong>ordo yang sama</strong>.</p>
          </div>

          <div class="example-card">
            <div class="example-head">
              <h4 style="margin:0;">Contoh 7.2 — Pengurangan Matriks 2 × 2</h4>
              <span class="badge badge-blue">Contoh Inti</span>
            </div>
            <p>Diketahui $P = \\begin{bmatrix} 2 & 4 \\\\ 1 & 5 \\end{bmatrix}$ dan $Q = \\begin{bmatrix} 3 & 4 \\\\ 5 & 1 \\end{bmatrix}$. Maka:</p>
            <div class="formula-panel">
              <div class="formula-body">$$R = P - Q = \\begin{bmatrix} 2 & 4 \\\\ 1 & 5 \\end{bmatrix} - \\begin{bmatrix} 3 & 4 \\\\ 5 & 1 \\end{bmatrix} = \\begin{bmatrix} -1 & 0 \\\\ -4 & 4 \\end{bmatrix}$$</div>
            </div>
          </div>
        </section>
      `;

    case 4:
      return `
        <section class="content-section">
          <h3><span class="heading-tag">D.3a</span> Perkalian Matriks dengan Skalar</h3>
          <p class="prose"><strong>Skalar</strong> adalah bilangan real yang dikalikan dengan matriks. Jika matriks $P$ dikalikan skalar $s$, setiap elemen $P$ dikalikan dengan $s$ sehingga terbentuk matriks baru $sP$.</p>

          <div class="example-card">
            <div class="example-head">
              <h4 style="margin:0;">Contoh Perkalian Skalar</h4>
              <span class="badge badge-blue">Contoh Inti</span>
            </div>
            <p>Jika $s = 3$ dan $P = \\begin{bmatrix} 2 & 4 \\\\ 1 & 5 \\end{bmatrix}$, maka:</p>
            <div class="formula-panel">
              <div class="formula-body">$$sP = 3\\begin{bmatrix} 2 & 4 \\\\ 1 & 5 \\end{bmatrix} = \\begin{bmatrix} 3\\cdot 2 & 3\\cdot 4 \\\\ 3\\cdot 1 & 3\\cdot 5 \\end{bmatrix} = \\begin{bmatrix} 6 & 12 \\\\ 3 & 15 \\end{bmatrix}$$</div>
            </div>
          </div>

          <h4>Sifat-sifat Perkalian Skalar</h4>
          <div class="props-grid">
            <div class="prop-item"><strong>1.</strong>$p(P + Q) = pP + pQ$</div>
            <div class="prop-item"><strong>2.</strong>$q(P - Q) = qP - qQ$</div>
            <div class="prop-item"><strong>3.</strong>$(p + q)P = pP + qP$</div>
            <div class="prop-item"><strong>4.</strong>$(p - q)Q = pQ - qQ$</div>
            <div class="prop-item"><strong>5.</strong>$(pq)P = p(qP)$</div>
            <div class="prop-item"><strong>6.</strong>$(pQ)^T = pQ^T$</div>
          </div>
        </section>

        <div class="section-divider" aria-hidden="true"><span class="section-divider-glyph">P · Q</span></div>

        <section class="content-section">
          <h3><span class="heading-tag">D.3b</span> Perkalian Dua Matriks</h3>
          <div class="callout-definition">
            <div class="callout-label">${ICONS.bulb} Syarat Perkalian Dua Matriks</div>
            <p>Banyaknya <strong>kolom</strong> pada matriks pertama ($P$) harus sama dengan banyaknya <strong>baris</strong> pada matriks kedua ($Q$). Jika $P_{a \\times b}$ dan $Q_{b \\times c}$, maka hasilnya adalah $PQ_{a \\times c}$.</p>
          </div>

          <div class="example-card">
            <div class="example-head">
              <h4 style="margin:0;">Contoh Perkalian Dua Matriks (Interaktif)</h4>
              <span class="badge badge-blue">Contoh Inti</span>
            </div>
            <p>Diketahui $P = \\begin{bmatrix} 2 & 1 \\\\ 1 & 2 \\end{bmatrix}$ (ordo $2\\times 2$) dan $Q = \\begin{bmatrix} 1 & 2 & 3 \\\\ 4 & 3 & 2 \\end{bmatrix}$ (ordo $2\\times 3$). Klik salah satu elemen hasil untuk melihat baris dan kolom yang dikalikan!</p>

            <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:16px;margin:18px 0;" id="mod4-demo">
              <div>
                <div style="text-align:center;font-size:0.74rem;font-weight:700;margin-bottom:4px;">P (2×2)</div>
                <div class="interactive-matrix" style="grid-template-columns:repeat(2,auto);" id="mod4-p">
                  <span class="im-cell" data-r="0">2</span><span class="im-cell" data-r="0">1</span>
                  <span class="im-cell" data-r="1">1</span><span class="im-cell" data-r="1">2</span>
                </div>
              </div>
              <span class="lab-operator-badge">×</span>
              <div>
                <div style="text-align:center;font-size:0.74rem;font-weight:700;margin-bottom:4px;">Q (2×3)</div>
                <div class="interactive-matrix" style="grid-template-columns:repeat(3,auto);" id="mod4-q">
                  <span class="im-cell" data-c="0">1</span><span class="im-cell" data-c="1">2</span><span class="im-cell" data-c="2">3</span>
                  <span class="im-cell" data-c="0">4</span><span class="im-cell" data-c="1">3</span><span class="im-cell" data-c="2">2</span>
                </div>
              </div>
              <span class="lab-operator-badge">=</span>
              <div>
                <div style="text-align:center;font-size:0.74rem;font-weight:700;margin-bottom:4px;">PQ (2×3)</div>
                <div class="interactive-matrix" style="grid-template-columns:repeat(3,auto);" id="mod4-res">
                  <button type="button" class="im-cell selected" data-r="0" data-c="0">6</button>
                  <button type="button" class="im-cell" data-r="0" data-c="1">7</button>
                  <button type="button" class="im-cell" data-r="0" data-c="2">8</button>
                  <button type="button" class="im-cell" data-r="1" data-c="0">9</button>
                  <button type="button" class="im-cell" data-r="1" data-c="1">8</button>
                  <button type="button" class="im-cell" data-r="1" data-c="2">7</button>
                </div>
              </div>
            </div>
            <div id="mod4-calc" class="step-body" style="text-align:center;font-family:var(--font-mono);font-size:0.86rem;"></div>
          </div>

          <h4>Hal Penting &amp; Sifat Perkalian Dua Matriks</h4>
          <div class="callout-definition warning">
            <div class="callout-label">${ICONS.alert} Perhatikan!</div>
            <ul style="margin:6px 0 0;padding-left:18px;font-size:0.9rem;">
              <li>$PQ \\neq QP$ — perkalian matriks pada umumnya <strong>tidak berlaku komutatif</strong>.</li>
              <li>Jika $P$ matriks persegi, maka $P^2 = PP$, $P^3 = P^2 P$, dan seterusnya.</li>
              <li>Jika $PQ = O$, <strong>tidak dapat disimpulkan</strong> bahwa $P = O$ atau $Q = O$.</li>
            </ul>
          </div>
          <div class="props-grid">
            <div class="prop-item"><strong>1. Asosiatif</strong>$P(QR) = (PQ)R$</div>
            <div class="prop-item"><strong>2. Distributif Kiri (+)</strong>$P(Q + R) = PQ + PR$</div>
            <div class="prop-item"><strong>3. Distributif Kanan (+)</strong>$(P + Q)R = PR + QR$</div>
            <div class="prop-item"><strong>4. Distributif Kiri (−)</strong>$P(Q - R) = PQ - PR$</div>
            <div class="prop-item"><strong>5. Distributif Kanan (−)</strong>$(P - Q)R = PR - QR$</div>
            <div class="prop-item"><strong>6. Dengan Skalar</strong>$p(PQ) = (pP)Q = P(pQ)$</div>
            <div class="prop-item"><strong>7. Identitas</strong>$AI = IA = A$</div>
          </div>
        </section>
      `;

    case 5:
      return `
        <section class="content-section">
          <h3><span class="heading-tag">E</span> Pengertian Determinan</h3>
          <div class="callout-definition">
            <div class="callout-label">${ICONS.bulb} Definisi 7.5 — Determinan Matriks</div>
            <p><strong>Determinan matriks</strong>, sering dinotasikan dengan $\\det(P)$, merupakan selisih antara perkalian elemen-elemen diagonal primer dan sekunder. Determinan <strong>hanya berlaku untuk matriks persegi</strong> ($b \\times b$).</p>
          </div>
        </section>

        <section class="content-section">
          <h3><span class="heading-tag">E.1</span> Determinan Matriks Ordo 2 × 2</h3>
          <div class="split-layout equal">
            <div class="formula-panel">
              <div class="formula-title">Rumus Determinan 2 × 2</div>
              <div class="formula-body">$$P = \\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix} \\implies \\det(P) = ad - bc$$</div>
            </div>
            <div class="example-card" style="margin:18px 0;">
              <div class="example-head">
                <h4 style="margin:0;">Contoh Ordo 2 × 2</h4>
                <span class="badge badge-blue">Contoh Inti</span>
              </div>
              <p style="margin:0;">Jika $H = \\begin{bmatrix} 2 & 1 \\\\ 1 & 3 \\end{bmatrix}$, maka:</p>
              <p style="margin:8px 0 0;">$$\\det(H) = (2 \\times 3) - (1 \\times 1) = 6 - 1 = 5$$</p>
            </div>
          </div>
        </section>

        <div class="section-divider" aria-hidden="true"><span class="section-divider-glyph">det(R)</span></div>

        <section class="content-section">
          <h3><span class="heading-tag">E.2</span> Determinan Matriks Ordo 3 × 3</h3>
          <p class="prose">Untuk matriks persegi berordo $3 \\times 3$, terdapat dua metode yang dipelajari: <strong>Metode Sarrus</strong> dan <strong>Metode Kuantor (Kofaktor)</strong>.</p>

          <div class="example-card">
            <div class="example-head">
              <h4 style="margin:0;">a. Metode Sarrus</h4>
              <span class="badge badge-blue">Contoh Inti</span>
            </div>
            <p>Salin dua kolom pertama di sebelah kanan matriks, lalu jumlahkan hasil kali 3 diagonal utama (hijau) dan kurangkan hasil kali 3 diagonal sekunder (merah):</p>
            <div style="margin:14px 0;text-align:center;">
              ${getSarrusDiagramSvg()}
            </div>
            <div class="formula-panel">
              <div class="formula-title">Rumus Sarrus (untuk Q berordo 3 × 3)</div>
              <div class="formula-body">$$\\det(Q) = (aei + bfg + cdh) - (ceg + bdi + afh)$$</div>
            </div>
            <p><strong>Contoh:</strong> Diketahui $R = \\begin{bmatrix} 1 & 2 & 1 \\\\ 2 & 1 & 1 \\\\ 3 & 1 & 2 \\end{bmatrix}$.</p>
            <ol class="step-list">
              <li class="step-item"><span class="step-num">1</span><div class="step-body">Diagonal positif: $(1\\times 1\\times 2) + (2\\times 1\\times 3) + (1\\times 2\\times 1) = 2 + 6 + 2 = 10$.</div></li>
              <li class="step-item"><span class="step-num">2</span><div class="step-body">Diagonal negatif: $(1\\times 1\\times 3) + (2\\times 2\\times 2) + (1\\times 1\\times 1) = 3 + 8 + 1 = 12$.</div></li>
              <li class="step-item"><span class="step-num">3</span><div class="step-body">Hasil akhir: $\\det(R) = 10 - 12 = -2$.</div></li>
            </ol>
          </div>

          <div class="example-card">
            <div class="example-head">
              <h4 style="margin:0;">b. Metode Kuantor (Ekspansi Kofaktor)</h4>
              <span class="badge badge-blue">Contoh Inti</span>
            </div>
            <p>Metode ini memanfaatkan sub matriks (<strong>minor</strong>) $R_{ij}$ yang diperoleh dengan menghilangkan baris ke-$i$ dan kolom ke-$j$. Untuk $R = \\begin{bmatrix} 1 & 2 & 1 \\\\ 2 & 1 & 1 \\\\ 3 & 1 & 2 \\end{bmatrix}$, kita lakukan ekspansi sepanjang <strong>baris pertama</strong>:</p>
            <ol class="step-list">
              <li class="step-item"><span class="step-num">1</span><div class="step-body">Bentuk 3 sub matriks (minor) baris pertama:
                $$R_{11} = \\begin{bmatrix} 1 & 1 \\\\ 1 & 2 \\end{bmatrix}, \\quad R_{12} = \\begin{bmatrix} 2 & 1 \\\\ 3 & 2 \\end{bmatrix}, \\quad R_{13} = \\begin{bmatrix} 2 & 1 \\\\ 3 & 1 \\end{bmatrix}$$
              </div></li>
              <li class="step-item"><span class="step-num">2</span><div class="step-body">Hitung determinan masing-masing minor: $\\det(R_{11}) = 1$, $\\det(R_{12}) = 1$, dan $\\det(R_{13}) = -1$.</div></li>
              <li class="step-item"><span class="step-num">3</span><div class="step-body">Gunakan rumus kofaktor $K_{ij} = (-1)^{i+j}\\det(R_{ij})$:
                <br/>$K_{11} = (+1)(1) = 1$, $\\quad K_{12} = (-1)(1) = -1$, $\\quad K_{13} = (+1)(-1) = -1$.
              </div></li>
              <li class="step-item"><span class="step-num">4</span><div class="step-body">Ekspansi baris pertama:
                $$\\det(R) = r_{11}K_{11} + r_{12}K_{12} + r_{13}K_{13} = 1(1) + 2(-1) + 1(-1) = -2$$
              </div></li>
            </ol>
          </div>
        </section>
      `;

    case 6:
      return `
        <section class="content-section">
          <h3><span class="heading-tag">F</span> Pengertian dan Rumus Invers Matriks</h3>
          <div class="callout-definition">
            <div class="callout-label">${ICONS.bulb} Definisi Invers Matriks</div>
            <p>Jika $P$ dan $Q$ adalah matriks persegi dan memenuhi $PQ = QP = I$, maka matriks $P$ adalah <strong>invers</strong> dari matriks $Q$ (dinotasikan $Q^{-1}$), begitu juga sebaliknya. Sehingga berlaku: $$PP^{-1} = P^{-1}P = I$$ dengan $I$ adalah matriks identitas.</p>
          </div>

          <div class="formula-panel">
            <div class="formula-title">Rumus Invers Matriks (syarat det(P) ≠ 0)</div>
            <div class="formula-body">$$P^{-1} = \\frac{1}{\\det(P)}\\,\\text{Adj}(P), \\qquad \\text{Adj}(P) = (K_{ij})^T$$</div>
            <div class="formula-caption">Adjoin $\\text{Adj}(P)$ adalah transpose dari matriks kuantor (kofaktor) $P$. Jika $\\det(P) = 0$, matriks disebut <em>singular</em> dan tidak memiliki invers.</div>
          </div>

          <div class="example-card">
            <div class="example-head">
              <h4 style="margin:0;">Contoh Invers Matriks 2 × 2</h4>
              <span class="badge badge-blue">Contoh Inti</span>
            </div>
            <p>Diketahui $H = \\begin{bmatrix} 2 & 1 \\\\ 1 & 3 \\end{bmatrix}$. Tentukan $H^{-1}$.</p>
            <ol class="step-list">
              <li class="step-item"><span class="step-num">1</span><div class="step-body">Tentukan adjoin $H$ (tukar diagonal utama, balik tanda diagonal lain): $\\text{Adj}(H) = \\begin{bmatrix} 3 & -1 \\\\ -1 & 2 \\end{bmatrix}$.</div></li>
              <li class="step-item"><span class="step-num">2</span><div class="step-body">Hitung determinan: $\\det(H) = (2\\times 3) - (1\\times 1) = 5 \\neq 0$.</div></li>
              <li class="step-item"><span class="step-num">3</span><div class="step-body">Substitusikan ke rumus invers:
                $$H^{-1} = \\frac{1}{5}\\begin{bmatrix} 3 & -1 \\\\ -1 & 2 \\end{bmatrix} = \\begin{bmatrix} \\frac{3}{5} & -\\frac{1}{5} \\\\[4pt] -\\frac{1}{5} & \\frac{2}{5} \\end{bmatrix}$$
              </div></li>
              <li class="step-item"><span class="step-num">4</span><div class="step-body">Verifikasi: $H \\cdot H^{-1} = \\frac{1}{5}\\begin{bmatrix} 6-1 & -2+2 \\\\ 3-3 & -1+6 \\end{bmatrix} = \\begin{bmatrix} 1 & 0 \\\\ 0 & 1 \\end{bmatrix} = I$.</div></li>
            </ol>
          </div>

          <div class="callout-definition success">
            <div class="callout-label">${ICONS.info} Penerapan pada Matriks 3 × 3</div>
            <p>Rumus $P^{-1} = \\frac{1}{\\det(P)}\\text{Adj}(P)$ berlaku pula untuk matriks persegi $3 \\times 3$ (seperti pada soal latihan evaluasi akhir). Caranya: (1) hitung $\\det(P)$, (2) hitung ke-9 kofaktor $K_{ij} = (-1)^{i+j}\\det(M_{ij})$, (3) transpose menjadi $\\text{Adj}(P)$, lalu (4) bagi setiap elemen dengan $\\det(P)$. Kamu dapat melihat langkah lengkapnya di <strong>Matrix Lab → Invers</strong>.</p>
          </div>
        </section>

        <div class="section-divider" aria-hidden="true"><span class="section-divider-glyph">RANGKUMAN BAB</span></div>

        <section class="content-section">
          <h3><span class="heading-tag">7 POIN</span> Rangkuman Lengkap Bab Matriks</h3>
          <ol class="step-list">
            ${CHAPTER_SUMMARY.map(
              (pt, idx) => `
              <li class="step-item">
                <span class="step-num">${idx + 1}</span>
                <div class="step-body">${pt}</div>
              </li>`
            ).join("")}
          </ol>
        </section>
      `;

    default:
      return "";
  }
}

export function renderModule(container, moduleId, progress, callbacks) {
  const mod = MODULES.find((m) => m.id === Number(moduleId));
  if (!mod) {
    container.innerHTML = `<div class="empty-state"><h3>Modul tidak ditemukan</h3><a href="#/materi/1" class="btn btn-primary" style="margin-top:12px;">Ke Modul 01</a></div>`;
    return;
  }

  const isDone = progress.completedModules.includes(mod.id);
  const isBookmarked = progress.bookmarks.includes(mod.id);
  const prevMod = MODULES.find((m) => m.id === mod.id - 1);
  const nextMod = MODULES.find((m) => m.id === mod.id + 1);

  container.innerHTML = `
    <article class="module-view">
      <div class="page-banner bg-matrix-grid" style="--mod-accent:${mod.accent};--mod-tint:var(--tint-${mod.id});">
        <div class="banner-grid">
          <div>
            <div class="banner-meta">
              <span class="module-num-pill">MODUL ${mod.code} / 06</span>
              <span class="badge">${mod.duration}</span>
              ${isDone ? `<span class="badge badge-success">${ICONS.check} Selesai</span>` : ""}
            </div>
            <h2>${mod.title}</h2>
            <p>${mod.subtitle}</p>
            <div class="banner-actions">
              <button type="button" class="btn ${isDone ? "btn-success-soft" : "btn-primary"} btn-sm" id="toggle-complete-btn">
                ${ICONS.check}<span>${isDone ? "Sudah Selesai" : "Tandai Selesai"}</span>
              </button>
              <button type="button" class="btn btn-secondary btn-sm" id="toggle-bookmark-btn" aria-pressed="${isBookmarked}">
                ${isBookmarked ? ICONS.bookmarkFill : ICONS.bookmark}<span>${isBookmarked ? "Tersimpan" : "Bookmark"}</span>
              </button>
              <a href="#/matrix-lab?tab=${mod.labTab}&from=${mod.id}" class="btn btn-soft btn-sm">
                ${ICONS.grid}<span>Coba di Matrix Lab</span>
              </a>
            </div>
          </div>
          <div class="banner-illustration">${getModuleIllustration(mod.id)}</div>
        </div>
      </div>

      <nav class="module-toc" id="module-toc" aria-label="Lompat ke bagian modul">
        <button type="button" class="toc-chip" data-scroll="sec-tujuan">1. Tujuan</button>
        <button type="button" class="toc-chip" data-scroll="sec-materi">2. Materi &amp; Contoh</button>
        <button type="button" class="toc-chip" data-scroll="sec-checkpoint">3. Cek Pemahaman</button>
        <button type="button" class="toc-chip" data-scroll="sec-ringkasan">4. Ringkasan</button>
      </nav>

      <section class="content-section" id="sec-tujuan">
        <div class="callout-definition" style="background:var(--surface);border-color:var(--border);border-left-color:${mod.accent};">
          <div class="callout-label" style="color:${mod.accent};">${ICONS.target} Tujuan Belajar Modul Ini (Dirumuskan untuk Website)</div>
          <ul style="margin:6px 0 0;padding-left:18px;font-size:0.88rem;display:flex;flex-direction:column;gap:4px;">
            ${mod.objectives.map((o) => `<li>${o}</li>`).join("")}
          </ul>
        </div>
        ${
          MAXI_MODULE_TIPS[mod.id]
            ? `<div class="maxi-tip-bar">
                ${getMaxiSvg(MAXI_MODULE_TIPS[mod.id].mood, 64)}
                <div>
                  <strong>Catatan Maxi</strong>
                  <p>${MAXI_MODULE_TIPS[mod.id].text.replace(/^Tips Maxi:\s*/, "")}</p>
                </div>
              </div>`
            : ""
        }
      </section>

      <div id="sec-materi">${getModuleBodyHtml(mod.id)}</div>

      <!-- Inline Mini-Checkpoint -->
      <section class="checkpoint-card" id="sec-checkpoint" aria-labelledby="cp-heading">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
          <span class="badge badge-blue">Cek Pemahaman Singkat</span>
          <a href="#/kuis?modul=${mod.id}" style="font-size:0.8rem;font-weight:600;">Ke Kuis Lengkap Modul ${mod.code} →</a>
        </div>
        <h3 id="cp-heading" style="font-size:1.02rem;margin-bottom:6px;">${mod.checkpoint.question}</h3>
        <div class="checkpoint-options" id="cp-options">
          ${mod.checkpoint.options
            .map(
              (opt, idx) => `
            <button type="button" class="choice-btn" data-idx="${idx}">
              <span class="choice-letter">${String.fromCharCode(65 + idx)}</span>
              <span>${opt}</span>
            </button>`
            )
            .join("")}
        </div>
        <div id="cp-feedback" aria-live="polite"></div>
      </section>

      <!-- Module Summary -->
      <section class="content-section" id="sec-ringkasan">
        <div class="visual-box bg-matrix-dots">
          <h3 style="font-size:1.02rem;margin-bottom:8px;">Ringkasan Modul ${mod.code}</h3>
          <ul style="margin:0;padding-left:18px;font-size:0.9rem;display:flex;flex-direction:column;gap:6px;">
            ${mod.summary.map((s) => `<li>${s}</li>`).join("")}
          </ul>
        </div>
      </section>

      <!-- Prev / Complete / Next -->
      <nav class="module-footer-nav" aria-label="Navigasi antar modul">
        ${
          prevMod
            ? `<a href="#/materi/${prevMod.id}" class="btn btn-secondary">${ICONS.arrowLeft}<span>Modul ${prevMod.code}: ${prevMod.shortTitle}</span></a>`
            : `<a href="#/tujuan" class="btn btn-secondary">${ICONS.arrowLeft}<span>Tujuan Pembelajaran</span></a>`
        }
        <button type="button" class="btn ${isDone ? "btn-success-soft" : "btn-success"}" id="toggle-complete-bottom">
          ${ICONS.check}<span>${isDone ? "Modul Selesai" : "Tandai Selesai"}</span>
        </button>
        ${
          nextMod
            ? `<a href="#/materi/${nextMod.id}" class="btn btn-primary"><span>Modul ${nextMod.code}: ${nextMod.shortTitle}</span>${ICONS.arrowRight}</a>`
            : `<a href="#/evaluasi" class="btn btn-primary"><span>Lanjut Evaluasi Akhir</span>${ICONS.arrowRight}</a>`
        }
      </nav>
    </article>
  `;

  // Wire TOC smooth scroll buttons
  container.querySelector("#module-toc")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-scroll]");
    if (!btn) return;
    const target = container.querySelector(`#${btn.dataset.scroll}`);
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  // Wire completion & bookmark buttons (in-place update, preserves local widget state & scroll)
  const topCompleteBtn = container.querySelector("#toggle-complete-btn");
  const bottomCompleteBtn = container.querySelector("#toggle-complete-bottom");
  const bookmarkBtn = container.querySelector("#toggle-bookmark-btn");
  const bannerMeta = container.querySelector(".banner-meta");

  const handleComplete = () => {
    const nowDone = callbacks.onToggleComplete(mod.id);
    if (topCompleteBtn) {
      topCompleteBtn.className = `btn ${nowDone ? "btn-success-soft" : "btn-primary"} btn-sm`;
      topCompleteBtn.innerHTML = `${ICONS.check}<span>${nowDone ? "Sudah Selesai" : "Tandai Selesai"}</span>`;
    }
    if (bottomCompleteBtn) {
      bottomCompleteBtn.className = `btn ${nowDone ? "btn-success-soft" : "btn-success"}`;
      bottomCompleteBtn.innerHTML = `${ICONS.check}<span>${nowDone ? "Modul Selesai" : "Tandai Selesai"}</span>`;
    }
    if (bannerMeta) {
      const existing = bannerMeta.querySelector(".badge-success");
      if (nowDone && !existing) {
        bannerMeta.insertAdjacentHTML("beforeend", `<span class="badge badge-success">${ICONS.check} Selesai</span>`);
      } else if (!nowDone && existing) {
        existing.remove();
      }
    }
  };

  topCompleteBtn?.addEventListener("click", handleComplete);
  bottomCompleteBtn?.addEventListener("click", handleComplete);
  bookmarkBtn?.addEventListener("click", () => {
    const nowSaved = callbacks.onToggleBookmark(mod.id);
    bookmarkBtn.setAttribute("aria-pressed", String(nowSaved));
    bookmarkBtn.innerHTML = `${nowSaved ? ICONS.bookmarkFill : ICONS.bookmark}<span>${nowSaved ? "Tersimpan" : "Bookmark"}</span>`;
  });

  // Wire inline checkpoint
  const cpOpts = container.querySelector("#cp-options");
  const cpFeedback = container.querySelector("#cp-feedback");
  cpOpts?.addEventListener("click", (e) => {
    const btn = e.target.closest(".choice-btn");
    if (!btn) return;
    const chosen = Number(btn.dataset.idx);
    const isCorrect = chosen === mod.checkpoint.correctIndex;
    cpOpts.querySelectorAll(".choice-btn").forEach((b, i) => {
      b.classList.remove("correct", "wrong", "selected");
      if (i === mod.checkpoint.correctIndex) b.classList.add("correct");
      else if (i === chosen && !isCorrect) b.classList.add("wrong");
    });
    cpFeedback.innerHTML = `<div class="feedback-box ${isCorrect ? "correct" : "wrong"}"><strong>${isCorrect ? "Keren, tepat!" : "Belum tepat, coba cek lagi ya!"}</strong> ${mod.checkpoint.explanation}</div>`;
    if (isCorrect) {
      callbacks.onCheckpointCorrect?.(mod.id);
    } else {
      playSound("wrong");
      emitStruggleSignal(`checkpoint Modul ${mod.code}: ${mod.shortTitle}`);
    }
  });

  // Module 1: interactive 5x8 matrix index explorer
  if (mod.id === 1) {
    const seatGrid = container.querySelector("#mod1-seat-matrix");
    const seatInfo = container.querySelector("#mod1-seat-info");
    seatGrid?.addEventListener("click", (e) => {
      const btn = e.target.closest(".im-cell");
      if (!btn) return;
      const r = Number(btn.dataset.r);
      const c = Number(btn.dataset.c);
      seatGrid.querySelectorAll(".im-cell").forEach((el) => {
        el.classList.remove("selected", "hl-row", "hl-col");
        if (Number(el.dataset.r) === r) el.classList.add("hl-row");
        if (Number(el.dataset.c) === c) el.classList.add("hl-col");
      });
      btn.classList.add("selected");
      seatInfo.textContent = `Elemen m_${r + 1},${c + 1} = ${btn.dataset.v} (Baris ke-${r + 1}, Kolom ke-${c + 1})`;
    });
  }

  // Module 2: filterable matrix types tabs
  if (mod.id === 2) {
    const tabs = container.querySelector("#mod2-type-tabs");
    const grid = container.querySelector("#mod2-type-grid");
    tabs?.addEventListener("click", (e) => {
      const btn = e.target.closest(".type-tab-btn");
      if (!btn) return;
      const filter = btn.dataset.filter;
      tabs.querySelectorAll(".type-tab-btn").forEach((b) => {
        b.classList.toggle("active", b === btn);
        b.setAttribute("aria-selected", b === btn ? "true" : "false");
      });
      grid.querySelectorAll(".type-card").forEach((card) => {
        card.style.display = filter === "all" || card.dataset.group === filter ? "" : "none";
      });
    });
  }

  // Module 4: interactive dot product highlight
  if (mod.id === 4) {
    const P = [[2, 1], [1, 2]];
    const Q = [[1, 2, 3], [4, 3, 2]];
    const resGrid = container.querySelector("#mod4-res");
    const pGrid = container.querySelector("#mod4-p");
    const qGrid = container.querySelector("#mod4-q");
    const calcBox = container.querySelector("#mod4-calc");
    const highlight = (r, c) => {
      pGrid.querySelectorAll(".im-cell").forEach((el) => el.classList.toggle("hl-row", Number(el.dataset.r) === r));
      qGrid.querySelectorAll(".im-cell").forEach((el) => el.classList.toggle("hl-col", Number(el.dataset.c) === c));
      resGrid.querySelectorAll(".im-cell").forEach((el) => el.classList.toggle("selected", Number(el.dataset.r) === r && Number(el.dataset.c) === c));
      const a0 = P[r][0], a1 = P[r][1], b0 = Q[0][c], b1 = Q[1][c];
      calcBox.textContent = `Elemen (PQ) posisi (${r + 1}, ${c + 1}) = (${a0} × ${b0}) + (${a1} × ${b1}) = ${a0 * b0} + ${a1 * b1} = ${a0 * b0 + a1 * b1}`;
    };
    highlight(0, 0);
    resGrid?.addEventListener("click", (e) => {
      const btn = e.target.closest(".im-cell");
      if (!btn) return;
      highlight(Number(btn.dataset.r), Number(btn.dataset.c));
    });
  }

  renderMath(container);
}
