// src/services/mcp/whatsapp.ts
import { decryptString } from "../../utils/crypto";
const MODE = process.env.MCP_MODE || "mock";

export async function sendWhatsApp(
  credentialRow: any,
  to: string,
  message: string
) {
  if (MODE === "mock") {
    console.log("[MCP-MOCK] sendWhatsApp", {
      credentialRowId: credentialRow?.id,
      to,
      message,
    });
    return { ok: true, mock: true };
  }
  throw new Error("WhatsApp provider not implemented in this template");
}
