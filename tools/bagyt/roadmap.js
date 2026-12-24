const speeds = {14:'Жоғары',7:'Қалыпты',4:'Жеңіл'}
// Correct option is indexed before shuffling. No technology vocabulary is required.
const samples=[
 ['D','Екі күннің қайсысында тапсырыс бергендердің үлесі жоғары?','Дүйсенбі   200 келуші → 30 тапсырыс беруші\nСейсенбі   120 келуші → 24 тапсырыс беруші',['Дүйсенбі','Сейсенбі','Екеуі тең'],1,'30 / 200 = 15%, ал 24 / 120 = 20%. Адам аз келсе де, екінші күні үлес жоғары.'],
 ['F','Екі карточканы қатар қойсаң, әрқайсысының ені неше пиксель болады?','Экран ені — 360 px\nСол және оң жақта 16 px бос орын бар.\nЕкі бірдей карточканың арасы — 12 px.',['158 px','164 px','166 px'],0,'Екі шет пен аралықты алып таста. Қалғанын екіге бөлсең, (360 − 32 − 12) / 2 = 158 px.'],
 ['S','Сырттан келген маманға бір айдың қорытынды санын ғана тексеру керек. Қандай рұқсат жеткілікті?','Толық кестеде адамның аты мен байланыс нөмірі бар. Есепті өзгерту талап етілмейді.',['Толық кестені тек оқу','Барлық айдың қорытындысын өңдеу','Сол айдың аты-жөнсіз қорытындысын тек оқу'],2,'Қажетті мерзімдегі жиынтық көрсеткіш жеткілікті. Жеке ақпарат пен өңдеу құқығы міндетке кірмейді.'],
 ['G','Кейіпкер мәреге жету үшін қай ұяшықтан секіруі керек?','Жол   1  2  3  4  5  6  7  8\n5 пен 6 — шұңқыр. Секіріс дәл үш ұяшық алға апарады. Қалған жолды жаяу жүруге болады.',['3-тен','4-тен','2-ден'],1,'4-тен секіргенде 7-ге түседі. 2 мен 3-тен секірсе, 5 немесе 6-ға түседі.'],
 ['B','Соңында бос орын саны нешеу болады?','Басында 2 орын бос. Сәтті бронь бір орын алады. Бір нөмірмен қайта келген өтініш еленбейді.\nБронь №7 → Бронь №7 → Бронь №8 → №7 күшін жою',['0','1','2'],1,'№7 бір-ақ рет саналады. Екі бронь жасалып, біреуі жойылды. Бір орын бос.'],
 ['U','Адамның көмексіз қалай әрекет ететінін байқау үшін қай тапсырманы бересің?','Жаңа студент сабақ кестесін қай жерден іздейтінін тексеру керек. Оған жолын алдын ала көрсетпе.',['«Мәзірдегі Кесте бөлімін ашыңыз»','«Кесте батырмасы ыңғайлы ма?»','«Ертеңгі алғашқы сабағыңыздың уақытын тауып көріңіз»'],2,'Нақты мақсат берілгенде адам жолды өзі таңдайды. Батырма атауын айтып қою бақылауға әсер етеді.'],
 ['E','Екі файлды біріктіргенде соңғы тізімде қандай жазбалар қалады?','Әр нөмірге ең соңғы жазбаны ғана қалдыр.\n09:00   №5   Алматы\n09:10   №8   Ақтау\n09:20   №5   Астана',['№5 Астана, №8 Ақтау','№5 Алматы, №8 Ақтау','Тек №5 Астана'],0,'№5 үшін 09:20-дағы жазба жаңарақ. №8 үшін жалғыз жазба бар.'],
 ['M','Қосымша қайта ашылғанда жазба жоғалмауы үшін қадамдар қалай орындалуы керек?','Пойызда интернет жоқ. Жолаушы мәтін енгізіп, қолданбаны жабады. Байланыс бір сағаттан кейін келеді.',['Алдымен сервер жауабын күту, содан кейін сақтау','Құрылғыға сақтау, байланыс келгенде жіберу','Мәтінді тек ашық экранда қалдыру'],1,'Құрылғыға сақталған жазбаны желісіз де қайта ашуға болады. Кейін оны сервермен сәйкестендіруге болады.'],
 ['Q','Төменгі және жоғарғы шекараның екі жағын да қамтитын төрт мысалды таңда.','Өтінімге 16 жастан бастап 20 жасқа дейін, екі шекті қоса алғанда, рұқсат беріледі.',['16, 17, 19, 20','14, 15, 21, 22','15, 16, 20, 21'],2,'15 пен 21 қабылданбауы керек, 16 мен 20 қабылдануы керек. Бұлар екі шектің дәл жанындағы мәндер.'],
 ['P','Бір күнде аяқтап, ең көп адамға көмектесу керек. Нені таңдайсың?','Мәселе А — 80 адам, 3 күн\nМәселе Ә — 45 адам, 1 күн\nМәселе Б — 20 адам, 1 күн\nЖұмысты бөлуге болмайды.',['А','Ә','Б'],1,'А бір күнге сыймайды. Қалған екеуінің ішінде Ә көбірек адамға көмектеседі.'],
 ['A','Қай әдіс бұрын көрмеген мысалдарда жақсырақ нәтиже көрсетті?','Бірдей 100 жаңа мысалмен тексерілді.\nА әдісі — таныс мысалдарда 99%, жаңа мысалдарда 71% дұрыс.\nӘ әдісі — таныс мысалдарда 90%, жаңа мысалдарда 84% дұрыс.',['Ә әдісі','А әдісі','Екеуі тең'],0,'Жаңа дерекке арналған бағаларды салыстыр. 84 дұрыс жауап 71-ден көп.'],
 ['O','Ақаудың себебін іздеуді қай өзгерістен бастаған орынды?','09:00   Барлығы қалыпты\n09:05   Жаңа нұсқа орнатылды\n09:06   Қателер саны күрт өсті\n09:15   Ескі нұсқа қайтарылды\n09:16   Қателер азайды',['Келесі аптаға жоспарланған өзгерістен','Бір ай бұрынғы қолданушылар санынан','Жаңа және ескі нұсқаның айырмасынан'],2,'Қателердің өсуі мен азаюы нұсқа ауысқан уақытқа сәйкес келеді. Бұл тексеруге негіз береді, себепті әлі дәлелдемейді.']
]
const scenarioCount=scenarios.length
const itCount=scenarioCount+samples.length
function shuffle(n){
 const a=Array.from({length:n},(_,i)=>i)
 for(let i=n-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
function createDraft(){
 return {version:3,a:[],i:0,order:[...scenarios.map(()=>shuffle(4)),...samples.map(()=>shuffle(3))]}
}
function itQuestions(d){
 return [...scenarios.map(([,title,...opts],i)=>[title,[...d.order[i].map(j=>opts[j]),i<6?'Ешқайсысын таңдамаймын':i<12?'Мұндай тәжірибем болған жоқ':'Нақты таңдауым жоқ']]),
 ...samples.map(([,title,info,opts],i)=>[title,[...d.order[i+scenarioCount].map(j=>opts[j]),'Әзірге білмеймін'],info])]
}
const phases=['Жобадағы рөлің','Өткен тәжірибең','Жұмыс тәсілің','Шағын тапсырмалар']
function itPrompt(i,info){
 const phase=Math.min(3,Math.floor(i/6))
 const hints=['Өзіңе алатын бір жұмысты таңда. Мұнда дұрыс немесе қате жауап жоқ.','Шын мәнінде істеген ісіңді белгіле. Тәжірибең болмаса, соңғы нұсқаны таңда.','Бір ғана жұмысты таңдауға мүмкіндік болса, қайсысын алар едің?','Бір дұрыс жауап бар. Түсіндірмесін соңында көресің.']
 return `<div class="phase">${phases.map((s,j)=>`<span class="${j===phase?'current':j<phase?'past':''}">${j+1}. ${s}</span>`).join('')}</div><p>${hints[phase]}</p>${info?`<div class="case">${esc(info)}</div>`:''}`
}
function rankTracks(r){
 return Object.keys(tracks).map(id=>{
  const why=[]
  scenarios.forEach(([codes,title,...opts],i)=>{
   const selected=r.order[i][r.a[i]]
   if(codes[selected]===id)why.push({text:opts[selected],phase:Math.floor(i/6)})
  })
  const n=samples.findIndex(x=>x[0]===id),index=n+scenarioCount
  const answer=r.order[index][r.a[index]]
  const solved=answer===samples[n][4]
  return {id,why,n,solved,answer,score:why.length+Number(solved)}
 }).sort((a,b)=>b.score-a.score||b.why.length-a.why.length)
}
function itFinished(r,d){
 r.order=d.order
 r.version=3
 const ranked=rankTracks(r)
 const best=ranked[0]
 r.choice=ranked.reduce((n,x)=>n+x.why.length,0)>=6&&best.why.length>=2&&best.score>ranked[1].score?best.id:null
 r.role=r.choice?tracks[r.choice][1]:''
}
function itMigrate(){
 // Keep prior skill self-assessments readable but never treat them as interest ratings.
 if(state.drafts.skills?.version!==3&&state.drafts.skills){
   state.previousSkillsDraft=state.drafts.skills
   delete state.drafts.skills
 }
 if(state.results.skills&&state.results.skills.version!==3){
   if(state.results.skills.version===2)state.interestArchive=state.results.skills
   else state.previousSkills=state.results.skills
   delete state.results.skills
 }
 state.learning??={pace:7,free:true,completed:{},active:null}
}
function showChoices(inPlan=false){
 const ranked=state.results.skills?rankTracks(state.results.skills):Object.keys(tracks).map(id=>({id}))
 modal(`<h2>IT бағыттары</h2><p>Жоспарын қарап көру үшін бағытты таңда.</p><div class="allpaths">${ranked.map(({id,score})=>`<button onclick="chooseTrack('${id}',${inPlan})">${icon(tracks[id][2])}<span>${tracks[id][0]}<small>${tracks[id][1]}</small></span>${score==null?'':score+' / 7'}</button>`).join('')}</div>`)
}
function chooseTrack(id,inPlan=false){
 if(inPlan){state.learning.active=id}
 else{state.results.skills.choice=id;state.results.skills.role=tracks[id][1]}
 save()
 render()
 if(!inPlan)document.querySelector(".why")?.scrollIntoView({block:"start"})
}
const trials={
 F:'Бір тауар карточкасын қағазға сыз. Оны кең және тар экранға лайықтап екі рет орналастыр. Ұзын атау батырманы жаппасын.',
 B:'Бөлме брондаудың үш ережесін жаз. Досың бір мезетте екі өтініш берсе және біреуін жойса, қай орын босайтынын кестеге түсір.',
 M:'Телефондағы күнделік үшін үш күйді сыз. Интернет бар, байланыс жоқ, қайта қосылды. Жазба қайда сақталып, қашан жіберілетінін белгіле.',
 U:'Досыңа университет сайтынан сабақ кестесін табуды ұсын. Көмектеспей бақыла. Кідірген екі қадамын жеңілдететін жаңа сызба жаса.',
 D:'Аптадағы шығыныңды үш санатқа топтастыр. Әр санаттың үлесін есептеп, бір диаграмма мен бір қорытынды дайында.',
 A:'Ауа райының он күндік қатарын ал. Соңғы үш күнді алдыңғы күннің мәнімен және үш күннің орташа мәнімен болжап көр. Қайсысының қатесі аз?',
 Q:'Осы сайттағы курс іздеу жолағына бос мәтін, бос орын, толық атау, кіші әріп пен жоқ атау енгіз. Күткен және көрген нәтижеңді жаз.',
 O:'Жергілікті жобаны іске қосу ретін жаз. Көшірме папкада нұсқаулықты орындап, қай қадамның сәтсіз болғанын қалай байқайтыныңды белгіле.',
 S:'Ойдан шығарылған клуб үшін қатысушы, жетекші және қонақ рөлдерін сыз. Әрқайсысы қандай ақпаратты оқып, өзгерте алатынын белгіле.',
 G:'Қағазға он ұяшық сыз. Екі кедергі мен бір бонус қойып, секіру ережесін жаса. Үш рет ойнап, тым оңай немесе қиын тұсын өзгерт.',
 P:'Кампустың үш мәселесін жаз. Әрқайсысы қанша адамға әсер ететінін және шешуге кететін уақытты бағала. Бірінші таңдауыңды досыңа түсіндір.',
 E:'Екі шағын тізімде бірдей адамдарды әртүрлі ретпен жаз. Нөмір бойынша біріктіріп, қайталанған жазбаларды жой. Соңғы жол санын тексер.'
}
function sampleReview(x){
 const [,q,info,opts,correct,reason]=samples[x.n]
 return `<details class="review"><summary>${tracks[x.id][1]} · ${x.solved?'Дұрыс':x.answer==null?'Өткізілді':'Шешімін қара'}</summary>
 <div class="case">${esc(info)}</div><b>${q}</b><p>Сенің жауабың — ${opts[x.answer]??'Әзірге білмеймін'}</p><p><strong>Дұрыс жауап — ${opts[correct]}</strong><br>${reason}</p></details>`
}
function itResults(){
 const r=state.results.skills,ranked=rankTracks(r),id=r.choice
 const top=ranked[0].score, tied=ranked.filter(x=>x.score===top).length
 const considered=ranked.reduce((n,x)=>n+x.why.length,0)
 const weak=ranked[0].why.length<2||considered<6
 const visible=weak?ranked:ranked.filter(x=>x.score>=ranked[2].score&&x.score>0)
 const headline=weak?'Бағыт ұсынуға жауап жеткіліксіз':tied>1?'Бірнеше бағыт тең түсті':'Алдымен байқап көретін бағыттар'
 bagytMain.innerHTML=`<div class="it">
 <div class="line"><a href="#results">${icon('arrow-left')} Нәтижелерім</a><a href="#quiz/skills">${icon('rotate-ccw')} Қайта өту</a></div>
 <section class="fit">
 <div class="line"><h1>${headline}</h1><button class="text" onclick="showChoices()">12 бағытты салыстыру ${icon('chevron-down')}</button></div>
 <p>${weak?'Әр бағыттың сынақ тапсырмасын ашып, екеуін орындап көр.':tied>1?'Ұпайлары тең бағыттардың біреуін ашып, шағын тәжірибелерін салыстыр.':'Сен таңдаған әрекеттер мен шағын тапсырма нәтижесін салыстыр.'} Бір бағытқа ең көбі 7 ұпай беріледі.</p>
 <div class="fitgrid">${visible.map(x=>`<button aria-pressed="${x.id===id}" onclick="chooseTrack('${x.id}')">
 <span class="line"><em>${icon(tracks[x.id][2])}</em><strong>${x.score} / 7</strong></span>
 <b>${tracks[x.id][0]}</b><small>${tracks[x.id][1]}</small><div class="track"><div style="width:${100*x.score/7}%"></div></div>
 <small>Таңдау ${x.why.length}/6 · Есеп ${x.answer==null?'өткізілді':x.solved?'1/1':'0/1'}</small></button>`).join('')}</div>
 ${id?whyTrack(ranked.find(x=>x.id===id)):''}
 <details class="explain"><summary>Барлық тапсырманың шешімі · ${ranked.filter(x=>x.solved).length} / 12 дұрыс</summary>${[...ranked].sort((a,b)=>a.n-b.n).map(sampleReview).join('')}</details>
 <details class="explain"><summary>Ұпай қалай есептелді?</summary><p>Әр бағыт алты рет ұсынылды. Әр таңдауың бір бағытқа бір ұпай береді. Сол саланың шағын есебін дұрыс шешсең, тағы бір ұпай қосылады. Өткізілген сұраққа ұпай берілмейді. Барлығы ${considered} әрекет таңдадың. Бұл салыстыру кәсіби жарамдылықты немесе болашақ табысты өлшемейді.</p><a href="#about">Әдіс пен дереккөздер</a></details>
 </section><div id="map"></div></div>`
 if(id)roadmap(id,false)
}
function whyTrack(x){
 return `<div class="why"><b>${tracks[x.id][1]} · ${x.score} / 7</b> ${tracks[x.id][3]}
 ${x.why.length?`<details open><summary>Неге осы бағыт?</summary>${x.why.map(w=>'<p>'+icon('check')+'<span><strong>'+phases[w.phase]+'</strong> · '+w.text+'</span></p>').join('')}</details>`:'<p>Бұл бағыттағы әрекетті таңдамадың. Шағын тәжірибесін байқап көр.</p>'}
 ${sampleReview(x)}<div class="trial"><strong>20 минуттық тәжірибе</strong><p>${trials[x.id]}</p>Басқа бағытты да сынап көр. Уақыт біткенде қай тапсырманы жалғастырғың келді?</div></div>`
}
function updateRoad(key,value,id,inPlan){
 state.learning[key]=value
 save()
 roadmap(id,inPlan)
}
function completeStep(id,index,inPlan){
 const done=state.learning.completed[id]??=[]
 if(done.includes(index))done.splice(done.indexOf(index),1)
 else done.push(index)
 save()
 roadmap(id,inPlan)
}
function saveRoad(id){
 state.learning.active=id
 save()
 toast('Жоспар сақталды')
 location.hash='plan'
}
function resource(key){
 const [src,title,url]=guides[key]
 return `<a target="_blank" rel="noopener noreferrer" href="${url}"><span>${src}</span>${title} ${icon('arrow-up-right')}</a>`
}
function roadmap(id,inPlan){
 const l=state.learning,steps=paths[id],done=l.completed[id]||[],pace=l.pace
 const [title,name,ic,desc,project,paid]=tracks[id]
 const total=steps.reduce((sum,s)=>sum+s[1],0)
 const remaining=steps.reduce((sum,s,i)=>sum+(done.includes(i)?0:s[1]),0)
 const progress=Math.round((total-remaining)*100/total)
 const next=steps.findIndex((_,i)=>!done.includes(i))
 const paidURL='https://www.coursera.org/'+(paid.includes('/')?'':'professional-certificates/')+paid
 let hours=0
 $('#map').innerHTML=`<div class="maphead">
 <div class="line"><div class="eyebrow">${icon('route')} Жеке оқу жоспары</div>
 <button class="text" onclick="showChoices(${inPlan})">Бағытты өзгерту ${icon('chevron-down')}</button></div>
 <h2>${title} · ${name}</h2>
 <p>${project}</p>
 <div class="mapstats"><span>${icon('layers')}${steps.length} кезең</span><span>${icon('clock')}${total} сағат</span><span>${icon('calendar-days')}~${Math.ceil(total/pace)} апта</span></div></div>
 <div class="mapbody"><aside><a class="soft subjectgo" href="#tests/${id}">${icon('clipboard-check')} Білімді тексеру</a><h3>Апталық оқу жүктемесі</h3>
 ${[14,7,4].map(h=>`<button class="speed" aria-pressed="${h===pace}" onclick="updateRoad('pace',${h},'${id}',${inPlan})">${icon(h===pace?'circle-check':'circle')}<span>${speeds[h]}<small>Аптасына ${h} сағат</small></span><b>${Math.ceil(total/h)} апта</b></button>`).join('')}
 <h3>Оқу ақысы</h3>
 <div class="budget">${[true,false].map(f=>`<button aria-pressed="${l.free===f}" onclick="updateRoad('free',${f},'${id}',${inPlan})">${f?'Тек тегін':'Барлығы'}</button>`).join('')}</div>
 ${meter('Оқу барысы',progress)}
 <small>${done.length} / ${steps.length} кезең · ${remaining} сағат қалды</small>
 ${!inPlan?`<button class="primary" onclick="saveRoad('${id}')">${icon('bookmark')}${l.active===id?'Жоспарыма өту':'Жоспарға сақтау'}</button>`:''}
 <button class="text" onclick="window.print()">${icon('printer')} PDF / Басып шығару</button>
 </aside>
 <section class="timeline">
 <div class="routebar">${steps.map(([s],i)=>`<button onclick="document.querySelectorAll('.station')[${i}].scrollIntoView({behavior:'smooth',block:'center'})">${s}</button>`).join('<span>→</span>')}</div>
 <small>Материалдар ағылшын тілінде. Уақыт көрсетілген тақырып пен жаттығуға есептелген. Толық курсты өту ұзағырақ болуы мүмкін.</small>
 ${!l.free?`<div class="paid"><b>Қосымша бағдарлама · ақылы болуы мүмкін</b><a href="${paidURL}" target="_blank" rel="noopener noreferrer">Coursera · ${name} ${icon('arrow-up-right')}</a><small>Жазылым мен сертификат бағасын провайдерден тексер.</small></div>`:''}
 ${steps.map(([topic,h,refs,task],i)=>{
 const start=Math.floor(hours/pace)+1
 hours+=h
 const end=Math.ceil(hours/pace)
 const checked=done.includes(i)
 return `<div class="station ${checked?'done':i===next?'now':''}">
 <span class="marker">${checked?icon('check'):i+1}</span>
 <div class="stepbox">
 <div class="line"><small>${start===end?start:start+'–'+end}-апта · ${h} сағ</small><strong>${checked?'Аяқталды':i===next?'Келесі қадам':''}</strong></div>
 <h3>${topic}</h3><p>${task}</p><a class="unitexam" href="#exam/${id}/${i}">${icon("clipboard-list")} Тақырып бойынша тест · ${subjects[id][i].length} сұрақ</a>
 <div class="sources">${refs.split(' ').map(resource).join('')}</div>
 <div class="line stepbottom"><small>${icon('book-open')} Тегін материалдар</small>
 <button class="text" aria-pressed="${checked}" onclick="completeStep('${id}',${i},${inPlan})">${icon(checked?'square-check':'square')}${checked?'Орындалды':'Аяқтадым'}</button></div>
 </div></div>`
 }).join('')}
 <div class="finish"><span class="marker">${icon('flag')}</span><strong>${next<0?'Жоспар аяқталды!':'Портфолиоға дайын жоба'}</strong><p>${project}. Нәтижені, қабылдаған шешімдеріңді және келесіде нені жақсартатыныңды қысқаша сипатта.</p></div>
 </section></div>`
 icons()
}
function planView(list){
 const id=state.learning.active
 const done=list.filter(c=>state.plan[c.id]==='Аяқталды').length
 bagytMain.innerHTML=`<div class="it"><h1>Оқу жоспарым</h1>${examSummary()}<div class="sectionhead"><h2>Бағыт бойынша оқу</h2></div>
 ${id?'<div id="map"></div>':`<div class="panel"><h2>IT бағытыңды анықта</h2><p>18 жағдаят пен 12 шағын тапсырмадан тұратын тесттен өтіп, өзіңе жақын бағыттар мен оқу жоспарын ал. Бағытың белгілі болса, жоспарды бірден аш.</p><div class="line"><a class="primary" href="${state.results.skills?'#result/skills':'#quiz/skills'}">${state.results.skills?'Нәтижені көру':'Сауалнаманы бастау'}</a><button class="text" onclick="showChoices(true)">12 бағытты көру ${icon('arrow-right')}</button></div></div>`}
 <div class="sectionhead"><h2>Сақталған курстар</h2><a href="#courses">Каталог ${icon('arrow-right')}</a></div>
 ${list.length?meter('Аяқталған курстар',100*done/list.length,done+' / '+list.length)+'<div class="grid">'+list.map(card).join('')+'</div>':'<p>Каталогтағы жеке курстарды да осында сақтай аласың.</p>'}</div>`
 if(id)roadmap(id,true)
}







