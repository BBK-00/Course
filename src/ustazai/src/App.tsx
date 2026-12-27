import { Component, lazy, Suspense, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { AlarmClock, ArrowLeft, BookOpenText, Brain, Camera, ChartNoAxesColumn, ClipboardCheck, ClipboardList, Dices, FileText, Gamepad2, Grid3x3, Hand, HeartHandshake, House, Layers, Lightbulb, ListChecks, LogOut, Mail, Maximize, Mic, Palette, PersonStanding, Presentation, Search, Smile, Sparkles, SpellCheck, Swords, Trophy, Users, WandSparkles, type LucideIcon } from 'lucide-react';
import { HistoryList, openSaved, readHistory, removeHistory, type Saved } from './Workspace';
import { cx, useTeacher } from './ui';

const Lesson = lazy(() => import('./tools/Lesson'));
const Slides = lazy(() => import('./tools/Slides'));
const Materials = lazy(() => import('./tools/Materials'));
const Duel = lazy(() => import('./tools/Duel'));
const FacePick = lazy(() => import('./tools/FacePick'));
const from = <K extends string>(load: () => Promise<Record<K, ComponentType<any>>>, name: K) => lazy(async () => ({ default: (await load())[name] }));
const games = () => import('./tools/AiGames'), words = () => import('./tools/Words'), focus = () => import('./tools/Focus'), room = () => import('./tools/Classroom');
const Quiz = from(games, 'Quiz'), Cards = from(games, 'Cards'), Crossword = from(games, 'Crossword'), Jeopardy = from(games, 'Jeopardy');
const WordGuess = from(words, 'WordGuess'), Letters = from(words, 'Letters'), Memory = from(focus, 'Memory'), Colors = from(focus, 'Colors');
const LessonTimer = from(room, 'LessonTimer'), Groups = from(room, 'Groups'), Picker = from(room, 'Picker'), Assess = from(room, 'Assess'), Reflection = from(room, 'Reflection'), Noise = from(room, 'Noise'), Score = from(room, 'Score');

type Group = 'docs' | 'games' | 'class';
interface Props { saved?: Saved; topic?: string }
interface Tool { id: string; group: Group; title: string; text: string; icon: LucideIcon; view: (props: Props) => ReactNode }
const material = (id: string, title: string, text: string, icon: LucideIcon): Tool => ({ id, group: 'docs', title, text, icon, view: p => <Materials tool={id} {...p} /> });

const tools: Tool[] = [
  { id: 'lessonPlan', group: 'docs', title: 'ҚМЖ', text: 'Кезеңі, тапсырмасы, дескрипторы бар толық жоспар', icon: ClipboardList, view: p => <Lesson {...p} /> },
  { id: 'presentation', group: 'docs', title: 'Презентация', text: 'Суреті мен түсіндірмесі бар слайдтар', icon: Presentation, view: p => <Slides {...p} /> },
  material('test', 'Тест', 'Бірнеше нұсқа және жауап парағы', ListChecks),
  material('worksheet', 'Жұмыс парағы', 'Үлестіріп беретін тапсырмалар', FileText),
  material('rubric', 'Бағалау критерийлері', 'Жұмысты балға бөлетін кесте', ClipboardCheck),
  material('explain', 'Қарапайым түсіндіру', 'Қиын тақырыпқа ұқсату мен мысал', Lightbulb),
  material('starter', 'Сергіту және сабақ ашары', 'Сабақты қызықты бастайтын идеялар', Sparkles),
  material('adapt', 'Мәтінді бейімдеу', 'Оңайлату, қысқарту, аудару', BookOpenText),
  material('letter', 'Хат пен пікір', 'Ата-анаға хат, жұмысқа пікір, мінездеме', Mail),
  { id: 'jeopardy', group: 'games', title: 'Өз ойыным', text: 'Топтар ұпайға таласатын сұрақ тақтасы', icon: Trophy, view: p => <Jeopardy {...p} /> },
  { id: 'quiz', group: 'games', title: 'Викторина', text: 'Сәйкестендіру және дұрыс па, бұрыс па', icon: HeartHandshake, view: p => <Quiz {...p} /> },
  { id: 'crossword', group: 'games', title: 'Сөзжұмбақ', text: 'Экранда шешуге де, басып шығаруға да', icon: Grid3x3, view: p => <Crossword {...p} /> },
  { id: 'cards', group: 'games', title: 'Карточкалар', text: 'Терминдерді қайталау', icon: Layers, view: p => <Cards {...p} /> },
  { id: 'rope', group: 'games', title: 'Арқан тартыс', text: 'Екі топ сұраққа жауап беріп жарысады', icon: Swords, view: () => <Duel kind="rope" /> },
  { id: 'race', group: 'games', title: 'Қаппен жарыс', text: 'Мәреге бірінші болып жету', icon: PersonStanding, view: () => <Duel kind="race" /> },
  { id: 'words', group: 'games', title: 'Сөзді тап', text: 'Әріптеп жасырын сөзді ашу', icon: SpellCheck, view: () => <WordGuess /> },
  { id: 'letters', group: 'games', title: 'Әріп құрастыру', text: 'Тінтуірмен не қол қимылымен', icon: Hand, view: () => <Letters /> },
  { id: 'memory', group: 'games', title: 'Есте сақтау', text: 'Сандардың орнын жаттау', icon: Brain, view: () => <Memory /> },
  { id: 'colors', group: 'games', title: 'Түсті тап', text: 'Өзгеше шаршыны табу', icon: Palette, view: () => <Colors /> },
  { id: 'timer', group: 'class', title: 'Таймер', text: 'Үлкен сағат, соңында дыбыс береді', icon: AlarmClock, view: () => <LessonTimer /> },
  { id: 'picker', group: 'class', title: 'Кездейсоқ таңдау', text: 'Кім жауап беретінін анықтау', icon: Dices, view: () => <Picker /> },
  { id: 'groups', group: 'class', title: 'Топқа бөлу', text: 'Тізімді тең топтарға бөлу', icon: Users, view: () => <Groups /> },
  { id: 'score', group: 'class', title: 'Ұпай тақтасы', text: 'Топтардың ұпайын санау', icon: ChartNoAxesColumn, view: () => <Score /> },
  { id: 'noise', group: 'class', title: 'Шу өлшегіш', text: 'Сынып шуласа, белгі береді', icon: Mic, view: () => <Noise /> },
  { id: 'assess', group: 'class', title: 'Жедел бағалау', text: 'Сабақ үстінде балл қойып отыру', icon: ClipboardCheck, view: () => <Assess /> },
  { id: 'reflection', group: 'class', title: 'Рефлексия', text: 'Сабақ соңындағы жетістік ағашы', icon: Smile, view: () => <Reflection /> },
  { id: 'face', group: 'class', title: 'Камера таңдайды', text: 'Камерада көрінгендердің бірін таңдау', icon: Camera, view: () => <FacePick /> }
];
const groups: [Group, string, LucideIcon, string][] = [['docs', 'Материалдар', WandSparkles, 'Материал'], ['games', 'Ойындар', Gamepad2, 'Ойын'], ['class', 'Сыныпта', AlarmClock, 'Сынып']];
const plain = (text: string) => text.toLocaleLowerCase('kk');

class Safe extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  render() { return this.state.broken ? <section className="card empty" role="alert"><h2>Құрал ашылмай қалды</h2><p>Бетті жаңартып көріңіз. Дайын материалдарыңыз сақталған.</p><button className="btn primary" type="button" onClick={() => location.reload()}>Жаңарту</button></section> : this.props.children; }
}

