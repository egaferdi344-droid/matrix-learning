/**
 * MATRIX LEARNING — Modul Logika Matematika Matriks
 * Pure ES Module tanpa ketergantungan DOM.
 * Selaras dengan definisi, notasi, dan metode pada materi Bab Matriks.
 */

export const EPSILON = 1e-9;

export function cleanZero(value) {
  if (!Number.isFinite(value)) return value;
  return Math.abs(value) < EPSILON ? 0 : value;
}

export function validateMatrix(A) {
  if (!Array.isArray(A) || A.length === 0) return false;
  const cols = A[0]?.length ?? 0;
  if (cols === 0) return false;
  return A.every(
    (row) =>
      Array.isArray(row) &&
      row.length === cols &&
      row.every((v) => typeof v === "number" && Number.isFinite(v))
  );
}

export function getOrder(A) {
  if (!validateMatrix(A)) {
    throw new Error("Matriks tidak valid. Pastikan semua elemen berupa angka dan setiap baris memiliki jumlah kolom yang sama.");
  }
  return { rows: A.length, cols: A[0].length };
}

export function isSquare(A) {
  if (!validateMatrix(A)) return false;
  return A.length === A[0].length;
}

export function identityMatrix(n) {
  if (!Number.isInteger(n) || n <= 0) {
    throw new Error("Ordo matriks identitas harus bilangan bulat positif.");
  }
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))
  );
}

export function zeroMatrix(rows, cols) {
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows <= 0 || cols <= 0) {
    throw new Error("Jumlah baris dan kolom harus bilangan bulat positif.");
  }
  return Array.from({ length: rows }, () => Array(cols).fill(0));
}

export function transposeMatrix(A) {
  if (!validateMatrix(A)) {
    throw new Error("Matriks tidak valid.");
  }
  const rows = A.length;
  const cols = A[0].length;
  return Array.from({ length: cols }, (_, j) =>
    Array.from({ length: rows }, (_, i) => cleanZero(A[i][j]))
  );
}

export function addMatrices(A, B) {
  if (!validateMatrix(A) || !validateMatrix(B)) {
    throw new Error("Matriks tidak valid. Pastikan semua elemen berupa bilangan real.");
  }
  if (A.length !== B.length || A[0].length !== B[0].length) {
    throw new Error(
      `Ordo matriks harus sama untuk penjumlahan. Ordo A = ${A.length}×${A[0].length}, sedangkan ordo B = ${B.length}×${B[0].length}.`
    );
  }
  return A.map((row, i) => row.map((val, j) => cleanZero(val + B[i][j])));
}

export function subtractMatrices(A, B) {
  if (!validateMatrix(A) || !validateMatrix(B)) {
    throw new Error("Matriks tidak valid. Pastikan semua elemen berupa bilangan real.");
  }
  if (A.length !== B.length || A[0].length !== B[0].length) {
    throw new Error(
      `Ordo matriks harus sama untuk pengurangan. Ordo A = ${A.length}×${A[0].length}, sedangkan ordo B = ${B.length}×${B[0].length}.`
    );
  }
  return A.map((row, i) => row.map((val, j) => cleanZero(val - B[i][j])));
}

export function multiplyByScalar(A, s) {
  if (!validateMatrix(A)) {
    throw new Error("Matriks tidak valid.");
  }
  if (typeof s !== "number" || !Number.isFinite(s)) {
    throw new Error("Nilai skalar harus berupa bilangan real yang valid.");
  }
  return A.map((row) => row.map((val) => cleanZero(val * s)));
}

export function multiplyMatrices(A, B) {
  if (!validateMatrix(A) || !validateMatrix(B)) {
    throw new Error("Matriks tidak valid.");
  }
  if (A[0].length !== B.length) {
    throw new Error(
      `Perkalian tidak terdefinisi: jumlah kolom matriks pertama (${A[0].length}) harus sama dengan jumlah baris matriks kedua (${B.length}).`
    );
  }
  return A.map((row) =>
    B[0].map((_, j) =>
      cleanZero(row.reduce((sum, val, k) => sum + val * B[k][j], 0))
    )
  );
}

export function multiplyMatricesDetailed(A, B) {
  const result = multiplyMatrices(A, B);
  const steps = [];
  for (let i = 0; i < A.length; i++) {
    for (let j = 0; j < B[0].length; j++) {
      const products = [];
      for (let k = 0; k < A[0].length; k++) {
        products.push({
          a: A[i][k],
          b: B[k][j],
          product: cleanZero(A[i][k] * B[k][j]),
          k,
        });
      }
      steps.push({
        row: i,
        col: j,
        products,
        sum: result[i][j],
      });
    }
  }
  return { result, steps };
}

export function getMinorMatrix(A, rowIdx, colIdx) {
  if (!isSquare(A)) {
    throw new Error("Sub matriks (minor) hanya untuk matriks persegi.");
  }
  return A.filter((_, i) => i !== rowIdx).map((row) =>
    row.filter((_, j) => j !== colIdx)
  );
}

