/**
 * MATRIX LEARNING — Konten Pembelajaran Terstruktur
 * Disusun berdasarkan materi Bab Matriks (A–F).
 * Catatan: Tidak mencantumkan nomor halaman atau referensi file sumber pada teks siswa.
 */

export const STUDY_GUIDE_STEPS = [
  {
    step: "01",
    title: "Baca Tujuan Pembelajaran",
    desc: "Pahami kompetensi yang akan dicapai pada setiap modul agar fokus belajarmu terarah sejak awal.",
    action: "#/tujuan",
    actionLabel: "Lihat Tujuan",
  },
  {
    step: "02",
    title: "Pelajari Materi Secara Berurutan",
    desc: "Mulai dari Modul 1 hingga Modul 6. Konsep di awal seperti ordo, jenis, dan operasi menjadi fondasi determinan dan invers.",
    action: "#/materi/1",
    actionLabel: "Mulai Modul 1",
  },
  {
    step: "03",
    title: "Amati Contoh dan Pembahasannya",
    desc: "Ikuti setiap langkah perhitungan tanpa melompat. Gunakan panel rumus dan catatan definisi untuk memastikan notasi tepat.",
    action: "#/materi/3",
    actionLabel: "Contoh Operasi",
  },
  {
    step: "04",
    title: "Coba Simulasi di Matrix Lab",
    desc: "Eksplorasi langsung penjumlahan, pengurangan, perkalian skalar, perkalian matriks, determinan, dan invers dengan angka pilihanmu sendiri.",
    action: "#/matrix-lab",
    actionLabel: "Buka Matrix Lab",
  },
  {
    step: "05",
    title: "Kerjakan Kuis Tiap Modul",
    desc: "Uji pemahamanmu setelah menyelesaikan satu modul. Baca umpan balik dan pembahasan pada setiap nomor.",
    action: "#/kuis",
    actionLabel: "Ke Kuis Modul",
  },
  {
    step: "06",
    title: "Tinjau Progres & Ulangi Bagian Lemah",
    desc: "Pantau persentase penyelesaian, bookmark materi penting, dan gunakan AI Tutor bila butuh petunjuk bertahap.",
    action: "#/progres",
    actionLabel: "Lihat Progres",
  },
  {
    step: "07",
    title: "Kerjakan Evaluasi Akhir",
    desc: "Selesaikan 20 soal latihan komprehensif untuk mengukur penguasaanmu terhadap seluruh bab matriks.",
    action: "#/evaluasi",
    actionLabel: "Mulai Evaluasi",
  },
];

export const LEARNING_OBJECTIVES_NOTE =
  "Tujuan pembelajaran berikut dirumuskan untuk modul digital MATRIX LEARNING berdasarkan cakupan subbab, definisi, contoh, dan latihan pada materi sumber (materi sumber tidak mencantumkan daftar tujuan pembelajaran secara eksplisit).";

