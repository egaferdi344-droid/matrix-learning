# Validasi Matematika (Mathematical Validation)

Dokumen ini mencatat verifikasi numerik seluruh contoh materi dan 20 soal latihan menggunakan modul `public/js/matrix.js` (Node.js) serta aturan toleransi numerik yang diterapkan.

## 1. Aturan Validasi & Toleransi Numerik

- Toleransi perbandingan floating-point: `EPSILON = 1e-9`.
- Nilai dengan `|v| < EPSILON` dibersihkan menjadi `0` untuk menghindari `-0`.
- Perhitungan invers selalu menyimpan presisi penuh (tanpa pembulatan dini), ditampilkan sebagai pecahan eksak (`toFraction`, penyebut maks. 1000) atau desimal terformat (`formatNumber`).
- Setiap invers yang dihasilkan diverifikasi dengan `areMatricesEqual(A * A^-1, I, EPSILON)`.
- Matriks singular (`|det(A)| < EPSILON`) dan matriks non-persegi ditolak dengan pesan error informatif.

## 2. Verifikasi Contoh Materi

| Contoh | Operasi | Hasil Terverifikasi | Status |
|---|---|---|---|
| Contoh 7.1 | $P + Q$ | $\begin{bmatrix}5&8\\6&6\end{bmatrix}$ | Valid |
| Tabel 7.6–7.8 | Bahan sisa bolu | $\begin{bmatrix}40&10\\100&15\\75&20\end{bmatrix}$ | Valid |
| Contoh 7.2 | $P - Q$ | $\begin{bmatrix}-1&0\\-4&4\end{bmatrix}$ | Valid |
| Perkalian skalar | $3P$ | $\begin{bmatrix}6&12\\3&15\end{bmatrix}$ | Valid |
| Perkalian matriks | $PQ$ ($2\times 2 \cdot 2\times 3$) | $\begin{bmatrix}6&7&8\\9&8&7\end{bmatrix}$ | Valid |
| Determinan $2\times 2$ | $\det(H)$ | $5$ | Valid |
| Determinan $3\times 3$ (Sarrus) | $\det(R)$ | $10 - 12 = -2$ | Valid (dengan matriks $R$ yang lengkap) |
| Determinan $3\times 3$ (Kuantor) | $\det(R)$ | $1(1) + 2(-1) + 1(-1) = -2$ | Valid |
| Invers $2\times 2$ | $H^{-1}$ | $\frac{1}{5}\begin{bmatrix}3&-1\\-1&2\end{bmatrix}$ | Valid ($H H^{-1} = I$) |

## 3. Verifikasi Kunci Jawaban Evaluasi Akhir (Latihan 1–20)

| No | Ringkasan Soal | Hasil Terverifikasi | Catatan |
|---|---|---|---|
| 1 | Contoh matriks $2\times 2$ sehari-hari | Soal terbuka (cek ordo $2\times 2$) | Dinilai mandiri dengan rubrik |
| 2 | Contoh matriks $3\times 3$ sehari-hari | Soal terbuka (cek ordo $3\times 3$) | Dinilai mandiri dengan rubrik |
| 3 | Contoh matriks $3\times 2$ sehari-hari | Soal terbuka (cek ordo $3\times 2$) | Dinilai mandiri dengan rubrik |
| 4 | $US = T \implies S+T+U$ | $\begin{bmatrix}23/4 & 5/2\\ 21/4 & 17/2\end{bmatrix}$ | $\det(S)=4$, $U = TS^{-1} = \begin{bmatrix}7/4&-1/2\\1/4&1/2\end{bmatrix}$ |
| 5 | $PQ = I$, nilai $a - b$ | $23/2 = 11.5$ | Salah cetak sumber `p-q`; $a=9/2, b=-7$ |
| 6 | $\det(F)$ | $2$ | Sarrus / kofaktor |
| 7 | $\det(G)$ | $0$ | Matriks simetri miring ordo ganjil |
| 8 | $P^2 - 2P + I$ | $\begin{bmatrix}0&0\\4&4\end{bmatrix}$ | $(P-I)^2$ |
| 9 | $W^{-1}$ | $\begin{bmatrix}2 & 3/2\\ 1 & 1\end{bmatrix}$ | $\det(W) = 2$ |
| 10 | $\det((FG)^{-1})$ | $1$ | $\det(F)=1, \det(G)=1 \implies \det(FG)=1$ |
| 11 | $V^{-1}$ | $\begin{bmatrix}44/183 & -14/61 & 13/183\\ -59/183 & 16/61 & 20/183\\ 23/183 & 1/61 & -14/183\end{bmatrix}$ | $\det(V) = -183$, terverifikasi $VV^{-1}=I$ |
| 12 | $\det(H)$ | $5$ | Sarrus / kofaktor |
| 13 | Nilai $a, b$ dari kesamaan matriks | $a = 17/5, b = 6/5$ | Salah cetak sumber `2y` untuk `2b` |
| 14 | Nilai $s, t$ | $s = 4, t = -6$ | $3s = s+8$, $-5t = 30$ |
| 15 | $KL$ | $\begin{bmatrix}14\\12\end{bmatrix}$ | $(2\times 3)(3\times 1) = 2\times 1$ |
| 16 | $JK$ | Tidak terdefinisi | $J$ ($3\times 2$), $K$ ($3\times 1$); kolom $J \neq$ baris $K$ |
| 17 | $a + b + c$ | $6$ | $a=2, b=7, c=-3$ |
| 18 | $P^{-1}$ | $\begin{bmatrix}17/32 & 7/16 & -5/32\\ 9/32 & -1/16 & 3/32\\ 3/32 & 5/16 & 1/32\end{bmatrix}$ | $\det(P) = -32$, terverifikasi $PP^{-1}=I$ |
| 19 | $Q^{-1}$ | $\begin{bmatrix}5/46 & 15/46 & 7/46\\ -4/23 & 11/23 & -1/23\\ 3/46 & 9/46 & -5/46\end{bmatrix}$ | $\det(Q) = -46$, terverifikasi $QQ^{-1}=I$ |
| 20 | $\text{Adj}(Y)$ | $\begin{bmatrix}11 & 1 & -3\\ 16 & 2 & -5\\ -10 & -1 & 3\end{bmatrix}$ | Transpose matriks kofaktor ($\det(Y)=1$) |
