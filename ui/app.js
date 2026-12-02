const $ = id => document.getElementById(id);
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const motion = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
const palette = ['#8d3f38','#31574a','#546659','#935244','#2b5149','#775244'];
const motifs = [
  '<path d="M20 5 10 20h5L7 31h9l-1 4h10l-1-4h9l-8-11h5z"/><path d="m13 24 13 4m-10-12 8 4"/>',
  '<path d="m4 16 32-5 2 21-32 5zM5 17l17 9 14-14M6 35l10-12m21 8-11-9"/><path d="m21 4 1-3m7 5 3-3"/>',
  '<path d="M5 19h29v6H5zm3 6h23v11H8zm9-6h6v17h-6zM20 18C7 18 6 5 13 8c4 1 7 10 7 10zm0 0S21 6 27 7s4 11-7 11z"/>',
  '<path d="M18 3h5v6h-5zm-3 7h11v4H15z"/><circle cx="20.5" cy="25" r="12"/><path d="m9 22 5 3 6-5 6 5 6-3M11 30h19"/>',
  '<path d="M20 3v34M5 11l30 18M5 29l30-18M15 6l5 5 5-5M15 34l5-5 5 5M6 17l6-2-1-6m18 22-1-6 6-2M6 23l6 2-1 6m18-22-1 6 6 2"/>',
  '<path d="M4 31c11-1 19-9 29-24M13 27C2 29 4 17 4 17s9 0 9 10zm6-5C9 20 11 9 11 9s9 4 8 13zm5-7c-4-6-2-12 1-14 3 5 3 9-1 14zM13 27s8-6 16-2c-2 5-10 6-16 2zm9-9s8-7 14-6c-1 5-6 9-14 6z"/>'
];
function svg(paths, cls='') {
  return '<svg aria-hidden="true" class="'+cls+'" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">'+paths+'</svg>';
}
function lock(open) {
  return svg('<rect x="9" y="18" width="22" height="18" rx="2"/><path d="'+
    (open?'M15 18V9c0-9 15-9 15 0':'M14 18v-7c0-10 13-10 13 0v7')+'M20 25v4" stroke-width="3"/>');
}
let state, busy=false;
async function request(path, options) {
  const response = await fetch(path, options);
  if (!response.ok) throw Error('Request failed');
  return response.json();
}
function picture(path) {
  const img = new Image();
  img.alt = ''; img.onerror = () => img.remove(); img.src = path;
  return img;
}
function place(stickers, container) {
  for (const item of stickers || []) {
    const img=picture(item.image);
    Object.assign(img.style,{left:(item.x??50)+'%',top:(item.y??50)+'%',width:(item.width??12)+'%'});
    container.append(img);
  }
}
function available(day) {
  const [,month,now]=state.date.split('-').map(Number);
  return month===12 && now===day;
}
function paint() {
  const count=state.unlocked.length;
  $('count').textContent=String(count).padStart(2,'0')+' / 24 UNLOCKED';
  const current=Number(state.date.slice(-2));
  const msg=available(current)&&current<=24
    ? (state.unlocked.includes(current)?"Today's letter is unlocked. Click its door to read it.":"Door "+current+" is ready to unlock.")
    : 'Letters unlock on their matching dates, December 1–24.';
  $('status').textContent=(state.preview?'Preview · December '+current+' · ':'')+msg;
  for (const btn of $('doors').children) {
    const day=Number(btn.dataset.day), open=state.unlocked.includes(day), ready=!open&&available(day);
    btn.classList.toggle('ready',ready); btn.disabled=!(ready||open);
    btn.querySelector('.action').innerHTML=lock(open)+(open?'Open letter':ready?'Unlock':'Sealed');
    btn.setAttribute('aria-label','Door '+day+', '+(open?'open letter':ready?'unlock':'sealed'));
  }
}
function setup() {
  const cfg=state.config;
  document.title=$('title').textContent=cfg.title;
  $('dedication').textContent=cfg.dedication;
  if(cfg.cover_photo){$('cover').onerror=()=>{$('cover').onerror=null;$('cover').src='/ui/village.svg'};$('cover').src=cfg.cover_photo;$('cover').alt='Our December postcard'}
  place(cfg.stickers,$('coverStickers'));
  for(let day=1;day<=24;day++){
    const btn=document.createElement('button'), index=day-1, key=String(day).padStart(2,'0');
    btn.type='button';btn.dataset.day=day;btn.className='door';
    btn.style.setProperty('--delay',Math.min(index*32,650)+'ms');
    btn.style.setProperty('--paint',palette[(index+Math.floor(index/6)*2)%6]);
    btn.innerHTML='<span class="inside"><img src="/ui/mail.svg" alt=""></span><span class="front"><span class="number">'+key+'</span>'+svg(motifs[(index+Math.floor(index/6))%6],'motif')+'<span class="action"></span><span class="stickers"></span></span>';
    place(cfg.days[key]?.door_stickers,btn.querySelector('.stickers'));
    btn.onclick=()=>activate(btn,day,key);
    $('doors').append(btn);
  }
  paint();
}
async function activate(btn,day,key) {
  if(busy)return;
  busy=true;
  try {
    if(!state.unlocked.includes(day)){
      await request('/unlock/'+day,{method:'POST',headers:{'X-Calendar-Token':state.token}});
      btn.classList.add('unlatching');if(motion())await pause(560);
      state=await request('/state');paint();return;
    }
    const [note]=await Promise.all([request('/letter/'+day), (async()=>{
      btn.classList.add('opening');if(motion())await pause(490);
    })()]);
    const cfg=state.config, letter=cfg.days[key]||{};
    $('postmark').textContent='NORTH POLE  /  DEC '+key;
    $('subject').textContent=letter.title||'A letter for you';
    $('note').textContent=note.text.trim();$('signature').textContent=cfg.signature;
    const photo=$('photo');photo.removeAttribute('src');photo.onerror=()=>photo.removeAttribute('src');
    if(letter.photo)photo.src=letter.photo;
    $('letterStickers').replaceChildren(...(letter.stickers||[]).map(picture));
    $('letter').showModal();$('letter').scrollTop=0;
  } catch {
    try {state=await request('/state');paint()}catch{}
    $('status').textContent='Could not open that door. Check the date and keep main.py running, then try again.';
  } finally {btn.classList.remove('unlatching','opening');busy=false}
}
$('close').onclick=()=>$('letter').close();
async function refresh(){
  if(busy||!state)return;
  try{const fresh=await request('/state');if(!busy){state=fresh;paint()}}catch{}
}
(async()=>{
  try {
    [state]=await Promise.all([request('/state'),pause(motion()?1500:0)]);
    setup();$('loading').hidden=true;
    setInterval(refresh,15000);window.addEventListener('focus',refresh);
  }catch{$('loadStatus').textContent='Check calendar.json and reload this page.'}
})();
