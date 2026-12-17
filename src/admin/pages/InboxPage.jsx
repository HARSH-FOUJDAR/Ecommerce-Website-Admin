import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from '../../router';
import { Img, PageTitle, SearchInput } from '../components/ui';
import { deliveryMen } from '../data/dashboard';
import { formatDate } from '../format';
import { useAdminData } from '../store';

const KEY = 'adminInbox';
const read = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
};

export default function InboxPage({ kind = 'customer' }) {
  const { customers } = useAdminData();
  const [threads, setThreads] = useState(read);
  const [q, setQ] = useState('');
  const [active, setActive] = useState(null);
  const [text, setText] = useState('');
  const endRef = useRef(null);

  useEffect(() => { document.title = 'Messages'; }, []);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(threads)); }, [threads]);
  useEffect(() => { setActive(null); setQ(''); }, [kind]);
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }); }, [active, threads]);

  const people = useMemo(() => {
    const base = kind === 'customer'
      ? customers.map((c) => ({ id: `c${c.id}`, name: c.name, img: c.img, sub: c.phone }))
      : deliveryMen.map((d, i) => ({ id: `d${i}`, name: d.name, img: d.img, sub: `Orders delivered: ${d.delivered}` }));
    const t = q.trim().toLowerCase();
    return base.filter((p) => !t || p.name.toLowerCase().includes(t))
      .sort((a, b) => (threads[b.id]?.at(-1)?.ts || 0) - (threads[a.id]?.at(-1)?.ts || 0));
  }, [kind, customers, q, threads]);

  const person = people.find((p) => p.id === active);
  const messages = (active && threads[active]) || [];

  const send = (e) => {
    e.preventDefault();
    const t = text.trim();
    if (!t || !active) return;
    setThreads((all) => ({ ...all, [active]: [...(all[active] || []), { from: 'admin', text: t, ts: Date.now(), at: formatDate(new Date()) }] }));
    setText('');
  };

  return (
    <div className="a-page">
      <PageTitle icon="/admin/icons/chatting-notification.svg" title="Messages" />
      <div className="a-inbox">
        <section className="a-card a-inbox__list">
          <div className="a-subtabs a-inbox__tabs">
            <Link to="/admin/people/messages/index/customer" className={kind === 'customer' ? 'active' : ''}>Customers</Link>
            <Link to="/admin/people/messages/index/delivery-man" className={kind !== 'customer' ? 'active' : ''}>Delivery men</Link>
          </div>
          <div className="a-inbox__search"><SearchInput value={q} onChange={setQ} placeholder="Search..." /></div>
          <ul>
            {people.map((p) => {
              const last = threads[p.id]?.at(-1);
              return (
                <li key={p.id}>
                  <button type="button" className={active === p.id ? 'active' : ''} onClick={() => setActive(p.id)}>
                    <Img src={p.img} fallback="user" alt="" />
                    <span><strong>{p.name}</strong><small>{last ? last.text : p.sub}</small></span>
                    {last && <em>{last.at.split(', ')[1]}</em>}
                  </button>
                </li>
              );
            })}
            {!people.length && <li className="a-pop__empty">No {kind === 'customer' ? 'customer' : 'delivery man'} found</li>}
          </ul>
        </section>
        <section className="a-card a-inbox__chat">
          {person ? (
            <>
              <div className="a-inbox__head"><Img src={person.img} fallback="user" alt="" /><span><strong>{person.name}</strong><small>{person.sub}</small></span></div>
              <div className="a-inbox__messages">
                {messages.length ? messages.map((m, i) => (
                  <div key={i} className={`a-msg ${m.from === 'admin' ? 'is-me' : ''}`}><p>{m.text}</p><small>{m.at}</small></div>
                )) : <p className="a-inbox__hint">No messages yet. Say hello to {person.name}!</p>}
                <span ref={endRef} />
              </div>
              <form className="a-inbox__form" onSubmit={send}>
                <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Start a new message" aria-label="Message" />
                <button type="submit" className="a-btn a-btn--primary" disabled={!text.trim()}><i className="bi bi-send" /> Send</button>
              </form>
            </>
          ) : (
            <div className="a-inbox__empty"><img src="/admin/icons/chatting-notification.svg" alt="" width="64" /><p>Select a {kind === 'customer' ? 'customer' : 'delivery man'} to start a conversation</p></div>
          )}
        </section>
      </div>
    </div>
  );
}
