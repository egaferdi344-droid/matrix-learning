import test from "node:test";
import assert from "node:assert/strict";
import {
  EPSILON,
  validateMatrix,
  isSquare,
  getOrder,
  identityMatrix,
  zeroMatrix,
  transposeMatrix,
  addMatrices,
  subtractMatrices,
  multiplyByScalar,
  multiplyMatrices,
  multiplyMatricesDetailed,
  determinant2x2,
  determinant3x3Sarrus,
  determinant3x3Cofactor,
  determinant,
  cofactorMatrix,
  adjointMatrix,
  inverseMatrix,
  areMatricesEqual,
  classifyMatrix,
  toFraction,
} from "../public/js/matrix.js";

test("validateMatrix menolak input tidak valid dan ragged array", () => {
  assert.equal(validateMatrix([]), false);
  assert.equal(validateMatrix([[]]), false);
  assert.equal(validateMatrix(null), false);
  assert.equal(validateMatrix("abc"), false);
  assert.equal(validateMatrix([[1, 2], [3]]), false);
  assert.equal(validateMatrix([[1, NaN], [3, 4]]), false);
  assert.equal(validateMatrix([[1, Infinity], [3, 4]]), false);
  assert.equal(validateMatrix([[1, "2"], [3, 4]]), false);
  assert.equal(validateMatrix([[1, 2], [3, 4]]), true);
});

test("getOrder, isSquare, identityMatrix, zeroMatrix, transposeMatrix", () => {
  assert.deepEqual(getOrder([[1, 2, 3], [4, 5, 6]]), { rows: 2, cols: 3 });
  assert.equal(isSquare([[1, 2], [3, 4]]), true);
  assert.equal(isSquare([[1, 2, 3], [4, 5, 6]]), false);
  assert.deepEqual(identityMatrix(3), [[1, 0, 0], [0, 1, 0], [0, 0, 1]]);
  assert.deepEqual(zeroMatrix(2, 3), [[0, 0, 0], [0, 0, 0]]);
  assert.deepEqual(
    transposeMatrix([[3, 0, 0], [7, 5, 0], [1, 8, 9]]),
    [[3, 7, 1], [0, 5, 8], [0, 0, 9]]
  );
});

test("addMatrices dan subtractMatrices ordo sama sesuai contoh sumber", () => {
  const P = [[2, 4], [1, 5]];
  const Q = [[3, 4], [5, 1]];
  assert.deepEqual(addMatrices(P, Q), [[5, 8], [6, 6]]);
  assert.deepEqual(subtractMatrices(P, Q), [[-1, 0], [-4, 4]]);
});

test("addMatrices dan subtractMatrices menolak ordo berbeda", () => {
  const A = [[1, 2], [3, 4]];
  const B = [[1, 2, 3], [4, 5, 6]];
  assert.throws(() => addMatrices(A, B), /Ordo matriks harus sama/);
  assert.throws(() => subtractMatrices(A, B), /Ordo matriks harus sama/);
});

test("multiplyByScalar menghitung perkalian skalar dengan benar", () => {
  const P = [[2, 4], [1, 5]];
  assert.deepEqual(multiplyByScalar(P, 3), [[6, 12], [3, 15]]);
  assert.deepEqual(multiplyByScalar(P, 0), [[0, 0], [0, 0]]);
  assert.throws(() => multiplyByScalar(P, NaN));
});

test("multiplyMatrices valid sesuai contoh sumber dan menolak ordo tidak sesuai", () => {
  const P = [[2, 1], [1, 2]];
  const Q = [[1, 2, 3], [4, 3, 2]];
  assert.deepEqual(multiplyMatrices(P, Q), [[6, 7, 8], [9, 8, 7]]);
  const detailed = multiplyMatricesDetailed(P, Q);
  assert.equal(detailed.steps.length, 6);
  assert.equal(detailed.steps[0].sum, 6);

  // Kasus Latihan 16: J (3x2) * K (3x1) tidak terdefinisi
  const J = [[4, 2], [2, 3], [3, 5]];
  const K = [[1], [1], [1]];
  assert.throws(() => multiplyMatrices(J, K), /Perkalian tidak terdefinisi/);
});

test("determinant 2x2 dan 3x3 (Sarrus & Kuantor/Kofaktor) serta determinan nol", () => {
  assert.equal(determinant2x2([[2, 1], [1, 3]]), 5);

  const R = [[1, 2, 1], [2, 1, 1], [3, 1, 2]];
  const sarrus = determinant3x3Sarrus(R);
  const cofactor = determinant3x3Cofactor(R);
  assert.equal(sarrus.value, -2);
  assert.equal(sarrus.posSum, 10);
  assert.equal(sarrus.negSum, 12);
  assert.equal(cofactor.value, -2);
  assert.equal(determinant(R), -2);

  // Determinan nol (matriks singular / simetri miring ganjil)
  assert.equal(determinant([[2, 4], [1, 2]]), 0);
  assert.equal(determinant([[0, 2, 3], [-2, 0, 4], [-3, -4, 0]]), 0);

  // Matriks bukan persegi ditolak
  assert.throws(() => determinant([[1, 2, 3], [4, 5, 6]]), /matriks persegi/);
});

test("inverseMatrix 2x2 dan 3x3 serta verifikasi A * A^-1 = I", () => {
  const H = [[2, 1], [1, 3]];
  const invH = inverseMatrix(H);
  assert.equal(invH.det, 5);
  assert.deepEqual(invH.adjoint, [[3, -1], [-1, 2]]);
  assert.equal(areMatricesEqual(invH.inverse, [[0.6, -0.2], [-0.2, 0.4]], EPSILON), true);
  assert.equal(areMatricesEqual(invH.verification, identityMatrix(2), EPSILON), true);

  const P = [[1, 2, -1], [0, -1, 3], [-3, 4, 5]];
  const invP = inverseMatrix(P);
  assert.equal(invP.det, -32);
  assert.equal(areMatricesEqual(invP.verification, identityMatrix(3), EPSILON), true);

  const Y = [[1, 0, 1], [2, 3, 7], [4, 1, 6]];
  assert.deepEqual(adjointMatrix(Y), [[11, 1, -3], [16, 2, -5], [-10, -1, 3]]);
});

test("inverseMatrix menolak matriks singular dan bukan persegi", () => {
  assert.throws(() => inverseMatrix([[2, 4], [1, 2]]), /singular/);
  assert.throws(() => inverseMatrix([[0, 2, 3], [-2, 0, 4], [-3, -4, 0]]), /singular/);
  assert.throws(() => inverseMatrix([[1, 2, 3], [4, 5, 6]]), /matriks persegi/);
});

test("classifyMatrix dan toFraction bekerja akurat", () => {
  const id = classifyMatrix(identityMatrix(3));
  assert.ok(id.byOrder.includes("Matriks Persegi"));
  assert.ok(id.byElements.includes("Matriks Identitas"));
  assert.ok(id.byElements.includes("Matriks Skalar"));
  assert.ok(id.byElements.includes("Matriks Diagonal"));

  assert.equal(toFraction(0.6).text, "3/5");
  assert.equal(toFraction(-0.2).latex, "-\\frac{1}{5}");
  assert.equal(toFraction(4).text, "4");
});
