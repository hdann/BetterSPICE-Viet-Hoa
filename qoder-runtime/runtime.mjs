// Private desktop host: credentials arrive over stdin, never argv or environment.
import { accessToken, query, startDaemon } from '@qoder-ai/qoder-agent-sdk';
import { buildOptions, readRequest, resultText, modelCatalog } from './policy.mjs';

let daemon;
let session;
const controller = new AbortController();
const timer = setTimeout(() => controller.abort(), 160_000);
controller.signal.addEventListener('abort', () => { session?.close(); void daemon?.stop().catch(() => {}); });
try {
  const request = await readRequest(process.stdin);
  daemon = await startDaemon({
    auth: accessToken(request.token), launchMode: 'worker',
    initializeTimeoutMs: 30_000,
  });
  if (request.action === 'models') {
    process.stdout.write(JSON.stringify({ models: modelCatalog(await daemon.getModels({ fetchStrategy: 'live' })) }));
  } else {
  if (request.model && !modelCatalog(await daemon.getModels({ fetchStrategy: 'live' })).some(m => m.id === request.model && m.enabled))
    throw new Error('model_unavailable');
  session = query({ prompt: request.prompt, options: {
    ...buildOptions(request.instructions, controller, request.model), daemon,
  } });
  let answer = '';
  for await (const message of session) {
    if (message.type === 'result') answer = resultText(message);
  }
  if (!answer) throw new Error('empty_response');
  process.stdout.write(JSON.stringify({ answer }));
  }
} catch (error) {
  // SDK errors may contain user content or auth details. Never forward them.
  process.stdout.write(JSON.stringify({ error: controller.signal.aborted ? 'timeout' : error.message === 'model_unavailable' ? 'model_unavailable' : 'request_failed' }));
  process.exitCode = 1;
} finally {
  clearTimeout(timer);
  session?.close();
  await daemon?.stop();
}
