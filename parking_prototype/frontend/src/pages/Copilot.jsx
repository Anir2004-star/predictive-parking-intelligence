import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquareText, Send } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { request, trafficLink } from '../traffic/api';
import { useStation, useTraffic } from '../traffic/useTraffic';
import { StationPicker, Workspace } from '../traffic/Workspace';

export default function Copilot() {
  const { sample } = useTraffic();
  const { name, selected, select } = useStation();
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(null);
  const latest = useRef(null);

  useEffect(() => () => pending.current?.abort(), []);
  useEffect(() => {
    if (messages.length) latest.current?.scrollIntoView({ block: 'nearest' });
  }, [messages]);

  const ideas = selected
    ? ['What is the risk score for ' + selected.name + '?', 'What should I verify at ' + selected.name + '?']
    : ['Which locations have the highest risk scores?', 'Summarize expected parking violations.'];

  async function send(event) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || pending.current || sample) return;
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setError('');
    const requestMessages = [...messages, { role: 'user', content: selected ? 'Location: ' + selected.name + '\n' + text : text }];
    const timeout = setTimeout(() => controller.abort(new Error('Copilot took too long to respond. Please try again.')), 30000);
    try {
      const answer = await request('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: requestMessages }),
        signal: controller.signal,
      });
      if (typeof answer.response !== 'string' || !answer.response.trim()) throw new Error('Copilot returned an empty answer.');
      if (!controller.signal.aborted) {
        setMessages([...requestMessages, { role: 'assistant', content: answer.response }]);
        setDraft('');
      }
    } catch (failure) {
      if (controller.signal.reason?.name !== 'AbortError') setError(failure.message);
    } finally {
      clearTimeout(timeout);
      if (pending.current === controller) pending.current = null;
      if (controller.signal.reason?.name !== 'AbortError') setBusy(false);
    }
  }

  return (
    <Workspace title="Parking Copilot" description="Ask a question about locations, risk, or expected parking violations.">
      <div className="work-toolbar"><StationPicker name={name} onChange={select} citywide />
        {selected && <Link className="button" to={trafficLink('/predictive', selected.name)}>Open station forecast</Link>}
      </div>
      <section className="panel chat-panel">
        <div className="panel-head"><h2><MessageSquareText size={20} aria-hidden="true" /> Conversation</h2>
          <button className="button" disabled={busy || !messages.length} type="button" onClick={() => { setMessages([]); setError(''); }}>Clear</button>
        </div>
        <div className="chat-messages" role="log" aria-label="Conversation">
          {messages.length ? messages.map((message, index) =>
            <article className="chat-message" data-role={message.role} key={index}>
              <strong>{message.role === 'user' ? 'You' : 'Copilot'}</strong>
              <ReactMarkdown skipHtml components={{ a: ({ children }) => <span>{children}</span>, img: () => null }}>{message.content}</ReactMarkdown>
            </article>
          ) : <div className="chat-start"><h3>Start with a question</h3><div className="actions">
            {ideas.map((idea) => <button className="button" disabled={sample} key={idea} type="button" onClick={() => setDraft(idea)}>{idea}</button>)}
          </div></div>}
          <div ref={latest} />
        </div>
        <form className="chat-form" onSubmit={send}>
          {sample && <p>Copilot uses the model service. Switch to Model to send a question.</p>}
          {error && <p className="form-error" role="alert">{error}</p>}
          <label className="field">Your question
            <textarea rows={2} maxLength={1500} placeholder="Ask about a station or parking risk" value={draft}
              onChange={(event) => setDraft(event.target.value)} disabled={sample || busy} />
          </label>
          <button className="button primary" type="submit" disabled={!draft.trim() || busy || sample}><Send size={16} /> {busy ? 'Sending…' : 'Send question'}</button>
        </form>
      </section>
    </Workspace>
  );
}
