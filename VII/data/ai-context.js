/**
 * MATRIX LEARNING — Konteks Materi Terverifikasi untuk AI Tutor (Server-Only)
 * Diekstrak dan diverifikasi dari materi Bab Matriks.
 * Tidak disajikan ke browser secara langsung.
 */

const CONTEXT_CHUNKS = [
  {
    moduleId: 1,
    title: "Modul 1: Pengertian dan Ordo Matriks",
    keywords: ["pengertian", "definisi", "matriks", "ordo", "baris", "kolom", "indeks", "elemen", "tabel", "mahasiswa", "tempat duduk", "spl", "persegi panjang", "prasyarat"],
    content: `Subbab A & B: Pengertian dan Ordo Matriks.
- Prasyarat: sistem persamaan linier (SPL). Matriks memudahkan mencari penyelesaian SPL.
- Tabel 7.1 (Jumlah Mahasiswa): Kelas A (L=12, P=16), Kelas B (L=16, P=14), Kelas C (L=15, P=15) -> matriks 3x2: [[12,16],[16,14],[15,15]].
- Aktivitas: tabel 5x8 nomor urut tempat duduk 40 siswa.
- Definisi 7.1: Matriks adalah kumpulan bilangan (real atau imajiner) yang tersusun berdasarkan baris dan kolom dan membentuk persegi panjang. Banyaknya baris dan kolom disebut ordo (b x k), b = banyak baris, k = banyak kolom. Masing-masing elemen memiliki kedudukan berbeda yang dilihat dari indeks.
- Definisi 7.2: Matriks M berordo (b x k) memiliki elemen m_{b,k}. Jika b = k -> matriks persegi; jika b > k atau b < k -> matriks persegi panjang.`,
  },
  {
    moduleId: 2,
    title: "Modul 2: Matriks Identitas dan Jenis-jenis Matriks",
    keywords: ["identitas", "jenis", "persegi", "baris", "kolom", "datar", "tegak", "nol", "diagonal", "skalar", "segitiga atas", "segitiga bawah", "transpose", "simetri", "miring", "vektor", "klasifikasi"],
    content: `Subbab C: Matriks Identitas dan Jenis Matriks.
- Identitas penjumlahan & pengurangan: matriks nol (semua elemen 0). Identitas perkalian: matriks persegi I dengan diagonal utama 1 dan elemen lain 0.
- 5 jenis berdasarkan ordo:
  a. Matriks persegi: ordo b x b (b = k).
  b. Matriks baris: ordo 1 x k (vektor baris).
  c. Matriks kolom: ordo b x 1 (vektor kolom).
  d. Matriks datar: b > 1 dan k > b.
  e. Matriks tegak: b > k dengan k > 1.
- 9 jenis berdasarkan elemen penyusun:
  a. Matriks nol: semua elemen 0.
  b. Matriks diagonal: matriks persegi dengan elemen tak-nol di diagonal.
  c. Matriks skalar: matriks diagonal dengan nilai diagonal sama.
  d. Matriks identitas: matriks diagonal dengan elemen diagonal 1.
  e. Matriks segitiga atas: elemen nol di bawah diagonal utama.
  f. Matriks segitiga bawah: elemen nol di atas diagonal utama.
  g. Matriks transpose (M^T): mengubah baris menjadi kolom atau kolom menjadi baris.
  h. Matriks simetri: elemen berhadapan terhadap diagonal sama.
  i. Matriks simetri miring: elemen berseberangan berlawanan tanda (catatan baku: diagonal utama 0 agar A^T = -A).`,
  },
  {
    moduleId: 3,
    title: "Modul 3: Penjumlahan dan Pengurangan Matriks",
    keywords: ["penjumlahan", "pengurangan", "tambah", "kurang", "jumlah", "selisih", "sifat", "komutatif", "asosiatif", "tabungan", "roti", "bolu", "kesamaan"],
    content: `Subbab D.1 & D.2: Penjumlahan dan Pengurangan Matriks.
- Definisi 7.3 (Penjumlahan): P + Q = R dengan p_{bk} + q_{bk} = r_{bk}. Syarat: ordo harus sama.
- Contoh 7.1: P=[[2,4],[1,5]], Q=[[3,4],[5,1]] -> P+Q = [[5,8],[6,6]].
- Sifat 7.1: (1) Komutatif P+Q = Q+P; (2) Asosiatif P+(Q+R) = (P+Q)+R; (3) Identitas P+O = O+P = P; (4) (P+Q)^T = P^T + Q^T; (5) Invers penjumlahan: jika P+Q = Q+P = O maka Q = -P.
- Definisi 7.4 (Pengurangan): P - Q = R dengan p_{bk} - q_{bk} = r_{bk}. Syarat: ordo harus sama.
- Contoh 7.2: P-Q = [[-1,0],[-4,4]].`,
  },
  {
    moduleId: 4,
    title: "Modul 4: Perkalian Matriks",
    keywords: ["perkalian", "kali", "skalar", "dot", "product", "komutatif", "pangkat", "distributif", "tidak terdefinisi"],
    content: `Subbab D.3: Perkalian Matriks.
- a. Perkalian skalar: sP mengalikan setiap elemen P dengan bilangan real s. Contoh: 3*[[2,4],[1,5]] = [[6,12],[3,15]]. Sifat: p(P+Q)=pP+pQ, q(P-Q)=qP-qQ, (p+q)P=pP+qP, (p-q)Q=pQ-qQ, (pq)P=p(qP), (pQ)^T=pQ^T.
- b. Perkalian dua matriks: syarat jumlah kolom P = jumlah baris Q. P_{a x b} * Q_{b x c} = PQ_{a x c}.
- Contoh: P=[[2,1],[1,2]], Q=[[1,2,3],[4,3,2]] -> PQ = [[6,7,8],[9,8,7]].
- Catatan penting: (1) PQ != QP (umumnya tidak komutatif); (2) P^2 = PP, P^3 = P^2 P untuk persegi; (3) PQ = O tidak berarti P = O atau Q = O.
- Sifat: P(QR)=(PQ)R, distributif kiri/kanan terhadap +/-, p(PQ)=(pP)Q=P(pQ), AI=IA=A.`,
  },
  {
    moduleId: 5,
    title: "Modul 5: Determinan Matriks",
    keywords: ["determinan", "det", "sarrus", "kuantor", "kofaktor", "minor", "ekspansi", "sub matriks", "diagonal", "singular"],
    content: `Subbab E: Determinan Matriks.
- Definisi 7.5: det(P) adalah selisih antara perkalian elemen diagonal primer dan sekunder. Hanya untuk matriks persegi (b x b).
- Ordo 2x2: P=[[a,b],[c,d]] -> det(P) = ad - bc. Contoh: H=[[2,1],[1,3]] -> det(H) = 6 - 1 = 5.
- Ordo 3x3 Metode Sarrus: untuk Q=[[a,b,c],[d,e,f],[g,h,i]], det(Q) = (aei + bfg + cdh) - (ceg + bdi + afh).
- Contoh R=[[1,2,1],[2,1,1],[3,1,2]] -> Sarrus: (2+6+2) - (3+8+1) = 10 - 12 = -2.
- Ordo 3x3 Metode Kuantor (Kofaktor): sub matriks (minor) R_{ij} dibentuk dengan menghapus baris i dan kolom j. Kofaktor K_{ij} = (-1)^{i+j} det(R_{ij}). Ekspansi baris 1: det(R) = r_{11}K_{11} + r_{12}K_{12} + r_{13}K_{13} = 1(1) + 2(-1) + 1(-1) = -2.`,
  },
  {
    moduleId: 6,
    title: "Modul 6: Invers Matriks",
    keywords: ["invers", "adjoin", "adj", "singular", "p^-1", "kebalikan", "identitas", "verifikasi", "rangkuman"],
    content: `Subbab F: Invers Matriks.
- Jika P dan Q matriks persegi dengan PQ = QP = I, maka P = Q^{-1} dan sebaliknya. PP^{-1} = P^{-1}P = I.
- Rumus: P^{-1} = (1 / det(P)) * Adj(P), dengan syarat det(P) != 0.
- Adjoin: Adj(P) = (K_{ij})^T adalah transpose dari matriks kofaktor/kuantor.
- Jika det(P) = 0, matriks disebut singular dan tidak memiliki invers.
- Contoh: H=[[2,1],[1,3]], Adj(H)=[[3,-1],[-1,2]], det(H)=5 -> H^{-1} = (1/5)[[3,-1],[-1,2]] = [[3/5,-1/5],[-1/5,2/5]].`,
  },
];

