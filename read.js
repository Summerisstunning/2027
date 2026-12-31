(() => {
'use strict';
const all=window.YEAR, $=s=>document.getElementById(s);
const marks='summer-calendar-2027-liked', insideWeChat=/micromessenger/i.test(navigator.userAgent);
let selected,month=0,latest=0,toastID,stalled,focusReturn,currentView='',follow=true,stamp,swipe;
let saved=new Set();
try{saved=new Set(JSON.parse(localStorage.getItem(marks)||'[]').filter(x=>all[x]))}catch{}
const calm=matchMedia('(prefers-reduced-motion: reduce)');
// The site wears the same four palettes as the printed pages.
const seasons={冬:'winter',春:'spring',夏:'summer',秋:'autumn'};
const tints={winter:'#e2e5e2',spring:'#e3e8de',summer:'#dfe8e6',autumn:'#ece5da'};
const tornKey='summer-2027-torn';
let sheet=null,landing=null,eve=null,tornToday='';
const pad=x=>String(x).padStart(2,'0');
function dayOfPhone(){
  const now=new Date();
  if(now.getFullYear()<2027)return 0;
  if(now.getFullYear()>2027)return 364;
  const key=pad(now.getMonth()+1)+'.'+pad(now.getDate());
  return all.findIndex(d=>d.md===key);
}
function deepLink(){
  const url=new URL(location.href);
  const date=url.searchParams.get('d')||'';
  if(date)return all.findIndex(d=>d.date===date||d.date.slice(5)===date||d.md===date);
  const n=Number(url.searchParams.get('page'));
  return Number.isInteger(n)&&n>=1&&n<=365?n-1:-1;
}
function path(d){return 'prints/'+d.date.slice(5)+'.png'}
function announce(txt){
  $('toast').textContent=txt;$('toast').hidden=false;clearTimeout(toastID);
  toastID=setTimeout(()=>$('toast').hidden=true,1900);
}
function heart(){
  $('like').setAttribute('aria-pressed',saved.has(selected));
  $('like').setAttribute('aria-label',saved.has(selected)?'取消喜欢':'喜欢这一天');
}
function prefetch(i){
 if(!all[i]||navigator.connection?.saveData)return;
 const temp=new Image();temp.src=path(all[i]);
}
function show(index,automatic=false,motion=null){
  if(!all[index])return;
  const image=$('print');
  if(!(motion&&motion.keep)){landing=null;clearSheet()}
  // Going forward, the page being left is torn away once the next one is ready beneath it.
  const loose=motion&&motion.tear?makeSheet(image.currentSrc||image.src,motion.side):null;
  follow=automatic;selected=index;const d=all[index];
  const season=seasons[d.season]||'winter',root=document.documentElement;
  if(root.dataset.season!==season){
   root.dataset.season=season;
   const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=tints[season]
  }
  const lang=stamp=new Date().getFullYear();
  const token=++latest;
  let url=new URL(location.href);
  url.searchParams.delete('page');url.searchParams.delete('d');
  if(!automatic)url.searchParams.set('d',d.date.slice(5));
  // Only share the chosen day when a different date was explicitly selected.
  try{history.replaceState(null,'',url.href)}catch{}
  $('backToday').hidden=selected===dayOfPhone();
  $('backToday').textContent=lang<2027?'回到元旦':lang>2027?'回到年末':'回到今天';
  $('hint').textContent=lang!==2027&&automatic?(lang<2027?'2027 元旦预览 · 左右滑动翻页':'2027 年末 · 左右滑动翻页'):'左右滑动翻页';
  $('prev').disabled=!index;$('next').disabled=index===all.length-1;
  $('save').disabled=true;$('retry').hidden=true;$('loading').hidden=true;
  image.classList.add('wait');
  clearTimeout(stalled);
  stalled=setTimeout(()=>{if(token===latest)$('loading').hidden=false},180);
  image.alt=[d.date,d.weekday,'农历'+d.lunar,d.heading,...d.lines,...d.source,'第'+d.n+'页'].join(' ');
  image.onload=()=>{
   if(token!==latest||!image.naturalWidth)return;
   clearTimeout(stalled);$('loading').hidden=true;$('retry').hidden=true;
   image.classList.remove('wait');$('save').disabled=false;
   if(loose){if(sheet===loose)fly(loose,'tear')}
   else if(motion&&motion.keep){if(sheet===motion.keep)clearSheet()}
   else{$('page').classList.remove('flick');void $('page').offsetWidth;$('page').classList.add('flick')}
   prefetch(index+1);prefetch(index-1)
  };
  image.onerror=()=>{
   if(token!==latest)return;
   clearSheet();
   clearTimeout(stalled);$('loading').hidden=true;$('retry').hidden=false;
   $('retry').textContent=navigator.onLine?'加载失败，轻点重试':'这一天需要联网，轻点重试';
  };
  image.src=path(d);
  heart();
  // A slow connection should show its loading note instead of yesterday's page.
  if(loose)setTimeout(()=>{if(sheet===loose&&!loose.firstChild.classList.contains('tear'))clearSheet()},750);
  if(automatic)prepareEve();
}
function clearSheet(){if(sheet){sheet.remove();sheet=null}}
function settle(){if(landing){const commit=landing;landing=null;commit()}}
function steady(){
 const im=$('print');
 return !calm.matches&&!$('reader').hidden&&im.complete&&im.naturalWidth>0&&!im.classList.contains('wait')
}
// A loose leaf drawn exactly over the page, on a fixed layer so its fall never scrolls the document.
function makeSheet(src,side,mode){
 clearSheet();
 const box=$('paper').getBoundingClientRect(),pic=$('print').getBoundingClientRect(),punch=document.querySelector('#page .hole').getBoundingClientRect();
 // Snap to device pixels the way the page itself is painted, so nothing shifts when the leaf appears.
 const ratio=window.devicePixelRatio||1,snap=v=>Math.round(v*ratio)/ratio;
 const left=snap(box.left),top=snap(box.top);
 const layer=document.createElement('div'),leaf=document.createElement('div'),paper=document.createElement('div'),im=new Image();
 layer.className='loose';layer.setAttribute('aria-hidden','true');leaf.className='leaf';paper.className='crop';
 im.decoding='sync';im.draggable=false;im.alt='';im.src=src;
 const s=leaf.style;
 s.left=left+'px';s.top=top+'px';s.width=(snap(box.right)-left)+'px';s.height=(snap(box.bottom)-top)+'px';
 im.style.cssText='left:'+(pic.left-left)+'px;top:'+(pic.top-top)+'px;width:'+pic.width+'px;height:'+pic.height+'px';
 s.setProperty('--hx',(punch.left+punch.width/2-left)+'px');
 s.setProperty('--hy',(punch.top+punch.height/2-top)+'px');
 s.setProperty('--hr',punch.width/2+'px');
 s.setProperty('--dir',side||1);
 // The perforation never tears quite straight.
 let edge=[];
 for(let i=0;i<=44;i++)edge.push((i/44*100).toFixed(2)+'% '+(i%2?Math.random()*.55:Math.random()*.2).toFixed(2)+'%');
 s.setProperty('--edge','polygon('+edge.join(',')+',100% 100%,0 100%)');
 if(mode)leaf.classList.add(mode);
 paper.append(im);leaf.append(paper);layer.append(leaf);document.body.append(layer);
 sheet=layer;return layer
}
function fly(layer,mode,after){
 const leaf=layer.firstChild;let over=false;
 // Once landed, the leaf lies flat again before the page beneath takes over.
 const end=()=>{if(over)return;over=true;if(after){leaf.classList.remove(mode);after()}else if(sheet===layer)clearSheet()};
 leaf.addEventListener('animationend',end,{once:true});
 setTimeout(end,900);
 leaf.classList.add(mode)
}
// Forward tears the page off; back lays the torn page on the pad again.
function step(by,side){
 settle();
 const to=selected+by;
 if(!all[to])return;
 if(!steady()){show(to);return}
 if(by>0){show(to,false,{tear:true,side});return}
 const src=path(all[to]),probe=new Image();let started=false;
 const begin=()=>{
  if(started)return;started=true;
  if(selected!==to+1||!probe.naturalWidth||!steady()){if(selected===to+1)show(to);return}
  const layer=makeSheet(src,side,'land');
  landing=()=>show(to,false,{keep:layer});
  fly(layer,'land',()=>{if(sheet===layer&&landing)settle()})
 };
 probe.onload=probe.onerror=begin;probe.src=src;
 if(probe.complete)begin();else setTimeout(begin,260)
}
// On the first visit of a day, yesterday's page is still on top, waiting to be torn off.
function prepareEve(){
 eve=null;
 if(calm.matches||new Date().getFullYear()!==2027)return;
 const today=dayOfPhone();
 if(today<1||selected!==today||tornToday===all[today].md)return;
 try{if(localStorage.getItem(tornKey)===all[today].md)return}catch{return}
 const im=new Image();im.src=path(all[today-1]);eve={day:today,im}
}
function markTorn(day){tornToday=all[day].md;try{localStorage.setItem(tornKey,tornToday)}catch{}}
function ritual(){
 const e=eve;
 if(!e)return;
 if(!follow||e.day!==selected||e.day!==dayOfPhone()){eve=null;return}
 // Not ready yet (a slow connection): keep it for the next time the calendar is opened.
 if(!e.im.complete||!e.im.naturalWidth||!steady())return;
 eve=null;
 const layer=makeSheet(e.im.src,1);
 markTorn(e.day);
 setTimeout(()=>{if(sheet===layer)fly(layer,'tear')},620)
}
function openPane(view,title){
 focusReturn=document.activeElement;currentView=view;
 for(const name of ['chooseView','collection','downloadView','homeView'])$(name).hidden=name!==view;
 $('sheetTitle').textContent=title;$('overlay').hidden=false;
 $('welcome').setAttribute('inert','');$('reader').setAttribute('inert','');document.body.style.overflow='hidden';
 document.querySelector('[data-close]').focus({preventScroll:true});
 document.querySelector('.sheet').scrollTop=0;
}
function closePane(){
 if(currentView==='homeView'&&returnURL){
  try{history.replaceState(null,'',returnURL)}catch{}
  returnURL=''
 }
 $('welcome').removeAttribute('inert');
 currentView='';$('overlay').hidden=true;document.body.style.overflow='';
 $('reader').removeAttribute('inert');
 if(focusReturn&&focusReturn.focus)focusReturn.focus({preventScroll:true})
 if(follow&&dayOfPhone()!==selected)show(dayOfPhone(),true)
}
function go(i){follow=false;closePane();show(i)}
function btn(value,fn,label){
 const el=document.createElement('button');el.textContent=value;el.type='button';
 el.setAttribute('aria-label',label||value);el.onclick=fn;return el
}
function cal(m,monthsOnly=false){
 month=m;
 $('monthChoice').textContent='2027 年 '+(m+1)+' 月';$('monthChoice').setAttribute('aria-expanded',String(monthsOnly));
 $('beforeMonth').disabled=m===0;$('afterMonth').disabled=m===11;
 $('monthGrid').hidden=!monthsOnly;$('weekGrid').hidden=monthsOnly;
 $('monthGrid').textContent='';$('dates').textContent='';
 if(monthsOnly){
  for(let i=0;i<12;i++){const b=btn(i+1+' 月',()=>cal(i));b.setAttribute('aria-pressed',String(i===m));$('monthGrid').append(b)}
  return
 }
 const offset=(new Date(2027,m,1).getDay()+6)%7;
 const count=new Date(2027,m+1,0).getDate();
 const start=all.findIndex(d=>d.md===pad(m+1)+'.01');
 const now=new Date().getFullYear()===2027?dayOfPhone():-1;
 for(let j=0;j<count;j++){
  const i=start+j;
  const b=btn(String(j+1),()=>go(i),(m+1)+'月'+(j+1)+'日'+(saved.has(i)?' 已喜欢':''));
  if(j===0)b.style.gridColumnStart=String(offset+1);
  if(i===now)b.setAttribute('aria-current','date');
  b.setAttribute('aria-pressed',String(i===selected));
  if(saved.has(i))b.classList.add('favorite');
  $('dates').append(b)
 }
}
$('pick').onclick=()=>{cal(Number(all[selected].md.slice(0,2))-1);$('num').value='';openPane('chooseView','翻到哪一天')};
$('monthChoice').onclick=()=>cal(month,$('monthGrid').hidden);
$('beforeMonth').onclick=()=>cal(month-1);$('afterMonth').onclick=()=>cal(month+1);
$('numberForm').onsubmit=e=>{
 e.preventDefault();const n=Number($('num').value);
 if(!Number.isInteger(n)||n<1||n>365){announce('页码是 1 到 365 之间的整数');return}
 go(n-1)
};
$('like').onclick=()=>{
 if(saved.has(selected))saved.delete(selected);else saved.add(selected);
 heart();try{localStorage.setItem(marks,JSON.stringify([...saved]));announce(saved.has(selected)?'已收进「我的喜欢」':'已取消喜欢')}catch{announce('当前浏览器只能临时记住喜欢')}
};
$('favs').onclick=()=>{
 let box=$('collection');box.textContent='';
 if(!saved.size){
  const p=document.createElement('p');p.textContent='轻点纸页右上角的爱心，喜欢的句子就会留在这里。';box.append(p)
 }
 for(let i of [...saved].sort((a,b)=>a-b)){
   const row=btn('',()=>go(i),all[i].md+' '+all[i].lines.join(''));
   const t=document.createElement('time');t.textContent=all[i].md;
   const q=document.createElement('span');q.textContent=all[i].lines.join('');
   row.append(t,q);box.append(row)
 }
 const foot=document.createElement('small');foot.textContent='喜欢仅保存在这台设备的当前浏览器里。';box.append(foot);
 openPane('collection','我的喜欢 · '+saved.size);box.scrollTop=0
};
$('save').onclick=()=>{
 const day=all[selected];const src=path(day);
 $('poster').src=src;$('poster').alt=day.date+' 的锁屏壁纸';
 $('download').href=src;
 if(insideWeChat){
   $('download').removeAttribute('download');$('download').setAttribute('target','_blank');$('download').setAttribute('rel','noopener');
   $('download').textContent='打开原图';
   $('saveTip').textContent='长按上方图片，选择「保存到手机」。'
 }else{
   $('download').download='Summer-'+day.date+'.png';
   $('saveTip').textContent='长按图片保存，或下载后在相册中设为壁纸。'
 }
 openPane('downloadView',day.date.replaceAll('-','.')+'  ·  手机壁纸')
};
$('overlay').onclick=e=>{if(e.target===$('overlay')||e.target.closest('[data-close]'))closePane()};
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
$('shuffle').onclick=()=>show((selected+1+Math.floor(Math.random()*364))%365);
$('backToday').onclick=()=>show(dayOfPhone(),true);
$('retry').onclick=()=>show(selected,follow);
document.addEventListener('keydown',e=>{
 if(currentView){if(e.key==='Escape')closePane();return}
 if(!$('welcome').hidden)return;
 if(e.key==='ArrowRight')step(1);
 if(e.key==='ArrowLeft')step(-1);
});
$('paper').addEventListener('touchstart',e=>{
 if(e.touches.length===1){const t=e.touches[0];swipe={x:t.clientX,y:t.clientY,at:Date.now()}}else swipe=null
},{passive:true});
$('paper').addEventListener('touchend',e=>{
 if(!swipe||!e.changedTouches.length)return;
 const t=e.changedTouches[0],dx=t.clientX-swipe.x,dy=t.clientY-swipe.y;
 if(Date.now()-swipe.at<700&&Math.abs(dx)>43&&Math.abs(dx)>Math.abs(dy)*1.5)step(dx<0?1:-1,1);
 swipe=null
},{passive:true});

// A shuffled deck lets every cover have its turn before a painting repeats.
const covers=[
 ['odyssey','窗外的树、厨房里跳舞的人和一只小狗'],
 ['pool','蓝色的水面上，女孩躺在红色泳圈里'],
 ['night','月光照在深蓝的水上，两个人依偎着'],
 ['chair','一幅关于离开椅子、起身行动的画']
];
const deckKey='summer-2027-cover-deck';
let deck=[],last=-1;
try{
 const old=JSON.parse(localStorage.getItem(deckKey));
 if(old&&Array.isArray(old.deck)&&old.deck.every(i=>Number.isInteger(i)&&covers[i])){
  deck=old.deck;last=old.last;
 }
}catch{}
function changeArt(){
 if(!deck.length){
  deck=covers.map((_,i)=>i);
  for(let i=deck.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));
   [deck[i],deck[j]]=[deck[j],deck[i]]
  }
  // A first visit opens on the pool; after that every painting takes its turn.
  if(last<0){deck.splice(deck.indexOf(1),1);deck.unshift(1)}
  else if(deck[0]===last)[deck[0],deck[1]]=[deck[1],deck[0]]
 }
 last=deck.shift();
 try{localStorage.setItem(deckKey,JSON.stringify({deck,last}))}catch{}
 const [name,caption]=covers[last],image=$('art');
 image.alt=caption;image.src='covers/'+name+'.jpg?v=4';
 $('picture').setAttribute('aria-label',caption+'，轻点翻开日历');
}
function cover(){
 landing=null;clearSheet();
 $('reader').hidden=true;$('welcome').hidden=false;
 changeArt();
 window.scrollTo(0,0)
}
function enter(){
 tick();
 $('welcome').hidden=true;$('reader').hidden=false;
 window.scrollTo(0,0);
 $('pick').focus({preventScroll:true});
 ritual()
}
$('another').onclick=changeArt;
$('enter').onclick=$('picture').onclick=enter;
$('toCover').onclick=()=>{cover();$('enter').focus({preventScroll:true})};

