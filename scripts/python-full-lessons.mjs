/* Толық жазылған сабақтар (2–16, 20–24) және қолмен жасалған 1-сабаққа толықтыру.
   Мәтіні мен коды: python-lessons-basics.mjs, -core.mjs, -loops.mjs, -lists.mjs. Интерактивті бөліктері: assets/python-lessons.js.
   Өзгерткен соң: node scripts/build-python-traces.mjs, node scripts/build-python-theory.mjs, node test/python-theory.test.mjs
   (тест барлық мысалды нақты Python-да орындап, нәтижесін салыстырады). */
import { p, rows, block, table, note, split, predict, mistakes, build } from './python-lesson-kit.mjs';
import { lesson2, lesson3, lesson5, lesson6 } from './python-lessons-basics.mjs';
import { lesson4, lesson7, lesson8, lesson9, lesson10, lesson12 } from './python-lessons-core.mjs';
import { lesson11, lesson13, lesson14, lesson15, lesson16 } from './python-lessons-loops.mjs';
import { lesson20, lesson21, lesson22, lesson23, lesson24 } from './python-lessons-lists.mjs';

export const fullLessons = new Map(Object.entries({ 2: lesson2, 3: lesson3, 4: lesson4, 5: lesson5, 6: lesson6, 7: lesson7, 8: lesson8, 9: lesson9, 10: lesson10, 11: lesson11, 12: lesson12, 13: lesson13, 14: lesson14, 15: lesson15, 16: lesson16, 20: lesson20, 21: lesson21, 22: lesson22, 23: lesson23, 24: lesson24 })
  .map(([n, make]) => [Number(n), build(make)]));

/* Қолмен жасалған беттерде жоқ, бірақ тестте кездесетін мәліметтер: [тақырыбы, мазмұны] */
const additions = {
  1: () => ['8. print() функциясының қосымша мүмкіндіктері', p('Бір `print()` бірнеше мән шығара алады: оларды үтірмен бөл, арасына бос орынды Python өзі қояды. Тырнақша жалғыз да, қос та болады, бірақ ашылғаны мен жабылғаны бірдей болуы керек.')
    + rows([['print("Нәтиже:", 2 + 6)', 'Нәтиже: 8'], ["print('Python')", 'Python'], ['print("А", "Б")', 'А Б'], ['print("Бір")  # бұл бөлік орындалмайды', 'Бір']])
    + p('Нұсқаулар жоғарыдан төмен қарай орындалады. Бос `print()` бір бос жол қалдырады.')
    + block('print("Код")\nprint()\nprint("Дайын")', 'Код\n\nДайын')
    + p('**Қате хабарын оқу.** Соңғы жолында қатенің аты, оның алдында жол нөмірі (`line 3`) тұрады. Іздеуді сол жолдан баста. Мына үшеуінің себебін тап та, ашып тексер.')
    + mistakes([
      { bad: 'print("Сәлем!)', error: 'SyntaxError', why: 'Тырнақша жабылмаған.', fix: 'print("Сәлем!")' },
      { bad: 'print(Сәлем)', error: 'NameError', why: 'Тырнақша жоқ, сондықтан Python оны белгісіз ат деп қабылдайды.', fix: 'print("Сәлем")' },
      { bad: 'print("А")\n    print("Ә")', error: 'IndentationError', why: 'Екінші жолдың алдында артық шегініс бар.', fix: 'print("А")\nprint("Ә")' },
    ])
    + note('Кодты өзгерткен соң қайта іске қос, әйтпесе экранда ескі нәтиже тұрады. Python нұсқасын терминалда `python --version` көрсетеді.')],
};
/* Студия өңдеулері <p>, <h2> ретімен сақталады (src/studio-pages.js, ITEM_RE). Толықтыру оларды жылжытпауы үшін тегтерге сынып қосамыз. */
function addition(make) {
  let title;
  const { examples, html } = build(() => { const [name, body] = make(); title = name; return { lead: '', sections: [['qosymsha', name, body]] }; });
  const body = html.match(/<h2>[\s\S]*?<\/h2>([\s\S]*?)<\/section>/)[1].replace(/<p>/g, '<p class="st-p">').trim();
  return { examples, html: `<h2 class="st-h">${title}</h2>\n${body}` };
}
export const extras = new Map(Object.entries(additions).map(([n, make]) => [Number(n), addition(make)]));
