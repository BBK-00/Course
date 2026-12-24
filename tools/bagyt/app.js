const $=s=>document.querySelector(s), bagytMain=$('main'), dialog=$('dialog')
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icon=name=>'<i data-lucide="'+name+'"></i>'
const icons=()=>lucide.createIcons()
let db,state,queue=Promise.resolve(),timer
function toast(s){
 $('#toast').textContent=s
 clearTimeout(timer)
 timer=setTimeout(()=>$('#toast').textContent='',3000)
}
// Серверсіз нұсқа: курстар мен сұрақтар data.js ішінде, жауаптар осы браузердің жадында ғана сақталады.
const storeKey='bagyt-ai'
async function call(action,params={}){
 if(action==='save'){localStorage.setItem(storeKey,JSON.stringify(params.data));return {ok:true}}
 let data={}
 try{data=JSON.parse(localStorage.getItem(storeKey))||{}}catch(e){}
 return {...bagytData,data}
}
function save(){
 const data=structuredClone(state)
 queue=queue.then(()=>call('save',{data})).then(r=>{if(r.error)toast(r.error)}).catch(()=>toast('Өзгеріс сақталмады. Браузер жады жабық немесе толы.'))
 return queue
}
async function init(action='load',params={}){
 await queue
 const r=await call(action,params)
 if(r.error){$('#error').textContent=r.error;return}
 db=r
 state={tests:{},testDrafts:{},plan:{},drafts:{},results:{},ratings:{},...db.data}
 itMigrate()
 dialog.close()
 render()
}
function modal(content){
 dialog.innerHTML='<button class="close" aria-label="Жабу" onclick="dialog.close()">'+icon('x')+'</button>'+content
 icons()
 if(!dialog.open)dialog.showModal()
}
const pages={home:'Басты бет',surveys:'Сауалнамалар',tests:'Пәндік тесттер',courses:'Курстар',plan:'Оқу жоспарым',results:'Нәтижелерім'}
function render(){
 const [page='home',kind,part]=(location.hash.slice(1)||'home').split('/')
 dialog.close()
 $('nav').classList.remove('open')
 $('nav').innerHTML=Object.entries(pages).map(([k,v])=>`<a class="${(['exam','review'].includes(page)?'tests':page==='quiz'?'surveys':page==='result'?'results':page)===k?'active':''}" href="#${k}">${v}</a>`).join('')
 if(page==='tests')testIndex(kind)
 else if(page==='exam')renderExam(kind,part)
 else if(page==='review')reviewExam(kind,part)
 else if((page==='quiz'||page==='result')&&Object.hasOwn(types,kind)){
   if(page==='quiz')quiz(kind)
   else if(state.results[kind])result(kind)
   else results()
 }else if(page==='courses'||page==='plan')catalog(page==='plan')
 else if(page==='results')results()
 else if(page==='about')about()
 else home(page==='surveys')
 icons()
 window.scrollTo(0,0)
}
function about(){
 bagytMain.innerHTML=`<section class="panel"><h1>BAĞYT AI туралы</h1><p>10–11-сынып оқушылары мен студенттерге арналған оқу жобасы. Тіркелудің қажеті жоқ. Жауаптарың мен нәтижелерің тек осы браузерде сақталады, ешқайда жіберілмейді. Ортақ компьютерде отырсаң, соңында «Нәтижелерім» бетінен жауаптарыңды өшіріп кет.</p>
 <h2>Мамандық таңдау</h2><p>48 әрекеттің әрқайсысын 0–4 аралығында бағалайсың. Алты қызығушылық бағытының орташа ұпайлары есептеледі. Әр бағытқа бірнеше кәсіп мысал ретінде берілген.</p>
 <h2>Темперамент</h2><p>24 пікір төрт сипатқа бөлінген. Жауаптар өзін тануға көмектеседі. Екі сауалнама да авторлық, ғылыми тұрғыда расталған психологиялық тест емес. Темперамент мамандық таңдауға әсер етпейді.</p>
 <h2>IT бағытын анықтау</h2><p>Алғашқы 18 жағдаятта жобаға қосатын үлесіңді, өткен тәжірибеңді және жұмыс тәсіліңді салыстырасың. Келесі 12 есептің әрқайсысы бір бағытқа арналған. Әр бағыт алты рет ұсынылады. Таңдалған әрекетке 1 ұпай, есептің дұрыс жауабына 1 ұпай беріледі. 6-дан аз таңдау жасалса, бірінші бағыт екі реттен аз таңдалса немесе бірінші орын тең түссе, жоспарды өзің ашасың. Бұл шектер жобада сынақ үшін алынған.</p><p>Сұрақтар мен ұпай жүйесі авторлық, дәлдігі студенттермен әлі тексерілмеген. Салыстыруға алынған дереккөздер — <a href="https://www.onetcenter.org/reports/IP_Manual.html">O*NET</a>, <a href="https://practicum.yandex.ru/promo/test/">Яндекс Практикум</a>, <a href="https://techcareerway.com/tools/tech-career-quiz">TechCareerWay</a>. Олардың ресми тесттері бұл сайтта қолданылмайды.</p>
 <a class="primary" href="#surveys">Сауалнамаларға өту ${icon('arrow-right')}</a></section>`
}
function home(only){
 bagytMain.innerHTML=(only?'':`<section class="hero"><div class="eyebrow">${icon('sparkles')} Кәсіби бағдар платформасы</div>
 <h1>Өз бағытыңды <span>тап</span></h1>
 <p>Қызығушылығыңды анықта, мамандық таңда және өзіңе сай оқу курстарын тап.</p>
 <a class="primary" href="#quiz/career">Сауалнаманы бастау ${icon('arrow-right')}</a></section>`)+
 `<div class="sectionhead"><h2>Сауалнамалар</h2>${only?'':'<a href="#results">'+icon('chart-no-axes-column')+' Менің нәтижелерім</a>'}</div>
 <div class="grid">${Object.entries(types).map(([k,[name,desc,ic,tag,time]])=>`<a class="test ${k}" href="#quiz/${k}">
 <div class="art"><img src="${k}.svg" alt=""><span class="tag">${tag}</span></div>
 <h3>${name}</h3><p>${desc}</p><div class="meta">${icon('list-checks')}${k==='skills'?itCount:db.questions.filter(q=>q.category===k).length} сұрақ <b>·</b> ${icon('clock')}${time}</div>
 <div class="go">${state.drafts[k]?'Жалғастыру':state.results[k]?'Қайта өту':'Бастау'} ${icon('arrow-right')}</div></a>`).join('')}</div>
 <div class="testcall"><div><h3>Пән бойынша біліміңді тексер</h3><p>Қайталауды қажет ететін тақырыптар мен оқу материалдарын ал.</p></div><a class="primary" href="#tests">Пәнді таңдау ${icon('arrow-right')}</a></div>
 ${only?'':'<div class="sectionhead"><h2>Оқу курстары</h2><a href="#courses">Барлығын көру '+icon('arrow-right')+'</a></div><div class="grid">'+db.courses.filter(c=>c.provider==='BAĞYT').map(card).join('')+'</div>'}`
}
function questions(k){
 if(k==='skills')return itQuestions(state.drafts.skills)
 if(k!=='skills')return db.questions.filter(q=>q.category===k).map(q=>[q.text,k==='career'?['Мүлдем қызық емес','Аздап қызық','Бейтараппын','Қызық','Өте қызық']:['Мүлдем келіспеймін','Келіспеймін','Кейде солай','Келісемін','Толық келісемін'],q.axis])
}
function quiz(k){
 const d=state.drafts[k]??=(k==="skills"?createDraft():{i:0,a:[]}),qs=questions(k,d.a)
 if(!qs.length){bagytMain.textContent='Сұрақтар әзірге жоқ.';return}
 const i=d.i=Math.min(d.i,qs.length-1),[q,opts,axis]=qs[i]
 bagytMain.innerHTML=`<section class="panel ${k}"><div class="line"><a href="#surveys">${icon('chevron-left')} Сауалнамалар</a><small>${i+1} / ${qs.length}</small></div>
 <div class="track"><div style="width:${100*(i+1)/qs.length}%"></div></div>
 <div class="eyebrow">${icon(types[k][2])}${types[k][0]}</div>
 ${k==='skills'?itPrompt(i,axis):'<p>'+(k==='career'?'Бұл әрекет саған қаншалықты қызық?':'Пікірмен қаншалықты келісесің? Бұл өзін тануға арналған сауалнама.')+'</p>'}
 <h2>${esc(q)}</h2><div class="options">${opts.map((o,j)=>`<button class="${j===d.a[i]?'selected':''}" onclick="pick('${k}',${j})"><span>${j+1}</span>${o}</button>`).join('')}</div>
 <div class="line"><button class="text" ${!i?'disabled':''} onclick="step('${k}',-1)">${icon('arrow-left')} Артқа</button>
 <button class="primary" ${d.a[i]==null?'disabled':''} onclick="step('${k}',1)">${i===qs.length-1?'Нәтижені көру':'Келесі'} ${icon('arrow-right')}</button></div>
 <small>Жауаптар автоматты түрде сақталады. <a href="#about">Толығырақ</a></small></section>`
}
function pick(k,j){
 const d=state.drafts[k]

 d.a[d.i]=j
 save()
 document.querySelectorAll('.options button').forEach((b,n)=>b.classList.toggle('selected',n===j))
 $('.panel .primary').disabled=false
}
function step(k,n){
 const d=state.drafts[k],qs=questions(k,d.a)
 if(d.i+n===qs.length){
 const r={date:new Date().toLocaleDateString('kk-KZ'),a:d.a}
 if(k==='skills'){
   itFinished(r,d)
 }else{
   r.scores=(k==='career'?fields:traits).map((_,a)=>{
    const values=qs.flatMap((q,i)=>q[2]===a?[d.a[i]]:[])
    return {a,value:values.length?Math.round(25*values.reduce((x,y)=>x+y,0)/values.length):0}
   }).sort((a,b)=>b.value-a.value)
 }
 state.results[k]=r
 delete state.drafts[k]
 save()
 location.hash='result/'+k
 }else{d.i+=n;save();render()}
}
function results(){
 bagytMain.innerHTML='<h1>Нәтижелерім</h1>'+Object.keys(types).map(k=>{
 const r=state.results[k]
 return `<div class="row ${k}"><img width="76" src="${k}.svg" alt=""><div><h3>${types[k][0]}</h3><small>${r?r.date:state.drafts[k]?'Аяқталмады':'Әлі өтпедің'}</small></div><a class="soft" href="#${r?'result':'quiz'}/${k}">${r?'Нәтижені көру':state.drafts[k]?'Жалғастыру':'Бастау'} ${icon('arrow-right')}</a></div>`
 }).join('')+(state.interestArchive?'<details><summary>Бұрынғы қызығушылық сауалнамасы · '+esc(state.interestArchive.date)+'</summary><p>Қаралған бағыт — '+esc(state.interestArchive.role||'таңдалмаған')+'</p></details>':'')+(state.previousSkills?'<details><summary>Бұрынғы дағды бағасы · '+esc(state.previousSkills.role)+'</summary>'+Object.entries(state.previousSkills.levels||{}).map(([k,v])=>'<p>'+esc(k)+' · '+esc(v)+'/4</p>').join('')+'</details>':'')+examSummary()+'<button class="text" onclick="clearResults()">Жауаптар мен нәтижелерді өшіру</button>'
}
function clearResults(){
 if(confirm('Барлық сауалнама мен пәндік тест жауаптарын, нәтижелерін және қайталау жоспарын өшіресің бе?')){
 state.results={};state.drafts={};state.tests={};state.testDrafts={};delete state.latestExam;delete state.interestArchive;delete state.previousSkills;delete state.previousSkillsDraft;save();render()
 }
}
function meter(name,value,label){
 return `<div class="line"><strong>${name}</strong><small>${label||value+'%'}</small></div><div class="track"><div style="width:${value}%"></div></div>`
}
function result(k){
 const r=state.results[k],career=k==='career'
 let html='',extra=''
 if(k==='skills'){
 return itResults()
 }else{
 const labels=career?fields:traits,top=r.scores[0].value
 const tie=r.scores.filter(x=>x.value===top).length>1
 html=`<h2>${career?'Қызығушылық картасы':'Темперамент бейіні'}</h2><p>${career?'Әр пайыз осы бағыттағы әрекеттерге қызығушылығыңды көрсетеді. Бұл мамандыққа қабылдану ықтималдығы емес.':'Пайыздар әр сипатпен келісу деңгейін көрсетеді. Бұл диагноз емес және мамандық таңдауыңды шектемейді.'}</p>`+
 r.scores.map(x=>meter(labels[x.a][0],x.value)).join('')+
 '<h2>'+(top<50?'Айқын бейім байқалмады':tie?'Бірнеше бағыт тең түсті':career?'Алдымен зерттеп көр':'Басым сипат — '+labels[r.scores[0].a][0])+'</h2>'+
 (top<50?'<p>Қызығушылығың өзгеруі мүмкін. Жаңа істерді байқап, кейін қайта өтіп көр.</p>':'')+
 (career?combined(r.scores):"") + r.scores.map(({a,value},i)=>{
 const [title,sub,desc,tip]=labels[a]
 return `<details ${i<(career?3:1)&&value>=50?'open':''}><summary>${title} · ${value}%</summary><p>${career?'<strong>'+sub+'</strong><br>'+(value>=50?desc+'<br>':'')+'Сынап көр: '+tip:sub+'<br>'+desc}</p></details>`
 }).join('')+(career?'<p>Ұсыныстарды ата-анаңмен немесе кәсіби бағдар маманымен талқыла. 10-сыныпта екі бағыттың шағын жобасын орында. 11-сыныпта ұнаған мамандықтардың оқу бағдарламалары мен қабылдау талаптарын салыстыр.</p>':'')
 }
 bagytMain.innerHTML=`<section class="panel ${k}"><div class="line"><a href="#results">← Нәтижелерім</a><small>${r.date}</small></div>${html}<div class="line"><a class="soft" href="#quiz/${k}">Қайта өту</a><button class="text" onclick="window.print()">${icon('printer')} PDF / Басып шығару</button></div></section>${extra}`
}
function card(c){
 const status=state.plan[c.id]
 return `<article><div class="line"><strong>${esc(c.provider)}</strong><small>${c.score?c.score+'/100':esc(c.skill)}</small></div>
 <h3>${esc(c.title)}</h3><small>${esc(c.language)} · ~${c.hours} сағ · ${c.free?'Тегін':'Ақылы'} · ${esc(c.format)}</small>
 <p>${esc(c.reason||tasks[c.skill]||c.skill)}</p>
 ${c.score?'<label>Ұсынысты бағала <select onchange="state.ratings['+c.id+']=this.value;save()"><option value="">—</option>'+[1,2,3,4,5].map(i=>'<option '+(state.ratings[c.id]==i?'selected':'')+'>'+i+'</option>').join('')+'</select></label>':''}
 <div class="line">${c.url.startsWith('https://bagyt.invalid/')?`<button class="text" onclick="lesson('${c.url.split('/').pop()}')">Сабақты ашу ${icon('arrow-up-right')}</button>`:`<a href="${esc(c.url)}" target="_blank" rel="noopener">Курсқа өту ${icon('arrow-up-right')}</a>`}
 <button class="soft" onclick="togglePlan(${c.id})" title="${status?'Жоспардан алу':'Жоспарға қосу'}">${icon(status?'check':'plus')}${status?'Жоспарда':'Жоспарға'}</button></div>
 ${status&&location.hash==='#plan'?`<select aria-label="Оқу күйі" onchange="state.plan[${c.id}]=this.value;save();render()">${['Жоспарланған','Оқып жүрмін','Аяқталды'].map(s=>'<option '+(status===s?'selected':'')+'>'+s+'</option>').join('')}</select>`:''}</article>`
}
function togglePlan(id){
 if(state.plan[id]){
 if(!confirm('Курсты жоспардан алып тастайсың ба?'))return
 delete state.plan[id]
 }else{state.plan[id]='Жоспарланған';toast('Курс оқу жоспарына қосылды')}
 save()
 if($('#list'))filterCourses()
 else{const pos=scrollY;render();window.scrollTo(0,pos)}
}
function lesson(slug){
 const [text,code,q,answers,correct,task]=lessons[slug]
 modal(`<h2>${esc(db.courses.find(c=>c.url.endsWith('/'+slug)).title)}</h2><p>${text}</p><pre>${esc(code)}</pre><h3>${q}</h3><div class="options">${answers.map((a,i)=>`<button onclick="$('#feedback').textContent=${i===correct}?'Дұрыс!':'Қайта ойланып көр.'">${esc(a)}</button>`).join('')}</div><strong id="feedback"></strong><p>${task}</p>`)
}
function catalog(plan){
 const list=db.courses.filter(c=>state.plan[c.id]).sort((a,b)=>a.level-b.level)
 if(plan)return planView(list)
 bagytMain.innerHTML=`<h1>Курстар каталогы</h1><div class="line catalogguide"><a href="#quiz/skills">IT бағытын анықтау →</a><a href="#plan">12 бағыттың оқу жоспарлары →</a></div><div class="filters"><input type="search" placeholder="Курс немесе дағды іздеу" oninput="filterCourses()"><select aria-label="Тіл" onchange="filterCourses()">${['Барлық тілдер',...new Set(db.courses.map(c=>c.language))].map(l=>'<option>'+esc(l)+'</option>').join('')}</select><select aria-label="Мамандық" onchange="filterCourses()"><option>Барлық бағыттар</option>${Object.keys(roles).map(l=>'<option>'+l+'</option>').join('')}</select></div><div class="grid" id="list"></div>`
 filterCourses()
}
function filterCourses(){
 const [input,lang,role]=$('.filters').children
 const list=db.courses.filter(c=>(c.title+' '+c.skill+' '+c.provider).toLowerCase().includes(input.value.trim().toLowerCase())&&(!lang.selectedIndex||lang.value===c.language)&&(!role.selectedIndex||Object.hasOwn(roles[role.value],c.skill)))
 $('#list').innerHTML=list.map(card).join('')||'Сәйкес курс табылмады.'
 icons()
}
window.onhashchange=()=>{if(db)render()}
init().catch(e=>{bagytMain.textContent=e.message})
