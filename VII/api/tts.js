import { createTtsHandler } from "../server/ai-tutor.js";

const ttsHandler = createTtsHandler();

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  return ttsHandler(req, res);
}
