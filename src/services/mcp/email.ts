// src/services/mcp/email.ts
import nodemailer from "nodemailer";
import { decryptString } from "../../utils/crypto";
const MODE = process.env.MCP_MODE || "mock";

export async function sendEmail(
  credentialRow: any,
  mailOptions: { to: string; subject: string; text?: string; html?: string }
) {
  if (MODE === "mock") {
    console.log("[MCP-MOCK] sendEmail", {
      credentialRowId: credentialRow?.id,
      mailOptions,
    });
    return { ok: true, mock: true };
  }
  const cred = JSON.parse(decryptString(credentialRow.encrypted_tokens));
  const transporter = nodemailer.createTransport({
    host: cred.host,
    port: cred.port,
    secure: cred.secure || false,
    auth: { user: cred.user, pass: cred.pass },
  });
  const info = await transporter.sendMail({
    from: cred.from || cred.user,
    to: mailOptions.to,
    subject: mailOptions.subject,
    text: mailOptions.text,
    html: mailOptions.html,
  });
  return { ok: true, messageId: info.messageId };
}
