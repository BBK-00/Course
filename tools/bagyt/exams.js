// Unit and whole-track exams share the most recent answer for each topic.
function examItems(id,part='all'){
 return subjects[id].flatMap((unit,u)=>part==='all'||Number(part)===u?
    unit.map((q,i)=>({...q,key:u+'-'+i,u})):[])
}
function testIndex(id){
 const current=Object.hasOwn(subjects,id)?id:state.learning.active||state.results.skills?.choice||'F'
 const items=examItems(current),records=state.tests[current]||{}
 const taken=items.filter(x=>records[x.key])
 const [title,name,ic]=tracks[current]
 bagytMain.innerHTML=`<section class="tests">
 <div class="sectionhead"><h1>Пәндік тесттер</h1>
 <a href="#quiz/skills">Бағытымды анықтау ${icon('arrow-right')}</a></div>

 <div class="testlayout"><aside class="fields"><h3>IT бағыттары</h3>
 ${Object.entries(tracks).map(([key,t])=>`<a href="#tests/${key}" class="${key===current?'chosen':''}">${icon(t[2])}${t[1]}</a>`).join('')}</aside>
 <section><select aria-label="IT бағыты" class="trackpicker" onchange="location.hash='tests/'+this.value">${Object.entries(tracks).map(([key,t])=>`<option ${key===current?'selected':''} value="${key}">${t[0]} · ${t[1]}</option>`).join('')}</select>
 <div class="examintro bannerExam"><div><div class="eyebrow">${icon(ic)} ${name}</div><h2>${title}</h2>
 <p>${paths[current].length} пән · ${items.length} сұрақ</p></div>
 <div class="examlinks"><a class="primary" href="#exam/${current}/all">${state.testDrafts[current+'all']?'Тестті жалғастыру':'Толық тест тапсыру'} ${icon('arrow-right')}</a>
 ${taken.length?`<a href="#review/${current}">Жеке жоспарым ${icon('list-checks')}</a>`:''}</div></div>
 <div class="unithead"><b>Пәндер</b><small>Тестті кез келген пәннен бастауға болады</small></div>
 ${paths[current].map(([topic],u)=>{
 const group=examItems(current,u),has=group.every(x=>records[x.key])
 return `<div class="subrow"><span class="badge${u}">${icon((current==='F'?['code-xml','palette','braces','git-branch','workflow','atom','rocket']:current==='B'?['terminal','database','panels-top-left','network','list-checks','server']:[])[u]||ic)}</span><div><b>${topic}</b>
 <small>${has?group.filter(x=>records[x.key].answer===0).length+' / '+group.length+' дұрыс':group.length+' сұрақ'} · ~${Math.ceil(group.length*.8)} мин</small></div>
 <div class="topicsPreview">${[...new Set(group.map(x=>x.name))].slice(0,3).join(' · ')}</div>
 <a href="#exam/${current}/${u}">${state.testDrafts[current+u]?'Жалғастыру':has?'Қайта тапсыру':'Тапсыру'} ${icon('arrow-right')}</a></div>`
 }).join('')}</section></div></section>`
}
function renderExam(id,part){
 if(!Object.hasOwn(subjects,id)||!(part==='all'||/^[0-9]$/.test(part)&&subjects[id][part]))return testIndex(id)
 const key=id+part,items=examItems(id,part)
 const d=state.testDrafts[key]??={pos:0,answers:[],order:items.map(()=>shuffle(3))}
 if(d.order.length!==items.length){
   const old=key.endsWith('all')?examItems(id).filter(x=>+x.key.split('-')[1]<examBank[id][x.u].split('\n').length):items
   const oldKeys=old.slice(0,d.order.length).map(x=>x.key), index=items.map(x=>oldKeys.indexOf(x.key))
   d.order=index.map(i=>d.order[i]||shuffle(3))
   d.answers=index.map(i=>d.answers[i]??null)
   d.pos=Math.max(0,d.answers.findIndex(x=>x==null))
 }
 const i=d.pos,q=items[i]
 bagytMain.innerHTML=`<div class="deskExam"><section class="panel knowledge">
 <div class="line"><a href="#tests/${id}">${icon('arrow-left')} Пәндік тесттер</a><small>${i+1} / ${items.length}</small></div>
 <div class="track"><div style="width:${100*(i+1)/items.length}%"></div></div>
 <div class="eyebrow">${icon(tracks[id][2])} ${tracks[id][1]} · ${paths[id][q.u][0]}</div>
 <h2>${esc(q.prompt)}</h2>
 <p>Бір жауапты таңда. Сенімсіз болсаң, тақырыпты қайталауға қалдыра аласың.</p>
 <div class="options">${[...d.order[i],3].map((a,j)=>`<button aria-pressed="${a===d.answers[i]}" class="${a===d.answers[i]?'selected':''}" onclick="answerExam('${key}',${a},this)"><span>${'ABCD'[j]}</span>${esc(q.answers[a]??'Әзірге білмеймін')}</button>`).join('')}</div>
 <div class="line"><button class="text" onclick="moveExam('${id}','${part}',-1)" ${i===0?'disabled':''}>${icon('arrow-left')} Артқа</button>
 <button class="primary" onclick="moveExam('${id}','${part}',1)" ${d.answers[i]==null?'disabled':''}>${i===items.length-1?'Нәтиже мен жоспар':'Келесі'} ${icon('arrow-right')}</button></div>
 <small>Жауаптарың сақталады. Пәнді қайта тапсырсаң, жоспар соңғы нәтиже бойынша жаңарады.</small></section>
 <aside class="qnav"><h3>Сұрақтар</h3><p>Жауап берілді · ${d.answers.filter(n=>n!=null).length} / ${items.length}</p><div>${items.map((x,j)=>`<button class="${j===i?'current':d.answers[j]===3?'unsure':d.answers[j]!=null?'past':''}" onclick="state.testDrafts['${key}'].pos=${j};save();render()">${j+1}</button>`).join('')}</div><small>Сары түс қайталауға қалдырған сұрақтарды көрсетеді.</small></aside></div>`
}
function answerExam(key,n,button){
 const d=state.testDrafts[key]
 d.answers[d.pos]=n
 $(".qnav p").textContent="Жауап берілді · "+d.answers.filter(x=>x!=null).length+" / "+d.order.length
 for(const b of document.querySelectorAll('.knowledge .options button')){
   b.classList.toggle('selected',b===button)
   b.setAttribute('aria-pressed',b===button)
 }
 $('.knowledge .primary').disabled=false
 save()
}
function moveExam(id,part,delta){
 const key=id+part,d=state.testDrafts[key],items=examItems(id,part)
 if(!d||d.pos+delta<0||delta===1&&d.answers[d.pos]==null)return
 if(d.pos+delta<items.length){
   d.pos+=delta
   save()
   render()
   return
 }
 const empty=items.findIndex((_,i)=>d.answers[i]==null)
 if(empty>=0){d.pos=empty;save();render();toast('Жауап берілмеген сұраққа оралдың');return}
 const records=state.tests[id]??={}
 items.forEach((q,i)=>{records[q.key]={answer:d.answers[i],done:false}})
 delete state.testDrafts[key]
 // A previously started full exam remains a separate attempt until submitted.
 state.latestExam=id
 save()
 location.hash='review/'+id+'/'+part
}
function examSummary(){
 const ids=Object.keys(state.tests).filter(id=>Object.hasOwn(subjects,id))
 if(!ids.length)return ''
 return '<div class="sectionhead"><h2>Пәндік тест нәтижелері</h2><a href="#tests">Тесттерге өту →</a></div>'+ids.map(id=>{
   const answers=Object.values(state.tests[id])
   const left=new Set(examItems(id).filter(x=>{const a=state.tests[id][x.key];return a&&a.answer!==0&&!a.done}).map(x=>x.u+'-'+x.name)).size
   return `<a class="subrow" href="#review/${id}">${icon(tracks[id][2])}<div>${tracks[id][1]}<small>${answers.filter(x=>x.answer===0).length} / ${answers.length} дұрыс · ${left} тақырып қалды</small></div>${icon('arrow-right')}</a>`
 }).join('')
}
function reviewExam(id,part){
 if(!Object.hasOwn(subjects,id)||!state.tests[id])return testIndex(id)
 const records=state.tests[id],tested=examItems(id).filter(q=>records[q.key])
 const single=part&&part!=='all'&&tested.some(q=>String(q.u)===part)
 const current=single?tested.filter(q=>String(q.u)===part):tested
 const correct=current.filter(q=>records[q.key].answer===0).length
 const unique=new Map()
 for(const q of current)if(records[q.key].answer!==0)unique.set(q.u+'-'+q.name,q)
 const missed=[...unique.values()]
 const done=missed.filter(q=>records[q.key].done).length
 const heading=single?paths[id][part][0]:tracks[id][0]
 bagytMain.innerHTML=`<section class="tests reviewtest">
 <div class="line"><a href="#tests/${id}">${icon('arrow-left')} Пәндік тесттер</a><a href="#plan">Оқу жоспарым ${icon('arrow-right')}</a></div>
 <div class="revision"><aside><div class="eyebrow">${icon(tracks[id][2])} ${tracks[id][1]}</div>
 <h2>${heading}</h2><div class="scoreRing" style="--pct:${100*correct/current.length}%"><b>${Math.round(100*correct/current.length)}%</b></div>
 <strong>Дұрыс жауаптар · ${correct} / ${current.length}</strong>
 <div class="count"><span>Қате жауап</span><b>${current.filter(q=>[1,2].includes(records[q.key].answer)).length}</b></div>
 <div class="count"><span>Жауап берілмеді</span><b>${current.filter(q=>records[q.key].answer===3).length}</b></div>
 <a class="primary" href="#exam/${id}/${single?part:'all'}">${icon('rotate-ccw')} Қайта тапсыру</a>
 ${single?'<a href="#review/'+id+'">Барлық пәннің жоспары →</a>':''}</aside>
 <section class="topiclist"><h2>Қайталау жоспары</h2>
 ${missed.length?`<p>Оқу материалдарын көру үшін тақырыпты таңда.</p>
 ${meter('Оқылған тақырыптар',100*done/missed.length,done+' / '+missed.length)}
 ${missed.map((q,i)=>{
 const complete=records[q.key].done
 const links=new Map([[q.url,q.name]])
 for(const ref of paths[id][q.u][2].split(' ')){
 const [,title,url]=guides[ref]
 if(!links.has(url))links.set(url,title)
 }
 return `${!i||missed[i-1].u!==q.u?'<h3>'+paths[id][q.u][0]+'</h3>':''}
 <details class="topic ${complete?'read':''}" data-topic="${q.key}">
 <summary><span>${complete?icon('check'):String(i+1).padStart(2,'0')}</span><b>${esc(q.name)}</b><small>${links.size} сілтеме</small>${icon('chevron-down')}</summary>
 <div class="reading"><div>Оқу материалдары · ағылшын тілінде</div>
 ${[...links].map(([url,label],n)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${icon(n?'book-open':'bookmark')}<b>${esc(label)}</b><small>${new URL(url).hostname.replace(/^www\./,'')}</small>${icon('arrow-up-right')}</a>`).join('')}
 <button class="soft" aria-pressed="${complete}" onclick="toggleReview('${id}','${q.key}')">${icon(complete?'square-check':'square')} Оқып шықтым</button></div></details>`
 }).join('')}`:'<p>Барлық сұраққа дұрыс жауап бердің. Қайталауға қалған тақырып жоқ.</p>'}
 <details class="solutions"><summary>Тест жауаптарын талдау · ${current.length} сұрақ</summary>
 ${current.map((q,i)=>`<div><b>${i+1}. ${esc(q.prompt)}</b><p>Сенің жауабың — ${esc(q.answers[records[q.key].answer]??'Жауап берілмеді')}<br>Дұрыс жауап — ${esc(q.answers[0])}</p><a href="${q.url}" target="_blank" rel="noopener noreferrer">${q.name} ${icon('arrow-up-right')}</a></div>`).join('')}</details>
 <div class="sectionhead"><a href="#exam/${id}/all">Толық тест тапсыру →</a><button class="text" onclick="window.print()">${icon('printer')} Басып шығару</button></div></section></div></section>`
}
function toggleReview(id,key){
 const rec=state.tests[id][key]
 const done=!rec.done,topic=examItems(id).find(x=>x.key===key)
 for(const q of examItems(id,topic.u))if(q.name===topic.name&&state.tests[id][q.key])state.tests[id][q.key].done=done
 const y=scrollY,opened=[...document.querySelectorAll(".topic[open]")].map(x=>x.dataset.topic)
 save()
 render()
 for(const el of document.querySelectorAll(".topic"))el.open=opened.includes(el.dataset.topic)
 window.scrollTo(0,y)
}







