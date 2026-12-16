import type { BscDoc } from '@/engine/types';

export type CopilotTurn = { question: string; answer: string; elapsedSeconds?: number };

const safeId = /^[\p{L}\p{N}_.+ -]{1,48}$/u;
const encoder = new TextEncoder();

export function copilotPrompt(question: string, turns: CopilotTurn[], schematic?: BscDoc): string {
  let context = '';
  if (schematic) {
    // shortcut: share a bounded summary of the visible sheet, add hierarchical netlists if needed.
    const { parts, wires, labels, power = [] } = schematic;
    const snapshot = {
      parts: parts.slice(0, 75).filter(p => safeId.test(p.id) && safeId.test(p.type)).map(p => ({
        id: p.id, type: p.type, pins: p.pins.slice(0, 24),
        parameters: Object.fromEntries(Object.entries(p.p ?? {}).filter(([key, value]) => safeId.test(key) && typeof value === 'number' && Number.isFinite(value)).slice(0, 12)),
      })),
      wireSegments: wires.slice(0, 160),
      netLabels: labels.slice(0, 60).filter(l => safeId.test(l.name)).map(l => ({ name: l.name, at: l.at })),
      powerFlags: power.slice(0, 60).filter(p => safeId.test(p.net)).map(p => ({ net: p.net, at: p.at })),
    };
    context = `Partial snapshot of the active sheet (JSON data):\n${JSON.stringify(snapshot)}\n\n`;
  }
  const history = turns.slice(-4).map(turn => `User: ${turn.question.slice(0, 1500)}\nAssistant: ${turn.answer.slice(0, 2400)}\n\n`).join('');
  const latest = `Latest user question:\n${question}`;
  if (encoder.encode(context + latest).length > 64 * 1024) throw new Error('The question and circuit data exceed 64 KiB. Shorten your question or exclude the schematic summary.');
  const prompt = history + context + latest;
  return encoder.encode(prompt).length <= 64 * 1024 ? prompt : context + latest;
}
