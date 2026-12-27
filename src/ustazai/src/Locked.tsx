import { FileText, Gamepad2, LockKeyhole, Presentation, Timer } from 'lucide-react';

const inside = [
  [FileText, 'Сабақ жоспары мен материалдар', 'ҚМЖ, тест, жұмыс парағы, бағалау критерийлері, сөзжұмбақ'],
  [Presentation, 'Презентация', 'Суретті слайдтар, PowerPoint файлы және экраннан көрсету'],
  [Gamepad2, 'Сыныптағы ойындар', 'Арқан тартыс, өз ойыным, викторина, сөзді тап'],
  [Timer, 'Сабақты жүргізу', 'Таймер, топқа бөлу, кездейсоқ таңдау, ұпай тақтасы']
] as const;

export default function Locked({ offline }: { offline: boolean }) {
  return (
    <main className="locked">
      <section className="card locked-card">
        <span className="locked-badge"><LockKeyhole size={16} aria-hidden="true" />Ақылы</span>
        <h1>ЖИ көмекші</h1>
        <p>{offline ? 'Сервермен байланыс болмады. Интернетті тексеріп, бетті қайта жүктеңіз.' : 'Оқытушыға арналған құралдар жинағы. Қолдану үшін рұқсат керек.'}</p>
        <ul>{inside.map(([Icon, title, text]) => <li key={title}><Icon size={22} aria-hidden="true" /><span><b>{title}</b><small>{text}</small></span></li>)}</ul>
        <div className="row">
          {offline ? <button className="btn primary" type="button" onClick={() => location.reload()}>Қайта жүктеу</button> : <a className="btn primary" href="/teacher/?next=ustazai">Оқытушы болып кіру</a>}
          <a className="btn" href="/">Басты бетке қайту</a>
        </div>
      </section>
    </main>
  );
}