export const LEARNING_OBJECTIVES = [
  {
    moduleId: 1,
    moduleTitle: "Pengertian dan Ordo Matriks",
    items: [
      "Menjelaskan pengertian matriks sebagai susunan bilangan (real atau imajiner) berdasarkan baris dan kolom.",
      "Mengubah data berbentuk tabel dalam kehidupan sehari-hari menjadi notasi matriks.",
      "Menentukan ordo matriks $(b \\times k)$, membaca indeks elemen $m_{b,k}$, serta membedakan matriks persegi dan persegi panjang.",
    ],
  },
  {
    moduleId: 2,
    moduleTitle: "Matriks Identitas dan Jenis-jenis Matriks",
    items: [
      "Membedakan matriks identitas untuk operasi penjumlahan/pengurangan (matriks nol) dan operasi perkalian (matriks I).",
      "Mengidentifikasi 5 jenis matriks berdasarkan ordonya (persegi, baris, kolom, datar, tegak).",
      "Mengidentifikasi 9 jenis matriks berdasarkan elemen penyusunnya (nol, diagonal, skalar, identitas, segitiga atas, segitiga bawah, transpose, simetri, simetri miring).",
    ],
  },
  {
    moduleId: 3,
    moduleTitle: "Penjumlahan dan Pengurangan Matriks",
    items: [
      "Menjelaskan syarat ordo yang sama pada operasi penjumlahan dan pengurangan matriks.",
      "Menghitung hasil penjumlahan dan pengurangan dua matriks elemen demi elemen.",
      "Menerapkan sifat-sifat operasi penjumlahan matriks dan menyelesaikan masalah kontekstual sederhana.",
    ],
  },
  {
    moduleId: 4,
    moduleTitle: "Perkalian Matriks",
    items: [
      "Menghitung perkalian matriks dengan bilangan skalar beserta sifat-sifatnya.",
      "Memeriksa syarat perkalian dua matriks (jumlah kolom matriks pertama = jumlah baris matriks kedua).",
      "Menghitung hasil perkalian dua matriks dan memahami bahwa perkalian matriks umumnya tidak bersifat komutatif.",
    ],
  },
  {
    moduleId: 5,
    moduleTitle: "Determinan Matriks",
    items: [
      "Menentukan determinan matriks persegi berordo 2 × 2 menggunakan rumus ad − bc.",
      "Menentukan determinan matriks persegi berordo 3 × 3 menggunakan Metode Sarrus.",
      "Menentukan determinan matriks persegi berordo 3 × 3 menggunakan Metode Kuantor (minor dan kofaktor).",
    ],
  },
  {
    moduleId: 6,
    moduleTitle: "Invers Matriks",
    items: [
      "Menjelaskan pengertian invers matriks persegi beserta sifat $PP^{-1} = P^{-1}P = I$.",
      "Menentukan matriks kofaktor dan adjoin $\\text{Adj}(P) = (K_{ij})^T$.",
      "Menghitung invers matriks persegi (2 × 2 dan 3 × 3) yang tidak singular (det ≠ 0) menggunakan rumus adjoin dan memverifikasi hasilnya.",
    ],
  },
];

export const CHAPTER_SUMMARY = [
  "Matriks adalah kumpulan bilangan (real atau imajiner) yang tersusun berdasarkan baris dan kolom dan membentuk persegi panjang. Banyaknya baris dan kolom disebut ordo $(b \\times k)$, dan masing-masing elemen memiliki kedudukan berbeda yang ditunjukkan oleh indeks.",
  "Matriks $M$ berordo $(b \\times k)$ memiliki elemen $m_{b,k}$. Jika $b = k$ maka terbentuk matriks persegi; jika $b > k$ atau $b < k$ maka terbentuk matriks persegi panjang.",
  "Operasi Penjumlahan Matriks $P + Q = R$ menjumlahkan elemen yang bersesuaian: $p_{bk} + q_{bk} = r_{bk}$. Matriks yang dioperasikan harus memiliki ordo yang sama.",
  "Sifat-sifat Operasi Penjumlahan: (1) Komutatif: $P + Q = Q + P$; (2) Asosiatif: $P + (Q + R) = (P + Q) + R$; (3) Identitas penjumlahan: $P + O = O + P = P$; (4) Transpose: $(P + Q)^T = P^T + Q^T$; (5) Invers penjumlahan: jika $P + Q = Q + P = O$, maka $Q = -P$.",
  "Operasi Pengurangan Matriks $P - Q = R$ mengurangkan elemen yang bersesuaian: $p_{bk} - q_{bk} = r_{bk}$. Matriks yang dioperasikan harus memiliki ordo yang sama.",
  "Determinan matriks, dinotasikan $\\det(P)$, merupakan selisih antara perkalian elemen-elemen diagonal primer dan sekunder (hanya untuk matriks persegi).",
  "Rumus Invers Matriks: jika $P$ adalah matriks persegi dengan $\\det(P) \\neq 0$, maka $P^{-1} = \\frac{1}{\\det(P)}\\text{Adj}(P)$, dengan $\\text{Adj}(P) = (K_{ij})^T$ adalah transpose dari matriks kuantor (kofaktor).",
];

