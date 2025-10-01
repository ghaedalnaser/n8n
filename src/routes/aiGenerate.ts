// src/routes/aiGenerate.ts
import express from "express";
import { generateWorkflowFromPrompt } from "../services/workflowGenerator";
import { authenticateToken, AuthRequest } from "../middleware/auth";

const router = express.Router();

router.post(
  "/generate-workflow",
  authenticateToken,
  async (req: AuthRequest, res) => {
    const { prompt } = req.body;
    if (!prompt) return res.status(400).json({ error: "missing prompt" });
    try {
      const wf = await generateWorkflowFromPrompt(prompt);
      res.json({ workflow: wf });
    } catch (e) {
      console.error("generate workflow failed", e);
      res.status(500).json({ error: "generation failed" });
    }
  }
);

export default router;
