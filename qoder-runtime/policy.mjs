export function buildOptions(instructions, abortController, model) {
  return {
    cwd: process.cwd(), systemPrompt: instructions,
    tools: [], allowedTools: [], skills: [], mcpServers: {},
    strictMcpConfig: true, settingSources: [], plugins: [],
    persistSession: false, maxTurns: 1, permissionMode: 'default',
    canUseTool: async () => ({ behavior: 'deny', message: 'Only BetterSPICE circuit proposals are supported.' }),
    abortController, ...(model ? { model } : {}),
  };
}

export async function readRequest(stream) {
  stream.setEncoding('utf8');
  let data = '';
  for await (const chunk of stream) {
    data += chunk.toString('utf8');
    if (Buffer.byteLength(data) > 256 * 1024) throw new Error('input_too_large');
  }
  const request = JSON.parse(data);
  if (typeof request.token !== 'string' || !request.token.trim() ||
      ![undefined, 'chat', 'models'].includes(request.action) ||
      (request.model !== undefined && (typeof request.model !== 'string' || !request.model.trim() || Buffer.byteLength(request.model) > 256 || /[\s\x00-\x1f]/.test(request.model))) ||
      (request.action !== 'models' && (
      typeof request.prompt !== 'string' || !request.prompt.trim() ||
      Buffer.byteLength(request.prompt) > 64 * 1024 || typeof request.instructions !== 'string')))
    throw new Error('invalid_request');
  return request;
}

export function modelCatalog(models) {
  if (!Array.isArray(models)) throw new Error('invalid_models');
  const seen = new Set();
  return models.slice(0, 512).filter(m => {
    if (!m || typeof m.value !== 'string' || !m.value || Buffer.byteLength(m.value) > 256 || /[\s\x00-\x1f]/.test(m.value) || seen.has(m.value)) return false;
    seen.add(m.value); return true;
  }).map(m => ({ id: m.value, name: typeof m.displayName === 'string' && m.displayName.trim() ? m.displayName.slice(0, 180) : m.value,
    enabled: m.isEnabled !== false }));
}

export function resultText(message) {
  if (message.subtype !== 'success' || message.is_error || typeof message.result !== 'string')
    throw new Error('provider_failed');
  if (Buffer.byteLength(message.result) > 256 * 1024) throw new Error('response_too_large');
  return message.result.trim();
}