export const MODULES = [
  {
    id: 1,
    code: "01",
    accent: "var(--accent-1)",
    title: "Pengertian dan Ordo Matriks",
    shortTitle: "Pengertian & Ordo",
    subtitle: "Mengenal cara menyusun data numerik ke dalam baris dan kolom, membaca indeks elemen, serta menentukan ukuran matriks.",
    duration: "10 menit",
    topics: ["Pengertian Matriks", "Tabel ke Matriks", "Ordo (b × k)", "Indeks Elemen"],
    labTab: "builder",
    objectives: LEARNING_OBJECTIVES[0].items,
    checkpoint: {
      question: "Sebuah matriks memiliki 3 baris dan 5 kolom. Berapakah ordo matriks tersebut dan bagaimana bentuknya?",
      options: [
        "Ordo 3 × 5, matriks persegi panjang",
        "Ordo 5 × 3, matriks persegi panjang",
        "Ordo 3 × 5, matriks persegi",
        "Ordo 15 × 1, matriks persegi",
      ],
      correctIndex: 0,
      explanation: "Ordo matriks selalu ditulis (banyak baris × banyak kolom) = 3 × 5. Karena b ≠ k (3 ≠ 5), matriks ini berbentuk persegi panjang.",
    },
    summary: [
      "Materi prasyarat matriks adalah sistem persamaan linier (SPL).",
      "Matriks ditulis dalam tanda kurung biasa ( ) atau kurung siku [ ].",
      "Ordo matriks ditulis b × k (b = jumlah baris, k = jumlah kolom).",
      "Setiap elemen $m_{b,k}$ memiliki posisi unik berdasarkan baris ke-$b$ dan kolom ke-$k$.",
    ],
    searchText: "pengertian matriks definisi 7.1 definisi 7.2 ordo baris kolom indeks elemen tabel jumlah mahasiswa tempat duduk sistem persamaan linier persegi panjang",
  },
  {
    id: 2,
    code: "02",
    accent: "var(--accent-2)",
    title: "Matriks Identitas dan Jenis-jenis Matriks",
    shortTitle: "Identitas & Jenis",
    subtitle: "Mengelompokkan matriks berdasarkan identitas operasi, ukuran ordo (5 jenis), serta pola elemen penyusunnya (9 jenis).",
    duration: "15 menit",
    topics: ["Matriks Identitas", "5 Jenis Berdasar Ordo", "9 Jenis Berdasar Elemen", "Transpose"],
    labTab: "builder",
    objectives: LEARNING_OBJECTIVES[1].items,
    checkpoint: {
      question: "Manakah yang merupakan matriks segitiga atas berordo 3 × 3?",
      options: [
        "Semua elemen di bawah diagonal utama bernilai 0",
        "Semua elemen di atas diagonal utama bernilai 0",
        "Semua elemen di luar diagonal bernilai 1",
        "Semua elemen pada matriks bernilai 0",
      ],
      correctIndex: 0,
      explanation: "Pada matriks segitiga atas, elemen-elemen nol berada di bawah diagonal utama (sehingga elemen tak-nol membentuk segitiga di bagian atas).",
    },
    summary: [
      "Identitas penjumlahan/pengurangan adalah matriks nol; identitas perkalian adalah matriks I (diagonal utama bernilai 1).",
      "Berdasarkan ordo: matriks persegi, baris, kolom, datar, dan tegak.",
      "Berdasarkan elemen: nol, diagonal, skalar, identitas, segitiga atas, segitiga bawah, transpose (Mᵀ), simetri, dan simetri miring.",
    ],
    searchText: "matriks identitas jenis matriks persegi baris kolom datar tegak nol diagonal skalar segitiga atas bawah transpose simetri miring vektor",
  },
  {
    id: 3,
    code: "03",
    accent: "var(--accent-3)",
    title: "Penjumlahan dan Pengurangan Matriks",
    shortTitle: "Penjumlahan & Pengurangan",
    subtitle: "Menjumlahkan dan mengurangkan matriks berordo sama elemen demi elemen, lengkap dengan sifat-sifatnya dan contoh kontekstual.",
    duration: "12 menit",
    topics: ["Operasi Penjumlahan", "Sifat-sifat Penjumlahan", "Operasi Pengurangan", "Aplikasi Tabel"],
    labTab: "addsub",
    objectives: LEARNING_OBJECTIVES[2].items,
    checkpoint: {
      question: "Diketahui P berordo 2 × 3 dan Q berordo 3 × 2. Apakah P + Q dapat dihitung?",
      options: [
        "Tidak dapat, karena ordo P dan Q tidak sama",
        "Dapat, hasilnya berordo 2 × 2",
        "Dapat, hasilnya berordo 3 × 3",
        "Dapat, karena jumlah total elemennya sama-sama 6",
      ],
      correctIndex: 0,
      explanation: "Syarat mutlak penjumlahan dan pengurangan matriks adalah memiliki ordo (jumlah baris dan jumlah kolom) yang sama persis, bukan sekadar total elemen yang sama.",
    },
    summary: [
      "Penjumlahan: $P + Q = R$ dengan $r_{bk} = p_{bk} + q_{bk}$.",
      "Pengurangan: $P - Q = R$ dengan $r_{bk} = p_{bk} - q_{bk}$.",
      "Kedua matriks wajib memiliki ordo yang sama.",
      "Penjumlahan matriks bersifat komutatif, asosiatif, memiliki identitas (O), dan invers penjumlahan (−P).",
    ],
    searchText: "penjumlahan pengurangan matriks definisi 7.3 definisi 7.4 sifat 7.1 komutatif asosiatif tabungan siswa bahan roti bolu kukus panggang contoh 7.1 7.2",
  },
  {
    id: 4,
    code: "04",
    accent: "var(--accent-4)",
    title: "Perkalian Matriks",
    shortTitle: "Perkalian Matriks",
    subtitle: "Memahami dua jenis perkalian: perkalian matriks dengan bilangan skalar serta perkalian dua matriks baris-kali-kolom.",
    duration: "15 menit",
    topics: ["Perkalian Skalar", "Sifat Skalar", "Perkalian Dua Matriks", "Sifat Perkalian"],
    labTab: "multiply",
    objectives: LEARNING_OBJECTIVES[3].items,
    checkpoint: {
      question: "Jika matriks A berordo 2 × 4 dan matriks B berordo 4 × 3, berapakah ordo matriks hasil AB?",
      options: [
        "2 × 3",
        "4 × 4",
        "3 × 2",
        "Tidak terdefinisi",
      ],
      correctIndex: 0,
      explanation: "Jumlah kolom A (4) sama dengan jumlah baris B (4), sehingga AB terdefinisi dan berordo (baris A × kolom B) = 2 × 3.",
    },
    summary: [
      "Perkalian skalar sP mengalikan setiap elemen matriks P dengan bilangan real s.",
      "Perkalian dua matriks $P_{a\\times b}$ dan $Q_{b\\times c}$ menghasilkan $PQ_{a\\times c}$.",
      "Perkalian matriks umumnya tidak komutatif (PQ ≠ QP).",
      "Jika PQ = O, tidak otomatis berarti P = O atau Q = O.",
    ],
    searchText: "perkalian matriks skalar dua matriks dot product baris kali kolom tidak komutatif pangkat sifat perkalian",
  },
  {
    id: 5,
    code: "05",
    accent: "var(--accent-5)",
    title: "Determinan Matriks",
    shortTitle: "Determinan Matriks",
    subtitle: "Menghitung determinan matriks persegi berordo 2 × 2, serta ordo 3 × 3 menggunakan Metode Sarrus dan Metode Kuantor (Kofaktor).",
    duration: "15 menit",
    topics: ["Definisi Determinan", "Determinan 2 × 2", "Metode Sarrus 3 × 3", "Metode Kuantor 3 × 3"],
    labTab: "determinant",
    objectives: LEARNING_OBJECTIVES[4].items,
    checkpoint: {
      question: "Berapakah determinan matriks A = [[4, 2], [3, 5]]?",
      options: [
        "14",
        "26",
        "−14",
        "2",
      ],
      correctIndex: 0,
      explanation: "det(A) = (4 × 5) − (2 × 3) = 20 − 6 = 14.",
    },
    summary: [
      "Determinan hanya dimiliki matriks persegi (b × b).",
      "Ordo 2 × 2: det(P) = ad − bc.",
      "Ordo 3 × 3 (Sarrus): salin 2 kolom pertama, lalu jumlahkan 3 diagonal utama dikurangi 3 diagonal sekunder.",
      "Ordo 3 × 3 (Kuantor/Kofaktor): pilih satu baris/kolom, hitung minor $R_{ij}$ dan kofaktor $K_{ij} = (-1)^{i+j}\\det(R_{ij})$.",
    ],
    searchText: "determinan matriks definisi 7.5 ad - bc sarrus kuantor kofaktor minor sub matriks ekspansi baris diagonal primer sekunder",
  },
  {
    id: 6,
    code: "06",
    accent: "var(--accent-6)",
    title: "Invers Matriks",
    shortTitle: "Invers Matriks",
    subtitle: "Menentukan kebalikan matriks persegi menggunakan determinan dan adjoin (transpose kofaktor), lengkap dengan rangkuman bab.",
    duration: "15 menit",
    topics: ["Definisi Invers", "Matriks Adjoin", "Invers 2 × 2 & 3 × 3", "Rangkuman Bab"],
    labTab: "inverse",
    objectives: LEARNING_OBJECTIVES[5].items,
    checkpoint: {
      question: "Kapan sebuah matriks persegi P TIDAK memiliki invers?",
      options: [
        "Ketika det(P) = 0 (matriks singular)",
        "Ketika det(P) < 0",
        "Ketika det(P) = 1",
        "Ketika semua elemennya positif",
      ],
      correctIndex: 0,
      explanation: "Karena rumus invers memuat pembagian 1 / det(P), matriks tidak memiliki invers jika det(P) = 0 (pembagian dengan nol tidak terdefinisi).",
    },
    summary: [
      "Matriks invers P⁻¹ memenuhi PP⁻¹ = P⁻¹P = I.",
      "Rumus umum: P⁻¹ = (1 / det(P)) · Adj(P), dengan syarat det(P) ≠ 0.",
      "Adjoin adalah transpose dari matriks kofaktor/kuantor: $\\text{Adj}(P) = (K_{ij})^T$.",
      "Untuk ordo 2 × 2, tukar elemen diagonal utama dan balik tanda elemen diagonal lainnya untuk memperoleh adjoin.",
    ],
    searchText: "invers matriks adjoin kofaktor transpose singular identitas rangkuman bab P^-1 Adj(P)",
  },
];

