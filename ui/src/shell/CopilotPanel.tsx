import { useEffect, useRef, useState } from 'preact/hooks';
import { tauriInvoke } from '@/agent/desktop';
import { tr, uiText } from '@/locales/language';
import { doc } from '@/state/circuit';
import { circuitEmpty } from '@/state/sim';
import { runCommand } from './commands';
import { copilotPrompt, type CopilotTurn } from './copilotPrompt';
import { parseCopilotAction, type CopilotAction } from './copilotAction';
import './copilot.css';
import { shouldSendChatKey } from './chatKeyboard';
import { Resizer } from './Resizer';

type QoderModel = { id: string; name: string; enabled: boolean };
const MODEL_KEY = 'bs.qoder.model';
function savedModel() { try { return localStorage.getItem(MODEL_KEY) || ''; } catch { return ''; } }

function ChatIcon({ name }: { name: 'new' | 'settings' | 'close' | 'copy' | 'spark' | 'send' | 'refresh' }) {
  const paths = {
    new: 'M12 20H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7m3 0 6 6-9 9-6 1 1-6Z',
    settings: 'M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-6 0v6',
    close: 'm6 6 12 12M18 6 6 18', copy: 'M9 9h11v11H9ZM5 15H3V3h12v2',
    spark: 'm12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4Z',
    send: 'M12 19V5m-6 6 6-6 6 6',
    refresh: 'M20 11a8 8 0 1 0-2 6M20 4v7h-7',
  };
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}