const user=navigator.userAgent;
const apple=/iPhone|iPad|iPod/i.test(user)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const android=/Android/i.test(user);
const home=new URL('./',location.href).href;
const standalone=matchMedia('(display-mode: standalone)');
const installed=()=>standalone.matches||navigator.standalone===true;
let installEvent=null,returnURL='';
function syncHome(){
 $('addHome').hidden=installed();
 $('install').hidden=!installEvent||installed()||insideWeChat||apple;
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;syncHome()});
window.addEventListener('appinstalled',()=>{
 installEvent=null;syncHome();$('addHome').hidden=true;
 if(currentView==='homeView')closePane();
 announce('日历已添加')
});
standalone.addEventListener?.('change',syncHome);
$('addHome').onclick=()=>{
 // Some browsers bookmark the current address instead of the manifest start URL.
 returnURL=location.href;
 try{history.replaceState(null,'',home)}catch{}
 $('fromWechat').hidden=!insideWeChat;
 $('destination').textContent=apple?' Safari':android?' Chrome':'手机浏览器';
 $('fromDesktop').hidden=apple||android||insideWeChat;
 if(!$('fromDesktop').hidden)$('mobileQr').src='home-qr.png';
 $('iosHelp').hidden=android;$('androidHelp').hidden=apple;
 $('rootLink').value=home;$('rootLink').hidden=true;
 syncHome();
 openPane('homeView','添加到主屏幕')
};
$('install').onclick=async()=>{
 const evt=installEvent;
 if(!evt)return;
 installEvent=null;syncHome();
 try{await evt.prompt();await evt.userChoice}
 catch{announce('请按上方步骤手动添加')}
};
$('copyHome').onclick=async()=>{
 const field=$('rootLink');
 try{
  await navigator.clipboard.writeText(home);
  announce('日历首页链接已复制')
 }catch{
  field.hidden=false;field.focus();field.select();field.setSelectionRange(0,home.length);
  let copied=false;
  try{copied=document.execCommand('copy')}catch{}
  if(copied)field.hidden=true;
  announce(copied?'日历首页链接已复制':'请长按链接复制')
 }
};
syncHome();
changeArt();
const first=deepLink();
show(first>=0?first:dayOfPhone(),first<0);
function tick(){
 if(document.hidden||currentView||!follow||(dayOfPhone()===selected&&stamp===new Date().getFullYear()))return;
 const today=dayOfPhone();
 // Midnight passes while the calendar is open: yesterday's page comes off.
 if(today===selected+1&&new Date().getFullYear()===2027&&steady()){markTorn(today);show(today,true,{tear:true,side:1})}
 else show(today,true)
}
let hiddenAt=0;
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){hiddenAt=Date.now();return}
 // Resume an actual app visit, leaving short switches and the image saver alone.
 if(installed()&&!currentView&&hiddenAt&&Date.now()-hiddenAt>45000){
  if(!follow)show(dayOfPhone(),true);
  cover()
 }
 hiddenAt=0;tick()
});
window.addEventListener('pageshow',e=>{
 if(e.persisted&&!currentView)cover();
 tick()
});
window.addEventListener('online',()=>{if(!$('retry').hidden)show(selected,follow)});
setInterval(tick,45000);
if('serviceWorker' in navigator&&window.isSecureContext){
 // The initial illustration and the day's image may finish before first activation.
 navigator.serviceWorker.addEventListener('controllerchange',()=>{
  if(!navigator.connection?.saveData)fetch(path(all[selected]),{cache:'force-cache'}).catch(()=>{})
 },{once:true});
 navigator.serviceWorker.register('sw.js').catch(()=>{})
}
})();
