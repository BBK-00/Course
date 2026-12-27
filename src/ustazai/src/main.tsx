import { lazy, StrictMode, Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { unlock } from './api';
import { Teacher } from './ui';
import './styles.css';

const App = lazy(() => import('./App'));

/** Құралдарды кез келген адам көреді. ЖИ тек оқытушыға ашық: оны сервер де тексереді. */
function Root() {
  const [teacher, setTeacher] = useState(false);
  useEffect(() => {
    const check = () => void unlock().then(state => setTeacher(state === 'open'));
    check();
    const renew = setInterval(check, 3600000);
    return () => clearInterval(renew);
  }, []);
  return <Teacher.Provider value={teacher}><Suspense fallback={<p className="gate-wait" role="status">Құралдар жүктелуде…</p>}><App /></Suspense></Teacher.Provider>;
}

createRoot(document.getElementById('root')!).render(<StrictMode><Root /></StrictMode>);
