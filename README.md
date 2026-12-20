# MATRIX LEARNING

**Tagline:** *Understand. Explore. Master.*

Website pembelajaran mandiri interaktif berbahasa Indonesia untuk materi **Matriks**, dibangun menggunakan **HTML5, CSS3 murni, dan JavaScript Vanilla (ES Modules)** — tanpa framework frontend — serta backend **Node.js + Express** untuk melayani file statis dan endpoint **AI Tutor** yang aman.

## Fitur Utama

- **Beranda & Dashboard Pembelajaran:** Hero interaktif dengan matriks 3×3 yang dapat diklik, ringkasan fitur, peta 6 modul, dan ringkasan progres lokal.
- **Petunjuk Belajar & Tujuan Pembelajaran:** Alur 7 langkah belajar mandiri serta rumusan tujuan pembelajaran per modul.
- **6 Modul Materi Interaktif:**
  1. Pengertian dan Ordo Matriks (eksplorer indeks elemen 5×8 & diagram ordo SVG)
  2. Matriks Identitas dan Jenis-jenis Matriks (filter 5 jenis berdasar ordo & 9 jenis berdasar elemen)
  3. Penjumlahan dan Pengurangan Matriks (tabel kontekstual, definisi, sifat-sifat, dan contoh bertahap)
  4. Perkalian Matriks (skalar & dua matriks dengan visualisasi sorotan baris × kolom)
  5. Determinan Matriks (2×2, 3×3 Metode Sarrus dengan diagram SVG, & 3×3 Metode Kuantor/Kofaktor)
  6. Invers Matriks (definisi, adjoin, rumus invers 2×2 & 3×3, serta rangkuman lengkap 7 poin)
- **Matrix Lab:** Matrix Builder & klasifikasi otomatis, penjumlahan/pengurangan, perkalian skalar, perkalian matriks (dengan sorotan dot product baris/kolom), determinan (2×2, 3×3 Sarrus & Kuantor), dan invers (dengan pecahan eksak & verifikasi $A \cdot A^{-1} = I$).
- **Kuis Modul:** 6 kuis formatif (total 30 soal campuran: pilihan ganda, benar/salah, numerik) dengan koreksi otomatis dan pembahasan.
- **Evaluasi Akhir:** 20 soal latihan komprehensif sesuai urutan dan data soal sumber (3 soal terbuka dengan rubrik mandiri + 17 soal objektif dinilai otomatis).
- **Flashcard 3D Interaktif:** 16 kartu bolak-balik (bisa difilter per modul & diacak) untuk menghafal definisi, jenis matriks, sifat, dan rumus sambil mengumpulkan XP.
- **Gamifikasi & Maskot Maxi:** Maskot robot matriks *Maxi* dengan 4 ekspresi, sistem XP & 5 level (*Penjelajah Baru* hingga *Legenda Matriks*), 10 badge pencapaian, efek confetti, serta toggle efek suara ceria.
- **Progres Lokal, Bookmark & Pencarian:** Tersimpan di `localStorage`, dilengkapi mode terang/gelap, mode fokus, pencarian cepat (`Ctrl+K`), dan tombol reset dengan konfirmasi.
- **AI Tutor & Robot Lisan Maxi:** Asisten robot digital beranimasi (*mendengar, berpikir, berbicara*) yang mendukung **tanya lisan** (Web Speech API `id-ID`) dan **jawab lisan** (Text-to-Speech), terhubung ke backend `POST /api/ai-tutor` menggunakan **Google Gemini Free Tier** (`@google/genai`), lengkap dengan widget mengambang *"Tanya Maxi"* di setiap halaman.

## Teknologi

- **Frontend:** HTML5, CSS3 murni (Grid, Flexbox, Custom Properties), JavaScript Vanilla (ES Modules), SVG inline, KaTeX.
- **Backend:** Node.js, Express, `dotenv`, `openai`.
- **Testing:** `node:test` dan `node:assert/strict`.

## Cara Menjalankan

```bash
# 1. Instal dependensi backend
npm install

# 2. (Opsional) Konfigurasi AI Tutor (Google Gemini Free Tier)
copy .env.example .env
# Edit .env lalu isi GEMINI_API_KEY (gratis di Google AI Studio)

# 3. Jalankan server lokal
npm start
```

Buka browser di `http://localhost:3000`.

## Pengujian

```bash
npm test
```

## Dokumentasi Tambahan

- `docs/setup-guide.md` — Panduan instalasi, konfigurasi `.env`, dan endpoint backend.
- `docs/content-mapping.md` — Pemetaan konten internal dan catatan anomali sumber.
- `docs/mathematical-validation.md` — Verifikasi numerik contoh materi dan 20 soal evaluasi akhir.
