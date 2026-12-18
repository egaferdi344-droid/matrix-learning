# Pemetaan Konten Internal (Content Mapping)

> **Catatan Internal:** Dokumen ini hanya digunakan untuk keperluan pengembangan, verifikasi, dan audit kesesuaian terhadap file PDF sumber (`source/materi-matriks.pdf` / `BAB VII.pdf`, 18 halaman, halaman buku 95–112). **Nomor halaman PDF dan keterangan asal file tidak ditampilkan pada antarmuka siswa.**

## 1. Struktur Bab Sumber

- **Judul Bab:** Bab 7 — MATRIKS (Kapita Selekta Matematika SMA)
- **Total Halaman:** 18 halaman PDF (nomor halaman cetak 95–112)
- **Tujuan Pembelajaran Resmi di PDF:** *Tidak dicantumkan secara eksplisit.* Oleh karena itu, tujuan pembelajaran pada website diberi label sebagai rumusan turunan untuk modul digital berdasarkan cakupan materi.

| Modul Website | Subbab PDF | Halaman PDF (Cetak) | Ringkasan Cakupan |
|---|---|---|---|
| **Modul 1:** Pengertian dan Ordo Matriks | A. Pengertian Matriks, B. Ordo Matriks | Hal. 1–3 (95–97) | Prasyarat SPL, Tabel 7.1 Jumlah Mahasiswa, aktivitas tabel 40 tempat duduk (5×8), Definisi 7.1, Definisi 7.2, konsep ordo $(b \times k)$ dan indeks elemen $m_{b,k}$, matriks persegi vs persegi panjang. |
| **Modul 2:** Matriks Identitas dan Jenis-jenis Matriks | C. Matriks Identitas dan Jenis Matriks | Hal. 3–7 (97–101) | Identitas penjumlahan (matriks nol) dan perkalian ($I$). 5 jenis matriks berdasarkan ordo (persegi, baris, kolom, datar, tegak). 9 jenis matriks berdasarkan elemen penyusun (nol, diagonal, skalar, identitas, segitiga atas, segitiga bawah, transpose, simetri, simetri miring). |
| **Modul 3:** Penjumlahan dan Pengurangan Matriks | D.1 Operasi Penjumlahan, D.2 Operasi Pengurangan | Hal. 8–12 (102–106) | Konteks Tabel 7.2–7.5 (tabungan siswa SMA/SMK), Definisi 7.3, Contoh 7.1, Sifat 7.1 (5 sifat). Konteks Tabel 7.6–7.8 (bahan roti bolu kukus & panggang), Definisi 7.4, Contoh 7.2. |
| **Modul 4:** Perkalian Matriks | D.3 Operasi Perkalian | Hal. 12–13 (106–107) | Perkalian matriks dengan skalar $sP$, contoh $s=3$, 6 sifat perkalian skalar. Perkalian dua matriks $P_{a\times b} Q_{b\times c} = PQ_{a\times c}$, contoh $2\times 2$ dengan $2\times 3$, 3 hal penting (tidak komutatif, pangkat, $PQ=O$), 7 sifat perkalian dua matriks. |
| **Modul 5:** Determinan Matriks | E. Determinan Matriks | Hal. 13–15 (107–109) | Definisi 7.5, determinan ordo $2\times 2$ ($ad-bc$, contoh $H$), determinan ordo $3\times 3$ dengan **Metode Sarrus** dan **Metode Kuantor** (sub matriks/minor & kofaktor $K_{ij} = (-1)^{i+j}\det(R_{ij})$, ekspansi baris pertama, contoh $R$). |
| **Modul 6:** Invers Matriks | F. Invers Matriks & Rangkuman | Hal. 15–17 (109–111) | Definisi invers ($PQ=QP=I$, $PP^{-1}=P^{-1}P=I$), rumus $P^{-1} = \frac{1}{\det(P)}\text{Adj}(P)$ dengan $\text{Adj}(P)=(K_{ij})^T$, contoh $H$ ordo $2\times 2$, penerapan $3\times 3$ (mendukung Latihan 11, 18, 19, 20), dan 7 poin rangkuman bab. |
| **Evaluasi Akhir** | Latihan (No. 1–20) | Hal. 17–18 (111–112) | 20 soal latihan: 3 soal terbuka kontekstual (no. 1–3) dan 17 soal komputasi/analisis (no. 4–20). |

