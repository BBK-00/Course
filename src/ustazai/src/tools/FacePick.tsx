import { useEffect, useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import Questions, { type Question } from './Questions';

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
export default function FacePick() {
  const [questions, setQuestions] = useState<Question[] | null>(null);
  return questions ? <Scene questions={questions} /> : <Questions onStart={setQuestions} />;
}

function Scene({ questions }: { questions: Question[] }) {
  const video = useRef<HTMLVideoElement>(null), layer = useRef<HTMLCanvasElement>(null), api = useRef<any>(null), alive = useRef(true);
  const [state, setState] = useState<'loading' | 'ready' | 'scan' | 'picked' | 'broken'>('loading');
  const [note, setNote] = useState('Камера мен бет тану моделі жүктелуде…');
  const [face, setFace] = useState('');
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState(false);
  const [faces, setFaces] = useState(0);

  const detect = async (): Promise<any[]> => { const f = api.current; return f.detectAllFaces(video.current, new f.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: .3 })); };
  function draw(list: any[], chosen = -1) {
    const canvas = layer.current, v = video.current; if (!canvas || !v || !v.videoWidth) return;
    canvas.width = v.videoWidth; canvas.height = v.videoHeight;
    const g = canvas.getContext('2d')!; g.lineWidth = 4;
    list.forEach((d, i) => { g.strokeStyle = i === chosen ? '#ffce54' : '#8fe0bf'; g.lineWidth = i === chosen ? 9 : 4; g.strokeRect(d.box.x, d.box.y, d.box.width, d.box.height); });
  }
  useEffect(() => {
    alive.current = true;
    let stream: MediaStream | undefined;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } } });
        if (!alive.current) { stream.getTracks().forEach(t => t.stop()); return; }
        video.current!.srcObject = stream; await video.current!.play();
      } catch { if (alive.current) { setState('broken'); setNote('Камера ашылмады. Браузерде камераға рұқсат беріп, қайта кіріңіз.'); } return; }
      try {
        const lib = await import('@vladmandic/face-api');
        if (!lib.nets.tinyFaceDetector.isLoaded) await lib.nets.tinyFaceDetector.loadFromUri(import.meta.env.BASE_URL + 'models/face');
        if (!alive.current) return;
        api.current = lib; setState('ready'); setNote('');
      } catch { if (alive.current) { setState('broken'); setNote('Бет тану моделі жүктелмеді. Бетті жаңартып көріңіз.'); } }
    })();
    return () => { alive.current = false; stream?.getTracks().forEach(t => t.stop()); };
  }, []);
  useEffect(() => {
    if (state !== 'ready') return;
    let stop = false;
    (async () => { while (!stop) { try { const list = await detect(); if (stop) return; setFaces(list.length); draw(list); } catch { /* келесі кадр */ } await wait(250); } })();
    return () => { stop = true; };
  }, [state]);

  async function pick() {
    setState('scan'); setNote('');
    try {
      let best: any[] = [];
      for (const until = Date.now() + 1500; Date.now() < until;) { const list = await detect(); if (!alive.current) return; if (list.length >= best.length) { best = list; draw(list); } await wait(60); }
      if (!best.length) { setState('ready'); setNote('Бет көрінбеді. Камераны студенттерге қаратыңыз.'); return; }
      const chosen = Math.floor(Math.random() * best.length), box = best[chosen].box, v = video.current!;
      const canvas = document.createElement('canvas'), pad = box.width * .35;
      const x = Math.max(0, box.x - pad), y = Math.max(0, box.y - pad * 1.4), w = Math.min(v.videoWidth - x, box.width + pad * 2), h = Math.min(v.videoHeight - y, box.height + pad * 2);
      canvas.width = w; canvas.height = h; canvas.getContext('2d')!.drawImage(v, x, y, w, h, 0, 0, w, h);
      for (let i = 0; i < 9 && best.length > 1; i++) { draw(best, i % best.length); await wait(90 + i * 22); if (!alive.current) return; }
      draw(best, chosen); await wait(600); if (!alive.current) return;
      setFace(canvas.toDataURL('image/jpeg', .9)); setOpen(false); setState('picked');
    } catch { if (alive.current) { setState('ready'); setNote('Таңдау үзілді. Қайта басып көріңіз.'); } }
  }
  const q = questions[at];
  return (
    <section className="card face">
      <div className="face-view"><video ref={video} muted playsInline /><canvas ref={layer} />
        {state === 'picked' && <div className="face-picked"><img src={face} alt="Таңдалған студент" /><div><h2>{q.text}</h2>{open ? <p className="note">{q.answer}</p> : <button className="btn" type="button" onClick={() => setOpen(true)}>Жауабын ашу</button>}
          <button className="btn primary" type="button" onClick={() => { setAt((at + 1) % questions.length); setFace(''); setState('ready'); }}>Келесі сұрақ</button></div></div>}</div>
      <div className="row between"><p role="status">{note || (state === 'scan' ? 'Таңдалып жатыр…' : `${faces} адам көрініп тұр`)}</p><button className="btn primary big" type="button" disabled={state !== 'ready'} onClick={() => void pick()}><Camera size={19} aria-hidden="true" />Біреуін таңдау</button></div>
      <p className="note">Бейне құрылғыдан шықпайды: бет тану осы компьютерде орындалады.</p>
    </section>
  );
}
