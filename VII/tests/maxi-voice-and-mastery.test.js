import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  MAXI_STATES,
  createMaxiVoiceSession,
  saveVoicePrefs,
  scoreIndonesianFemaleVoice,
  pickBestIndonesianVoice,
  isLikelySelfEcho,
  cleanMathTextForSpeech,
} from "../public/js/fun.js";

import {
  PROGRESS_SCHEMA_VERSION,
  createDefaultProgress,
  normalizeProgress,
  getModuleMastery,
  getAdaptiveRecommendation,
  getCompactLearningSummary,
  createProgressExportPayload,
  parseImportedProgress,
} from "../public/js/learning-engine.js";

import { getRelevantLearningContext } from "../data/ai-context.js";

/* ==========================================================================
   Mock Web Speech API untuk pengujian sistem suara & mikrofon Maxi
   ========================================================================== */

function createMockSpeechEnv() {
  const createdRecognizers = [];
  const spokenUtterances = [];

  class MockUtterance {
    constructor(text) {
      this.text = text;
      this.lang = "";
      this.rate = 1;
      this.pitch = 1;
      this.voice = null;
      this.onstart = null;
      this.onend = null;
      this.onerror = null;
    }
  }

  const synth = {
    speaking: false,
    pending: false,
    cancelledCount: 0,
    getVoices() {
      return [
        { name: "Google Bahasa Indonesia", lang: "id-ID", localService: false },
        { name: "Microsoft Ardi Online (Natural)", lang: "id-ID", localService: false },
        { name: "Microsoft Gadis Online (Natural)", lang: "id-ID", localService: false },
      ];
    },
    speak(utt) {
      spokenUtterances.push(utt);
      this.speaking = true;
      utt.onstart?.();
    },
    cancel() {
      // Sengaja TIDAK memicu onend untuk menguji bug macet saat cancel()
      this.speaking = false;
      this.pending = false;
      this.cancelledCount++;
    },
  };

  class MockRecognition {
    constructor() {
      this.started = false;
      this.stopped = false;
      this.aborted = false;
      this.onstart = null;
      this.onresult = null;
      this.onerror = null;
      this.onend = null;
      createdRecognizers.push(this);
    }
    start() {
      this.started = true;
      this.onstart?.();
    }
    stop() {
      this.stopped = true;
      this.started = false;
      this.onend?.();
    }
    abort() {
      this.aborted = true;
      this.started = false;
    }
    emitResult(transcript, isFinal) {
      const resultItem = [{ transcript }];
      resultItem.isFinal = isFinal;
      this.onresult?.({
        resultIndex: 0,
        results: [resultItem],
      });
    }
  }

  return { synth, MockUtterance, MockRecognition, createdRecognizers, spokenUtterances };
}

