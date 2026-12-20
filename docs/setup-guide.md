# Panduan Instalasi, Konfigurasi, dan Penggunaan — MATRIX LEARNING

## 1. Prasyarat

- **Node.js** versi 18 ke atas (diuji pada Node.js v26.15.1).
- **npm** (terpasang bersama Node.js).
- Browser modern (Chrome, Edge, Firefox, Safari).
- Koneksi internet untuk memuat font Google (Plus Jakarta Sans) dan KaTeX CDN (saat dibuka secara online).

## 2. Instalasi

Jalankan perintah berikut di folder root proyek:

```bash
npm install
```

## 3. Konfigurasi Environment (AI Tutor)

Fitur materi, Matrix Lab, kuis, evaluasi akhir, bookmark, pencarian, dan progres lokal **tetap berjalan penuh tanpa API key**.

Jika ingin mengaktifkan **AI Tutor & Robot Lisan Maxi** secara live menggunakan **Google Gemini API (Free Tier)**:

1. Buat API key gratis di Google AI Studio (`https://aistudio.google.com/apikey`).
2. Salin file `.env.example` menjadi `.env`:
   ```bash
   copy .env.example .env
   ```
3. Buka `.env` dan isi `GEMINI_API_KEY`:
   ```env
   GEMINI_API_KEY=AIzaSy-xxxx-isi-key-anda
   GEMINI_MODEL=gemini-3.5-flash-lite
   PORT=3000
   ```
   *(Opsional: jika lebih memilih OpenAI, Anda juga tetap dapat mengisi `OPENAI_API_KEY` dan `OPENAI_MODEL`.)*
4. **Keamanan:** Jangan pernah memasukkan `.env` ke Git atau menempelkan API key ke file di dalam folder `public/`. File `.env` sudah didaftarkan di `.gitignore`.

## 4. Menjalankan Aplikasi

Mode produksi/standar:

```bash
npm start
```

Mode pengembangan (auto-reload):

```bash
npm run dev
```

Lalu buka browser dan kunjungi:

```
http://localhost:3000
```

> Jangan membuka `public/index.html` langsung dengan protokol `file://` karena ES Modules dan endpoint backend (`/api/ai-tutor`) memerlukan server HTTP lokal.

## 5. Menjalankan Pengujian

```bash
npm test
```

## 6. Endpoint Backend

- `GET /api/health` — Cek status server.
- `GET /api/ai-tutor/status` — Mengecek apakah `OPENAI_API_KEY` dan `OPENAI_MODEL` sudah dikonfigurasi.
- `POST /api/ai-tutor` — Mengirim pertanyaan siswa (JSON: `{ "message": "...", "moduleId": "..." }`) dengan retrieval konteks materi di sisi server, validasi input (maks. 4000 karakter), rate limit sederhana per IP, dan timeout.
