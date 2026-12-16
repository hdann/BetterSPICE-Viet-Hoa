import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { buildOptions, readRequest, resultText, modelCatalog } from './policy.mjs';

test('the model gets no filesystem, shell, plugin or MCP tools', async () => {
  const options = buildOptions('Circuit instructions', new AbortController());
  assert.deepEqual(options.tools, []);
  assert.deepEqual(options.allowedTools, []);
  assert.deepEqual(options.mcpServers, {});
  assert.deepEqual(options.settingSources, []);
  assert.deepEqual(options.plugins, []);
  assert.equal(options.strictMcpConfig, true);
  assert.equal(options.persistSession, false);
  assert.equal((await options.canUseTool('Bash', {})).behavior, 'deny');
});

test('host protocol bounds input and returns only successful text results', async () => {
  const request = { token: 'test-placeholder', prompt: 'Vẽ mạch', instructions: 'instructions' };
  assert.deepEqual(await readRequest(Readable.from([JSON.stringify(request)])), request);
  await assert.rejects(readRequest(Readable.from([JSON.stringify({ ...request, prompt: 'đ'.repeat(32769) })])), /invalid_request/);
  assert.equal(resultText({ subtype: 'success', result: ' Answer ' }), 'Answer');
  assert.throws(() => resultText({ subtype: 'error', result: 'private detail' }), /provider_failed/);
  assert.throws(() => resultText({ subtype: 'success', result: 'x'.repeat(262145) }), /response_too_large/);
});

test('model discovery preserves provider IDs and disabled entries without inventing models', async () => {
  const models = modelCatalog([{ value: 'provider/model-v1', displayName: 'Model One' },
    { value: 'disabled:model', displayName: 'Disabled', isEnabled: false },
    { value: 'provider/model-v1', displayName: 'Duplicate' }, { value: 'bad id' }, {}]);
  assert.deepEqual(models, [{ id: 'provider/model-v1', name: 'Model One', enabled: true },
    { id: 'disabled:model', name: 'Disabled', enabled: false }]);
  assert.equal(buildOptions('instructions', new AbortController(), models[0].id).model, 'provider/model-v1');
  assert.equal(Object.hasOwn(buildOptions('instructions', new AbortController()), 'model'), false);
  assert.deepEqual(await readRequest(Readable.from([JSON.stringify({ token: 'placeholder', action: 'models' })])), { token: 'placeholder', action: 'models' });
  await assert.rejects(readRequest(Readable.from([JSON.stringify({ token: 'placeholder', action: 'models', model: 'bad id' })])), /invalid_request/);
});
