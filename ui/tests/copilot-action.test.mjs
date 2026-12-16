import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
register('./ts-hooks.mjs', import.meta.url);
const { parseCopilotAction } = await import('../src/shell/copilotAction.ts');

test('Assistant actions are explicit, bounded editor ops', () => {
  assert.equal(parseCopilotAction('1 kΩ = 1000 Ω.'), null);
  assert.deepEqual(parseCopilotAction('{"reply":"Đặt điện trở","ops":[{"op":"add","part":{"type":"res","at":[0,0]}}]}'), {
    reply: 'Đặt điện trở', ops: [{ op: 'add', part: { type: 'res', at: [0, 0] } }],
  });
  assert.throws(() => parseCopilotAction('{"reply":"Xong","ops":[{"op":"create_part"}]}'), /unsupported operation/u);
  assert.throws(() => parseCopilotAction('{"reply":"Xong","ops":[]}'), /no operations/u);
  const ops = Array.from({ length: 60 }, (_, i) => ({ op: 'wire', a: [i, 0], b: [i, 1] }));
  assert.equal(parseCopilotAction(JSON.stringify({ reply: 'Tạo mạch', ops })).ops.length, 60);
  assert.throws(() => parseCopilotAction(JSON.stringify({ reply: 'Tạo mạch', ops: Array(257).fill(ops[0]) })), /256 operations/u);
});
