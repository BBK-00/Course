/* Evidence-based teaching signals; percentages refer only to submitted answers. */
(function(){
  function insights(data){
    const items=(data.allItems||data.items||[]).filter(i=>i.sent>0).map(i=>({
      ...i,unresolved:i.unresolved??Math.round(i.sent*(1-(i.firstPass||0)/100)),
      firstCorrect:i.firstCorrect??Math.round(i.sent*(i.firstPass||0)/100),corrected:i.corrected||0
    }));
    const hard=items.filter(i=>i.unresolved>0).sort((a,b)=>b.unresolved-a.unresolved||b.unresolved/b.sent-a.unresolved/a.sent||a.id-b.id);
    const alerts=hard.filter(i=>i.sent>=Math.max(3,Math.ceil((data.present||0)*.5))&&i.unresolved>=2&&i.unresolved/i.sent>=.4);
    return {items,hard,alerts,first:items.reduce((n,i)=>n+i.firstCorrect,0),fixed:items.reduce((n,i)=>n+i.corrected,0),wrong:items.reduce((n,i)=>n+i.unresolved,0),answers:items.reduce((n,i)=>n+i.sent,0)};
  }
  /* ---------- «Талдау» беті: топ, студенттердің орны, есептер, таңдалған студент ---------- */
  const STATES=[[2,'ok','Бірден дұрыс'],[1,'fixed','Кейін түзетті'],[0,'wrong','Қате қалды'],[-1,'none','Жіберген жоқ']];
  const stateOf=v=>STATES.find(s=>s[0]===v)||STATES[3];
  const LOW=60,BINS=[[0,39],[40,59],[60,74],[75,89],[90,100]];
  const num=x=>String(Math.round(x*10)/10).replace('.',',');
  const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
  const niceName=n=>String(n||'').replace(/_/g,' ').trim();
  const initials=n=>niceName(n).split(/\s+/).slice(0,2).map(w=>w[0]||'').join('').toLocaleUpperCase('kk');
  function svg(tag,attrs,kids){
    const e=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const k in attrs||{})if(attrs[k]!==undefined&&attrs[k]!==false)e.setAttribute(k,attrs[k]);
    [].concat(kids===undefined?[]:kids).forEach(c=>e.append(c));return e;
  }
  const label=(x,y,text,cls)=>svg('text',{x,y,'text-anchor':'middle',class:cls},String(text));
  /* Сабақтың толық балы 100-ден аз болуы мүмкін (P8 — 75), сондықтан орны пайызбен есептеледі. */
  const fullScore=s=>Object.values(s.tasks||{}).reduce((n,t)=>n+(t.max||0),0)||100;
  const share=s=>Math.max(0,Math.min(100,Math.round((Number(s.total)||0)/fullScore(s)*100)));
  /* roster: /live студенттері; board: есеп → күй. Балл журналдағымен бірдей болуы үшін roster-ден алынады. */
  function model(data,roster,taskTitle){
    const board=data.board||{tasks:[],results:{}},items=data.allItems||data.items||[];
    const tasks=board.tasks.map(t=>({...t,title:taskTitle?.(t.n)||t.title,items:items.filter(i=>i.task===t.n)}));
    const students=(roster||[]).filter(s=>s.present).map(s=>({id:s.id,name:niceName(s.name),total:Number(s.total)||0,max:fullScore(s),share:share(s),tasks:s.tasks||{},states:board.results[s.id]||{}}));
    const state=(s,i)=>s.states[i.id]??-1;
    const score=(s,n)=>{const t=s.tasks[n];return t&&t.sent&&t.pts!==null&&t.pts!==undefined&&t.max?{pts:t.pts,max:t.max,pct:Math.min(100,Math.round(t.pts/t.max*100))}:null;};
    const count=(i,v)=>students.filter(s=>state(s,i)===v).length;
    return {tasks,students,state,score,count};
  }
  const bins=values=>BINS.map(([a,b])=>[a,b,values.filter(v=>v>=a&&v<=b).length]);
  function histogram(values){
    const data=bins(values),top=Math.max(1,...data.map(b=>b[2]));
    return svg('svg',{viewBox:'0 0 320 152',role:'img',class:'an-hist','aria-label':data.map(([a,b,c])=>a+'–'+b+': '+c+' студент').join(', ')},
      [...data.flatMap(([a,b,c],q)=>{const k=c/top*98,x=q*64+20,y=124-k;return [
        c?svg('path',{d:`M${x} 124V${y+4}q0-4 4-4h16q4 0 4 4V124z`,class:b<LOW?'low':'bar'}):'',label(x+12,y-8,c,'val'),label(x+12,146,a+'–'+b)];}),
       svg('path',{d:'M0 124H320',class:'axis'})]);
  }
  function trend(points,name){
    const v=points.map(p=>p.value),lo=Math.min(...v)-6,hi=Math.max(...v)+6,X=i=>16+i*268/(v.length-1),Y=n=>70-(n-lo)/(hi-lo)*66;
    return svg('svg',{viewBox:'0 0 300 102',role:'img',class:'an-trend','aria-label':name+': '+points.map(p=>p.label+'-сабақта '+p.value).join(', ')},
      [svg('path',{d:'M'+v.map((n,i)=>X(i)+' '+Y(n)).join('L'),class:'line'}),
       ...points.flatMap((p,i)=>[svg('circle',{cx:X(i),cy:Y(p.value),r:i===v.length-1?5.5:3.5},svg('title',{},p.label+'-сабақ: '+p.value+' балл')),label(X(i),97,p.label)])]);
  }
  /* Дөңгелектер бір-бірін баспайтындай орналасады; көлденең орны — нәтиже. */
  function place(list,width,R){
    const D=R*2+1,H=80,done=[];
    [...list].sort((a,b)=>a.value-b.value).forEach(s=>{
      const x0=R+10+s.value/100*(width-2*R-20);let best=null;
      for(let dx=0;dx<=width&&!best;dx+=3)for(let y=0;y<=H-R&&!best;y+=2)for(const [sx,sy] of [[1,1],[1,-1],[-1,1],[-1,-1]]){
        const x=x0+sx*dx,yy=y*sy;if(x<R+2||x>width-R-2)continue;
        if(!done.some(p=>Math.hypot(p.x-x,p.y-yy)<D)){best={x,y:yy,s};break;}
      }
      done.push(best||{x:x0,y:0,s});
    });
    return done;
  }
  function swarm(list,{width,selected,unit,select}){
    const R=list.length>22?12.5:14.5,X=v=>R+10+v/100*(width-2*R-20);
    return svg('svg',{viewBox:`0 0 ${width} 226`,role:'group',class:'an-swarm','aria-label':'Студенттердің нәтижесі'},
      [svg('rect',{x:2,y:6,width:X(LOW)-2,height:186,rx:10,class:'zone'}),svg('text',{x:14,y:27},(unit?'60%-дан':'60-тан')+' төмен'),
       ...[0,20,40,60,80,100].flatMap(v=>[svg('path',{d:`M${X(v)} 192v6`,class:'axis'}),label(X(v),216,v+unit)]),svg('path',{d:`M2 192H${width-2}`,class:'axis'}),
       ...place(list,width,R).map(({x,y,s})=>{
         const on=s.id===selected,g=svg('g',{class:'st'+(s.value<LOW?' low':'')+(on?' on':''),tabindex:0,role:'button','aria-pressed':String(on),'aria-label':s.name+', '+s.value+unit,'data-student':s.id,transform:`translate(${x} ${102+y})`},
           [svg('circle',{r:R}),label(0,4.5,s.initials),svg('title',{},s.name+': '+s.value+(unit||' балл'))]);
         g.addEventListener('click',()=>select(s.id));
         g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(s.id);}});
         return g;
       })]);
  }
  function render(host,data,{h,btn,roster,view,title,history,taskTitle,repaint,openStudent,more}){
    const m=model(data,roster,taskTitle);
    if(!m.tasks.some(t=>t.n===view.task))view.task=0;
    const task=m.tasks.find(t=>t.n===view.task),all=m.students;
    const shown=all.map(s=>({...s,initials:initials(s.name),result:task?m.score(s,task.n):null})).map(s=>({...s,value:task?s.result?.pct:s.share})).filter(s=>s.value!==undefined);
    if(!all.some(s=>s.id===view.student))view.student=[...all].sort((a,b)=>a.total-b.total)[0]?.id||0;
    const student=all.find(s=>s.id===view.student);
    const full=all[0]?.max||100,unit=task||full!==100?'%':'',avg=mean(all.map(s=>s.total)),avgShare=mean(all.map(s=>s.share)),taskAvg=t=>mean(all.map(s=>m.score(s,t.n)?.pct).filter(v=>v!==undefined));
    const go=n=>{view.task=n;repaint();};
    const pct=v=>v===null?'—':Math.round(v)+'%';
    const tabs=h('div',{class:'an-tabs',role:'group','aria-label':'Тапсырманы таңдау'},[[0,'Жалпы',avg===null?'—':Math.round(avg)+' балл'],...m.tasks.map(t=>[t.n,t.n+'. '+t.title,pct(taskAvg(t))])].map(([n,text,value])=>
      h('button',{type:'button',class:n===view.task?'on':'','aria-pressed':String(n===view.task),on:{click:()=>go(n)}},[h('span',{text}),h('small',{text:value})])));
    const legend=()=>h('div',{class:'an-legend'},STATES.map(([,cls,text])=>h('span',{},[h('i',{class:cls}),text])));
    const stack=counts=>{const text=STATES.map(([,,t],i)=>t+': '+counts[i]).join(', ');return h('div',{class:'an-stack',role:'img','aria-label':text,title:text},STATES.map(([,cls],i)=>counts[i]?h('i',{class:cls,style:'flex:'+counts[i]}):''));};
    const p=(text,cls)=>h('p',{text,class:cls});

    const side=h('section',{class:'an-side','aria-label':'Топтың нәтижесі'}),values=shown.map(s=>s.value);
    if(!task){
      const past=history||[],prev=past[past.length-1];
      side.append(h('div',{},[h('h2',{text:title.name}),p(title.lesson+(title.lesson?', ':'')+all.length+' студент')]),
        h('div',{},[h('div',{class:'an-big'},[avg===null?'—':Math.round(avg),full===100?'':h('small',{text:' / '+full})]),p('топтың орташа балы'+(prev?', алдыңғы сабақта '+prev.value+(full===100?'':'%')+' болды':''))]),
        h('div',{},[p(full===100?'Баллдардың таралуы':'Орындау пайызының таралуы','cap'),histogram(values)]));
      if(past.length&&avg!==null)side.append(h('div',{class:'last'},[p('Соңғы сабақтардың орташасы','cap'),trend([...past,{label:title.number,value:Math.round(avgShare)}],'Топтың орташа балы')]));
    }else{
      const pts=mean(shown.map(s=>s.result.pts)),max=shown[0]?.result.max||task.max;
      const hard=task.items.map(i=>({i,wrong:m.count(i,0)})).filter(x=>x.wrong).sort((a,b)=>b.wrong-a.wrong)[0];
      side.append(h('div',{},[p(task.n+'-тапсырма'),h('h2',{text:task.title})]),
        h('div',{},[h('div',{class:'an-big'},[pts===null?'—':num(pts),h('small',{text:' / '+max})]),p(shown.length?'орташа балл, '+all.length+' студенттің '+shown.length+'-і жіберді':'Әзірге ешкім жіберген жоқ')]),
        h('div',{},[p('Орындау пайызының таралуы','cap'),histogram(values)]));
      const tip=h('div',{class:'an-tip'});
      if(hard){
        tip.append(p('Ең қиын есеп'),h('b',{text:hard.i.title}),p(hard.wrong+' студентте қате қалды'));
        const skill=hard.i.skills?.[0];if(skill)tip.append(h('div',{class:'an-skill'},[p('Қай жерден қателеседі'),h('b',{text:skill.name}),skill.tip?p(skill.tip):'']));
      }else tip.append(p(shown.length?'Қате қалған есеп жоқ':'Жауап түскенде қиын есеп осында шығады'));
      side.append(tip);
    }

    const width=innerWidth<700?330:600;
    const missing=all.length-shown.length;
    const where=h('section',{class:'an-card'},[h('h2',{text:'Әр студент қай жерде тұр'}),
      p(all.length?'Дөңгелекті басыңыз, студенттің жұмысы ашылады.'+(missing?' '+missing+' студент бұл тапсырманы жіберген жоқ.':''):'Сабаққа қатысқан студент әлі жоқ.','hint'),
      swarm(shown,{width,selected:view.student,unit,select:id=>{view.student=id;repaint('student');}})]);

    const bars=h('section',{class:'an-card'},[h('h2',{text:task?'Есептер бойынша':'Тапсырмалар бойынша'}),task?'':p('Пайыз тек жібергендердің орташасы.','hint'),legend()]);
    if(task)task.items.forEach(i=>{const c=STATES.map(([v])=>m.count(i,v));bars.append(h('div',{class:'an-row'},[h('b',{text:i.label+' '+i.title}),stack(c),h('em',{text:c[0]+c[1]+'/'+all.length+' дұрыс'})]));});
    else m.tasks.forEach(t=>bars.append(h('button',{type:'button',class:'an-row',on:{click:()=>go(t.n)}},[h('b',{text:t.n+'. '+t.title}),stack(STATES.map(([v])=>t.items.reduce((n,i)=>n+m.count(i,v),0))),h('em',{text:pct(taskAvg(t))+' ›'})])));

    const card=h('section',{class:'an-student','aria-live':'polite','aria-label':'Таңдалған студент'});
    if(student){
      const list=h('ul');card.append(h('h2',{text:student.name}));
      if(task){
        const r=m.score(student,task.n),st=task.items.map(i=>m.state(student,i)),wrong=st.filter(v=>v===0).length,none=st.filter(v=>v<0).length;
        card.append(p(none===st.length?'Бұл тапсырманы жіберген жоқ':wrong||none?[wrong?wrong+' есепте қате қалды':'',none?none+' есеп жіберілмеген':''].filter(Boolean).join(', '):'Барлық есепті шығарды','hint'),
          h('div',{class:'an-score'},[r?num(r.pts):'—',h('small',{text:' / '+(r?.max||task.max)+' балл'})]),p('осы тапсырма үшін','hint'),h('h3',{text:'Есептері'}));
        task.items.forEach((i,k)=>{const [,cls,text]=stateOf(st[k]);list.append(h('li',{class:'an-line'},[h('span',{text:i.label+' '+i.title}),h('b',{},[h('i',{class:cls}),text])]));});
      }else{
        const weak=m.tasks.filter(t=>{const r=m.score(student,t.n);return r&&r.pct<LOW;}).map(t=>t.title);
        const sent=m.tasks.some(t=>m.score(student,t.n));
        card.append(p(!sent?'Әзірге жауап жібермеген':weak.length?'Қайталау керек: '+weak.slice(0,2).join(', '):'Жіберген тапсырмаларын жақсы орындады','hint'),h('div',{class:'an-score'},[num(student.total),h('small',{text:' / '+student.max+' балл'})]),p('осы сабақтың балы','hint'));
        const past=(history||[]).filter(x=>x.students[student.id]!==undefined).map(x=>({label:x.label,value:x.students[student.id]}));
        if(past.length)card.append(h('h3',{text:'Соңғы сабақтары'}),trend([...past,{label:title.number,value:student.share}],student.name));
        card.append(h('h3',{text:'Осы сабақтың тапсырмалары'}));
        m.tasks.forEach(t=>{const r=m.score(student,t.n);list.append(h('li',{},[h('button',{type:'button',class:'an-line',on:{click:()=>go(t.n)}},[h('span',{text:t.n+'. '+t.title}),h('b',{text:r?num(r.pts)+' / '+r.max:'жоқ'})]),h('div',{class:'an-meter'},h('i',{class:r&&r.pct<LOW?'low':'',style:'width:'+(r?.pct||0)+'%'}))]));});
      }
      card.append(list,btn('Жауаптарын ашу',()=>openStudent(student.id),'sm'));
    }else card.append(h('h2',{text:'Студент таңдалмаған'}),p('Студенттер қосылғанда нәтижесі осында көрінеді.','hint'));

    host.append(h('div',{class:'an'},[tabs,h('div',{class:'an-grid'},[side,where,card,bars]),
      h('div',{class:'an-more'},[h('span',{text:'Толығырақ:'}),...more.map(([text,open])=>h('button',{type:'button',text,on:{click:open}}))])]));
  }
  window.TeacherAnalysis={insights,render,model,bins,place,share};
})();