export const MATRIX_TYPES_ORDER = [
  {
    name: "Matriks Persegi",
    rule: "Ordo b × b (b = k)",
    desc: "Memiliki banyaknya baris sama dengan banyaknya kolom. Sering disebut matriks persegi berordo b.",
    latex: "A = \\begin{bmatrix} 2 & 7 \\\\ 5 & 4 \\end{bmatrix},\\quad B = \\begin{bmatrix} 4 & 3 & 8 \\\\ 2 & 1 & 6 \\\\ 5 & 3 & 7 \\end{bmatrix}",
  },
  {
    name: "Matriks Baris",
    rule: "Ordo 1 × k",
    desc: "Hanya memiliki 1 baris dan k kolom. Sering juga disebut sebagai vektor baris.",
    latex: "D = \\begin{bmatrix} 3 & 6 \\end{bmatrix},\\quad E = \\begin{bmatrix} 4 & 1 & 6 \\end{bmatrix},\\quad F = \\begin{bmatrix} 5 & 2 & 8 & 1 \\end{bmatrix}",
  },
  {
    name: "Matriks Kolom",
    rule: "Ordo b × 1",
    desc: "Memiliki b baris dan hanya 1 kolom. Sering juga disebut sebagai vektor kolom.",
    latex: "G = \\begin{bmatrix} 5 \\\\ 8 \\end{bmatrix},\\quad F = \\begin{bmatrix} 1 \\\\ 4 \\\\ 7 \\end{bmatrix},\\quad H = \\begin{bmatrix} 4 \\\\ 3 \\\\ 1 \\\\ 5 \\end{bmatrix}",
  },
  {
    name: "Matriks Datar",
    rule: "k > b dengan b > 1",
    desc: "Hampir serupa matriks baris, tetapi jumlah baris lebih dari 1 dan banyaknya kolom lebih banyak daripada baris.",
    latex: "I = \\begin{bmatrix} 3 & 5 & 7 \\\\ 4 & 6 & 8 \\end{bmatrix},\\quad J = \\begin{bmatrix} 2 & 5 & 6 & 8 \\\\ 4 & 3 & 1 & 6 \\\\ 5 & 7 & 8 & 4 \\end{bmatrix}",
  },
  {
    name: "Matriks Tegak",
    rule: "b > k dengan k > 1",
    desc: "Memiliki banyaknya baris lebih banyak daripada banyaknya kolom, dengan jumlah kolom lebih dari 1.",
    latex: "L = \\begin{bmatrix} 2 & 3 \\\\ 4 & 5 \\\\ 6 & 7 \\end{bmatrix},\\quad M = \\begin{bmatrix} 1 & 3 & 5 \\\\ 2 & 4 & 6 \\\\ 3 & 5 & 7 \\\\ 4 & 6 & 8 \\end{bmatrix}",
  },
];

