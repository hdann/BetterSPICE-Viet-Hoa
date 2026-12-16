export type CopilotAction = { reply: string; ops: Record<string, unknown>[] };

const editOps = new Set(['add', 'wire', 'label', 'set', 'move', 'rotate', 'mirror', 'del', 'probe']);

export function parseCopilotAction(answer: string): CopilotAction | null {
  const raw = answer.trim().replace(/^```(?:json)?\s*\n([\s\S]*?)\n```$/i, '$1');
  if (!raw.startsWith('{')) return null;
  let value: unknown;
  try { value = JSON.parse(raw); } catch {
    throw new Error('The assistant returned invalid JSON.');
  }
  if (!value || typeof value !== 'object' || Array.isArray(value) || !('ops' in value)) return null;
  const proposal = value as Partial<CopilotAction>;
  if (typeof proposal.reply !== 'string' || !proposal.reply.trim() || proposal.reply.length > 2000 ||
      !Array.isArray(proposal.ops) || !proposal.ops.length || proposal.ops.length > 256 ||
      JSON.stringify(proposal.ops).length > 64_000 ||
      !proposal.ops.every(op => op && typeof op === 'object' && !Array.isArray(op) && editOps.has(String(op.op)))) {
    const reason = !Array.isArray(proposal.ops) ? 'The proposal must contain a list of operations.' :
      !proposal.ops.length ? 'The proposal contains no operations.' :
      proposal.ops.length > 256 ? 'The proposal exceeds the limit of 256 operations.' :
      typeof proposal.reply !== 'string' || !proposal.reply.trim() || proposal.reply.length > 2000 ? 'The proposal reply must contain 1 to 2000 characters.' :
      JSON.stringify(proposal.ops).length > 64_000 ? 'The proposal operations exceed 64,000 characters.' :
      'The proposal contains an unsupported operation.';
    throw new Error(reason);
  }
  return { reply: proposal.reply.trim(), ops: proposal.ops };
}
