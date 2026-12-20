/**
 * MATRIX LEARNING — Flashcard 3D Interaktif (16 Kartu Bolak-Balik)
 * Membantu siswa menghafal definisi, jenis matriks, sifat, dan rumus inti dengan seru!
 */

import { ICONS } from "./icons.js";
import { getMaxiSvg, playSound, launchConfetti } from "./fun.js";
import { renderMath } from "./math-render.js";

export const FLASHCARDS = [
  { id: "fc1", mod: 1, tag: "Modul 01", front: "Apa itu matriks?", back: "Kumpulan bilangan (real atau imajiner) yang tersusun berdasarkan **baris** dan **kolom** membentuk persegi panjang, ditulis dalam kurung $( )$ atau $[ ]$." },
  { id: "fc2", mod: 1, tag: "Modul 01", front: "Apa arti ordo matriks $(b \\times k)$?", back: "$b$ adalah banyaknya **baris** (mendatar), dan $k$ adalah banyaknya **kolom** (tegak). Jika $b = k$ disebut matriks persegi." },
  { id: "fc3", mod: 1, tag: "Modul 01", front: "Apa makna indeks $m_{2,3}$?", back: "Elemen matriks $M$ yang terletak pada **baris ke-2** dan **kolom ke-3**." },
  { id: "fc4", mod: 2, tag: "Modul 02", front: "Bedakan matriks datar dan matriks tegak!", back: "**Matriks datar:** $k > b$ dengan $b > 1$ (lebih lebar). **Matriks tegak:** $b > k$ dengan $k > 1$ (lebih tinggi)." },
  { id: "fc5", mod: 2, tag: "Modul 02", front: "Apa matriks identitas untuk penjumlahan dan perkalian?", back: "Identitas **penjumlahan** adalah matriks nol $O$ (semua elemen $0$). Identitas **perkalian** adalah matriks $I$ (diagonal utama $1$, lainnya $0$)." },
  { id: "fc6", mod: 2, tag: "Modul 02", front: "Apa itu matriks segitiga atas?", back: "Matriks persegi yang semua elemen **di bawah diagonal utamanya** bernilai $0$." },
  { id: "fc7", mod: 2, tag: "Modul 02", front: "Apa yang dilakukan matriks transpose $M^T$?", back: "Mengubah posisi elemen **baris menjadi kolom** atau **kolom menjadi baris**." },
  { id: "fc8", mod: 2, tag: "Modul 02", front: "Bedakan matriks diagonal dan matriks skalar!", back: "Keduanya matriks persegi yang bernilai tak-nol hanya di diagonal. Pada **matriks skalar**, semua nilai diagonalnya **sama besar**." },
  { id: "fc9", mod: 3, tag: "Modul 03", front: "Apa syarat mutlak $P + Q$ dan $P - Q$?", back: "Kedua matriks harus memiliki **ordo yang sama persis** (jumlah baris sama dan jumlah kolom sama)." },
  { id: "fc10", mod: 3, tag: "Modul 03", front: "Sebutkan sifat transpose dari penjumlahan matriks!", back: "$(P + Q)^T = P^T + Q^T$ (transpose hasil jumlah sama dengan jumlah masing-masing transpose)." },
  { id: "fc11", mod: 4, tag: "Modul 04", front: "Apa syarat agar perkalian $P \\cdot Q$ terdefinisi?", back: "Jumlah **kolom $P$** harus sama dengan jumlah **baris $Q$**. Jika $P_{a\\times b}$ dan $Q_{b\\times c}$, hasilnya $PQ_{a\\times c}$." },
  { id: "fc12", mod: 4, tag: "Modul 04", front: "Apakah perkalian matriks berlaku komutatif?", back: "**Tidak!** Pada umumnya $PQ \\neq QP$. Selain itu, $PQ = O$ tidak otomatis berarti $P = O$ atau $Q = O$." },
  { id: "fc13", mod: 5, tag: "Modul 05", front: "Bagaimana rumus determinan matriks $2 \\times 2$?", back: "Untuk $P = \\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}$, berlaku $$\\det(P) = ad - bc$$" },
  { id: "fc14", mod: 5, tag: "Modul 05", front: "Bagaimana rumus Metode Sarrus untuk ordo $3 \\times 3$?", back: "$$\\det(Q) = (aei + bfg + cdh) - (ceg + bdi + afh)$$ (salin 2 kolom pertama ke kanan)." },
  { id: "fc15", mod: 5, tag: "Modul 05", front: "Apa rumus kofaktor $K_{ij}$ pada Metode Kuantor?", back: "$$K_{ij} = (-1)^{i+j} \\det(R_{ij})$$ dengan $R_{ij}$ adalah sub matriks (minor) setelah menghapus baris $i$ dan kolom $j$." },
  { id: "fc16", mod: 6, tag: "Modul 06", front: "Apa rumus invers matriks $P^{-1}$ dan syaratnya?", back: "$$P^{-1} = \\frac{1}{\\det(P)}\\,\\text{Adj}(P), \\quad \\text{Adj}(P) = (K_{ij})^T$$ Syarat: $\\det(P) \\neq 0$ (bukan matriks singular)." },
];

const ACCENTS = ["", "#2563EB", "#0D9488", "#4F46E5", "#D97706", "#0284C7", "#7C3AED"];
const TINTS = ["", "var(--tint-1)", "var(--tint-2)", "var(--tint-3)", "var(--tint-4)", "var(--tint-5)", "var(--tint-6)"];

function formatBold(str) {
  return str.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
}

