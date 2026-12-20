import { createAiTutorHandler } from "../server/ai-tutor.js";

const aiTutorHandler = createAiTutorHandler();

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  return aiTutorHandler(req, res);
}
