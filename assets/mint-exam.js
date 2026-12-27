/* Сабақтың «Тест» қойындысы. Сұрақтар: assets/python-test/NN.json (scripts/build-python-test.mjs жасайды).
   Әр сұрақта 4 жауап бар, қорда біріншісі дұрыс, экранда орны араласады. Әр тапсыруда қордан жаңа іріктеу алынады. */
(async function () {
  'use strict';
  const root = document.getElementById('mint-exam') || document.querySelector('[data-py-test]');
  if (!root) return;
  const lesson = Number(root.dataset.pyTest || location.pathname.split('/').pop().slice(0,2)) || 1;
  root.id = 'mint-exam';
  /* Басқа курс (SQL) өз қорын data-bank, атауын data-course арқылы береді */
  const course = root.dataset.course || 'Python', slug = 'bbk-'+course.toLowerCase()+'-', bankPath = root.dataset.bank || '/assets/python-test/';
  const key = slug+String(lesson).padStart(2,'0')+'-exam-v2';
  const seenKey = slug+String(lesson).padStart(2,'0')+'-exam-seen';
  let bank;
  try {
    const response = await fetch(bankPath+String(lesson).padStart(2,'0')+'.json', {cache:'no-cache'});
    if (!response.ok) throw Error('Question bank unavailable');
    bank = await response.json();
  } catch {
    root.textContent = 'Тест жүктелмеді. Интернетті тексеріп, бетті жаңарт.';
    return;
  }
  const questions = bank.questions.map((q,id) => ({...q, id, code: q.code + (q.input ? '\n\n# Енгізілді: '+q.input.split('\n').join(', ') : '')}));
  const count = bank.count;
  const duration = count * 60 * 1000;
  /* data-kinds: сұрақ түрлерінің басқа атауы (ЖИ курсында «Есеп,Талдау,Теория») */
  const kinds = root.dataset.kinds?.split(',');
  const categoryNames = kinds ? {c:kinds[0],e:kinds[1],t:kinds[2]} : {c:'Код',e:'Қатені табу',t:'Теория'};
  const pane = root.closest('[role=tabpanel],.pl-pane');
  if ((lesson !== 1 || root.dataset.bank) && pane) {
    const sync = () => document.body.classList.toggle('mint-testing', !pane.hidden);
    new MutationObserver(sync).observe(pane,{attributes:true,attributeFilter:['hidden']});
    sync();
  }
  const el = (tag, attrs={}, ...kids) => {
    const node = document.createElement(tag);
    for (const [name,value] of Object.entries(attrs)) {
      if (name === 'class') node.className=value;
      else if (name === 'onclick') node.addEventListener('click',value);
      else node.setAttribute(name,String(value));
    }
    node.append(...kids.flat().filter(x=>x!==null && x!==undefined));
    return node;
  };
  const button=(label,click,cls='exam-btn',attrs={})=>el('button',{type:'button',class:cls,onclick:click,...attrs},label);
  const shuffle = list => {
    const out=[...list];
    for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}
    return out;
  };
  const time = ms => {
    const seconds=Math.max(0,Math.ceil(ms/1000));
    return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
  };
  const seconds = ms => (ms/1000).toFixed(1).replace('.',',')+' с';
  const resultLabels = {right:'Дұрыс',wrong:'Қате',blank:'Жауапсыз'};
  /* Сұрақ кестеге қатысты болса, кесте кодтың үстінде тұрады */
  const tables = q => q.tables ? el('div',{class:'exam-tables'},q.tables.map(t=>{const box=el('div',{},el('b',{},t.name)),view=el('div',{});view.innerHTML=window.SqlView.table(t.cols,t.rows);box.append(view);return box;})) : null;
  let state=null, tick=null, last=Date.now();
  function save(){try{sessionStorage.setItem(key,JSON.stringify(state));}catch{}}
  function restore(){
    try {
      const saved=JSON.parse(sessionStorage.getItem(key));
      if(saved?.version===bank.version && saved.questions?.length===count && saved.answers?.length===count && saved.times?.length===count && saved.questions.every(q=>questions[q.id])) return saved;
    }catch{}
    return null;
  }
  const answered=()=>state.answers.filter(x=>x!==null).length;
  const questionAt=i=>questions[state.questions[i].id];
  const correctAt=i=>state.questions[i].options.indexOf(0);
  const statusAt=i=>state.answers[i]===null?'blank':state.answers[i]===correctAt(i)?'right':'wrong';
  /* Уақыт тек жауап берілгенше есептеледі, түсіндірмені оқу уақыты сұраққа қосылмайды. */
  function accrue(){
    if (!state || state.finished) return;
    const now=Math.min(Date.now(),state.deadline);
    if (state.answers[state.index]===null) state.times[state.index]+=Math.max(0,now-last);
    last=now;
  }
  /* Код, қате табу және теория қордағы үлесіне сай алынады. Алдымен бұрын аз түскен сұрақтар таңдалады. */
  function pick(){
    let seen={};
    try{seen=JSON.parse(localStorage.getItem(seenKey))||{};}catch{}
    if(seen.version!==bank.version)seen={version:bank.version,times:{}};
    const groups=Object.keys(categoryNames).map(type=>{
      const list=questions.filter(q=>q.type===type), share=list.length*count/questions.length;
      return {list,n:Math.floor(share),rest:share%1};
    });
    let left=count-groups.reduce((sum,g)=>sum+g.n,0);
    [...groups].sort((a,b)=>b.rest-a.rest).forEach(g=>{if(left>0){g.n++;left--;}});
    const times=q=>seen.times[q.id]||0;
    const chosen=shuffle(groups.flatMap(g=>shuffle(g.list).sort((a,b)=>times(a)-times(b)).slice(0,g.n)));
    chosen.forEach(q=>{seen.times[q.id]=times(q)+1;});
    try{localStorage.setItem(seenKey,JSON.stringify(seen));}catch{}
    return chosen;
  }
  function start(){
    document.body.classList.remove('mint-exam-complete');
    clearInterval(tick);
    const chosen=pick();
    last=Date.now();
    state={version:bank.version,questions:chosen.map(q=>({id:q.id,options:shuffle([0,1,2,3])})),answers:Array(count).fill(null),times:Array(count).fill(0),flags:Array(count).fill(false),index:0,started:last,deadline:last+duration,finished:null};
    save(); renderQuestion(); activateTimer(); root.scrollIntoView({block:"start"});
  }
  function startScreen(){
    clearInterval(tick);
    root.replaceChildren(el('section',{class:'exam-welcome'},
      el('div',{class:'exam-welcome-icon','aria-hidden':'true'},'✓'),
      el('div',{class:'exam-kicker'},course.toUpperCase()+' · '+lesson+'-САБАҚ'),
      el('h2',{},'Тақырыптық тест'),
      el('p',{},'Осы сабақ бойынша біліміңді тексер.'),
      el('div',{class:'exam-welcome-metrics'},el('div',{},el('strong',{},String(count)),el('small',{},'сұрақ')),el('div',{},el('strong',{},count+' мин'),el('small',{},'жалпы уақыт')),el('div',{},el('strong',{},'4'),el('small',{},'жауап, біреуі дұрыс'))),
      el('ul',{class:'exam-instructions'},el('li',{},kinds?'Есептеу, жағдайды талдау және теория сұрақтары араласып келеді.':(root.dataset.bank?'Сұраныстың':'Кодтың')+' нәтижесі, қатені табу және теория сұрақтары араласып келеді.'),el('li',{},'Жауап берген соң дұрыс не қате екені мен түсіндірмесі бірден шығады.'),el('li',{},'Әр тапсырған сайын сұрақтар мен жауаптардың орны ауысады.'),el('li',{},'Соңында әр сұраққа кеткен уақыт диаграммасы көрсетіледі.')),
      button('Тестті бастау →',start,'exam-btn primary')));
  }
  function activateTimer(){
    clearInterval(tick);
    function update(){
      if(!state || state.finished)return;
      accrue();save();
      if(Date.now()>=state.deadline){finish(true);return;}
      const timer=root.querySelector('#exam-timer');
      if(timer){timer.textContent=time(state.deadline-Date.now());timer.parentElement.classList.toggle('urgent',state.deadline-Date.now()<60000);}
    }
    update();if(!state.finished)tick=setInterval(update,500);
  }
  function move(index){
    if(state.finished||index<0||index>=count)return;
    accrue();state.index=index;save();renderQuestion();
    const question=root.querySelector('.exam-question');
    if(question.getBoundingClientRect().top<0)question.scrollIntoView({block:'start',behavior:'instant'});
  }
  function renderQuestion(){
    const i=state.index, q=questionAt(i), order=state.questions[i].options;
    const nav=el('div',{class:'exam-numbers','aria-label':'Сұрақтар'},state.questions.map((_,j)=>button(String(j+1),()=>move(j),'exam-number'+(state.answers[j]!==null?' result-'+statusAt(j):'')+(state.flags[j]?' flagged':'')+(i===j?' current':''),{'aria-label':(j+1)+'-сұрақ'+(state.answers[j]!==null?', '+resultLabels[statusAt(j)]:'')+(state.flags[j]?', белгіленген':''),'aria-current':i===j?'step':'false'})));
    const given=state.answers[i], done=given!==null;
    const options=el('div',{class:'exam-options',role:'group','aria-label':'Жауаптар'},order.map((option,j)=>{
      const correct=done && option===0, wrong=done && given===j && option!==0;
      const label=correct?(given===j?'✓ Дұрыс':'✓ Дұрыс жауап'):wrong?'× Сенің жауабың':'';
      const node=button(el('span',{class:'exam-option-content'},el('b',{class:'exam-letter'},'ABCD'[j]),el('span',{class:'exam-option-text'+(q.type==='c'?' exam-mono':'')},q.options[option]),label?el('small',{class:'exam-choice-label'},label):null),()=>{
        if(state.finished || state.answers[i]!==null)return;
        accrue();state.answers[i]=j;save();renderQuestion();
        root.querySelector('.exam-question-foot .primary').focus({preventScroll:true});
        root.querySelector('.exam-question-foot').scrollIntoView({block:'nearest',behavior:'smooth'});
      },'exam-option'+(done?' exam-review-choice':'')+(correct?' correct':'')+(wrong?' incorrect':''));
      node.disabled=done;
      return node;
    }));
    const explanation=el('div',{'aria-live':'polite'},done?el('div',{class:'exam-explanation '+statusAt(i)},el('b',{},statusAt(i)==='right'?'Дұрыс':'Қате'),el('p',{},q.reason)):null);
    const previous=button('← Алдыңғы',()=>move(i-1));previous.disabled=i===0;
    const next=button(i===count-1?'Аяқтау':'Келесі →',()=>i===count-1?confirmFinish():move(i+1),'exam-btn primary');
    const flag=button(state.flags[i]?'⚑ Белгіленді':'⚐ Кейін қарау',()=>{state.flags[i]=!state.flags[i];save();renderQuestion();root.querySelector('.exam-flag')?.focus({preventScroll:true});},'exam-btn exam-flag',{'aria-pressed':state.flags[i]});
    root.replaceChildren(el('div',{class:'exam-live'},
      el('header',{class:'exam-top'},el('div',{},el('b',{},'Тақырыптық тест'),el('small',{},answered()+' / '+count+' жауап берілді')),el('div',{class:'exam-timer'},el('small',{},'Қалған уақыт'),el('strong',{id:'exam-timer'},time(state.deadline-Date.now()))),button('Тестті аяқтау',confirmFinish,'exam-btn exam-finish')),
      el('div',{class:'exam-progress'},el('span',{style:'width:'+answered()/count*100+'%'})),
      el('div',{class:'exam-layout'},el('article',{class:'exam-question'},el('div',{class:'exam-question-head'},el('span',{},(i+1)+' / '+count+'-сұрақ'),flag),el('h2',{},q.prompt),tables(q),q.code?el('pre',{class:'exam-code'},q.code):null,options,explanation,el('div',{class:'exam-question-foot'},previous,next)),
      el('aside',{class:'exam-navigator'},el('h3',{},'Сұрақтар'),nav,el('div',{class:'exam-nav-legend'},el('span',{},el('i',{class:'legend-right'}),'Дұрыс'),el('span',{},el('i',{class:'legend-wrong'}),'Қате'),el('span',{},el('i',{class:'legend-empty'}),'Жауапсыз'),el('span',{},el('i',{class:'legend-flag'}),'Кейін қарау'))))));
  }
  function confirmFinish(){
    if(state.finished)return;
    const remain=count-answered();
    const dialog=el('dialog',{class:'exam-confirm','aria-label':'Тестті аяқтау'});
    dialog.append(el('h2',{},'Тестті аяқтаймыз ба?'),el('p',{},remain?remain+' сұрақ жауапсыз қалды. Аяқтасаң, жауаптарың сақталып, нәтиже есептеледі.':'Барлық сұраққа жауап бердің. Нәтижеңді көре аласың.'),el('div',{class:'exam-confirm-actions'},button('Жалғастыру',()=>dialog.close()),button('Аяқтау',()=>{dialog.close();finish(false);},'exam-btn primary')));
    dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);dialog.showModal();
  }
  function finish(expired){
    if(!state || state.finished)return;
    accrue();state.finished=Math.min(Date.now(),state.deadline);state.expired=expired;save();clearInterval(tick);
    document.querySelector('.exam-confirm[open]')?.close();renderResults();window.scrollTo({top:0,behavior:'instant'});
  }
  function renderResults(){
    document.body.classList.add('mint-exam-complete');
    const statuses=state.questions.map((_,i)=>statusAt(i));
    const right=statuses.filter(x=>x==='right').length, wrong=statuses.filter(x=>x==='wrong').length, blank=count-right-wrong;
    const elapsed=state.finished-state.started, percent=Math.round(right/count*100), max=Math.max(4000,Math.ceil(Math.max(...state.times)/4000)*4000);
    const slow=state.times.indexOf(Math.max(...state.times));
    const cells=state.questions.map((_,i)=>{
      const label=(i+1)+'-сұрақ · '+seconds(state.times[i]);
      const height=Math.max(2,state.times[i]/max*100);
      const bar=el('span',{class:'exam-chart-bar',style:'height:'+height+'%'});
      const value=state.times[i]>0?el('span',{class:'exam-chart-value',style:'bottom:calc('+height+'% + 4px)'},state.times[i]<10000?(state.times[i]/1000).toFixed(1):String(Math.round(state.times[i]/1000))):null;
      return button(el('span',{class:'exam-chart-cell-content'},el('span',{class:'exam-chart-track'},bar,value),el('span',{class:'exam-chart-number'},String(i+1))),()=>reviewQuestion(i,true),'exam-chart-cell '+statuses[i],{title:label,'aria-label':label});
    });
    const metric=(value,label,cls='')=>el('div',{class:'exam-metric '+cls},el('strong',{},String(value)),el('small',{},label));
    root.replaceChildren(el('section',{class:'exam-results'},
      el('header',{class:'exam-result-summary'},
        el('div',{class:'exam-result-banner'},
          el('div',{class:'exam-ring',style:'--score:'+percent+'%'},el('div',{},el('strong',{},percent+'%'))),
          el('div',{class:'exam-result-copy'},el('span',{class:'exam-kicker'},state.expired?'Уақыт аяқталды':'Тест аяқталды'),el('h2',{},right+' / '+count+' балл'))),
        el('div',{class:'exam-metrics'},metric(right,'Дұрыс','right'),metric(wrong,'Қате','wrong'),metric(blank,'Жауапсыз','blank'),metric(time(elapsed),'Уақыт')),
        button('Қайта тапсыру',start,'exam-btn primary')),
      el('section',{class:'exam-result-section exam-time-chart'},
        el('div',{class:'exam-section-head'},el('h3',{},'Әр сұраққа кеткен уақыт'),el('div',{class:'exam-time-details'},el('span',{},'Орташа '+seconds(state.times.reduce((a,b)=>a+b,0)/count)),el('b',{},'Ең ұзақ: '+(slow+1)+'-сұрақ · '+seconds(state.times[slow])))),
        el('div',{class:'exam-chart-scroll'},el('div',{class:'exam-chart'},el('div',{class:'exam-chart-axis'},[1,.5,0].map(r=>el('span',{},Math.round(max/1000*r)+' с'))),el('div',{class:'exam-chart-grid',style:'grid-template-columns:repeat('+count+',minmax(0,1fr))'},cells)))),
      el('section',{class:'exam-result-questions',id:'exam-review'},el('div',{id:'exam-review-layout',class:'exam-layout'}))));
    reviewQuestion(state.index);
  }
  function reviewQuestion(index, scroll = false) {
    if (index < 0 || index >= count) return;
    state.index = index;
    save();
    const q = questionAt(index);
    const given = state.answers[index];
    const status = statusAt(index);
    const order = state.questions[index].options;
    const options = el('div',{class:'exam-options exam-reviewed-options','aria-label':'Жауаптар'},
      order.map((original,j) => {
        const correct = original === 0;
        const incorrect = given === j && !correct;
        const label = correct ? (given === j ? '✓ Сенің дұрыс жауабың' : '✓ Дұрыс жауап') : incorrect ? '× Сенің жауабың' : '';
        return el('div',{class:'exam-option exam-review-choice'+(correct?' correct':'')+(incorrect?' incorrect':'')},
          el('span',{class:'exam-option-content'},el('b',{class:'exam-letter'},'ABCD'[j]),el('span',{class:'exam-option-text'+(q.type==='c'?' exam-mono':'')},q.options[original]),label?el('small',{class:'exam-choice-label'},label):null));
      }));
    const previous = button('← Алдыңғы',()=>reviewQuestion(index-1));
    previous.disabled = index === 0;
    const next = button('Келесі →',()=>reviewQuestion(index+1),'exam-btn primary');
    next.disabled = index === count-1;
    const navigation = el('div',{class:'exam-numbers','aria-label':'Сұрақ нәтижелері'},
      state.questions.map((_,j)=>{
        const result = statusAt(j);
        return button(String(j+1),()=>reviewQuestion(j),
          'exam-number result-'+result+(j===index?' current':''),
          {'aria-label':(j+1)+'-сұрақ, '+resultLabels[result], 'aria-current':j===index?'step':'false', title:(j+1)+'-сұрақ · '+resultLabels[result]});
      }));
    const explanation = el('div',{class:'exam-explanation'},el('b',{},'Түсіндірме'),el('p',{},q.reason));
    const question = el('article',{class:'exam-question',id:'exam-current-review'},
      el('div',{class:'exam-question-head'},el('span',{},(index+1)+' / '+count+'-сұрақ'),
        el('div',{class:'exam-review-meta'},el('span',{class:'exam-status '+status},({right:'✓ ',wrong:'× ',blank:'— '})[status]+resultLabels[status]),el('small',{},seconds(state.times[index])))),
      el('h2',{},q.prompt),tables(q),q.code?el('pre',{class:'exam-code'},q.code):null,options,explanation,
      el('div',{class:'exam-question-foot'},previous,next));
    const panel = el('aside',{class:'exam-navigator exam-result-navigator'},el('h3',{},'Сұрақтар'),navigation,
      el('div',{class:'exam-nav-legend'},el('span',{},el('i',{class:'legend-right'}),'Дұрыс'),el('span',{},el('i',{class:'legend-wrong'}),'Қате'),el('span',{},el('i',{class:'legend-empty'}),'Жауапсыз')),
      el('div',{class:'exam-result-categories'},el('h3',{},'Сұрақ түрлері бойынша'),Object.entries(categoryNames).map(([category,name])=>{
        const indices=state.questions.map((_,j)=>questionAt(j).type===category?j:null).filter(j=>j!==null);
        if(!indices.length)return null;
        const score=indices.filter(j=>statusAt(j)==='right').length;
        return el('div',{class:'exam-category'},el('div',{},el('span',{},name),el('b',{},score+' / '+indices.length)),el('div',{class:'exam-category-bar'},el('span',{style:'width:'+score/indices.length*100+'%'})));
      }))); 
    root.querySelector('#exam-review-layout').replaceChildren(question,panel);
    root.querySelectorAll('.exam-chart-cell').forEach((cell,j)=>cell.classList.toggle('current',index===j));
    if (scroll && window.innerWidth <= 640 && question.getBoundingClientRect().bottom > window.innerHeight) question.scrollIntoView({block:'nearest',behavior:'smooth'});
  }
  state=restore();
  if(!state)startScreen();
  else if(state.finished)renderResults();
  else {last=Date.now();if(last>=state.deadline)finish(true);else{renderQuestion();activateTimer();}}
  window.addEventListener('pagehide',()=>{accrue();save();});
})();