export function renderFlashcardPage(container, progress, callbacks = {}) {
  let deck = [...FLASHCARDS];
  let index = 0;
  let flipped = false;
  let modFilter = "all";

  function applyFilter(f) {
    modFilter = f;
    deck = f === "all" ? [...FLASHCARDS] : FLASHCARDS.filter((c) => c.mod === Number(f));
    index = 0;
    flipped = false;
    draw();
  }

  function draw() {
    const mastered = progress.masteredFlashcards || [];
    const masteredCount = mastered.length;
    const card = deck[index];
    const isMastered = card ? mastered.includes(card.id) : false;

    container.innerHTML = `
      <div class="page-banner bg-matrix-dots" style="--mod-accent:var(--pink);--mod-tint:var(--pink-soft);">
        <div class="banner-grid">
          <div>
            <div class="banner-meta">
              <span class="badge badge-blue">Belajar Sambil Main</span>
              <span class="badge badge-success">${masteredCount} / ${FLASHCARDS.length} Hafal</span>
            </div>
            <h2>Flashcard 3D Matriks</h2>
            <p>Klik kartu untuk membaliknya! Tandai kartu yang sudah kamu hafal untuk mengumpulkan <strong>+10 XP</strong> setiap kartu.</p>
          </div>
          <div style="display:flex;justify-content:center;">${getMaxiSvg(masteredCount === FLASHCARDS.length ? "cheer" : "happy", 104)}</div>
        </div>
      </div>

      <div class="lab-tabs" id="fc-filter-tabs">
        <button type="button" class="lab-tab ${modFilter === "all" ? "active" : ""}" data-f="all">Semua (${FLASHCARDS.length})</button>
        ${[1, 2, 3, 4, 5, 6]
          .map((m) => `<button type="button" class="lab-tab ${modFilter === String(m) ? "active" : ""}" data-f="${m}">M0${m}</button>`)
          .join("")}
      </div>

      ${
        card
          ? `
        <div class="flashcard-wrap">
          <div style="display:flex;align-items:center;justify-content:space-between;font-size:0.84rem;font-weight:700;color:var(--text-secondary);">
            <span>Kartu ${index + 1} dari ${deck.length} · ${card.tag}</span>
            <span>${isMastered ? `<span class="badge badge-success">${ICONS.check} Sudah Hafal</span>` : `<span class="badge">Belum ditandai</span>`}</span>
          </div>

          <div class="flashcard-scene" id="fc-scene" role="button" tabindex="0" aria-label="Klik atau tekan spasi untuk membalik kartu">
            <div class="flashcard ${flipped ? "flipped" : ""}" id="fc-card" style="--fc-accent:${ACCENTS[card.mod]};--fc-tint:${TINTS[card.mod]};">
              <div class="flashcard-face flashcard-front">
                <span class="badge badge-blue" style="margin-bottom:14px;">Pertanyaan</span>
                <h3 style="font-size:1.38rem;line-height:1.35;margin:0;">${card.front}</h3>
                <span class="flashcard-hint">Klik kartu untuk melihat jawaban ↻</span>
              </div>
              <div class="flashcard-face flashcard-back">
                <span class="badge" style="background:rgba(255,255,255,0.2);color:#fff;border-color:rgba(255,255,255,0.35);margin-bottom:14px;">Jawaban</span>
                <div style="font-size:1.05rem;line-height:1.6;">${formatBold(card.back)}</div>
                <span class="flashcard-hint">Klik lagi untuk kembali ↺</span>
              </div>
            </div>
          </div>

          <div class="flashcard-controls">
            <button type="button" class="btn btn-secondary btn-sm" id="fc-prev" ${index === 0 ? "disabled" : ""}>${ICONS.arrowLeft} Sebelumnya</button>
            <button type="button" class="btn ${isMastered ? "btn-success-soft" : "btn-sunny"} btn-sm" id="fc-master">
              ${ICONS.star}<span>${isMastered ? "Hafal ✓" : "Sudah Hafal (+10 XP)"}</span>
            </button>
            <button type="button" class="btn btn-secondary btn-sm" id="fc-next" ${index === deck.length - 1 ? "disabled" : ""}>Berikutnya ${ICONS.arrowRight}</button>
            <button type="button" class="btn btn-soft btn-sm" id="fc-shuffle">${ICONS.shuffle} Acak</button>
          </div>
        </div>`
          : `<div class="empty-state"><p>Tidak ada kartu pada filter ini.</p></div>`
      }
    `;

    container.querySelector("#fc-filter-tabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".lab-tab");
      if (!btn) return;
      playSound("pop");
      applyFilter(btn.dataset.f);
    });

    const scene = container.querySelector("#fc-scene");
    const flip = () => {
      flipped = !flipped;
      playSound("flip");
      container.querySelector("#fc-card")?.classList.toggle("flipped", flipped);
    };
    scene?.addEventListener("click", flip);
    scene?.addEventListener("keydown", (e) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        flip();
      }
    });

    container.querySelector("#fc-prev")?.addEventListener("click", () => {
      if (index > 0) { index--; flipped = false; playSound("pop"); draw(); }
    });
    container.querySelector("#fc-next")?.addEventListener("click", () => {
      if (index < deck.length - 1) { index++; flipped = false; playSound("pop"); draw(); }
    });
    container.querySelector("#fc-shuffle")?.addEventListener("click", () => {
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      index = 0;
      flipped = false;
      playSound("pop");
      draw();
    });
    container.querySelector("#fc-master")?.addEventListener("click", () => {
      const newlyMastered = callbacks.onToggleMasterCard?.(card.id);
      if (newlyMastered && progress.masteredFlashcards.length === FLASHCARDS.length) {
        launchConfetti(90);
        playSound("celebrate");
      }
      draw();
    });

    renderMath(container);
  }

  draw();
}
