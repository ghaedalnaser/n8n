// src/scripts/run-demo-mock.ts
import pool from "../db";
import { generateWorkflowFromPrompt } from "../services/workflowGenerator";
import dotenv from "dotenv";
dotenv.config();

async function main() {
  const prompt = "When new row in Google Sheets send email";
  console.log("Prompt:", prompt);
  const wf = await generateWorkflowFromPrompt(prompt);
  console.log("Workflow generated:", JSON.stringify(wf, null, 2));

  const userRes = await pool.query("SELECT id FROM users WHERE email=$1", [
    "test@example.com",
  ]);
  let userId = userRes.rows[0]?.id;
  if (!userId) {
    await pool.query(
      "INSERT INTO users (email,password_hash,name) VALUES ($1,$2,$3)",
      ["test@example.com", "demo_hash", "Demo"]
    );
    const r = await pool.query("SELECT id FROM users WHERE email=$1", [
      "test@example.com",
    ]);
    userId = r.rows[0].id;
  }

  const save = await pool.query(
    "INSERT INTO workflows (user_id,name,json) VALUES ($1,$2,$3) RETURNING id",
    [userId, "demo-workflow", wf]
  );
  const workflowId = save.rows[0].id;
  console.log("Workflow saved id:", workflowId);

  const run = await pool.query(
    "INSERT INTO workflow_runs (workflow_id,status,started_at) VALUES ($1,$2,now()) RETURNING id",
    [workflowId, "pending"]
  );
  const runId = run.rows[0].id;
  console.log("Run created id:", runId, " — simulating steps...");

  if (wf.nodes && wf.nodes.length) {
    for (const node of wf.nodes) {
      await pool.query(
        `INSERT INTO run_steps (run_id,node_id,type,status,started_at,finished_at,logs,created_at) VALUES ($1,$2,$3,$4,now(),now(),$5,now())`,
        [
          runId,
          node.id,
          node.type || "unknown",
          "success",
          { message: "simulated" },
        ]
      );
      console.log(`Simulated step ${node.id} (${node.type}) OK`);
    }
  }

  await pool.query(
    "UPDATE workflow_runs SET status=$1, finished_at=now() WHERE id=$2",
    ["completed", runId]
  );
  console.log("Run completed (simulated).");
  process.exit(0);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