export function QoderPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [connected, setConnected] = useState(false);
  const [available, setAvailable] = useState(false);
  const [busy, setBusy] = useState('');
  const [runtimeAvailable, setRuntimeAvailable] = useState(false);
  const [verified, setVerified] = useState(false);
  const [token, setToken] = useState('');
  const [settings, setSettings] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [draft, setDraft] = useState('');
  const [turns, setTurns] = useState<CopilotTurn[]>([]);
  const [outgoing, setOutgoing] = useState<{ question: string; started: number; error?: string } | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const sending = useRef(false);
  const [pending, setPending] = useState<(CopilotAction & { sheet: typeof doc.value }) | null>(null);
  const [shareSheet, setShareSheet] = useState(false);
  const [models, setModels] = useState<QoderModel[]>([]);
  const [model, setModel] = useState(savedModel);
  const [modelError, setModelError] = useState('');
  const modelAvailable = !model || models.some(m => m.id === model && m.enabled);
  const feed = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);

  async function askQoder(prompt: string): Promise<string> {
    try {
      const answer = await tauriInvoke<string>('qoder_chat', { prompt, ...(model ? { model } : {}) });
      setVerified(true);
      return answer;
    } catch (e) {
      setVerified(false);
      throw e;
    }
  }

  async function perform(status: string, action: () => Promise<void>) {
    setBusy(status);
    setError('');
    setNotice('');
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? tr(e.message) : String(e));
    } finally {
      setBusy('');
    }
  }

  const refresh = () => perform(tr('Checking Qoder…'), async () => {
    const status = await tauriInvoke<{ configured: boolean; runtimeAvailable: boolean; verified: boolean }>('qoder_status');
    setConnected(status.configured);
    setRuntimeAvailable(status.runtimeAvailable);
    setVerified(status.verified);
    setAvailable(true);
  });

  const connect = () => {
    return perform(tr('Saving Qoder account…'), async () => {
      const status = await tauriInvoke<{ configured: boolean; runtimeAvailable: boolean; verified: boolean }>('qoder_connect', { token: token.trim() });
      setToken(''); setConnected(status.configured); setRuntimeAvailable(status.runtimeAvailable); setVerified(status.verified); setSettings(false);
    });
  };

  const loadModels = () => perform(tr('Loading Qoder models…'), async () => {
    setModelError('');
    try { setModels(await tauriInvoke<QoderModel[]>('qoder_models')); }
    catch { setVerified(false); setModels([]); setModelError(tr('Could not load models. Check your connection, token and account access, then retry.')); }
  });
  useEffect(() => { if (connected && runtimeAvailable) void loadModels(); else setModels([]); }, [connected, runtimeAvailable]);
  useEffect(() => { try { localStorage.setItem(MODEL_KEY, model); } catch { /* Session-only preference. */ } }, [model]);

  useEffect(() => { void refresh(); }, []);
  useEffect(() => {
    if (!outgoing || outgoing.error) return;
    const tick = () => setElapsed(Math.floor((Date.now() - outgoing.started) / 1000));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [outgoing]);
  useEffect(() => {
    if (open && feed.current) feed.current.scrollTo({
      top: feed.current.scrollHeight,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }, [turns, outgoing, pending, busy, open]);

  return <aside id="qoder-panel" class="copilot-dock qoder-dock" aria-labelledby="qoder-heading" hidden={!open}
    onKeyDown={event => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.stopPropagation();
        onClose();
      }
    }}>
    <Resizer v="--qoder-w" edge="left" min={220} max={() => window.innerWidth * 0.5} label="Qoder" />
    <header class="copilot-header qoder-header">
      <div>
        <h2 id="qoder-heading">Qoder</h2>
        <span class={verified ? 'copilot-connected' : ''}>{verified ? tr('Connected to Qoder') : connected ? tr('Account saved on this device') : tr('Your circuit assistant')}</span>
      </div>
      <div class="copilot-header-actions">
      <button class="qoder-icon" type="button" disabled={!!busy || !!pending || (!turns.length && !outgoing)} aria-label={tr('New conversation')} title={tr('New conversation')} onClick={() => { setTurns([]); setOutgoing(null); setDraft(''); setError(''); setNotice(''); setShareSheet(false); requestAnimationFrame(() => composer.current?.focus()); }}><ChatIcon name="new" /></button>
      <button class="qoder-icon" type="button" disabled={!connected} aria-label={tr('Qoder settings')} title={tr('Qoder settings')} aria-expanded={connected && settings} aria-controls={connected && settings ? 'qoder-settings' : undefined} onClick={() => setSettings(!settings)}><ChatIcon name="settings" /></button>
      <button class="qoder-icon" type="button" aria-label={tr('Close Qoder')} title={tr('Close Qoder')} onClick={onClose}><ChatIcon name="close" /></button></div>
    </header>
    {connected && settings && <div id="qoder-settings" class="qoder-settings"><p>{tr('Your Qoder token is saved securely on this device. Service access is checked when you send a message.')}</p><button class="btn2 sm" type="button" disabled={!!busy} onClick={() => void perform(tr('Disconnecting Qoder…'), async () => {
        await tauriInvoke('qoder_logout');
        setConnected(false);
        setTurns([]);
        setOutgoing(null);
        setPending(null);
        setDraft('');
        setShareSheet(false);
        setVerified(false);
      })}>{tr('Disconnect and remove saved token')}</button></div>}
    {busy && (!outgoing || outgoing.error) && <p class="copilot-notice copilot-working" role="status">
      <span class="copilot-dots" aria-hidden="true"><i /><i /><i /></span>{busy}
    </p>}
    {error && !outgoing?.error && <p class="copilot-notice copilot-error" role="alert">{error}</p>}
    {notice && <p class="copilot-notice" role="status">{notice}</p>}
    {!connected ? <div class="copilot-connect qoder-account">
      <div class="qoder-welcome"><span class="qoder-orbit" aria-hidden="true"><ChatIcon name="spark" /></span><h3>{tr('A little help. A bigger idea.')}</h3><p>{tr('Design circuits, explore waveforms, and bring your next idea to life with Qoder.')}</p></div>
      {available ? <form class="qoder-token-form" onSubmit={event => { event.preventDefault(); if (token.trim() && !busy) void connect(); }}>
        <h3>{tr('Connect your Qoder account')}</h3>
        <p>{tr('Create a Personal Access Token in Qoder → Account → Integrations, then paste it here.')}</p>
        <button class="qoder-link" type="button" onClick={() => void tauriInvoke('qoder_open_account').catch(e => setError(String(e)))}>{tr('Open Qoder account')} ↗</button>
        <label for="qoder-token">{tr('Qoder Personal Access Token')}</label>
        <input id="qoder-token" type="password" autoComplete="off" spellcheck={false} value={token} disabled={!!busy} onInput={event => setToken(event.currentTarget.value)} aria-describedby="qoder-token-help" />
        <p id="qoder-token-help" class="copilot-login-help">{tr('The token is stored securely, not in your circuit files. Never share it in chat.')}</p>
        <button class="btn2 pri" type="submit" disabled={!!busy || !token.trim()}>{tr('Save Qoder account')}</button>
      </form> : error && <button class="btn2" type="button" disabled={!!busy} onClick={refresh}>{tr('Check again')}</button>}
    </div> : <>
      {!runtimeAvailable && <p class="copilot-notice copilot-error">{tr('Qoder runtime is unavailable. Install the complete BetterSPICE update to use chat.')}</p>}
      <div class="copilot-feed" ref={feed} role="log" aria-label={tr('Qoder conversation')} tabIndex={0}>
        {!turns.length && !outgoing && <div class="qoder-welcome"><span class="qoder-orbit" aria-hidden="true"><ChatIcon name="spark" /></span><h3>{tr('What shall we create?')}</h3><p>{tr('Design circuits, explore waveforms, and bring your next idea to life with Qoder.')}</p><div class="qoder-suggestions">{['Create a two-LED multivibrator', 'Explain an RC low-pass filter'].map(text => <button type="button" onClick={() => setDraft(tr(text))}>{tr(text)}</button>)}</div></div>}
        {turns.map((turn, index) => <div class="copilot-turn" key={index}>
          <div class="copilot-message qoder-user"><b class="qoder-sr">{tr('You')}</b><p>{turn.question}</p></div>
          {turn.elapsedSeconds !== undefined && <span class="qoder-work-time">{uiText('Worked for {1}s', turn.elapsedSeconds)}</span>}
          <div class="copilot-message qoder-answer"><b class="qoder-sr">Qoder</b><p>{turn.answer}</p><button class="qoder-icon qoder-copy" type="button" aria-label={tr('Copy response')} title={tr('Copy response')} onClick={() => void navigator.clipboard.writeText(turn.answer).then(() => setNotice(tr('Response copied.'))).catch(() => setError(tr('Could not copy the response.')))}><ChatIcon name="copy" /></button></div>
        </div>)}
        {outgoing && <div class="copilot-turn">
          <div class="copilot-message qoder-user"><b class="qoder-sr">{tr('You')}</b><p>{outgoing.question}</p></div>
          {outgoing.error ? <p class="qoder-chat-error" role="alert">{outgoing.error}<br />{tr('Your message is back in the input. You can edit it and retry.')}</p> :
            <div class="qoder-working" role="status" aria-label={tr('Qoder is working…')}>
              <span class="copilot-dots" aria-hidden="true"><i /><i /><i /></span>
              <span>{tr('Qoder is working…')}<small aria-hidden="true">{elapsed}s</small></span>
            </div>}
        </div>}
        {pending && <div class="copilot-proposal">
          <b>{uiText('Schematic proposal · {1} operations', pending.ops.length)}</b>
          <p>{pending.reply}</p>
          <details><summary>{tr('Review operations')}</summary><pre>{JSON.stringify(pending.ops, null, 2)}</pre></details>
          <div class="copilot-actions">
            <button class="btn2 sm" type="button" disabled={!!busy} onClick={() => setPending(null)}>{tr('Dismiss')}</button>
            <button class="btn2 sm pri" type="button" disabled={!!busy} onClick={() => void perform(tr('Updating the schematic…'), async () => {
              if (doc.peek() !== pending.sheet) throw new Error(tr('The schematic has changed. Ask Qoder for a new proposal.'));
              const { callAsAgent } = await import('@/agent/bridge');
              const result = await callAsAgent('apply', { ops: pending.ops }, 'qoder');
              if (result.error) throw new Error(String(result.error.message));
              if (!result.result?.applied) throw new Error(tr('No changes were applied.'));
              setPending(null);
            })}>{tr('Apply to schematic')}</button>
          </div>
        </div>}
      </div>
      <form class="copilot-compose" onSubmit={event => {
        event.preventDefault();
        const question = draft.trim();
        if (!question || busy || sending.current || pending || !connected || !runtimeAvailable || !modelAvailable) return;
        sending.current = true;
        const started = Date.now();
        setOutgoing({ question, started });
        setElapsed(0);
        setDraft('');
        void perform(tr('Qoder is working…'), async () => {
          try {
          const sheet = doc.peek();
          const prompt = copilotPrompt(question, turns, shareSheet ? doc.peek() : undefined);
          let answer = await askQoder(prompt);
          let action: CopilotAction | null;
          try {
            action = parseCopilotAction(answer);
          } catch (e) {
            const reason = e instanceof Error ? e.message : String(e);
            setBusy(tr('Qoder is checking the circuit instructions…'));
            answer = await askQoder(`${prompt}\n\nYour previous proposal was rejected: ${reason}\nReturn a corrected JSON object with a nonempty reply and 1 to 256 ops. Allowed operations: add, wire, label, set, move, rotate, mirror, del, probe.`);
            action = parseCopilotAction(answer);
          }
          if (action) {
            if (doc.peek() !== sheet) throw new Error(tr('The schematic changed while Qoder was replying. Send your request again.'));
            if (!shareSheet && (sheet.parts.length || sheet.wires.length || sheet.labels.length))
              throw new Error(tr('Include the schematic summary so Qoder can edit the existing circuit.'));
            setPending({ ...action, sheet });
          }
          setTurns(previous => [...previous, { question, answer: action?.reply ?? answer, elapsedSeconds: Math.floor((Date.now() - started) / 1000) }]);
          setOutgoing(null);
          setShareSheet(false);
          } catch (failure) {
            const message = failure instanceof Error ? tr(failure.message) : String(failure);
            setOutgoing({ question, started, error: message });
            setDraft(question);
            throw failure;
          } finally {
            sending.current = false;
            requestAnimationFrame(() => composer.current?.focus());
          }
        });
      }}>
        {modelError && <p class="qoder-model-error" role="status">{modelError}</p>}
        {!modelAvailable && <p class="qoder-model-error" role="alert">{tr('The saved model is unavailable. Choose another model or Auto before sending.')}</p>}
        <label class="copilot-share"><input type="checkbox" checked={shareSheet} disabled={!!busy || !!pending} onChange={event => setShareSheet(event.currentTarget.checked)} />{tr('Include schematic summary')}</label>
        <div class="qoder-composer-box">
        <label class="qoder-sr" for="qoder-question">{tr('Ask Qoder')}</label>
        <textarea id="qoder-question" ref={composer} placeholder={tr('Ask Qoder to design or explain a circuit…')} title={tr('Enter to send; Shift+Enter for a new line')} rows={3} maxLength={4000} value={draft} onInput={event => setDraft(event.currentTarget.value)} disabled={!!busy || !!pending} onKeyDown={event => { if (shouldSendChatKey(event)) { event.preventDefault(); event.stopPropagation(); event.currentTarget.form?.requestSubmit(); } }} />
        <div class="copilot-actions qoder-compose-tools">
          <button class="qoder-link" type="button" title={tr('AC simulation')} aria-label={tr('AC simulation')} disabled={circuitEmpty.value || !!busy} onClick={() => runCommand('analysis.ac')}>AC</button>
          <div class="qoder-model-row">
            <label class="qoder-sr" for="qoder-model">{tr('Model')}</label>
            <select id="qoder-model" value={model} title={models.find(m => m.id === model)?.name || model || tr('Auto (Qoder default)')} disabled={!!busy || !!pending} onChange={event => setModel(event.currentTarget.value)}>
              <option value="">{tr('Automatic model')}</option>
              {model && !models.some(m => m.id === model) && <option value={model} disabled>{model} · {tr('Unavailable')}</option>}
              {models.map(m => <option key={m.id} value={m.id} disabled={!m.enabled}>{m.name}{!m.enabled ? ` · ${tr('Unavailable')}` : ''}</option>)}
            </select>
            <button class="qoder-icon" type="button" title={tr('Refresh models')} aria-label={tr('Refresh models')} disabled={!!busy || !!pending} onClick={() => void loadModels()}><ChatIcon name="refresh" /></button>
          </div>
          <span class="qoder-shortcut" title={tr('Enter to send; Shift+Enter for a new line')}>Enter ↵</span>
          <button class="qoder-send" type="submit" aria-label={tr('Send message')} title={tr('Send message')} disabled={!!busy || !!pending || !draft.trim() || !connected || !runtimeAvailable || !modelAvailable}><ChatIcon name="send" /></button>
        </div>
        </div>
        <p class="qoder-disclaimer">{tr('AI can make mistakes. Review circuit proposals before applying.')}</p>
      </form>
    </>}
  </aside>;
}