export const MATRIX_TYPES_ELEMENTS = [
  {
    name: "Matriks Nol",
    rule: "Semua elemen = 0",
    desc: "Matriks yang seluruh elemen penyusunnya adalah nol (0).",
    latex: "A = \\begin{bmatrix} 0 & 0 \\\\ 0 & 0 \\end{bmatrix},\\quad B = \\begin{bmatrix} 0 & 0 \\\\ 0 & 0 \\\\ 0 & 0 \\end{bmatrix}",
  },
  {
    name: "Matriks Diagonal",
    rule: "Persegi, non-nol di diagonal",
    desc: "Matriks persegi berordo b × b yang memiliki nilai selain nol pada diagonal dan nol di luar diagonal. (Catatan baku: diagonal yang dimaksud pada operasi lanjutan adalah diagonal utama).",
    latex: "C = \\begin{bmatrix} 2 & 0 & 0 \\\\ 0 & 6 & 0 \\\\ 0 & 0 & 3 \\end{bmatrix}",
  },
  {
    name: "Matriks Skalar",
    rule: "Diagonal bernilai sama",
    desc: "Hampir mirip dengan matriks diagonal, pembedanya adalah semua nilai pada diagonalnya sama besar.",
    latex: "E = \\begin{bmatrix} 6 & 0 & 0 \\\\ 0 & 6 & 0 \\\\ 0 & 0 & 6 \\end{bmatrix}",
  },
  {
    name: "Matriks Identitas",
    rule: "Diagonal utama = 1",
    desc: "Matriks diagonal yang seluruh elemen diagonal utamanya bernilai 1, biasanya dilambangkan I.",
    latex: "G = \\begin{bmatrix} 1 & 0 & 0 \\\\ 0 & 1 & 0 \\\\ 0 & 0 & 1 \\end{bmatrix},\\quad I = \\begin{bmatrix} 1 & 0 & 0 & 0 \\\\ 0 & 1 & 0 & 0 \\\\ 0 & 0 & 1 & 0 \\\\ 0 & 0 & 0 & 1 \\end{bmatrix}",
  },
  {
    name: "Matriks Segitiga Atas",
    rule: "Nol di bawah diagonal",
    desc: "Matriks persegi yang memiliki elemen nol pada seluruh posisi di bawah diagonal utama.",
    latex: "J = \\begin{bmatrix} 3 & 8 & 1 \\\\ 0 & 5 & 7 \\\\ 0 & 0 & 9 \\end{bmatrix}",
  },
  {
    name: "Matriks Segitiga Bawah",
    rule: "Nol di atas diagonal",
    desc: "Matriks persegi yang posisi elemen nolnya berada di atas diagonal utama.",
    latex: "L = \\begin{bmatrix} 3 & 0 & 0 \\\\ 7 & 5 & 0 \\\\ 1 & 8 & 9 \\end{bmatrix}",
  },
  {
    name: "Matriks Transpose",
    rule: "Simbol Mᵀ",
    desc: "Matriks yang terbentuk dengan mengubah posisi elemen baris menjadi kolom (atau kolom menjadi baris).",
    latex: "L = \\begin{bmatrix} 3 & 0 & 0 \\\\ 7 & 5 & 0 \\\\ 1 & 8 & 9 \\end{bmatrix} \\implies L^T = \\begin{bmatrix} 3 & 7 & 1 \\\\ 0 & 5 & 8 \\\\ 0 & 0 & 9 \\end{bmatrix}",
  },
  {
    name: "Matriks Simetri",
    rule: "$m_{ij} = m_{ji}$",
    desc: "Matriks persegi di mana elemen selain diagonal yang berhadapan bernilai sama (dicerminkan melalui diagonal utama).",
    latex: "N = \\begin{bmatrix} 1 & 2 & 3 \\\\ 2 & 5 & 6 \\\\ 3 & 6 & 1 \\end{bmatrix}",
  },
  {
    name: "Matriks Simetri Miring",
    rule: "Berseberangan berlawanan tanda",
    desc: "Elemen yang berseberangan terhadap diagonal memiliki tanda yang berlawanan (contoh pada materi: $m_{ij} = -m_{ji}$). Pada definisi baku lanjutan, diagonal utamanya bernilai 0 sehingga $A^T = -A$.",
    latex: "O = \\begin{bmatrix} 1 & 2 & -3 \\\\ -2 & 5 & 6 \\\\ 3 & -6 & 1 \\end{bmatrix}",
  },
];