export function determinant2x2(A) {
  if (!isSquare(A) || A.length !== 2) {
    throw new Error("Rumus determinan 2×2 hanya berlaku untuk matriks berordo 2×2.");
  }
  return cleanZero(A[0][0] * A[1][1] - A[0][1] * A[1][0]);
}

export function determinant3x3Sarrus(A) {
  if (!isSquare(A) || A.length !== 3) {
    throw new Error("Metode Sarrus hanya berlaku untuk matriks persegi berordo 3×3.");
  }
  const [[a, b, c], [d, e, f], [g, h, i]] = A;
  const posTerms = [
    { label: "aei", factors: [a, e, i], coords: [[0,0],[1,1],[2,2]], value: cleanZero(a * e * i) },
    { label: "bfg", factors: [b, f, g], coords: [[0,1],[1,2],[2,0]], value: cleanZero(b * f * g) },
    { label: "cdh", factors: [c, d, h], coords: [[0,2],[1,0],[2,1]], value: cleanZero(c * d * h) },
  ];
  const negTerms = [
    { label: "ceg", factors: [c, e, g], coords: [[0,2],[1,1],[2,0]], value: cleanZero(c * e * g) },
    { label: "afh", factors: [a, f, h], coords: [[0,0],[1,2],[2,1]], value: cleanZero(a * f * h) },
    { label: "bdi", factors: [b, d, i], coords: [[0,1],[1,0],[2,2]], value: cleanZero(b * d * i) },
  ];
  const posSum = cleanZero(posTerms.reduce((s, t) => s + t.value, 0));
  const negSum = cleanZero(negTerms.reduce((s, t) => s + t.value, 0));
  return {
    value: cleanZero(posSum - negSum),
    posTerms,
    negTerms,
    posSum,
    negSum,
  };
}

export function determinant3x3Cofactor(A) {
  if (!isSquare(A) || A.length !== 3) {
    throw new Error("Ekspansi kuantor/kofaktor ini berlaku untuk matriks persegi berordo 3×3.");
  }
  const terms = [];
  for (let j = 0; j < 3; j++) {
    const minor = getMinorMatrix(A, 0, j);
    const minorDet = determinant2x2(minor);
    const sign = (0 + j) % 2 === 0 ? 1 : -1;
    const cofactor = cleanZero(sign * minorDet);
    const element = A[0][j];
    terms.push({
      row: 1,
      col: j + 1,
      element,
      minor,
      minorDet,
      sign,
      cofactor,
      contribution: cleanZero(element * cofactor),
    });
  }
  const value = cleanZero(terms.reduce((s, t) => s + t.contribution, 0));
  return { value, terms };
}

export function determinant(A) {
  if (!validateMatrix(A)) {
    throw new Error("Matriks tidak valid.");
  }
  if (!isSquare(A)) {
    throw new Error(
      `Determinan hanya dapat dihitung untuk matriks persegi. Ordo matriks saat ini adalah ${A.length}×${A[0].length}.`
    );
  }
  const n = A.length;
  if (n === 1) return cleanZero(A[0][0]);
  if (n === 2) return determinant2x2(A);
  if (n === 3) return determinant3x3Sarrus(A).value;

  // Ekspansi kofaktor untuk ordo lebih besar (internal utility)
  let total = 0;
  for (let j = 0; j < n; j++) {
    const sign = j % 2 === 0 ? 1 : -1;
    total += sign * A[0][j] * determinant(getMinorMatrix(A, 0, j));
  }
  return cleanZero(total);
}

export function cofactorMatrix(A) {
  if (!isSquare(A)) {
    throw new Error("Matriks kofaktor (kuantor) hanya untuk matriks persegi.");
  }
  const n = A.length;
  if (n === 1) return [[1]];
  return A.map((row, i) =>
    row.map((_, j) => {
      const sign = (i + j) % 2 === 0 ? 1 : -1;
      const minorDet = determinant(getMinorMatrix(A, i, j));
      return cleanZero(sign * minorDet);
    })
  );
}

export function adjointMatrix(A) {
  if (!isSquare(A)) {
    throw new Error("Adjoin hanya untuk matriks persegi.");
  }
  return transposeMatrix(cofactorMatrix(A));
}

export function inverseMatrix(A) {
  if (!validateMatrix(A)) {
    throw new Error("Matriks tidak valid.");
  }
  if (!isSquare(A)) {
    throw new Error(
      `Invers hanya dapat ditentukan untuk matriks persegi. Ordo matriks saat ini adalah ${A.length}×${A[0].length}.`
    );
  }
  const det = determinant(A);
  if (Math.abs(det) < EPSILON) {
    throw new Error(
      "Matriks ini adalah matriks singular (det = 0), sehingga tidak memiliki invers."
    );
  }
  const cofactors = cofactorMatrix(A);
  const adjoint = transposeMatrix(cofactors);
  const inverse = adjoint.map((row) => row.map((val) => cleanZero(val / det)));
  const verification = multiplyMatrices(A, inverse);
  return { det, cofactors, adjoint, inverse, verification };
}

