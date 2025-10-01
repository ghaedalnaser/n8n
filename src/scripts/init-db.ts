// src/scripts/init-db.ts
import fs from "fs";
import path from "path";
import pool from "../db";
const sql = fs
  .readFileSync(path.join(__dirname, "../../sql/schema.sql"))
  .toString();

async function main() {
  try { 
    await pool.query(sql);
    console.log("DB initialized");
    process.exit(0);
  } catch (e) {
    console.error("init db failed", e);
    process.exit(1);
  }
}
main();
