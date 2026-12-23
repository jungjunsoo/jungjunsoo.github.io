'use strict';
(() => {
const workspace=document.getElementById('workspace'), windows=Array.from(document.querySelectorAll('[data-window]')), activeApp=document.getElementById('active-app'), clock=document.getElementById('clock');
let z=10, active=null;const states=new Map();
const projectIds = windows.filter(w => w.classList.contains('project-window')).map(w => w.dataset.window);
const aliases = Object.fromEntries(projectIds.map(id => [id, 'projects']));
const mobile=()=>matchMedia('(max-width:620px)').matches;
function get(id){return windows.find(w=>w.dataset.window===id)}
function sync(){document.querySelectorAll('.dock-item[data-open]').forEach(b=>{const id=b.dataset.open;const running=windows.some(w=>(aliases[w.dataset.window]||w.dataset.window)===id&&states.has(w.dataset.window));b.classList.toggle('running',running);b.setAttribute('aria-expanded',String(windows.some(w=>(aliases[w.dataset.window]||w.dataset.window)===id&&!w.hidden)));});activeApp.textContent=active&&!active.hidden?active.getAttribute('aria-label'):'';}
function focus(w){if(!w||w.hidden)return;windows.forEach(x=>x.classList.toggle('active',x===w));w.style.zIndex=String(++z);active=w;sync()}
function chooseActive(){const visible=windows.filter(w=>!w.hidden).sort((a,b)=>Number(b.style.zIndex)-Number(a.style.zIndex));active=null;if(visible.length)focus(visible[0]);else sync()}
function open(id) {
  const w = get(id);
  if (!w) return;
  const isNew = !states.has(id);
  states.set(id, 'open');
  w.hidden = false;
  // Stack windows without pushing the right or bottom edge past the workspace.
  if (isNew && !mobile() && !w.classList.contains('maximized')) {
    const offset = (states.size - 1) % 4 * 13;
    const roomX = Math.max(0, (workspace.clientWidth - w.offsetWidth) / 2 - 6);
    const roomY = Math.max(0, workspace.clientHeight - w.offsetHeight - 6);
    w.style.left = 'calc(50% + ' + Math.min(offset, roomX) + 'px)';
    w.style.top = Math.min((.05 + offset / 800) * workspace.clientHeight, roomY) + 'px';
    w.style.transform = 'translateX(-50%)';
  }
  const frame = w.querySelector('iframe[data-src]');
  if (frame && !frame.hasAttribute('src')) frame.src = frame.dataset.src;
  focus(w);
  if (id === 'search' || id === 'terminal') document.getElementById(id + '-input').focus();
}
function dismiss(w,close){const id=w.dataset.window;w.hidden=true;w.classList.remove('active');if(close){states.delete(id);w.classList.remove('maximized');delete w.dataset.restore;for(const key of ['top','left','transform','width','height'])w.style.removeProperty(key);const content=w.querySelector('.window-content');if(content)content.scrollTop=0;}else states.set(id,'minimized');chooseActive();const dock=document.querySelector('.dock-item[data-open="'+(aliases[id]||id)+'"]');if(dock)dock.focus({preventScroll:true})}
function maximize(w){if(mobile())return;if(w.classList.contains('maximized')){w.classList.remove('maximized');const saved=JSON.parse(w.dataset.restore||'{}');for(const key of ['top','left','width','height','transform'])w.style[key]=saved[key]||'';}else{w.dataset.restore=JSON.stringify(Object.fromEntries(['top','left','width','height','transform'].map(k=>[k,w.style[k]])));w.classList.add('maximized')}focus(w)}
document.addEventListener('click',e=>{const launcher=e.target.closest('[data-open]');if(launcher){if(launcher.tagName==='A'&&(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey))return;e.preventDefault();open(launcher.dataset.open);return;}const button=e.target.closest('[data-action]');if(button){const w=button.closest('[data-window]');if(button.dataset.action==='close')dismiss(w,true);else if(button.dataset.action==='minimize')dismiss(w,false);else if(button.dataset.action==='maximize')maximize(w)}});
windows.forEach(w=>{w.addEventListener('pointerdown',()=>focus(w));w.addEventListener('focusin',()=>focus(w));const bar=w.querySelector('.titlebar');bar.addEventListener('dblclick',e=>{if(!e.target.closest('button'))maximize(w)});bar.addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest('button')||mobile()||w.classList.contains('maximized'))return;const r=w.getBoundingClientRect(),wr=workspace.getBoundingClientRect(),dx=e.clientX-r.left,dy=e.clientY-r.top;w.style.left=(r.left-wr.left)+'px';w.style.top=(r.top-wr.top)+'px';w.style.transform='none';bar.setPointerCapture(e.pointerId);const move=ev=>{w.style.left=Math.max(0,Math.min(workspace.clientWidth-w.offsetWidth,ev.clientX-wr.left-dx))+'px';w.style.top=Math.max(0,Math.min(workspace.clientHeight-45,ev.clientY-wr.top-dy))+'px'};const stop=()=>{bar.removeEventListener('pointermove',move);bar.removeEventListener('pointerup',stop);bar.removeEventListener('pointercancel',stop)};bar.addEventListener('pointermove',move);bar.addEventListener('pointerup',stop);bar.addEventListener('pointercancel',stop)})});
function updateClock(){const now=new Date();clock.dateTime=now.toISOString();clock.textContent=new Intl.DateTimeFormat('en-US',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).format(now).replace(' at ',' ').replace(',','')}updateClock();setInterval(updateClock,1000);
document.getElementById('wallpaper-toggle').addEventListener('click',()=>document.body.classList.toggle('alt-wallpaper'));
// Keep the segmented control in sync with the projects in the document.
const cards = [...document.querySelectorAll('.project-catalog [data-status]')];
const filters = [...document.querySelectorAll('.project-filters [data-filter]')];
filters.forEach(button => {
  const matches = card => button.dataset.filter === 'all' || card.dataset.status === button.dataset.filter;
  button.querySelector('span').textContent = cards.filter(matches).length;
  button.addEventListener('click', () => {
    filters.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    cards.forEach(card => { card.hidden = !matches(card); });
  });
});

