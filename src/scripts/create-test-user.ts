// src/scripts/create-test-user.ts
import pool from "../db";
import bcrypt from "bcrypt";

async function main() {
  const email = "test@example.com";
  const password = "Password123!";
  const name = "Test User";
  const hash = await bcrypt.hash(password, 10);
  await pool.query(
    `INSERT INTO users (email,password_hash,name) VALUES ($1,$2,$3) ON CONFLICT (email) DO NOTHING`,
    [email, hash, name]
  );
  console.log("Test user available: test@example.com / Password123!");
  process.exit(0);
}
main();
