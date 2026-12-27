import { lazy, StrictMode, Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { unlock } from './api';
import Locked from './Locked';
import './styles.css';

const App = lazy(() => import('./App'));

function Gate() {
  const [state, setState] = useState<'checking' | 'open' | 'closed' | 'offline'>('checking');
  useEffect(() => {
    void unlock().then(setState);
    /* Рұқсат cookie-і 12 сағатқа беріледі: бет ұзақ ашық тұрса да құралдар жүктеле берсін. */
    const renew = setInterval(() => void unlock(), 3600000);
    return () => clearInterval(renew);
  }, []);
  if (state === 'checking') return <p className="gate-wait" role="status">Жүктелуде…</p>;
  if (state !== 'open') return <Locked offline={state === 'offline'} />;
  return <Suspense fallback={<p className="gate-wait" role="status">Құралдар жүктелуде…</p>}><App /></Suspense>;
}

createRoot(document.getElementById('root')!).render(<StrictMode><Gate /></StrictMode>);
