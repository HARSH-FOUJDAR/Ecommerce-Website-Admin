import { useCallback, useEffect, useState } from 'react';

const KEY = 'adminPages';
const EVENT = 'admin-pages-change';

const readAll = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
};

export default function usePageState(pageKey) {
  const [state, setState] = useState(() => readAll()[pageKey] || {});

  useEffect(() => {
    setState(readAll()[pageKey] || {});
    const onChange = (e) => { if (e.detail === pageKey) setState(readAll()[pageKey] || {}); };
    window.addEventListener(EVENT, onChange);
    return () => window.removeEventListener(EVENT, onChange);
  }, [pageKey]);

  const update = useCallback((fn) => {
    const all = readAll();
    all[pageKey] = fn(all[pageKey] || {});
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { return; }
    window.dispatchEvent(new CustomEvent(EVENT, { detail: pageKey }));
  }, [pageKey]);

  return [state, update];
}
