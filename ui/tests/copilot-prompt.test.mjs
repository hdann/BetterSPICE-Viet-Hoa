import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
register('./ts-hooks.mjs', import.meta.url);
const { copilotPrompt } = await import('../src/shell/copilotPrompt.ts');

test('Assistant prompt includes only explicitly shared sheet data and enforces the byte limit', () => {
  const circuit = {
    name: 'private-file.bsc',
    parts: [{ id: 'R1', type: 'r', pins: [[0, 0], [2, 0]], p: { r: 1000, model: 'private-model.lib' } }],
    wires: [], labels: [], graphics: [{ kind: 'text', text: 'private note' }],
  };
  const question = 'Mạch này hoạt động thế nào?';
  const turns = [{ question: 'Trước đó', answer: 'Trả lời cũ' }];
  assert.match(copilotPrompt(question, turns), /Trả lời cũ/u);
  assert.doesNotMatch(copilotPrompt(question, turns), /R1|private/u);
  const shared = copilotPrompt(question, turns, circuit);
  assert.match(shared, /"id":"R1".*"r":1000/u);
  assert.doesNotMatch(shared, /private/u);
  assert.throws(() => copilotPrompt('ạ'.repeat(22000), []), /64 KiB/u);
});