const search=document.getElementById('search-input');search.addEventListener('input',()=>{const q=search.value.trim().toLowerCase();let n=0;document.querySelectorAll('#search-results button').forEach(b=>{b.hidden=!((b.textContent+' '+b.dataset.keywords).toLowerCase().includes(q));if(!b.hidden)n++});document.getElementById('no-results').hidden=n>0});
const form=document.getElementById('terminal-form'),input=document.getElementById('terminal-input'),out=document.getElementById('terminal-output');function line(s){const p=document.createElement('p');p.textContent=s;out.append(p)}
form.addEventListener('submit',e=>{e.preventDefault();const cmd=input.value.trim().toLowerCase();input.value='';if(!cmd)return;if(cmd==='clear'){out.replaceChildren();return;}line('junsu@portfolio ~ % '+cmd);if(cmd==='help')line('help | ls | whoami | about | projects | skills | journey | clear\nProjects: '+projectIds.join(' | '));else if(cmd==='ls')line('about   projects   skills   journey\n'+projectIds.join('   '));else if(cmd==='whoami')line('정준수 · HUFS Computer Engineering');else if(['about','projects','skills','journey',...projectIds].includes(cmd)){line('Opening '+cmd+'...');open(cmd)}else line('Command not found. Type help.');const box=form.closest('.window-content');box.scrollTop=box.scrollHeight});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&active&&!active.hidden){dismiss(active,false)}if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();open('search')}});
function fromHash(){const id=location.hash.slice(1);if(get(id))open(id)}window.addEventListener('hashchange',fromHash);fromHash();sync();
window.addEventListener('resize',()=>{if(mobile())return;windows.filter(w=>!w.hidden&&!w.classList.contains('maximized')).forEach(w=>{const r=w.getBoundingClientRect(),wr=workspace.getBoundingClientRect();if(r.right>wr.right||r.left<wr.left||r.top<wr.top||r.bottom>wr.bottom){w.style.left='50%';w.style.top='3%';w.style.transform='translateX(-50%)'}})});
})();