export default function App() {
  const teacher = useTeacher();
  const read = () => decodeURIComponent(location.hash.slice(1));
  const [route, setRoute] = useState(read);
  const [start, setStart] = useState<Props & { key: number }>({ key: 0 });
  const [topic, setTopic] = useState('');
  const [query, setQuery] = useState('');
  const [history, setHistory] = useState(readHistory);
  const main = useRef<HTMLElement>(null), first = useRef(true);
  const tool = tools.find(t => t.id === route), group = groups.find(([id]) => id === route);

  useEffect(() => {
    const change = () => setRoute(read());
    const reopen = (event: Event) => { const saved = (event as CustomEvent<Saved>).detail; setStart(s => ({ key: s.key + 1, saved })); location.hash = saved.tool; };
    addEventListener('hashchange', change); openSaved.addEventListener('open', reopen);
    return () => { removeEventListener('hashchange', change); openSaved.removeEventListener('open', reopen); };
  }, []);
  useEffect(() => {
    document.title = (tool?.title || group?.[1] || 'ЖИ көмекші') + (tool || group ? ' | ЖИ көмекші' : ' | BBK Courses');
    setHistory(readHistory()); if (!tool) setStart(s => ({ key: s.key + 1 }));
    if (first.current) { first.current = false; return; }
    scrollTo(0, 0); main.current?.focus({ preventScroll: true });
  }, [route]);
  const open = (id: string, props: Props = {}) => { setStart(s => ({ key: s.key + 1, ...props })); location.hash = id; };
  const found = plain(query).split(/\s+/).filter(Boolean);
  const visible = tools.filter(t => (found.length || !group || t.group === group[0]) && found.every(w => plain(t.title + ' ' + t.text).includes(w)));
  const full = () => document.fullscreenElement ? void document.exitFullscreen() : void main.current?.requestFullscreen().catch(() => {});

  return (
    <div className="shell">
      <nav className="rail" aria-label="ЖИ көмекші">
        <a className="rail-logo" href={teacher ? "/teacher/" : "/"} aria-label={teacher ? "Оқытушы панелі" : "Басты бет"}><b>BBK</b></a>
        <div className="rail-nav">
          <a className={cx('rail-item', !route && 'on')} href="#" aria-current={!route ? 'page' : undefined}><House size={23} strokeWidth={1.7} aria-hidden="true" /><span className="rail-name">Басты</span></a>
          {groups.map(([id, , Icon, short]) => { const on = route === id || tool?.group === id; return <a key={id} className={cx('rail-item', on && 'on')} href={'#' + id} aria-current={route === id ? 'page' : undefined}><Icon size={23} strokeWidth={1.7} aria-hidden="true" /><span className="rail-name">{short}</span></a>; })}
        </div>
        <a className="rail-item rail-out" href={teacher ? "/teacher/" : "/"}><LogOut size={23} strokeWidth={1.7} aria-hidden="true" /><span className="rail-name">{teacher ? "Панель" : "Басты бет"}</span></a>
      </nav>
      <div className="space">
        <header className="topbar">
          <a className="wordmark" href="#">ЖИ көмекші</a>
          {!tool && <label className="search"><Search size={18} aria-hidden="true" /><input type="search" aria-label="Құрал іздеу" placeholder="Құрал іздеу" value={query} onChange={e => setQuery(e.target.value)} /></label>}
          <a className="btn top-back top-home" href="/"><House size={17} aria-hidden="true" />Басты бет</a>
          {teacher ? <a className="btn top-back" href="/teacher/"><ArrowLeft size={17} aria-hidden="true" />Оқытушы панелі</a> : <a className="btn top-back" href="/teacher/?next=ustazai">Оқытушы болып кіру</a>}
        </header>
        <main ref={main} tabIndex={-1}>
          {tool ? <>
            <div className="tool-head"><a className="icon-btn" href={'#' + tool.group} aria-label="Құралдар тізіміне қайту"><ArrowLeft size={20} /></a><div><h1>{tool.title}</h1><p>{tool.text}</p></div>{tool.group !== 'docs' && <button className="btn" type="button" onClick={full}><Maximize size={17} aria-hidden="true" />Толық экран</button>}</div>
            <Safe key={tool.id + start.key}><Suspense fallback={<p className="gate-wait" role="status">Құрал жүктелуде…</p>}>{tool.view({ saved: start.saved?.tool === tool.id ? start.saved : undefined, topic: start.topic })}</Suspense></Safe>
          </> : <>
            {!group && !found.length && <section className="hero">
              <form className="card hero-form" onSubmit={e => { e.preventDefault(); if (topic.trim()) open('lessonPlan', { topic: topic.trim() }); }}>
                <h1>Бүгін қандай тақырып өтесіз?</h1>
                <input aria-label="Сабақ тақырыбы" maxLength={300} value={topic} onChange={e => setTopic(e.target.value)} placeholder="Мысалы: Компьютерлік желілер" />
                <div className="row"><button className="btn primary big" type="submit" disabled={!topic.trim()}><ClipboardList size={18} aria-hidden="true" />ҚМЖ жасау</button><button className="btn big" type="button" disabled={!topic.trim()} onClick={() => open('presentation', { topic: topic.trim() })}><Presentation size={18} aria-hidden="true" />Презентация</button><button className="btn big" type="button" disabled={!topic.trim()} onClick={() => open('test', { topic: topic.trim() })}><ListChecks size={18} aria-hidden="true" />Тест</button></div>
              </form>
              {teacher && <section className="card recent"><h2>Соңғы материалдар</h2>{history.length ? <HistoryList items={history.slice(0, 5)} onRemove={id => { removeHistory(id); setHistory(readHistory()); }} /> : <p className="note">Жасаған жоспарыңыз бен слайдтарыңыз осы жерде сақталады.</p>}</section>}
            </section>}
            {groups.filter(([id]) => found.length ? visible.some(t => t.group === id) : !group || id === group[0]).map(([id, name]) => <section key={id} className="catalog"><h2>{name}</h2><div className="tools">{visible.filter(t => t.group === id).map(t => <button key={t.id} type="button" className="tool" onClick={() => open(t.id)}><span className="tool-icon"><t.icon size={24} strokeWidth={1.7} aria-hidden="true" /></span><span><b>{t.title}</b><small>{t.text}</small></span></button>)}</div></section>)}
            {!visible.length && <section className="card empty"><h2>Мұндай құрал табылмады</h2><button className="btn" type="button" onClick={() => setQuery('')}>Іздеуді тазалау</button></section>}
          </>}
        </main>
      </div>
    </div>
  );
}
