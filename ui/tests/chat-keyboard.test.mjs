import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
register('./ts-hooks.mjs', import.meta.url);
const { shouldSendChatKey } = await import('../src/shell/chatKeyboard.ts');

test('Enter sends without stealing newlines, IME confirmation or repeated keys', () => {
  const enter = { key: 'Enter', shiftKey: false, altKey: false, isComposing: false, repeat: false, keyCode: 13 };
  assert.equal(shouldSendChatKey(enter), true);
  assert.equal(shouldSendChatKey({ ...enter, shiftKey: true }), false);
  assert.equal(shouldSendChatKey({ ...enter, isComposing: true }), false);
  assert.equal(shouldSendChatKey({ ...enter, keyCode: 229 }), false);
  assert.equal(shouldSendChatKey({ ...enter, repeat: true }), false);
  assert.equal(shouldSendChatKey({ ...enter, key: 'a' }), false);
  assert.equal(shouldSendChatKey({ ...enter, altKey: true }), false);
});
