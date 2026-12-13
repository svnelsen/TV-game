'use strict';
const $=s=>document.querySelector(s), screenTV=$('#screen'), power=$('#power'), repeat=$('#repeat');
const icons={play:'M7 4L21 12L7 20Z',pause:'M7 5V19M17 5V19',sound:'M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19',back:'M15 5L8 12L15 19',loop:'M4 10A8 8 0 1 1 5 17M4 4V10H10',home:'M3 11L12 3L21 11M6 9V21H18V9'};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(k==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(k==='pause'?4:2.5)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>';
const btn=(id,label,cl='pill')=>'<button id="'+id+'" class="'+cl+'">'+label+'</button>';
const titles=['','Watch & Read','Build a Sentence','Reading Pyramids'], counts=[0,26,10,4];
const pyramidIds=[1,5,4,2], phrases=lesson.sent.map(s=>s.slice(0,-1).split(' ')), pyramids=pyramidIds.map(i=>phrases[i-1]);
const wordKey=w=>'words-'+w.toLowerCase(),fx=w=>'phrases-'+w;
let c=0,index=0,epoch=0,paused=false,queue=[],pos=0,waiting=null,repeatAction,cleanup,progress={done:[],last:{}};
try{progress=JSON.parse(localStorage.getItem('meridianTV7'))||progress}catch{}
function save(){try{localStorage.setItem('meridianTV7',JSON.stringify(progress))}catch{}}
function later(ms,fn){
 const t={ms,fn};waiting=t;
 t.resume=()=>{t.start=performance.now();t.id=setTimeout(()=>{waiting=null;fn()},t.ms)};
 if(!paused)t.resume();
}
function cancel(){
 epoch++;stopAudio();
 screenTV.querySelector('.reading-arrow')?.remove();clearTimeout(waiting?.id);waiting=null;queue=[];pos=0;
 screenTV.querySelectorAll('.speaking').forEach(e=>e.classList.remove('speaking'));
}
function controls(){
 const playing=c>0&&c<4&&!paused;
 power.innerHTML=icon(playing?'pause':'play');power.setAttribute('aria-label',playing?'Пауза':'Продолжить');
 repeat.innerHTML=icon(c===0?'sound':'loop');repeat.setAttribute('aria-label',c===2?'Повторить предложение':'Повторить');
}
function pause(){
 if(!c||c===4)return channel(1);
 paused=!paused;controls();screenTV.classList.toggle('paused',paused);
 if(paused){
  cleanup?.();repeat.disabled=true;
  if(waiting){clearTimeout(waiting.id);waiting.ms=Math.max(0,waiting.ms-performance.now()+waiting.start)}
  audioDemo.pause();screenTV.getAnimations({subtree:true}).forEach(a=>a.pause());
  const cover=document.createElement('div');cover.className='pauseCurtain';cover.innerHTML=btn('resume','Продолжить '+icon('play'),'go');screenTV.append(cover);$('#resume').onclick=pause;
  [...screenTV.children].forEach(n=>{if(n!==cover)n.inert=true})
 }else{
  repeat.disabled=!!$('#current')?.disabled;$('.pauseCurtain')?.remove();[...screenTV.children].forEach(n=>n.inert=false);
  screenTV.getAnimations({subtree:true}).forEach(a=>a.play());
  if(waiting)waiting.resume();else if(cancelClip)audioDemo.play().catch(()=>cancelClip?.(false));else pump(epoch)
 }
}
power.onclick=pause;repeat.onclick=()=>{if(!paused)repeatAction?.()};
function reset(channelNo,cl=''){
 cleanup?.();cleanup=null;cancel();c=channelNo;paused=false;repeat.disabled=false;repeatAction=null;
 $('#error').hidden=true;screenTV.className=cl;screenTV.dataset.c=c;screenTV.replaceChildren();controls()
}
function run(...steps){cancel();queue=steps;$('#error').hidden=true;pump(epoch)}
const mark=(file,...nodes)=>({file,nodes});
async function pump(token){
 while(epoch===token&&!paused&&pos<queue.length){
  const step=queue[pos++];
  if(typeof step==='function'){step();continue}
  if(typeof step==='number'){later(step,()=>pump(token));return}
  const {file,nodes}=typeof step==='string'?mark(step):step;
  const ok=await playDemo(file,/ping|pop|swoosh|win/.test(file)?.39:.9,false,()=>{nodes.forEach(n=>n.classList.add('speaking'));step.onStart?.()});
  if(epoch!==token)return;
  step.onFinish?.();
  nodes.forEach(n=>n.classList.remove('speaking'));
  if(!ok){$('#error').hidden=false;setTimeout(()=>$('#error').hidden=true,2400)}
 }
}
function menu(){
 return '<nav>'+titles.slice(1).map((t,i)=>btn('ch'+(i+1),'<small>Channel '+(i+1)+(progress.done.includes(i+1)?' ✓':'')+'</small>'+t,'')).join('')+'</nav>'
}
function bindMenu(){for(let i=1;i<=3;i++)$('#ch'+i).onclick=()=>channel(i,progress.done.includes(i)?0:progress.last[i]||0)}
function monkey(n){return '<img class="mascot" alt="Обезьянка Meridian" src="'+(n?MonkeyVictory.rewards[n-1].src:MonkeyVictory.nextReward())+'">'}
function home(){
 reset(0,'home');
 screenTV.innerHTML='<div class="splash">'+monkey(14)+'<div><h1><b>AI</b> & <i>AY</i></h1><div class="ribbon">One Sound — Three Ways!</div></div></div>'+menu()+btn('start','Start '+icon('play'),'go');
 bindMenu();$('#start').onclick=()=>channel(1);repeat.setAttribute('aria-label','Послушать звук AI и AY');repeatAction=()=>run('phonemes-a-long')
}
function channel(n,i=0){
 const boot=c===0;reset(n,'inter');index=i;
 screenTV.innerHTML='<div class="badge">Channel '+n+'/3</div><h2>'+titles[n]+'</h2>';
 repeatAction=()=>channel(n,i);run(fx(boot?'ping':'swoosh'),650,()=>n===1&&!i?rule():show(i))
}
function show(i){
 if(i===counts[c]){
  if(!progress.done.includes(c))progress.done.push(c);progress.last[c]=0;save();
  return c===3?finish():channel(c+1)
 }
 index=i;progress.last[c]=i;save();reset(c);
 [null,watch,build,drawPyramid][c](i)
}
function layout(hint,main,foot){
 screenTV.innerHTML='<header>'+btn('menu',icon('home')+' Меню')+'<strong>Channel '+c+'/3 · '+titles[c]+'</strong><span>'+(index+1)+' / '+counts[c]+'</span></header><p class="hint">'+hint+'</p><div class="stage">'+main+'</div>'+foot;
 $('#menu').onclick=home
}
function rule(){
 reset(1,'inter');
 const samples=['<b class="ai">ai</b><small>tr<b class="ai">ai</b>n</small>','<b class="ay">ay</b><small>pl<b class="ay">ay</b></small>','<b class="magic">a_e</b><small>c<b class="magic">a</b>k<b class="magic">e</b></small>'];
 screenTV.innerHTML='<div class="badge">Один звук • три способа</div><div class="rule">'+samples.map((s,i)=>btn('ex'+i,s)).join('')+'</div><p class="hint">Обычно ai — внутри слова,<br>а ay — в конце слова или слога.</p><footer>'+btn('menu','Меню')+btn('read','Читаем '+icon('play'),'pill next')+'</footer>';
 $('#menu').onclick=home;$('#read').onclick=()=>show(0);
 const steps=samples.map((_,i)=>mark('phonemes-a-long',$('#ex'+i)));
 steps.forEach((s,i)=>$('#ex'+i).onclick=()=>run(s));repeatAction=()=>run(steps[0],320,steps[1],320,steps[2]);repeatAction()
}
// The standalone builder resolves dynamic image paths via the src setter.
function imageURL(path){
 if(!document.getElementById('meridian-offline-assets'))return path;
 const img=new Image();img.src=path;return img.src
}
function watch(i){
 const word=lesson.words[i],parts=word.match(/ai|ay|ch|./g),magic=i>=21;
 layout('Послушай звуки и прочитай слово', '<div class="letters">'+parts.map((p,j)=>btn('g'+j,p,p==='ai'||p==='ay'?p:magic&&/[ae]/.test(p)?'magic'+(p==='e'?' silent':''):'')).join('')+'</div>'+btn('flip','<span>?</span><span class="back">'+'<img src="'+imageURL(lesson.art[word])+'" alt=""><b class="translation">'+lesson.translations[word]+'</b></span>','flip'),'<footer>'+btn('prev',icon('back')+' Назад')+btn('blend',icon('loop')+' По звукам')+btn('whole',icon('sound')+' Слово')+'</footer>');
 const card=$('#flip'),letters=$('.letters'),keys=[...letters.children],hint=$('.hint');
 card.setAttribute('aria-label','Открыть картинку');card.disabled=true;
 const target=wordKey(word),full=mark(target,letters);
 // Both passes follow the media clock.
 function sweep(){
  letters.querySelector('.reading-arrow')?.remove();
  const arrow=document.createElement('span');
  arrow.className='reading-arrow';arrow.setAttribute('aria-hidden','true');
  letters.append(arrow);

  function frame(){
   if(!arrow.isConnected)return;
   const progress=audioDemo.currentTime/(audioDemo.duration||lesson.audio[target].duration);
   const first=keys[0],last=keys.at(-1),start=first.offsetLeft;
   arrow.style.left=start+'px';
   arrow.style.width=Math.max(2,(last.offsetLeft+last.offsetWidth-start)*Math.min(1,progress))+'px';
   if(progress<1)requestAnimationFrame(frame)
  }
  frame()
 }
 full.onStart=sweep;
 full.onFinish=()=>letters.querySelector('.reading-arrow')?.remove();
 const sounds=parts.map((p,j)=>mark('phonemes-'+(/^(ai|ay|a|e)$/.test(p)?'a-long':p==='c'?'k':p),keys[j],...(magic&&/[ae]/.test(p)?[keys[p==='a'?keys.length-1:1]]:[])));
 const ready=()=>{card.disabled=false;card.classList.add('ready');hint.textContent='Открой картинку'};
 function blend(){
  card.setAttribute('aria-label','Открыть картинку');card.disabled=true;card.className='flip';letters.classList.remove('join');hint.textContent='Послушай звуки и прочитай слово';
  run(400,...sounds.slice(0,magic?-1:undefined),()=>{letters.classList.add('join');hint.textContent='Прочитай сам'},1200,()=>{hint.textContent='Послушай слово'},full,450,()=>{hint.textContent='Послушай ещё раз'},full,ready)
 }
 function manual(s){
  if(card.classList.contains('open'))return;
  const left=queue.slice(pos);const wasReady=!card.disabled;
  if(!wasReady&&cancelClip&&!queue[pos-1]?.manual)left.unshift(queue[pos-1]);
  run({...s,manual:true},...(wasReady?[]:[300,...left]))
 }
 keys.forEach((k,j)=>k.onclick=()=>manual(sounds[j]));
 $('#prev').onclick=()=>i?show(i-1):rule();$('#blend').onclick=blend;
 letters.onclick=e=>{if(e.target===letters)manual(full)};repeatAction=()=>manual(full);$('#whole').onclick=repeatAction;
 card.onclick=()=>{
  if(card.disabled)return;card.disabled=true;card.className='flip open';card.setAttribute('aria-label',lesson.translations[word]);hint.textContent='Посмотри на картинку и перевод';
  run(fx('pop'),2200,()=>show(i+1))
 };
 blend()
}
const colors=[['#b28bfb','#e9d7ff'],['#67bcea','#d2f3ff'],['#f5ab42','#fff2bc'],['#f48aa8','#ffdfeb'],['#62c878','#d8ffd9']];
const scene=n=>'<img alt="" class="scene" src="'+imageURL(lesson.scenes[n])+'">';
function build(i){
 const terms=phrases[i],sentence='sentences-'+(i+1);
 let at=0,errors=0,locked=true,drag=null;
 const order=terms.map((_,k)=>k);
 for(let j=order.length-1;j>0;j--){let p=Math.floor(Math.random()*(j+1));[order[j],order[p]]=[order[p],order[j]]}
 if(order.every((x,j)=>x===j))order.reverse();
 layout('Нажми на слово, которое слышишь.',scene(i)+'<div class="bank">'+order.map((k,j)=>{
  const [edge,shade]=colors[j%5];return '<div class="tile" style="--edge:'+edge+';--shade:'+shade+'">'+btn('tile'+k,terms[k],'pick')+btn('hear'+k,icon('sound'),'sound')+'</div>'
 }).join('')+'</div>','<div class="slots">'+terms.map((_,j)=>btn('slot'+j,'','slot')).join('')+'</div><footer>'+btn('sentence',icon('sound')+' Фраза')+btn('current',icon('sound')+' Слово')+'</footer>');
 const slots=[...document.querySelectorAll('.slot')];slots.forEach(s=>s.disabled=true);
 function lock(value){
  locked=value;
  for(const el of screenTV.querySelectorAll('.pick,.sound,#current,#sentence,.slot.done'))el.disabled=value;
  repeat.disabled=value
 }
 const unlock=()=>{slots[at].classList.add('active');lock(false)};
 function ask(){run(wordKey(terms[at]),unlock)}
 function listen(file){if(!locked)run(file)}
 repeatAction=()=>listen(sentence);$('#sentence').onclick=repeatAction;$('#current').onclick=()=>listen(wordKey(terms[at]||''));
 function choose(k){
  if(locked||paused)return;
  const tile=$('#tile'+k).parentElement,slot=slots[at];if(tile.classList.contains('used'))return;
  lock(true);slot.classList.remove('active');
  if(terms[k]!==terms[at]){
   tile.classList.add('bad');errors++;
   run(fx('no'),()=>{tile.classList.remove('bad');if(errors>=2)$('#tile'+at).parentElement.classList.add('help')},230,ask);return
  }
  errors=0;const a=tile.getBoundingClientRect(),b=slot.getBoundingClientRect();
  tile.className='tile used';slot.className='slot done';slot.disabled=true;slot.textContent=terms[at]+(at===terms.length-1?'.':'');
  slot.onclick=()=>listen(wordKey(terms[k]));
  slot.animate([{transform:'translate('+(a.x-b.x)+'px,'+(a.y-b.y)+'px)'},{transform:'none'}],{duration:285,easing:'ease-out'});
  at++;
  if(at<terms.length)run(fx('yes'),260,ask);
  else run(fx('yes'),()=>{$('.bank').outerHTML='<div class="reward">'+monkey()+' Отлично!</div>';$('.hint').textContent='Прочитай ещё раз'},fx(['wow','fantastic','well-done'][i%3]),mark(sentence,...slots),2800,()=>show(i+1))
 }
 function clear(){drag?.el?.remove();drag=null}
 cleanup=clear;
 terms.forEach((w,k)=>{
  const pick=$('#tile'+k),hear=$('#hear'+k);hear.setAttribute('aria-label','Послушать '+w);hear.onclick=()=>listen(wordKey(w));
  pick.onclick=e=>{if(e.detail===0)choose(k)};
  pick.onpointerdown=e=>{
   if(locked||paused||drag||e.button!==0)return;
   pick.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY}
  };
  pick.onpointermove=e=>{
   if(drag?.id!==e.pointerId)return;
   if(!drag.el&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>9){
    drag.el=document.createElement('div');drag.el.className='drag';drag.el.textContent=w;document.body.append(drag.el)
   }
   if(drag.el)Object.assign(drag.el.style,{left:e.clientX+'px',top:e.clientY+'px'})
  };
  pick.onpointerup=e=>{
   if(drag?.id!==e.pointerId)return;
   const hit=document.elementFromPoint(e.clientX,e.clientY),ok=drag.el?hit===slots[at]:pick.contains(hit);
   clear();if(ok)choose(k)
  };
  pick.onpointercancel=pick.onlostpointercapture=e=>{if(drag?.id===e.pointerId)clear()}
 });
 lock(true);run(sentence,1000,ask)
}
// Full reading pyramid. Only the navigation buttons change the exercise.
function drawPyramid(i){
 const words=pyramids[i],s=pyramidIds[i];
 layout('Прочитай сам. Нажми на слово или на динамик.',scene(s-1)+'<div class="pyramid"></div>',
  '<footer>'+(i?btn('previousPyramid',icon('back')+' Назад'):'')+btn('more',i===3?'Завершить урок':'Следующая пирамидка','pill next')+'</footer>');
 const area=$('.pyramid');
 function select(line){
  area.querySelector('.current')?.classList.remove('current');
  line.classList.add('current')
 }
 words.forEach((_,j)=>{
  const last=j===words.length-1;
  const line=document.createElement('div');line.className='pyramid-row';
  const terms=words.slice(0,j+1).map((text,k)=>{
   const term=document.createElement('button');term.textContent=text+(last&&k===j?'.':'');
   term.onclick=()=>{select(line);repeatAction=term.onclick;run(mark(wordKey(text),term))};
   line.append(term);return term
  });
  const listen=document.createElement('button');listen.className='rowSound';listen.innerHTML=icon('sound');
  listen.setAttribute('aria-label',last?'Послушать всё предложение':'Послушать строку '+(j+1));
  listen.onclick=()=>{
   select(line);repeatAction=listen.onclick;
   if(last)run(mark('sentences-'+s,...terms));
   else run(...terms.map(t=>mark(wordKey(t.textContent),t)))
  };
  line.append(listen);area.append(line);
  if(last){select(line);repeatAction=listen.onclick}
 });
 if(i)$('#previousPyramid').onclick=()=>show(i-1);
 $('#more').onclick=()=>show(i+1);
}
function finish(){
 reset(4,'finish');
 const all=progress.done.length===3;
 if(all&&!progress.coin){progress.coin=true;save()}
 screenTV.innerHTML='<div class="splash">'+monkey(6)+(all?'<span class="coin">M</span>':'')+'</div><h2>'+(all?'Синий эмкойн твой!':'Канал пройден!')+'</h2>'+menu()+btn('restart','Ещё раз','pill next');
 bindMenu();$('#restart').onclick=()=>channel(1);
 for(let j=0;j<52;j++){
  const bit=document.createElement('i');bit.className='confetti';bit.style.cssText='left:'+Math.random()*100+'%;background:'+colors[j%5][0]+';animation-delay:'+Math.random()+'s';screenTV.append(bit)
 }
 repeatAction=()=>run(fx('well-done'));run(fx('win'),fx('well-done'))
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&c>0&&c<4&&!paused)pause()});
home()
