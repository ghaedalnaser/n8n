// src/services/workflowGenerator.ts
import { callGemini } from './geminiService';

export async function generateWorkflowFromPrompt(prompt: string) {
  if (process.env.GEMINI_API_KEY) {
    try {
      const resp = await callGemini(prompt);
      if (typeof resp === 'string') {
        try { return JSON.parse(resp); } catch { return resp; }
      }
      return resp;
    } catch (e) {
      console.warn('Gemini failed, fallback to deterministic parser', e);
    }
  }

  const lower = prompt.toLowerCase();
  const nodes: any[] = [];
  const edges: any[] = [];

  if (lower.includes('google') && lower.includes('sheet')) {
    nodes.push({ id: 'n1', type: 'google_sheets.on_new_row', params: { sheetId: 'SHEET_ID' }, credentials: { credentialId: null } });
  }
  if (lower.includes('append') || lower.includes('add row')) {
    nodes.push({ id: 'n2', type: 'google_sheets.append_row', params: { sheetId: 'SHEET_ID', values: ['{{lead.name}}','{{lead.email}}'] }, credentials: { credentialId: null } });
  }
  if (lower.includes('email')) {
    nodes.push({ id: 'n3', type: 'email.send', params: { to: '{{lead.email}}', subject: 'Welcome', body: 'Hello {{lead.name}}' }, credentials: { credentialId: null } });
  }
  if (lower.includes('whatsapp')) {
    nodes.push({ id: 'n4', type: 'whatsapp.send', params: { to: '{{lead.phone}}', message: 'Thanks' }, credentials: { credentialId: null } });
  }

  for (let i = 0; i < nodes.length - 1; i++) edges.push({ from: nodes[i].id, to: nodes[i + 1].id });

  return { id: `wf-${Date.now()}`, name: 'Auto Workflow', nodes, edges, meta: { generated_by: 'deterministic-fallback', created_at: new Date().toISOString() } };
}