export function areMatricesEqual(A, B, tolerance = EPSILON) {
  if (!validateMatrix(A) || !validateMatrix(B)) return false;
  if (A.length !== B.length || A[0].length !== B[0].length) return false;
  return A.every((row, i) =>
    row.every((val, j) => Math.abs(val - B[i][j]) <= tolerance)
  );
}

export function classifyMatrix(A) {
  if (!validateMatrix(A)) return { byOrder: [], byElements: [] };
  const rows = A.length;
  const cols = A[0].length;
  const byOrder = [];
  const byElements = [];

  if (rows === cols) byOrder.push("Matriks Persegi");
  if (rows === 1) byOrder.push("Matriks Baris (Vektor Baris)");
  if (cols === 1) byOrder.push("Matriks Kolom (Vektor Kolom)");
  if (rows > 1 && cols > rows) byOrder.push("Matriks Datar");
  if (cols > 1 && rows > cols) byOrder.push("Matriks Tegak");

  const allZero = A.every((r) => r.every((v) => Math.abs(v) < EPSILON));
  if (allZero) byElements.push("Matriks Nol");

  if (rows === cols && rows >= 1) {
    let offDiagZero = true;
    let diagNonZero = false;
    let diagValues = [];
    let allBelowZero = true;
    let allAboveZero = true;
    let symmetric = true;
    let offDiagOpposite = true;
    let diagAllZero = true;

    for (let i = 0; i < rows; i++) {
      diagValues.push(A[i][i]);
      if (Math.abs(A[i][i]) >= EPSILON) {
        diagNonZero = true;
        diagAllZero = false;
      }
      for (let j = 0; j < cols; j++) {
        if (i !== j) {
          if (Math.abs(A[i][j]) >= EPSILON) offDiagZero = false;
          if (Math.abs(A[i][j] - A[j][i]) >= EPSILON) symmetric = false;
          if (Math.abs(A[i][j] + A[j][i]) >= EPSILON) offDiagOpposite = false;
        }
        if (i > j && Math.abs(A[i][j]) >= EPSILON) allBelowZero = false;
        if (i < j && Math.abs(A[i][j]) >= EPSILON) allAboveZero = false;
      }
    }

    if (offDiagZero && diagNonZero) {
      byElements.push("Matriks Diagonal");
      const first = diagValues[0];
      if (diagValues.every((v) => Math.abs(v - first) < EPSILON)) {
        byElements.push("Matriks Skalar");
        if (Math.abs(first - 1) < EPSILON) {
          byElements.push("Matriks Identitas");
        }
      }
    }
    if (rows >= 2 && allBelowZero && !allZero) {
      byElements.push("Matriks Segitiga Atas");
    }
    if (rows >= 2 && allAboveZero && !allZero) {
      byElements.push("Matriks Segitiga Bawah");
    }
    if (symmetric && rows >= 2) {
      byElements.push("Matriks Simetri");
    }
    if (offDiagOpposite && rows >= 2 && !allZero) {
      byElements.push(
        diagAllZero
          ? "Matriks Simetri Miring"
          : "Matriks Simetri Miring (elemen seberang berlawanan tanda)"
      );
    }
  }

  return { byOrder, byElements };
}

function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function toFraction(value, maxDen = 1000) {
  const v = cleanZero(value);
  if (!Number.isFinite(v)) return { num: NaN, den: 1, text: String(v), latex: String(v) };
  if (Math.abs(v - Math.round(v)) < EPSILON) {
    const n = Math.round(v);
    return { num: n, den: 1, text: String(n), latex: String(n) };
  }
  const sign = v < 0 ? -1 : 1;
  const absV = Math.abs(v);
  let bestNum = Math.round(absV);
  let bestDen = 1;
  let bestErr = Math.abs(absV - bestNum);

  for (let den = 1; den <= maxDen; den++) {
    const num = Math.round(absV * den);
    const err = Math.abs(absV - num / den);
    if (err < bestErr - 1e-12) {
      bestErr = err;
      bestNum = num;
      bestDen = den;
      if (err < 1e-9) break;
    }
  }

  const g = gcd(bestNum, bestDen);
  const num = sign * (bestNum / g);
  const den = bestDen / g;
  if (den === 1) {
    return { num, den: 1, text: String(num), latex: String(num) };
  }
  const text = `${num}/${den}`;
  const latex = num < 0 ? `-\\frac{${Math.abs(num)}}{${den}}` : `\\frac{${num}}{${den}}`;
  return { num, den, text, latex };
}

export function formatNumber(value, maxDecimals = 4) {
  const v = cleanZero(value);
  if (!Number.isFinite(v)) return String(v);
  if (Math.abs(v - Math.round(v)) < EPSILON) return String(Math.round(v));
  return Number(v.toFixed(maxDecimals)).toString();
}

export function matrixToLatex(A, { useFractions = false, brackets = "b" } = {}) {
  if (!validateMatrix(A)) return "";
  const env = brackets === "p" ? "pmatrix" : "bmatrix";
  const body = A.map((row) =>
    row
      .map((val) => (useFractions ? toFraction(val).latex : formatNumber(val)))
      .join(" & ")
  ).join(" \\\\ ");
  return `\\begin{${env}}${body}\\end{${env}}`;
}
