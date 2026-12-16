/** Keep IME confirmation, held keys and explicit newlines out of the send path. */
export function shouldSendChatKey(event: { key: string; shiftKey: boolean; altKey: boolean; isComposing: boolean; repeat: boolean; keyCode: number }): boolean {
  return event.key === 'Enter' && !event.shiftKey && !event.altKey && !event.isComposing && event.keyCode !== 229 && !event.repeat;
}