export function getRelevantLearningContext(message = "", moduleId = "") {
  const modNum = Number(moduleId);
  const activeChunk =
    Number.isInteger(modNum) && modNum >= 1 && modNum <= 6
      ? CONTEXT_CHUNKS.find((c) => c.moduleId === modNum) || null
      : null;

  const lower = String(message).toLowerCase();
  const scored = CONTEXT_CHUNKS.map((chunk) => {
    let score = 0;
    for (const kw of chunk.keywords) {
      if (lower.includes(kw)) score += kw.length > 5 ? 2 : 1;
    }
    return { chunk, score };
  }).sort((a, b) => b.score - a.score);

  if (activeChunk) {
    // Sertakan modul aktif + maksimal 1 modul terkait jika siswa menanyakan konsep lintas modul (mis. Sarrus saat di Invers)
    const crossMatch = scored.find((s) => s.chunk.moduleId !== activeChunk.moduleId && s.score >= 2);
    const picked = crossMatch ? [activeChunk, crossMatch.chunk] : [activeChunk];
    return picked.map((c) => `[${c.title}]\n${c.content}`).join("\n\n");
  }

  const top = scored.filter((s) => s.score > 0).slice(0, 2);
  const selected = top.length ? top.map((s) => s.chunk) : [CONTEXT_CHUNKS[0], CONTEXT_CHUNKS[3]];

  return selected.map((c) => `[${c.title}]\n${c.content}`).join("\n\n");
}
