// src/routes/workflows.ts
import express from "express";
import pool from "../db";
import { authenticateToken, AuthRequest } from "../middleware/auth";
import { triggerN8nWorkflow } from "../services/n8nAdapter";

const router = express.Router();

router.post("/", authenticateToken, async (req: AuthRequest, res) => {
  const { name, json } = req.body;
  if (!json) return res.status(400).json({ error: "missing json" });
  const q =
    "INSERT INTO workflows (user_id,name,json) VALUES ($1,$2,$3) RETURNING id,version";
  const r = await pool.query(q, [req.user.id, name || null, json]);
  res.json({ id: r.rows[0].id, version: r.rows[0].version });
});

router.put("/:id", authenticateToken, async (req: AuthRequest, res) => {
  const id = req.params.id;
  const { name, json } = req.body;
  const q =
    "UPDATE workflows SET name=$1,json=$2,version=version+1,updated_at=now() WHERE id=$3 AND user_id=$4 RETURNING id,version";
  const r = await pool.query(q, [name || null, json, id, req.user.id]);
  if (!r.rows.length)
    return res.status(404).json({ error: "not found or not owner" });
  res.json(r.rows[0]);
});

router.get("/:id", authenticateToken, async (req: AuthRequest, res) => {
  const id = req.params.id;
  const q =
    "SELECT id,user_id,name,json,version,created_at,updated_at FROM workflows WHERE id=$1";
  const r = await pool.query(q, [id]);
  if (!r.rows.length) return res.status(404).json({ error: "not found" });
  const row = r.rows[0];
  if (row.user_id !== req.user.id)
    return res.status(403).json({ error: "forbidden" });
  res.json(row);
});

router.post("/:id/run", authenticateToken, async (req: AuthRequest, res) => {
  const id = req.params.id;
  const q1 = "SELECT id,user_id,json FROM workflows WHERE id=$1";
  const r1 = await pool.query(q1, [id]);
  if (!r1.rows.length)
    return res.status(404).json({ error: "workflow not found" });
  const wf = r1.rows[0];
  if (wf.user_id !== req.user.id)
    return res.status(403).json({ error: "forbidden" });

  const q2 =
    "INSERT INTO workflow_runs (workflow_id,status,started_at) VALUES ($1,$2,now()) RETURNING id";
  const r2 = await pool.query(q2, [id, "pending"]);
  const runId = r2.rows[0].id;

  (async () => {
    try {
      await triggerN8nWorkflow({
        runId,
        workflowJson: wf.json,
        credentialIds: [],
      });
      await pool.query("UPDATE workflow_runs SET status=$1 WHERE id=$2", [
        "running",
        runId,
      ]);
    } catch (e) {
      console.error("n8n trigger failed", e);
      await pool.query(
        "UPDATE workflow_runs SET status=$1, finished_at=now() WHERE id=$2",
        ["failed", runId]
      );
    }
  })();

  res.json({ runId });
});

router.get("/:id/runs", authenticateToken, async (req: AuthRequest, res) => {
  const id = req.params.id;
  const q =
    "SELECT * FROM workflow_runs WHERE workflow_id=$1 ORDER BY created_at DESC";
  const r = await pool.query(q, [id]);
  res.json(r.rows);
});

export default router;
