/**
 * MATRIX LEARNING — Matrix Lab Interaktif
 * Memanfaatkan modul logika murni matrix.js (terpisah dari DOM).
 */

import * as M from "./matrix.js";
import { ICONS } from "./icons.js";
import { emitStruggleSignal } from "./fun.js";
import { renderMath } from "./math-render.js";

const TABS = [
  { id: "builder", label: "Matrix Builder" },
  { id: "addsub", label: "Tambah / Kurang" },
  { id: "scalar", label: "Perkalian Skalar" },
  { id: "multiply", label: "Perkalian Matriks" },
  { id: "determinant", label: "Determinan" },
  { id: "inverse", label: "Invers Matriks" },
];

function createMatrixEditorHtml(prefix, title, matrix, { lockSquare = false, maxDim = 4, minDim = 1 } = {}) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const opts = (sel) =>
    Array.from({ length: maxDim - minDim + 1 }, (_, i) => {
      const v = i + minDim;
      return `<option value="${v}" ${v === sel ? "selected" : ""}>${v}</option>`;
    }).join("");

  return `
    <div class="matrix-editor" data-editor="${prefix}">
      <div class="matrix-editor-head">
        <label for="${prefix}-rows">${title}</label>
        <div class="dim-controls">
          <select id="${prefix}-rows" class="dim-select" data-dim="${prefix}" data-axis="r" aria-label="Jumlah baris ${title}">
            ${opts(rows)}
          </select>
          <span aria-hidden="true">×</span>
          <select id="${prefix}-cols" class="dim-select" data-dim="${prefix}" data-axis="c" ${lockSquare ? "disabled" : ""} aria-label="Jumlah kolom ${title}">
            ${opts(cols)}
          </select>
        </div>
      </div>
      <div class="matrix-input-grid" id="${prefix}-grid" style="grid-template-columns:repeat(${cols}, auto);">
        ${matrix
          .map((row, i) =>
            row
              .map(
                (val, j) => `
            <input type="number" step="any" class="matrix-input" id="${prefix}-${i}-${j}" data-m="${prefix}" data-r="${i}" data-c="${j}" value="${val}" aria-label="${title} baris ${i + 1} kolom ${j + 1}" />`
              )
              .join("")
          )
          .join("")}
      </div>
    </div>
  `;
}

function readMatrixFromEditor(root, prefix) {
  const grid = root.querySelector(`#${prefix}-grid`);
  if (!grid) throw new Error("Editor matriks tidak ditemukan.");
  const inputs = Array.from(grid.querySelectorAll(".matrix-input"));
  let maxR = 0, maxC = 0;
  inputs.forEach((inp) => {
    maxR = Math.max(maxR, Number(inp.dataset.r));
    maxC = Math.max(maxC, Number(inp.dataset.c));
  });
  const mat = Array.from({ length: maxR + 1 }, () => Array(maxC + 1).fill(0));
  for (const inp of inputs) {
    const raw = inp.value.trim();
    if (raw === "") {
      throw new Error(`Ada elemen kosong pada baris ${Number(inp.dataset.r) + 1}, kolom ${Number(inp.dataset.c) + 1}.`);
    }
    const num = Number(raw);
    if (!Number.isFinite(num)) {
      throw new Error(`Input "${raw}" bukan bilangan real yang valid.`);
    }
    mat[Number(inp.dataset.r)][Number(inp.dataset.c)] = num;
  }
  return mat;
}

function resizeMatrix(oldMat, newR, newC) {
  return Array.from({ length: newR }, (_, i) =>
    Array.from({ length: newC }, (_, j) => (oldMat[i]?.[j] !== undefined ? oldMat[i][j] : 0))
  );
}

