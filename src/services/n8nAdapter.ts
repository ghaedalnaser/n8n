// src/services/n8nAdapter.ts

const N8N_WEBHOOK_URL = process.env.N8N_WEBHOOK_URL || "";
const N8N_API_KEY = process.env.N8N_API_KEY || "";
const N8N_BEARER = (process.env.N8N_BEARER || "false") === "true";
const N8N_BASIC_USER = process.env.N8N_BASIC_USER || "";
const N8N_BASIC_PASS = process.env.N8N_BASIC_PASS || "";
const N8N_ADDITIONAL_HEADER = process.env.N8N_ADDITIONAL_HEADER || ""; // "Key:Value"

function buildAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};

  if (N8N_API_KEY && N8N_BEARER) {
    headers["Authorization"] = `Bearer ${N8N_API_KEY}`;
  } else if (N8N_API_KEY) {
    headers["x-api-key"] = N8N_API_KEY;
  }

  if (N8N_BASIC_USER && N8N_BASIC_PASS) {
    const creds = Buffer.from(`${N8N_BASIC_USER}:${N8N_BASIC_PASS}`).toString(
      "base64"
    );
    headers["Authorization"] = `Basic ${creds}`;
  }

  if (N8N_ADDITIONAL_HEADER) {
    const i = N8N_ADDITIONAL_HEADER.indexOf(":");
    if (i > 0) {
      headers[N8N_ADDITIONAL_HEADER.slice(0, i).trim()] =
        N8N_ADDITIONAL_HEADER.slice(i + 1).trim();
    }
  }

  return headers;
}

export async function triggerN8nWorkflow(params: {
  runId: string;
  workflowJson: any;
  credentialIds?: string[];
}) {
  if (!N8N_WEBHOOK_URL) throw new Error("N8N_WEBHOOK_URL not configured");

  // dynamic import of node-fetch
  const fetch = (await import("node-fetch")).default;

  const payload = {
    run_id: params.runId,
    workflow: params.workflowJson,
    credential_ids: params.credentialIds || [],
  };

  const headers = { "content-type": "application/json", ...buildAuthHeaders() };

  try {
    const res = await fetch(N8N_WEBHOOK_URL, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });

    const text = await res.text();

    if (!res.ok) {
      console.error("[n8nAdapter] trigger failed", {
        status: res.status,
        statusText: res.statusText,
        requestHeaders: headers,
        requestBodySample: JSON.stringify(payload).slice(0, 1000),
        responseText: text.slice(0, 2000),
      });
      throw new Error(`n8n trigger failed with status ${res.status}`);
    }

    try {
      return JSON.parse(text);
    } catch {
      return { raw: text };
    }
  } catch (err: any) {
    console.error("[n8nAdapter] network error", err?.message || err);
    throw err;
  }
}