## 2. Catatan Temuan & Anomali pada PDF Sumber

Seluruh anomali di bawah ditemukan saat membaca langsung halaman PDF dan ditangani secara transparan (lihat juga `docs/mathematical-validation.md`):

1. **Hal. 2 (cetak 96) — Tabel 40 nomor tempat duduk (5×8):** Angka `29` muncul dua kali (baris 3 kolom 8 dan baris 5 kolom 7), sementara angka `39` tidak muncul.
2. **Hal. 6 (cetak 100) — Contoh matriks diagonal ($D$) dan skalar ($F$):** PDF menampilkan contoh dengan elemen tak-nol pada diagonal sekunder (anti-diagonal). Secara baku di aljabar linear, matriks diagonal merujuk pada diagonal utama.
3. **Hal. 7 (cetak 101) — Contoh matriks simetri miring ($O, P$):** PDF menampilkan contoh dengan elemen diagonal utama tidak nol (mis. 1, 5, 1) dan elemen berseberangan berlawanan tanda. Secara baku, matriks simetri miring ($A^T = -A$) mensyaratkan diagonal utama bernilai nol.
4. **Hal. 8–9 (cetak 102–103) — Tabel 7.3 vs Tabel 7.4 (Tabungan Siswa):** Tabel 7.3 menulis SMK Bank Kelas X = `20`, namun Tabel 7.4 menghitung `20 + 30` dan Tabel 7.5 menghasilkan `50` (seharusnya `40` jika mengikuti `20`, atau data SMK Bank Kelas X sebenarnya `30`).
5. **Hal. 10 (cetak 104) — Sifat 7.1 poin 1:** PDF menulis `P + Q = Q + R` (salah cetak, seharusnya `P + Q = Q + P` untuk sifat komutatif). Pada Rangkuman hal. 16 sudah tertulis benar `P + Q = Q + P`? Ya, di hal. 16 masih tercetak `P + Q = Q + R`! Pada website ditampilkan benar `P + Q = Q + P`.
6. **Hal. 14 (cetak 108) — Metode Sarrus:** Gambar matriks $Q$ dan $R$ tidak tercetak (kosong) pada PDF, dan rumus tercetak `aei + bfg + hhc - ceg - bdi - fka` (salah cetak untuk `cdh` dan `afh`). Namun perhitungan angka `(1×1×2)+(2×1×3)+(2×1×1)-(1×1×3)-(2×2×2)-(1×1×1) = 10 - 12 = -2` cocok tepat dengan matriks $R = \begin{bmatrix}1&2&1\\2&1&1\\3&1&2\end{bmatrix}$ yang tercetak tepat di bawahnya pada Metode Kuantor.
7. **Hal. 17 (cetak 111) — Latihan No. 5:** Matriks $Q$ memuat variabel $a$ dan $b$, namun pertanyaan menulis `p - q` (salah cetak; dimaksudkan `a - b`).
8. **Hal. 18 (cetak 112) — Latihan No. 13:** Soal meminta nilai $a$ dan $b$, namun baris kedua matriks tercetak `-a + 2y` (salah cetak; dimaksudkan `-a + 2b`).
9. **Hal. 18 (cetak 112) — Latihan No. 16:** Matriks $J$ berordo $3\times 2$ dan $K$ berordo $3\times 1$. Karena kolom $J$ ($2$) $\neq$ baris $K$ ($3$), perkalian $JK$ **tidak terdefinisi**. Dijelaskan apa adanya kepada siswa sebagai latihan ketelitian syarat perkalian matriks.