export function renderMatrixLab(container, params = {}, callbacks = {}) {
  let activeTab = TABS.some((t) => t.id === params.tab) ? params.tab : "builder";
  const fromModule = params.from ? Number(params.from) : null;

  // Persistent state during session
  const state = {
    builderA: [[3, 0, 0], [7, 5, 0], [1, 8, 9]],
    addA: [[2, 4], [1, 5]],
    addB: [[3, 4], [5, 1]],
    addOp: "add",
    scalarA: [[2, 4], [1, 5]],
    scalarVal: 3,
    mulA: [[2, 1], [1, 2]],
    mulB: [[1, 2, 3], [4, 3, 2]],
    detA: [[1, 2, 1], [2, 1, 1], [3, 1, 2]],
    detMethod: "sarrus",
    invA: [[2, 1], [1, 3]],
    invFractions: true,
  };

  function markUsed() {
    callbacks.onUseLab?.();
  }

  function renderShell() {
    container.innerHTML = `
      <div class="page-banner bg-matrix-grid" style="--mod-accent:var(--blue)">
        <div class="banner-meta">
          <span class="badge badge-blue">Eksplorasi Interaktif</span>
          ${fromModule ? `<a href="#/materi/${fromModule}" class="btn btn-secondary btn-sm">${ICONS.arrowLeft} Kembali ke Modul 0${fromModule}</a>` : ""}
        </div>
        <h2>Matrix Lab</h2>
        <p>Ubah ukuran, isi elemen, dan lihat langkah perhitungan matriks secara langsung. Setiap hasil dihitung otomatis dengan validasi ordo dan toleransi numerik.</p>
      </div>

      <div class="lab-tabs" id="lab-tabs" role="tablist" aria-label="Pilih alat Matrix Lab">
        ${TABS.map(
          (t) => `<button type="button" class="lab-tab ${t.id === activeTab ? "active" : ""}" data-tab="${t.id}" role="tab" aria-selected="${t.id === activeTab}">${t.label}</button>`
        ).join("")}
      </div>

      <div class="lab-workspace" id="lab-workspace"></div>
    `;

    container.querySelector("#lab-tabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".lab-tab");
      if (!btn) return;
      activeTab = btn.dataset.tab;
      container.querySelectorAll(".lab-tab").forEach((b) => {
        b.classList.toggle("active", b === btn);
        b.setAttribute("aria-selected", b === btn ? "true" : "false");
      });
      renderActiveTool();
    });

    renderActiveTool();
  }

  function bindDimChanges(ws, map) {
    ws.querySelectorAll(".dim-select").forEach((sel) => {
      sel.addEventListener("change", () => {
        const key = sel.dataset.dim;
        const cfg = map[key];
        if (!cfg) return;
        let current;
        try {
          current = readMatrixFromEditor(ws, key);
        } catch {
          current = state[cfg.stateKey];
        }
        let r = Number(ws.querySelector(`#${key}-rows`).value);
        let c = cfg.lockSquare ? r : Number(ws.querySelector(`#${key}-cols`).value);
        if (cfg.lockSquare) {
          ws.querySelector(`#${key}-cols`).value = String(r);
        }
        state[cfg.stateKey] = resizeMatrix(current, r, c);
        renderActiveTool();
      });
    });
  }

  function renderActiveTool() {
    const ws = container.querySelector("#lab-workspace");
    if (activeTab === "builder") renderBuilder(ws);
    else if (activeTab === "addsub") renderAddSub(ws);
    else if (activeTab === "scalar") renderScalar(ws);
    else if (activeTab === "multiply") renderMultiply(ws);
    else if (activeTab === "determinant") renderDeterminant(ws);
    else if (activeTab === "inverse") renderInverse(ws);
  }

  /* 1. MATRIX BUILDER */
  function renderBuilder(ws) {
    ws.innerHTML = `
      <div class="lab-card">
        <h3>Matrix Builder &amp; Identifikasi Jenis</h3>
        <p style="font-size:0.88rem;color:var(--text-secondary);">Atur ordo (1×1 hingga 4×4) dan isi elemen untuk melihat ordo, matriks transpose $A^T$, serta klasifikasi otomatis berdasarkan ordo dan elemennya.</p>
        <div class="lab-matrices-row">
          ${createMatrixEditorHtml("bldA", "Matriks A", state.builderA)}
        </div>
        <div class="lab-toolbar">
          <button type="button" class="btn btn-primary btn-sm" id="bld-run">Analisis Matriks</button>
          <button type="button" class="btn btn-secondary btn-sm" id="bld-ex-id">Contoh Identitas</button>
          <button type="button" class="btn btn-secondary btn-sm" id="bld-ex-sym">Contoh Simetri</button>
          <button type="button" class="btn btn-secondary btn-sm" id="bld-reset">${ICONS.refresh} Reset Nol</button>
        </div>
        <div id="bld-out"></div>
      </div>
    `;

    bindDimChanges(ws, { bldA: { stateKey: "builderA" } });

    const run = () => {
      const out = ws.querySelector("#bld-out");
      try {
        const A = readMatrixFromEditor(ws, "bldA");
        state.builderA = A;
        const { rows, cols } = M.getOrder(A);
        const cls = M.classifyMatrix(A);
        const AT = M.transposeMatrix(A);
        markUsed();
        out.innerHTML = `
          <div class="split-layout equal" style="margin-top:20px;">
            <div class="visual-box">
              <div class="visual-box-title"><span>Informasi &amp; Klasifikasi</span><span class="badge badge-blue">Ordo ${rows} × ${cols}</span></div>
              <p style="font-size:0.84rem;margin-bottom:6px;"><strong>Total elemen:</strong> ${rows * cols}</p>
              <p style="font-size:0.84rem;margin-bottom:6px;"><strong>Berdasarkan ordo:</strong></p>
              <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
                ${cls.byOrder.map((t) => `<span class="badge badge-blue">${t}</span>`).join("") || `<span class="badge">Persegi Panjang</span>`}
              </div>
              <p style="font-size:0.84rem;margin-bottom:6px;"><strong>Berdasarkan elemen:</strong></p>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                ${cls.byElements.map((t) => `<span class="badge badge-success">${t}</span>`).join("") || `<span class="badge">Matriks Umum</span>`}
              </div>
            </div>
            <div class="formula-panel" style="margin:0;">
              <div class="formula-title">Matriks Transpose Aᵀ (${cols} × ${rows})</div>
              <div class="formula-body">$$A^T = ${M.matrixToLatex(AT)}$$</div>
            </div>
          </div>
        `;
        renderMath(out);
      } catch (err) {
        out.innerHTML = `<div class="lab-error">${err.message}</div>`;
        emitStruggleSignal(`Matrix Lab (${err.message})`);
      }
    };

    ws.querySelector("#bld-run").addEventListener("click", run);
    ws.querySelector("#bld-ex-id").addEventListener("click", () => { state.builderA = M.identityMatrix(3); renderBuilder(ws); });
    ws.querySelector("#bld-ex-sym").addEventListener("click", () => { state.builderA = [[1, 2, 3], [2, 5, 6], [3, 6, 1]]; renderBuilder(ws); });
    ws.querySelector("#bld-reset").addEventListener("click", () => { state.builderA = M.zeroMatrix(state.builderA.length, state.builderA[0].length); renderBuilder(ws); });
    renderMath(ws);
    run();
  }

  /* 2. ADD / SUBTRACT */
  function renderAddSub(ws) {
    ws.innerHTML = `
      <div class="lab-card">
        <h3>Penjumlahan &amp; Pengurangan Matriks</h3>
        <p style="font-size:0.88rem;color:var(--text-secondary);">Kedua matriks harus memiliki ordo yang sama. Coba ubah ordo salah satu matriks untuk melihat validasi kesalahan otomatis.</p>
        <div class="lab-matrices-row">
          ${createMatrixEditorHtml("addA", "Matriks A", state.addA)}
          <div style="display:flex;flex-direction:column;align-items:center;gap:6px;">
            <span class="lab-operator-badge" id="add-op-badge">${state.addOp === "add" ? "+" : "−"}</span>
            <select id="add-op-select" class="dim-select" aria-label="Pilih operasi penjumlahan atau pengurangan">
              <option value="add" ${state.addOp === "add" ? "selected" : ""}>Tambah (+)</option>
              <option value="sub" ${state.addOp === "sub" ? "selected" : ""}>Kurang (−)</option>
            </select>
          </div>
          ${createMatrixEditorHtml("addB", "Matriks B", state.addB)}
        </div>
        <div class="lab-toolbar">
          <button type="button" class="btn btn-primary btn-sm" id="add-run">Hitung Hasil</button>
          <button type="button" class="btn btn-secondary btn-sm" id="add-ex">Contoh 7.1 / 7.2</button>
          <button type="button" class="btn btn-secondary btn-sm" id="add-reset">${ICONS.refresh} Reset Nol</button>
        </div>
        <div id="add-out"></div>
      </div>
    `;

    bindDimChanges(ws, { addA: { stateKey: "addA" }, addB: { stateKey: "addB" } });
    ws.querySelector("#add-op-select").addEventListener("change", (e) => {
      state.addOp = e.target.value;
      ws.querySelector("#add-op-badge").textContent = state.addOp === "add" ? "+" : "−";
      run();
    });

    const run = () => {
      const out = ws.querySelector("#add-out");
      try {
        const A = readMatrixFromEditor(ws, "addA");
        const B = readMatrixFromEditor(ws, "addB");
        state.addA = A;
        state.addB = B;
        const isAdd = state.addOp === "add";
        const R = isAdd ? M.addMatrices(A, B) : M.subtractMatrices(A, B);
        const sym = isAdd ? "+" : "-";
        const stepBody = A.map((row, i) =>
          row.map((v, j) => `${M.formatNumber(v)} ${sym} ${B[i][j] < 0 ? `(${M.formatNumber(B[i][j])})` : M.formatNumber(B[i][j])}`).join(" & ")
        ).join(" \\\\ ");
        markUsed();
        out.innerHTML = `
          <div class="formula-panel" style="margin-top:18px;">
            <div class="formula-title">Langkah &amp; Hasil ${isAdd ? "Penjumlahan" : "Pengurangan"}</div>
            <div class="formula-body">$$A ${sym} B = \\begin{bmatrix} ${stepBody} \\end{bmatrix} = ${M.matrixToLatex(R)}$$</div>
          </div>
        `;
        renderMath(out);
      } catch (err) {
        out.innerHTML = `<div class="lab-error">${err.message}</div>`;
        emitStruggleSignal(`Matrix Lab (${err.message})`);
      }
    };

    ws.querySelector("#add-run").addEventListener("click", run);
    ws.querySelector("#add-ex").addEventListener("click", () => { state.addA = [[2, 4], [1, 5]]; state.addB = [[3, 4], [5, 1]]; renderAddSub(ws); });
    ws.querySelector("#add-reset").addEventListener("click", () => { state.addA = M.zeroMatrix(2, 2); state.addB = M.zeroMatrix(2, 2); renderAddSub(ws); });
    run();
  }

  /* 3. SCALAR MULTIPLICATION */
  function renderScalar(ws) {
    ws.innerHTML = `
      <div class="lab-card">
        <h3>Perkalian Matriks dengan Skalar</h3>
        <p style="font-size:0.88rem;color:var(--text-secondary);">Setiap elemen matriks dikalikan dengan bilangan real skalar $s$.</p>
        <div class="lab-matrices-row">
          <div class="matrix-editor">
            <div class="matrix-editor-head"><label for="scalar-input">Skalar (s)</label></div>
            <input type="number" step="any" id="scalar-input" class="matrix-input" style="width:84px;height:46px;font-size:1.1rem;" value="${state.scalarVal}" />
          </div>
          <span class="lab-operator-badge">×</span>
          ${createMatrixEditorHtml("scA", "Matriks A", state.scalarA)}
        </div>
        <div class="lab-toolbar">
          <button type="button" class="btn btn-primary btn-sm" id="sc-run">Hitung s · A</button>
          <button type="button" class="btn btn-secondary btn-sm" id="sc-ex">Contoh Materi (s = 3)</button>
          <button type="button" class="btn btn-secondary btn-sm" id="sc-reset">${ICONS.refresh} Reset</button>
        </div>
        <div id="sc-out"></div>
      </div>
    `;

    bindDimChanges(ws, { scA: { stateKey: "scalarA" } });

    const run = () => {
      const out = ws.querySelector("#sc-out");
      try {
        const s = Number(ws.querySelector("#scalar-input").value);
        if (!Number.isFinite(s) || ws.querySelector("#scalar-input").value.trim() === "") {
          throw new Error("Nilai skalar harus berupa bilangan real.");
        }
        const A = readMatrixFromEditor(ws, "scA");
        state.scalarVal = s;
        state.scalarA = A;
        const R = M.multiplyByScalar(A, s);
        const stepBody = A.map((row) =>
          row.map((v) => `${M.formatNumber(s)} \\cdot ${v < 0 ? `(${M.formatNumber(v)})` : M.formatNumber(v)}`).join(" & ")
        ).join(" \\\\ ");
        markUsed();
        out.innerHTML = `
          <div class="formula-panel" style="margin-top:18px;">
            <div class="formula-title">Proses Perkalian Setiap Elemen</div>
            <div class="formula-body">$$${M.formatNumber(s)} \\cdot A = \\begin{bmatrix} ${stepBody} \\end{bmatrix} = ${M.matrixToLatex(R)}$$</div>
          </div>
        `;
        renderMath(out);
      } catch (err) {
        out.innerHTML = `<div class="lab-error">${err.message}</div>`;
        emitStruggleSignal(`Matrix Lab (${err.message})`);
      }
    };

    ws.querySelector("#sc-run").addEventListener("click", run);
    ws.querySelector("#sc-ex").addEventListener("click", () => { state.scalarVal = 3; state.scalarA = [[2, 4], [1, 5]]; renderScalar(ws); });
    ws.querySelector("#sc-reset").addEventListener("click", () => { state.scalarVal = 1; state.scalarA = M.zeroMatrix(2, 2); renderScalar(ws); });
    renderMath(ws);
    run();
  }

  /* 4. MATRIX MULTIPLICATION */
  function renderMultiply(ws) {
    ws.innerHTML = `
      <div class="lab-card">
        <h3>Perkalian Dua Matriks</h3>
        <p style="font-size:0.88rem;color:var(--text-secondary);">Syarat: jumlah kolom $A$ = jumlah baris $B$. Klik kartu langkah di bawah hasil untuk menyorot baris $A$ (biru) dan kolom $B$ (amber) yang sedang dihitung.</p>
        <div class="lab-matrices-row">
          ${createMatrixEditorHtml("mulA", "Matriks A", state.mulA)}
          <span class="lab-operator-badge">×</span>
          ${createMatrixEditorHtml("mulB", "Matriks B", state.mulB)}
        </div>
        <div class="lab-toolbar">
          <button type="button" class="btn btn-primary btn-sm" id="mul-run">Hitung A × B</button>
          <button type="button" class="btn btn-secondary btn-sm" id="mul-ex">Contoh Materi (2×2 · 2×3)</button>
          <button type="button" class="btn btn-secondary btn-sm" id="mul-ex-invalid">Contoh Tidak Terdefinisi</button>
          <button type="button" class="btn btn-secondary btn-sm" id="mul-reset">${ICONS.refresh} Reset</button>
        </div>
        <div id="mul-out"></div>
      </div>
    `;

    bindDimChanges(ws, { mulA: { stateKey: "mulA" }, mulB: { stateKey: "mulB" } });

    const clearHighlights = () => {
      ws.querySelectorAll(".matrix-input").forEach((inp) => inp.classList.remove("hl-row", "hl-col"));
    };

    const run = () => {
      const out = ws.querySelector("#mul-out");
      clearHighlights();
      try {
        const A = readMatrixFromEditor(ws, "mulA");
        const B = readMatrixFromEditor(ws, "mulB");
        state.mulA = A;
        state.mulB = B;
        const { result, steps } = M.multiplyMatricesDetailed(A, B);
        markUsed();
        out.innerHTML = `
          <div class="formula-panel" style="margin-top:18px;">
            <div class="formula-title">Hasil Perkalian AB (Ordo ${A.length} × ${B[0].length})</div>
            <div class="formula-body">$$AB = ${M.matrixToLatex(result)}$$</div>
          </div>
          <h4 style="font-size:0.92rem;margin-top:14px;">Proses Dot Product per Elemen (klik untuk sorot baris &amp; kolom):</h4>
          <div class="dot-step-grid" id="dot-step-grid">
            ${steps
              .map(
                (st, idx) => `
              <button type="button" class="dot-step-btn" data-idx="${idx}" data-r="${st.row}" data-c="${st.col}">
                <strong>c<sub>${st.row + 1},${st.col + 1}</sub> = ${M.formatNumber(st.sum)}</strong><br/>
                <span style="color:var(--text-secondary);">${st.products.map((p) => `(${M.formatNumber(p.a)}×${M.formatNumber(p.b)})`).join(" + ")}</span>
              </button>`
              )
              .join("")}
          </div>
        `;
        renderMath(out);

        const stepGrid = out.querySelector("#dot-step-grid");
        stepGrid.addEventListener("click", (e) => {
          const btn = e.target.closest(".dot-step-btn");
          if (!btn) return;
          const r = Number(btn.dataset.r);
          const c = Number(btn.dataset.c);
          stepGrid.querySelectorAll(".dot-step-btn").forEach((b) => b.classList.toggle("active", b === btn));
          clearHighlights();
          ws.querySelectorAll(`#mulA-grid .matrix-input[data-r="${r}"]`).forEach((i) => i.classList.add("hl-row"));
          ws.querySelectorAll(`#mulB-grid .matrix-input[data-c="${c}"]`).forEach((i) => i.classList.add("hl-col"));
        });
      } catch (err) {
        out.innerHTML = `<div class="lab-error">${err.message}</div>`;
        emitStruggleSignal(`Matrix Lab (${err.message})`);
      }
    };

    ws.querySelector("#mul-run").addEventListener("click", run);
    ws.querySelector("#mul-ex").addEventListener("click", () => { state.mulA = [[2, 1], [1, 2]]; state.mulB = [[1, 2, 3], [4, 3, 2]]; renderMultiply(ws); });
    ws.querySelector("#mul-ex-invalid").addEventListener("click", () => { state.mulA = [[4, 2], [2, 3], [3, 5]]; state.mulB = [[1], [1], [1]]; renderMultiply(ws); });
    ws.querySelector("#mul-reset").addEventListener("click", () => { state.mulA = M.zeroMatrix(2, 2); state.mulB = M.zeroMatrix(2, 2); renderMultiply(ws); });
    renderMath(ws);
    run();
  }

  /* 5. DETERMINANT */
  function renderDeterminant(ws) {
    ws.innerHTML = `
      <div class="lab-card">
        <h3>Kalkulator Determinan (2×2 dan 3×3)</h3>
        <p style="font-size:0.88rem;color:var(--text-secondary);">Hitung determinan matriks persegi berordo $2 \\times 2$ ($ad - bc$) atau $3 \\times 3$ menggunakan <strong>Metode Sarrus</strong> dan <strong>Metode Kuantor (Kofaktor)</strong>.</p>
        <div class="lab-matrices-row">
          ${createMatrixEditorHtml("detA", "Matriks Persegi A", state.detA, { lockSquare: true, minDim: 2, maxDim: 3 })}
          ${
            state.detA.length === 3
              ? `
            <div class="matrix-editor">
              <div class="matrix-editor-head"><label for="det-method">Metode 3 × 3</label></div>
              <select id="det-method" class="dim-select" style="padding:6px 10px;">
                <option value="sarrus" ${state.detMethod === "sarrus" ? "selected" : ""}>Metode Sarrus</option>
                <option value="cofactor" ${state.detMethod === "cofactor" ? "selected" : ""}>Metode Kuantor (Kofaktor)</option>
              </select>
            </div>`
              : ""
          }
        </div>
        <div class="lab-toolbar">
          <button type="button" class="btn btn-primary btn-sm" id="det-run">Hitung Determinan</button>
          <button type="button" class="btn btn-secondary btn-sm" id="det-ex2">Contoh 2×2 (H)</button>
          <button type="button" class="btn btn-secondary btn-sm" id="det-ex3">Contoh 3×3 (R)</button>
          <button type="button" class="btn btn-secondary btn-sm" id="det-ex0">Contoh Singular (det = 0)</button>
        </div>
        <div id="det-out"></div>
      </div>
    `;

    bindDimChanges(ws, { detA: { stateKey: "detA", lockSquare: true } });
    ws.querySelector("#det-method")?.addEventListener("change", (e) => {
      state.detMethod = e.target.value;
      run();
    });

    const run = () => {
      const out = ws.querySelector("#det-out");
      try {
        const A = readMatrixFromEditor(ws, "detA");
        state.detA = A;
        markUsed();
        if (A.length === 2) {
          const [[a, b], [c, d]] = A;
          const val = M.determinant2x2(A);
          out.innerHTML = `
            <div class="formula-panel" style="margin-top:18px;">
              <div class="formula-title">Hasil Determinan 2 × 2</div>
              <div class="formula-body">$$\\det(A) = (${M.formatNumber(a)}\\times ${M.formatNumber(d)}) - (${M.formatNumber(b)}\\times ${M.formatNumber(c)}) = ${M.formatNumber(a * d)} - ${M.formatNumber(b * c)} = \\mathbf{${M.formatNumber(val)}}$$</div>
              <div class="formula-caption">${Math.abs(val) < M.EPSILON ? "Matriks singular (tidak memiliki invers)." : "Matriks non-singular (memiliki invers)."}</div>
            </div>
          `;
        } else if (state.detMethod === "sarrus") {
          const s = M.determinant3x3Sarrus(A);
          out.innerHTML = `
            <div class="example-card" style="margin-top:18px;">
              <h4 style="margin:0 0 8px;">Langkah Metode Sarrus</h4>
              <ol class="step-list">
                <li class="step-item"><span class="step-num">1</span><div class="step-body"><strong>Diagonal positif (+):</strong> ${s.posTerms.map((t) => `(${t.factors.map((f) => M.formatNumber(f)).join("×")})`).join(" + ")} = ${s.posTerms.map((t) => M.formatNumber(t.value)).join(" + ")} = <strong>${M.formatNumber(s.posSum)}</strong></div></li>
                <li class="step-item"><span class="step-num">2</span><div class="step-body"><strong>Diagonal negatif (−):</strong> ${s.negTerms.map((t) => `(${t.factors.map((f) => M.formatNumber(f)).join("×")})`).join(" + ")} = ${s.negTerms.map((t) => M.formatNumber(t.value)).join(" + ")} = <strong>${M.formatNumber(s.negSum)}</strong></div></li>
                <li class="step-item"><span class="step-num">3</span><div class="step-body"><strong>Hasil:</strong> $\\det(A) = ${M.formatNumber(s.posSum)} - ${M.formatNumber(s.negSum)} = \\mathbf{${M.formatNumber(s.value)}}$ ${Math.abs(s.value) < M.EPSILON ? '<span class="badge badge-warning" style="margin-left:8px;">Singular</span>' : '<span class="badge badge-success" style="margin-left:8px;">Non-singular</span>'}</div></li>
              </ol>
            </div>
          `;
        } else {
          const cf = M.determinant3x3Cofactor(A);
          out.innerHTML = `
            <div class="example-card" style="margin-top:18px;">
              <h4 style="margin:0 0 8px;">Langkah Metode Kuantor (Ekspansi Baris Pertama)</h4>
              <ol class="step-list">
                ${cf.terms
                  .map(
                    (t, idx) => `
                  <li class="step-item"><span class="step-num">${idx + 1}</span><div class="step-body">
                    $a_{1,${t.col}} = ${M.formatNumber(t.element)}$, minor $M_{1,${t.col}} = ${M.matrixToLatex(t.minor)}$, $\\det(M_{1,${t.col}}) = ${M.formatNumber(t.minorDet)}$, kofaktor $K_{1,${t.col}} = (${t.sign > 0 ? "+1" : "-1"})(${M.formatNumber(t.minorDet)}) = ${M.formatNumber(t.cofactor)}$.
                  </div></li>`
                  )
                  .join("")}
                <li class="step-item"><span class="step-num">4</span><div class="step-body">
                  $\\det(A) = ${cf.terms.map((t) => `(${M.formatNumber(t.element)})(${M.formatNumber(t.cofactor)})`).join(" + ")} = \\mathbf{${M.formatNumber(cf.value)}}$
                </div></li>
              </ol>
            </div>
          `;
        }
        renderMath(out);
      } catch (err) {
        out.innerHTML = `<div class="lab-error">${err.message}</div>`;
        emitStruggleSignal(`Matrix Lab (${err.message})`);
      }
    };

    ws.querySelector("#det-run").addEventListener("click", run);
    ws.querySelector("#det-ex2").addEventListener("click", () => { state.detA = [[2, 1], [1, 3]]; renderDeterminant(ws); });
    ws.querySelector("#det-ex3").addEventListener("click", () => { state.detA = [[1, 2, 1], [2, 1, 1], [3, 1, 2]]; renderDeterminant(ws); });
    ws.querySelector("#det-ex0").addEventListener("click", () => { state.detA = [[0, 2, 3], [-2, 0, 4], [-3, -4, 0]]; renderDeterminant(ws); });
    renderMath(ws);
    run();
  }

  /* 6. INVERSE */
  function renderInverse(ws) {
    ws.innerHTML = `
      <div class="lab-card">
        <h3>Kalkulator Invers Matriks (Metode Adjoin)</h3>
        <p style="font-size:0.88rem;color:var(--text-secondary);">Menggunakan rumus $A^{-1} = \\frac{1}{\\det(A)}\\,\\text{Adj}(A)$, lengkap dengan verifikasi $A \\cdot A^{-1} = I$.</p>
        <div class="lab-matrices-row">
          ${createMatrixEditorHtml("invA", "Matriks Persegi A", state.invA, { lockSquare: true, minDim: 2, maxDim: 3 })}
          <label style="display:inline-flex;align-items:center;gap:8px;font-size:0.86rem;cursor:pointer;">
            <input type="checkbox" id="inv-frac-toggle" ${state.invFractions ? "checked" : ""} />
            <span>Tampilkan pecahan eksak</span>
          </label>
        </div>
        <div class="lab-toolbar">
          <button type="button" class="btn btn-primary btn-sm" id="inv-run">Hitung Invers</button>
          <button type="button" class="btn btn-secondary btn-sm" id="inv-ex2">Contoh 2×2 (H)</button>
          <button type="button" class="btn btn-secondary btn-sm" id="inv-ex3">Contoh 3×3 (Latihan 18)</button>
          <button type="button" class="btn btn-secondary btn-sm" id="inv-ex0">Contoh Singular</button>
        </div>
        <div id="inv-out"></div>
      </div>
    `;

    bindDimChanges(ws, { invA: { stateKey: "invA", lockSquare: true } });
    ws.querySelector("#inv-frac-toggle").addEventListener("change", (e) => {
      state.invFractions = e.target.checked;
      run();
    });

    const run = () => {
      const out = ws.querySelector("#inv-out");
      try {
        const A = readMatrixFromEditor(ws, "invA");
        state.invA = A;
        const res = M.inverseMatrix(A);
        const detFrac = M.toFraction(1 / res.det);
        const verified = M.areMatricesEqual(res.verification, M.identityMatrix(A.length), 1e-7);
        markUsed();
        out.innerHTML = `
          <div class="example-card" style="margin-top:18px;">
            <h4 style="margin:0 0 8px;">Langkah Penyelesaian Invers</h4>
            <ol class="step-list">
              <li class="step-item"><span class="step-num">1</span><div class="step-body"><strong>Determinan:</strong> $\\det(A) = ${M.formatNumber(res.det)} \\neq 0$ (matriks memiliki invers).</div></li>
              <li class="step-item"><span class="step-num">2</span><div class="step-body"><strong>Matriks Kofaktor (Kuantor) $K$ dan Adjoin $\\text{Adj}(A) = K^T$:</strong>
                $$K = ${M.matrixToLatex(res.cofactors)}, \\qquad \\text{Adj}(A) = ${M.matrixToLatex(res.adjoint)}$$
              </div></li>
              <li class="step-item"><span class="step-num">3</span><div class="step-body"><strong>Invers Matriks $A^{-1} = ${detFrac.latex}\\,\\text{Adj}(A)$:</strong>
                $$A^{-1} = ${M.matrixToLatex(res.inverse, { useFractions: state.invFractions })}$$
              </div></li>
              <li class="step-item"><span class="step-num">4</span><div class="step-body"><strong>Verifikasi $A \\cdot A^{-1} \\approx I$:</strong>
                $$A \\cdot A^{-1} = ${M.matrixToLatex(res.verification)} \\quad ${verified ? "\\text{(Terverifikasi)}" : ""}$$
              </div></li>
            </ol>
          </div>
        `;
        renderMath(out);
      } catch (err) {
        out.innerHTML = `<div class="lab-error">${err.message}</div>`;
        emitStruggleSignal(`Matrix Lab (${err.message})`);
      }
    };

    ws.querySelector("#inv-run").addEventListener("click", run);
    ws.querySelector("#inv-ex2").addEventListener("click", () => { state.invA = [[2, 1], [1, 3]]; renderInverse(ws); });
    ws.querySelector("#inv-ex3").addEventListener("click", () => { state.invA = [[1, 2, -1], [0, -1, 3], [-3, 4, 5]]; renderInverse(ws); });
    ws.querySelector("#inv-ex0").addEventListener("click", () => { state.invA = [[2, 4], [1, 2]]; renderInverse(ws); });
    renderMath(ws);
    run();
  }

  renderShell();
}
