(function () {
  const editor = document.getElementById('mint-editor');
  if (!editor || !window.PyPractice) return;
  function makeEditor(host, initial, initialOutput) {
    PyPractice.playground(host, initial);
    const source = host.querySelector('textarea');
    const consolePane = host.querySelector('.pp-console');
    const run = consolePane.querySelector('button');
    const output = consolePane.querySelector('pre');
    const input = consolePane.querySelector('textarea');
    const left = document.createElement('div');
    const right = document.createElement('div');
    left.className = 'mint-code-side'; right.className = 'mint-code-side';
    const toolbar = document.createElement('div');
    toolbar.className = 'mint-code-toolbar';
    const reset = document.createElement('button');
    reset.type = 'button'; reset.textContent = '↻'; reset.setAttribute('aria-label','Кодты қалпына келтіру');
    reset.onclick = () => { source.value = initial; output.textContent = initialOutput; };
    run.textContent = '▶ Іске қосу';
    toolbar.append(document.createTextNode('main.py'),reset,run);
    left.append(toolbar,source);
    const caption = document.createElement('div'); caption.className = 'mint-code-toolbar'; caption.textContent = '▣ Нәтиже';
    const syncInput = () => { input.hidden = !/\binput\s*\(/.test(source.value); };
    source.addEventListener('input', syncInput);
    reset.addEventListener('click', syncInput);
    syncInput();
    output.textContent=initialOutput;
    right.append(caption,output,input);
    host.replaceChildren(left,right);
  }
  makeEditor(editor,'print("Сәлем, әлем!")\nprint(7 + 5)','Сәлем, әлем!\n12');
  const tabs=[...document.querySelectorAll('.mint-tabs [role=tab]')];
  const panes=tabs.map(tab=>document.getElementById(tab.getAttribute('aria-controls')));
  function select(index) {
    document.body.classList.toggle('mint-testing', index === 1);
    tabs.forEach((tab,i)=>{tab.setAttribute('aria-selected',String(i===index));tab.tabIndex=i===index?0:-1;panes[i].hidden=i!==index;});
  }
  function go(i) {
    history.pushState(null, '', '#' + panes[i].id);
    select(i);
    document.querySelector('.mint-tabs').scrollIntoView({ block: 'start' });
  }
  tabs.forEach((tab,i)=>{tab.onclick=()=>go(i);tab.onkeydown=e=>{const next={ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1}[e.key];if(next!==undefined){e.preventDefault();go(next);tabs[next].focus()}}});
  function sync() {
    const hash = location.hash;
    select(hash === '#task' || hash.startsWith('#exam-') ? 1 : hash === '#esepter' ? 2 : 0);
    const target = document.getElementById(hash.slice(1));
    if (target) requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
  }
  window.addEventListener('hashchange',sync);sync();
})();