describe("Sistem Suara & State Machine Maxi", () => {
  it("memprioritaskan suara perempuan natural Indonesia dibanding suara laki-laki/cloud", () => {
    const voices = [
      { name: "Google Bahasa Indonesia", lang: "id-ID", localService: false },
      { name: "Microsoft Ardi Online (Natural)", lang: "id-ID", localService: false },
      { name: "Microsoft Gadis Online (Natural)", lang: "id-ID", localService: false },
      { name: "English US Female", lang: "en-US", localService: true },
    ];
    const best = pickBestIndonesianVoice(voices);
    assert.equal(best.name, "Microsoft Gadis Online (Natural)");
    assert.ok(scoreIndonesianFemaleVoice(voices[2]) > scoreIndonesianFemaleVoice(voices[1]));
    assert.equal(scoreIndonesianFemaleVoice(voices[3]), -1);
  });

  it("membersihkan tag [NAV:...] dan notasi matematika tanpa merusak kata ulang seperti sama-sama", () => {
    const raw = "Sama-sama! Yuk pelan-pelan hitung determinan $2\\times 2$, rumusnya $ad - bc = 5$. [NAV:#/materi/5|Buka Modul 5]";
    const clean = cleanMathTextForSpeech(raw);
    assert.ok(!clean.includes("[NAV:"));
    assert.ok(!clean.includes("Buka Modul 5"));
    assert.ok(clean.includes("Sama-sama"));
    assert.ok(clean.includes("pelan-pelan"));
    assert.ok(!clean.includes("Sama dikurangi sama"));
    assert.ok(clean.includes("kali"));
    assert.ok(clean.includes("dikurangi"));
    assert.ok(clean.includes("sama dengan"));
  });

  it("mendeteksi echo suara sendiri dalam jendela waktu pendek dan meloloskan pertanyaan siswa", () => {
    const recentSpoken = "Determinan matriks dua kali dua dihitung dengan mengalikan diagonal utama lalu dikurangi";
    assert.equal(isLikelySelfEcho("determinan matriks dua kali dua dihitung", recentSpoken, 2000), true);
    assert.equal(isLikelySelfEcho("bagaimana cara mencari invers matriks tiga kali tiga", recentSpoken, 2000), false);
    assert.equal(isLikelySelfEcho("determinan matriks dua kali dua dihitung", recentSpoken, 15000), false);
  });

  it("mengembalikan state ke IDLE dengan aman saat stopSpeech() dipanggil tanpa callback onend", () => {
    const env = createMockSpeechEnv();
    const session = createMaxiVoiceSession({
      synth: env.synth,
      UtteranceCtor: env.MockUtterance,
      RecognitionCtor: env.MockRecognition,
    });

    session.speak("Halo, ini tes suara Maxi.");
    assert.equal(session.getState(), MAXI_STATES.SPEAKING);

    session.stopSpeech();
    assert.equal(session.getState(), MAXI_STATES.IDLE);
    assert.equal(env.synth.cancelledCount >= 1, true);
  });

  it("mencegah dua mikrofon aktif bersamaan dan hanya mengirim transkrip FINAL", () => {
    const env = createMockSpeechEnv();
    const session = createMaxiVoiceSession({
      synth: env.synth,
      UtteranceCtor: env.MockUtterance,
      RecognitionCtor: env.MockRecognition,
    });

    // Jalankan wake mode dulu
    const wakeStarted = session.startWake({ onFinal() {} });
    assert.equal(wakeStarted, true);
    const wakeRec = env.createdRecognizers[0];
    assert.equal(wakeRec.started, true);

    // Lalu pengguna klik mikrofon manual -> wakeRec harus dihentikan!
    let interimSeen = "";
    let finalSeen = "";
    const manualStarted = session.startManualListening({
      onInterim: (t) => { interimSeen = t; },
      onFinal: (t) => { finalSeen = t; },
    });
    assert.equal(manualStarted, true);
    assert.equal(wakeRec.aborted || wakeRec.stopped, true);
    assert.equal(session.getState(), MAXI_STATES.LISTENING);

    const manualRec = env.createdRecognizers[1];
    // Hasil interim TIDAK boleh memicu onFinal
    manualRec.emitResult("apa itu matriks", false);
    assert.equal(interimSeen, "apa itu matriks");
    assert.equal(finalSeen, "");

    // Hasil final baru memicu onFinal saat selesai
    manualRec.emitResult("apa itu matriks identitas", true);
    manualRec.stop();
    assert.equal(finalSeen, "apa itu matriks identitas");
    // Kembalikan wakeModeEnabled ke false setelah tes selesai
    saveVoicePrefs({ wakeModeEnabled: false });
    assert.equal(session.getState(), MAXI_STATES.IDLE);
  });

  it("membiarkan wake mic tetap terbuka saat Maxi bicara (tanpa abort/chime) dan memblokir gema suara sendiri", () => {
    const env = createMockSpeechEnv();
    saveVoicePrefs({ wakeModeEnabled: true, ttsEngine: "browser" });
    const session = createMaxiVoiceSession({
      synth: env.synth,
      UtteranceCtor: env.MockUtterance,
      RecognitionCtor: env.MockRecognition,
    });

    const heard = [];
    session.startWake({ onFinal: (t) => heard.push(t) });
    const wakeRec = env.createdRecognizers[0];

    session.speak("Determinan matriks dua kali dua adalah ad dikurangi bc.");
    assert.equal(session.getState(), MAXI_STATES.SPEAKING);
    // Wake recognizer tidak di-abort saat bicara -> menghindari notif mic berulang
    assert.equal(wakeRec.aborted, false);
    assert.equal(env.createdRecognizers.length, 1);

    // Saat masih berbicara, suara apapun diabaikan (anti-loop)
    wakeRec.emitResult("determinan matriks dua kali dua", true);
    assert.equal(heard.length, 0);

    session.stopSpeech();
    assert.equal(session.getState(), MAXI_STATES.IDLE);
    assert.equal(session.isWakeListening(), true);
    saveVoicePrefs({ wakeModeEnabled: false });
  });

  it("mendukung createSpeechPipeline per kalimat secara berurutan dan pulih ke IDLE", () => {
    const env = createMockSpeechEnv();
    saveVoicePrefs({ ttsEngine: "browser" });
    const session = createMaxiVoiceSession({
      synth: env.synth,
      UtteranceCtor: env.MockUtterance,
      RecognitionCtor: env.MockRecognition,
    });

    let started = 0;
    let ended = 0;
    const pipeline = session.createSpeechPipeline({
      onStart: () => { started++; },
      onEnd: () => { ended++; },
    });

    pipeline.pushText("Baris arahnya mendatar.");
    assert.equal(session.getState(), MAXI_STATES.SPEAKING);
    assert.equal(started, 1);

    pipeline.pushText("Sedangkan kolom arahnya tegak.");
    pipeline.finishInput();

    // Selesaikan kedua utterance mock
    env.spokenUtterances[0].onend?.();
    assert.equal(env.spokenUtterances.length, 2);
    env.spokenUtterances[1].onend?.();

    assert.equal(ended, 1);
    assert.equal(session.getState(), MAXI_STATES.IDLE);
  });

  it("memulihkan wake mic otomatis ketika recognizer tertutup saat THINKING lalu kembali ke IDLE/ERROR", async () => {
    const env = createMockSpeechEnv();
    saveVoicePrefs({ wakeModeEnabled: true, ttsEngine: "browser" });
    const session = createMaxiVoiceSession({
      synth: env.synth,
      UtteranceCtor: env.MockUtterance,
      RecognitionCtor: env.MockRecognition,
    });

    session.startWake({ onFinal() {} });
    const firstWake = env.createdRecognizers[0];
    assert.equal(session.isWakeListening(), true);

    // Simulasikan Maxi masuk state THINKING lalu browser menutup recognizer karena timeout
    session.setState(MAXI_STATES.THINKING);
    firstWake.stop();
    assert.equal(session.isWakeListening(), false);

    // Saat turn selesai ke IDLE (atau ERROR), setState wajib menjadwalkan pemulihan wake mic
    session.setState(MAXI_STATES.IDLE);
    await new Promise((r) => setTimeout(r, 420));
    assert.equal(session.isWakeListening(), true);
    assert.ok(env.createdRecognizers.length >= 2);

    session.stopAll();
    saveVoicePrefs({ wakeModeEnabled: false });
  });
});

