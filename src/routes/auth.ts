// src/routes/auth.ts
import express from "express";
import pool from "../db";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
dotenv.config();

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "dev_jwt_secret";

router.post("/register", async (req, res) => {
  const { email, password, name } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: "missing fields" });
  const hash = await bcrypt.hash(password, 10);
  const q =
    "INSERT INTO users (email,password_hash,name) VALUES ($1,$2,$3) RETURNING id,email,name";
  const r = await pool.query(q, [email, hash, name || null]);
  const user = r.rows[0];
  const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, {
    expiresIn: "7d",
  });
  res.json({ user, token });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: "missing fields" });
  const q = "SELECT id,email,password_hash,name FROM users WHERE email=$1";
  const r = await pool.query(q, [email]);
  if (!r.rows.length)
    return res.status(401).json({ error: "invalid credentials" });
  const user = r.rows[0];
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) return res.status(401).json({ error: "invalid credentials" });
  const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, {
    expiresIn: "7d",
  });
  res.json({
    user: { id: user.id, email: user.email, name: user.name },
    token,
  });
});

export default router;
