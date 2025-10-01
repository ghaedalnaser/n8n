// src/routes/n8nCallbacks.ts
import express from "express";
import pool from "../db";
import crypto from "crypto";
const router = express.Router();

const CALLBACK_SECRET = process.env.N8N_CALLBACK_SECRET || "";
const LEGACY_HEADER =
  process.env.N8N_CALLBACK_LEGACY_HEADER || "x-backend-secret";
const LEGACY_VALUE = process.env.N8N_CALLBACK_LEGACY_VALUE || "";

function verifySignature(req: express.Request) {
  if (!CALLBACK_SECRET && !LEGACY_VALUE) return true;

  const signature = (req.headers["x-callback-signature"] as string) || "";
  if (signature && CALLBACK_SECRET) {
    const payload = JSON.stringify(req.body || {});
    const expected = crypto
      .createHmac("sha256", CALLBACK_SECRET)
      .update(payload)
      .digest("hex");
    return expected === signature;
  }

  const legacyHeaderValue = (req.headers[LEGACY_HEADER] as string) || "";
  if (LEGACY_VALUE && legacyHeaderValue && LEGACY_VALUE === legacyHeaderValue)
    return true;

  return false;
}

router.post("/n8n-callback", async (req, res) => {
  if (!verifySignature(req))
    return res.status(401).json({ error: "invalid signature" });

  const { run_id, node_id, type, status, logs, started_at, finished_at } =
    req.body;
  if (!run_id || !node_id)
    return res.status(400).json({ error: "missing fields" });

  await pool.query(
    `INSERT INTO run_steps (run_id,node_id,type,status,started_at,finished_at,logs,created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,now())`,
    [
      run_id,
      node_id,
      type || "unknown",
      status || "unknown",
      started_at || new Date(),
      finished_at || new Date(),
      logs || {},
    ]
  );

  if (status === "failure") {
    await pool.query(
      `UPDATE workflow_runs SET status='failed', finished_at=now() WHERE id=$1`,
      [run_id]
    );
  } else if (status === "success") {
    await pool.query(`UPDATE workflow_runs SET status='running' WHERE id=$1`, [
      run_id,
    ]);
  }

  res.json({ ok: true });
});

export default router;
