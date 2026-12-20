import { getAiTutorConfigStatus } from "../../server/ai-tutor.js";

export default function handler(_req, res) {
  res.status(200).json(getAiTutorConfigStatus());
}
