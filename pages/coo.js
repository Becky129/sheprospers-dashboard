import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

const STORAGE_KEY = 'coo-chat-v1';

const S = {
  page: { maxWidth: 860, margin: '0 auto', padding: '2rem 1rem', fontFamily: 'system-ui, sans-serif', color: '#2b2230' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  log: { display: 'flex', flexDirection: 'column', gap: 14, margin: '1.5rem 0', minHeight: 200 },
  ceo: { alignSelf: 'flex-end', background: '#7a3e6e', color: '#fff', padding: '10px 14px', borderRadius: 14, maxWidth: '80%', whiteSpace: 'pre-wrap' },
  coo: { alignSelf: 'flex-start', background: '#f6eff4', padding: '12px 16px', borderRadius: 14, maxWidth: '92%', whiteSpace: 'pre-wrap', lineHeight: 1.5 },
  status: { fontSize: 13, color: '#6b5a66', margin: '2px 0' },
  notice: { fontSize: 13, color: '#a33', marginTop: 8 },
  form: { display: 'flex', gap: 8, position: 'sticky', bottom: 0, background: '#fff', padding: '12px 0' },
  input: { flex: 1, padding: 12, borderRadius: 10, border: '1px solid #cdb8c6', fontSize: 15, fontFamily: 'inherit', resize: 'vertical' },
  button: { padding: '0 18px', borderRadius: 10, border: 'none', background: '#7a3e6e', color: '#fff', fontSize: 15, cursor: 'pointer' },
  ghost: { padding: '6px 12px', borderRadius: 8, border: '1px solid #cdb8c6', background: '#fff', cursor: 'pointer', whiteSpace: 'nowrap', color: 'inherit', textDecoration: 'none', fontSize: 14 },
};

const STATUS_TEXT = {
  started: (e) => `⏳ COO assigned a task to the ${e.worker}…`,
  done: (e) => `✅ ${e.worker} reported back`,
  failed: (e) => `⚠️ ${e.worker} failed: ${e.error}`,
};

export default function CooChat() {
  const [history, setHistory] = useState([]); // full Claude API history (sent to the server)
  const [chat, setChat] = useState([]); // what the CEO sees
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved) { setHistory(saved.history || []); setChat(saved.chat || []); }
    } catch {}
  }, []);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [chat]);

  const save = (h, c) => localStorage.setItem(STORAGE_KEY, JSON.stringify({ history: h, chat: c }));

  const updateLast = (fn) =>
    setChat((prev) => [...prev.slice(0, -1), fn(prev[prev.length - 1])]);

  async function send(e) {
    e.preventDefault();
    const text = input.trim();
    if (!text || busy) return;

    const nextHistory = [...history, { role: 'user', content: text }];
    const baseChat = [...chat, { role: 'ceo', text }];
    setChat([...baseChat, { role: 'coo', text: '', statuses: [], notice: '' }]);
    setInput('');
    setBusy(true);

    let finalChat = null;
    try {
      const res = await fetch('/api/coo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-dashboard-password': localStorage.getItem('dashboard-password') || '',
        },
        body: JSON.stringify({ messages: nextHistory }),
      });

      if (res.status === 401) {
        const pw = window.prompt('Enter the dashboard password to use the COO chat:');
        if (pw) localStorage.setItem('dashboard-password', pw);
        throw new Error('Password needed. Send your message again.');
      }
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => ({}))).error || `HTTP ${res.status}`);

      // Read the stream: one JSON event per line.
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let reply = { role: 'coo', text: '', statuses: [], notice: '' };
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop();
        for (const line of lines) {
          if (!line.trim()) continue;
          const ev = JSON.parse(line);
          if (ev.type === 'text') reply = { ...reply, text: reply.text + ev.text };
          else if (ev.type === 'worker') reply = { ...reply, statuses: [...reply.statuses, STATUS_TEXT[ev.status](ev)] };
          else if (ev.type === 'notice') reply = { ...reply, notice: ev.text };
          else if (ev.type === 'error') throw new Error(ev.text);
          else if (ev.type === 'done') {
            finalChat = [...baseChat, reply];
            setHistory(ev.messages);
            save(ev.messages, finalChat);
          }
          const snapshot = reply;
          updateLast(() => snapshot);
        }
      }
      if (!finalChat) throw new Error('The connection closed before the COO finished. Please try again.');
    } catch (err) {
      // Nothing is saved for a failed turn, so the conversation stays valid.
      updateLast((last) => ({ ...last, notice: err.message }));
      setInput(text);
    } finally {
      setBusy(false);
    }
  }

  function newChat() {
    if (busy || !window.confirm('Start a new chat? The current conversation will be cleared.')) return;
    setHistory([]); setChat([]); localStorage.removeItem(STORAGE_KEY);
  }

  return (
    <div style={S.page}>
      <div style={S.header}>
        <div>
          <h1 style={{ margin: 0 }}>COO Command Center</h1>
          <p style={{ margin: '4px 0 0', color: '#6b5a66' }}>
            You talk to the COO. It briefs the Research Scout, Product &amp; Funnel Builder and Revenue Analyst.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link href="/" style={S.ghost}>Dashboard</Link>
          <button style={S.ghost} onClick={newChat} disabled={busy}>New chat</button>
        </div>
      </div>

      <div style={S.log}>
        {chat.length === 0 && (
          <p style={{ color: '#6b5a66' }}>
            Try: “Find me a POD niche for midlife women, draft 5 shirt slogans, and tell me if $24.99 is profitable on Etsy.”
          </p>
        )}
        {chat.map((m, i) =>
          m.role === 'ceo' ? (
            <div key={i} style={S.ceo}>{m.text}</div>
          ) : (
            <div key={i} style={S.coo}>
              {m.statuses?.map((s, j) => <div key={j} style={S.status}>{s}</div>)}
              {m.statuses?.length > 0 && m.text && <div style={{ height: 8 }} />}
              {m.text || (busy && i === chat.length - 1 ? 'COO is working…' : '')}
              {m.notice && <div style={S.notice}>{m.notice}</div>}
            </div>
          )
        )}
        <div ref={bottomRef} />
      </div>

      <form style={S.form} onSubmit={send}>
        <textarea
          style={S.input}
          rows={2}
          value={input}
          placeholder="Message your COO…"
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) send(e); }}
          disabled={busy}
        />
        <button style={S.button} disabled={busy || !input.trim()}>{busy ? '…' : 'Send'}</button>
      </form>
    </div>
  );
}