export const SEARCH_INDEX = [
  ...MODULES.map((m) => ({
    title: `Modul ${m.code}: ${m.title}`,
    category: "Materi",
    route: `#/materi/${m.id}`,
    snippet: m.subtitle,
    keywords: `${m.title} ${m.topics.join(" ")} ${m.searchText}`.toLowerCase(),
  })),
  { title: "Matrix Lab — Kalkulator & Visualisasi", category: "Alat", route: "#/matrix-lab", snippet: "Matrix Builder, penjumlahan, pengurangan, skalar, perkalian, determinan, dan invers interaktif.", keywords: "matrix lab kalkulator simulasi builder tambah kurang kali sarrus invers" },
  { title: "Flashcard 3D (16 Kartu)", category: "Permainan", route: "#/flashcard", snippet: "Kartu bolak-balik interaktif untuk menghafal definisi, jenis matriks, dan rumus sambil mengumpulkan XP.", keywords: "flashcard kartu hafalan 3d main xp" },
  { title: "Kuis Per Modul", category: "Latihan", route: "#/kuis", snippet: "Kuis formatif dengan penilaian otomatis dan pembahasan untuk setiap modul.", keywords: "kuis tes formatif latihan soal nilai" },
  { title: "Evaluasi Akhir (20 Soal)", category: "Evaluasi", route: "#/evaluasi", snippet: "20 soal latihan komprehensif mencakup seluruh materi matriks.", keywords: "evaluasi akhir ujian 20 soal latihan adjoin" },
  { title: "Progres Belajar & Pencapaian", category: "Dashboard", route: "#/progres", snippet: "Pantau modul selesai, skor kuis, bookmark, dan badge pencapaian lokal.", keywords: "progres skor bookmark badge achievement pencapaian reset" },
  { title: "AI Tutor", category: "Bantuan", route: "#/ai-tutor", snippet: "Tanyakan konsep, langkah penyelesaian, atau minta petunjuk bertahap.", keywords: "ai tutor asisten tanya bantuan chatbot" },
  { title: "Petunjuk Belajar", category: "Panduan", route: "#/petunjuk", snippet: "7 langkah alur belajar mandiri yang disarankan.", keywords: "petunjuk panduan cara belajar alur" },
  { title: "Tujuan Pembelajaran", category: "Panduan", route: "#/tujuan", snippet: "Daftar kompetensi untuk setiap modul pembelajaran matriks.", keywords: "tujuan pembelajaran kompetensi capaian" },
];
