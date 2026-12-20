/**
 * MATRIX LEARNING — Server Lokal (Node.js + Express)
 * Menyajikan file statis frontend Vanilla (HTML/CSS/JS) dan endpoint AI Tutor.
 */

import express from "express";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createAiTutorHandler, createAiTutorStatusHandler, createTtsHandler } from "./server/ai-tutor.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "20kb" }));

// Sajikan hanya modul data publik (ai-context.js tetap khusus server)
const allowedDataFiles = new Set(["learning-content.js", "quiz-data.js"]);
app.get("/data/:file", (req, res, next) => {
  const file = req.params.file;
  if (!allowedDataFiles.has(file)) {
    return res.status(404).end();
  }
  return res.sendFile(path.join(__dirname, "data", file), (err) => {
    if (err && !res.headersSent) next(err);
  });
});

// Hindari error log untuk favicon.ico yang tidak ada
app.get("/favicon.ico", (_req, res) => res.status(204).end());

// File statis frontend (HTML5, CSS3, JS Vanilla) — nonaktifkan cache agresif agar perubahan JS/CSS langsung terbaca
app.use(
  express.static(path.join(__dirname, "public"), {
    setHeaders(res, filePath) {
      if (/\.(html|js|css)$/i.test(filePath)) {
        res.setHeader("Cache-Control", "no-cache");
      }
    },
  })
);

// API Endpoints
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", app: "matrix-learning" });
});

app.get("/api/ai-tutor/status", createAiTutorStatusHandler());
app.post("/api/ai-tutor", createAiTutorHandler());
app.post("/api/tts", createTtsHandler());

// Fallback ke index.html untuk SPA
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api/") || res.headersSent) return next();
  return res.sendFile(path.join(__dirname, "public", "index.html"), (err) => {
    if (err && !res.headersSent) next(err);
  });
});

const port = Number(process.env.PORT) || 3000;
if (!process.env.VERCEL) {
  app.listen(port, () => {
    console.log(`MATRIX LEARNING berjalan di http://localhost:${port}`);
  });
}

export default app;
