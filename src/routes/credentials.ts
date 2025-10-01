// src/routes/credentials.ts
import express from "express";
import pool from "../db";
import { authenticateToken, AuthRequest } from "../middleware/auth";
import { encryptString, decryptString } from "../utils/crypto";

const router = express.Router();

router.post("/", authenticateToken, async (req: AuthRequest, res) => {
  const { name, type, payload } = req.body;
  if (!name || !type || !payload)
    return res.status(400).json({ error: "missing fields" });
  const encrypted = encryptString(JSON.stringify(payload));
  const q =
    "INSERT INTO credentials (user_id,name,type,encrypted_tokens) VALUES ($1,$2,$3,$4) RETURNING id";
  const r = await pool.query(q, [req.user.id, name, type, encrypted]);
  res.json({ id: r.rows[0].id });
});

router.get("/:id", authenticateToken, async (req: AuthRequest, res) => {
  const id = req.params.id;
  const q =
    "SELECT id,user_id,name,type,encrypted_tokens FROM credentials WHERE id=$1";
  const r = await pool.query(q, [id]);
  if (!r.rows.length) return res.status(404).json({ error: "not found" });
  const row = r.rows[0];
  if (row.user_id !== req.user.id)
    return res.status(403).json({ error: "forbidden" });
  const decrypted = decryptString(row.encrypted_tokens);
  res.json({
    id: row.id,
    name: row.name,
    type: row.type,
    payload: JSON.parse(decrypted),
  });
});

router.get("/", authenticateToken, async (req: AuthRequest, res) => {
  const q = "SELECT id,name,type,created_at FROM credentials WHERE user_id=$1";
  const r = await pool.query(q, [req.user.id]);
  res.json(r.rows);
});

export default router;