describe("Konteks Materi Lintas Modul AI Tutor", () => {
  it("menyertakan konteks modul terkait bila siswa bertanya lintas modul (mis. Sarrus saat di Modul 6 Invers)", () => {
    const ctx = getRelevantLearningContext("Bagaimana cara hitung determinan Sarrus 3x3?", "6");
    assert.ok(ctx.includes("Modul 6"));
    assert.ok(ctx.includes("Modul 5"));
    assert.ok(ctx.includes("Sarrus"));
  });
});

describe("Learning Engine (Mastery 5 Level, Rekomendasi Adaptif & Schema v3)", () => {
  it("memigrasikan data progres lama (v1/v2) ke v3 tanpa menghilangkan data", () => {
    const legacyV2 = {
      schemaVersion: 2,
      completedModules: [1, 2],
      lastOpenedModule: 3,
      bookmarks: [2],
      quizScores: { 1: { bestScore: 100, lastScore: 100, attempts: 1, correct: 5, total: 5 } },
      xp: 350,
    };
    const migrated = normalizeProgress(legacyV2);
    assert.equal(migrated.schemaVersion, PROGRESS_SCHEMA_VERSION);
    assert.deepEqual(migrated.completedModules, [1, 2]);
    assert.deepEqual(migrated.visitedModules, [1, 2, 3]);
    assert.equal(migrated.xp, 350);
    assert.equal(migrated.quizScores[1].bestScore, 100);
  });

  it("menghitung 5 level Learning Mastery berdasarkan bukti nyata", () => {
    const p = createDefaultProgress();
    // Belum dibuka
    assert.equal(getModuleMastery(p, 1).label, "Belum Dipelajari");

    // Baru dibuka saja -> Sedang Dipelajari (BUKAN Menguasai)
    p.visitedModules.push(1);
    assert.equal(getModuleMastery(p, 1).label, "Sedang Dipelajari");

    // Selesai baca tapi belum kuis -> Mulai Berkembang
    p.completedModules.push(1);
    assert.equal(getModuleMastery(p, 1).label, "Mulai Berkembang");

    // Kuis 80% -> Cukup Menguasai
    p.quizScores[1] = { bestScore: 80, lastScore: 80, attempts: 1, correct: 4, total: 5 };
    assert.equal(getModuleMastery(p, 1).label, "Cukup Menguasai");

    // Kuis 100% + materi selesai -> Menguasai
    p.quizScores[1].bestScore = 100;
    assert.equal(getModuleMastery(p, 1).label, "Menguasai");
  });

  it("menyarankan prasyarat Determinan saat siswa membuka Invers dengan skor Determinan rendah", () => {
    const p = createDefaultProgress();
    p.completedModules = [1, 2, 3, 4, 5];
    p.lastOpenedModule = 6;
    p.quizScores[5] = { bestScore: 40, lastScore: 40, attempts: 1, correct: 2, total: 5 };

    const rec = getAdaptiveRecommendation(p);
    assert.equal(rec.type, "prerequisite");
    assert.equal(rec.moduleId, 5);
    assert.ok(rec.route.includes("modul=5"));

    const summary = getCompactLearningSummary(p);
    assert.ok(summary.includes("5/6"));
    assert.ok(summary.includes("M5:40%"));
  });

  it("mengekspor dan mengimpor cadangan progres JSON dengan validasi ketat", () => {
    const p = createDefaultProgress();
    p.completedModules = [1, 3];
    p.xp = 275;
    const payload = createProgressExportPayload(p);
    const res = parseImportedProgress(JSON.stringify(payload));
    assert.equal(res.ok, true);
    assert.deepEqual(res.progress.completedModules, [1, 3]);
    assert.equal(res.progress.xp, 275);

    const bad = parseImportedProgress('{"random": true}');
    assert.equal(bad.ok, false);
  });
});
