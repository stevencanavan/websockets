import { useEffect, useRef, useState } from 'react';
import './App.css';

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8080';

function App() {
  const wsRef = useRef(null);

  const [status, setStatus] = useState('disconnected');
  const [clientId, setClientId] = useState('');
  const [tickerStatus, setTickerStatus] = useState({ status: '', since: '' });
  const [text, setText] = useState('Hello WebSocket');
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;
    setStatus('connecting');

    ws.onopen = () => setStatus('connected');

    ws.onmessage = event => {
      const parsed = JSON.parse(event.data);
      if (parsed.type === 'welcome') {
        setClientId(parsed.id);
      } else if (parsed.type === 'feed_status') {
        setTickerStatus({ status: parsed.status, since: parsed.since });
      }
      setMessages(parsed);
    };

    ws.onerror = () => setStatus('error');
    ws.onclose = () => setStatus('disconnected');

    return () => ws.close();
  }, []);

  function sendMessage() {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify({ type: 'echo', text }));
  }

  return (
    <main className="app">
      <h1>Simple WebSocket Demo</h1>
      <p className="meta">
        Status: <strong>{status}</strong>
        {clientId ? ` | Client ID: ${clientId}` : ''}
      </p>

      <div className="composer">
        <input
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="Type text to echo"
        />
        <button type="button" onClick={sendMessage}>
          Send Echo
        </button>
      </div>
      <button type="button" onClick={() => wsRef.current?.close()}>
        Close Connection
      </button>

      <div>
        <p>
          Ticker Status: <strong>{tickerStatus.status}</strong>
          {tickerStatus.since ? ` | Since: ${tickerStatus.since}` : ''}
        </p>
      </div>

      <section className="log">
        <h2>Message Log</h2>
        {messages.length === 0 ? (
          <p className="empty">No messages yet.</p>
        ) : (
          <pre>{JSON.stringify(messages, null, 2)}</pre>
        )}
      </section>
    </main>
  );
}

export default App;
