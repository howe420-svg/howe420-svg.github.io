(() => {
'use strict';
const $=(q,p=document)=>p.querySelector(q), $$=(q,p=document)=>Array.from(p.querySelectorAll(q));
const key='jiayu-kitchen-saved-v1';
const normalize=(s)=>s.normalize('NFKC').toLocaleLowerCase('zh-TW').replace(/\s+/g,'');
let saved=new Set();
try{const value=JSON.parse(localStorage.getItem(key)||'[]'); if(Array.isArray(value))saved=new Set(value.filter(x=>typeof x==='string'));}catch{}
const saveButtons=$$('[data-save]');
const syncSaved=()=>{ saveButtons.forEach(b=>{const on=saved.has(b.dataset.save),n=b.dataset.name||'這道菜';b.hidden=false;b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',(on?'取消收藏':'收藏')+n);b.textContent=b.classList.contains('save')?(on?'♥':'♡'):(on?'♥ 已收藏':'♡ 收藏');}); };
let refresh=()=>{};
saveButtons.forEach(b=>b.addEventListener('click',()=>{
 const id=b.dataset.save; if(saved.has(id))saved.delete(id);else saved.add(id);
 try{localStorage.setItem(key,JSON.stringify([...saved]));}catch{}
 syncSaved();refresh();
}));
syncSaved();
const browse=$('[data-browse]');
if(browse){
 const finder=$('.finder',browse), input=$('#veg-search',browse), counts=$('#count',browse), empty=$('#empty',browse), reset=$('#reset',browse), more=$('#more',browse), surprise=$('#surprise',browse);
 const buttons=$$('.filters button',browse), all=$$('.cards .card',browse), params=new URLSearchParams(location.search);
 const defaults=browse.dataset.home==='true'?8:12;
 let group=params.get('saved')==='1'?'saved':params.get('group')||'all', limit=defaults, candidates=[];
 if(!buttons.some(b=>b.dataset.category===group))group='all'; input.value=params.get('q')||'';
 finder.hidden=false;
 const apply=(url=true)=>{
  const words=input.value.trim().split(/\s+/).filter(Boolean).map(normalize);
  candidates=all.filter(c=>(group==='all'||(group==='saved'?saved.has(c.dataset.id):c.dataset.category===group))&&words.every(w=>normalize(c.dataset.keys).includes(w)));
  const visible=new Set(candidates.slice(0,limit)); all.forEach(x=>{x.hidden=!visible.has(x);});
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(group===b.dataset.category)));
  counts.textContent=candidates.length?'找到 '+candidates.length+' 種蔬菜'+(candidates.length>limit?' · 顯示前 '+limit+' 種':''):'沒有符合的蔬菜';
  empty.hidden=candidates.length>0;
  empty.textContent=group==='saved'?'這台裝置還沒有符合搜尋的收藏。點菜卡右上角的愛心，就能把它留下來。':'沒有找到。試試只打菜名的一部分，或按「清除篩選」。';
  surprise.disabled=!candidates.length;
  reset.hidden=group==='all'&&!input.value;
  more.hidden=candidates.length<=limit;
  if(url){
   const p=new URLSearchParams(location.search);
   p.delete('saved');p.delete('group');p.delete('q');
   if(group==='saved')p.set('saved','1');else if(group!=='all')p.set('group',group);
   if(input.value.trim())p.set('q',input.value.trim());
   try{history.replaceState(null,'',location.pathname+(p.size?'?'+p.toString():'')+location.hash);}catch{}
  }
 };
 refresh=()=>apply(false);
 input.addEventListener('input',()=>{limit=defaults;apply();});
 input.addEventListener('keydown',ev=>{if(ev.key==='Enter'){const a=$('a',candidates[0]||document.createElement('div')); if(candidates.length===1&&a)a.click();}});
 buttons.forEach(b=>b.addEventListener('click',()=>{group=b.dataset.category;limit=defaults;apply();}));
 reset.addEventListener('click',()=>{input.value='';group='all';limit=defaults;apply();input.focus();});
 more.addEventListener('click',()=>{const old=limit;limit+=12;apply(false);if(more.hidden)$('a',candidates[old])?.focus();});
 surprise.addEventListener('click',()=>{if(candidates.length){const c=candidates[Math.floor(Math.random()*candidates.length)];location.href=$('a',c).href;}});
 apply(false);
}
const recipe=$('[data-recipe]');
if(recipe){
 const sections=$$('[data-method]',recipe), tabs=$$('[data-tab]',recipe);
 const switchTo=()=>{const i=location.hash==='#method-1'?1:0;sections.forEach((s,j)=>{s.hidden=i!==j;});tabs.forEach((t,j)=>{if(j===i)t.setAttribute('aria-current','true');else t.removeAttribute('aria-current');});};
 tabs.forEach(t=>t.addEventListener('click',ev=>{ev.preventDefault();const h='#method-'+t.dataset.tab;if(location.hash!==h)try{history.pushState(null,'',h);}catch{location.hash=h;}switchTo();}));
 window.addEventListener('hashchange',switchTo);
 window.addEventListener('popstate',switchTo);
 switchTo();
 const cp=$('#copy-link'), cpStatus=$('#copy-status');
 cp.hidden=false;
 cp.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(location.href);cpStatus.textContent='已複製連結。';}catch{cpStatus.textContent='可以直接複製瀏覽器上方網址。';}});
 const dlg=$('#cook'), prev=$('#step-prev'), next=$('#step-next'), progress=$('#step-progress');
 let steps=[],position=0,timer=null,deadline=0;
 const digits=$('#timer-value'), status=$('#timer-msg');
 const paint=()=>{
  $('#step-copy').textContent=steps[position]||'';
  $('#step-count').textContent='第 '+(position+1)+' ／ '+steps.length+' 步';
  progress.max=steps.length;progress.value=position+1;prev.disabled=position===0;
  next.textContent=position===steps.length-1?'完成 ✓':'下一步 →';
 };
 const stop=(completed=false)=>{
  if(timer!==null)clearInterval(timer);timer=null;deadline=0;digits.textContent='00:00';
  status.textContent=completed?'時間到，請依實際熟度決定是否起鍋。':'';
 };
 const tick=()=>{
  const left=Math.max(0,Math.ceil((deadline-Date.now())/1000));
  digits.textContent=String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0');
  if(!left)stop(true);
 };
 if(typeof dlg.showModal==='function')$$('[data-cook]').forEach(b=>{b.hidden=false;b.addEventListener('click',()=>{
  const section=sections[Number(b.dataset.cook)];steps=$$('.step-list li span',section).map(x=>x.textContent);
  position=0;$('#cook-title').textContent=$('h2',section).textContent;stop();paint();dlg.showModal();
 });});
 prev.addEventListener('click',()=>{if(position>0){position--;paint();}});
 next.addEventListener('click',()=>{if(position===steps.length-1)dlg.close();else{position++;paint();}});
 $$('[data-seconds]',dlg).forEach(b=>b.addEventListener('click',()=>{stop();deadline=Date.now()+Number(b.dataset.seconds)*1000;timer=setInterval(tick,220);tick();}));
 $('#timer-stop').addEventListener('click',()=>stop());
 dlg.addEventListener('close',()=>stop());
}
})();
