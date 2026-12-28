import {parse,verses,indexAt,serialize,envelope,genre} from './timing.js';
import {atmosphere,scenes,styles} from './effects.js';
import {tags,demos} from './media.js';

const $=id=>document.getElementById(id);
const root=document.documentElement;
const audio=$('audio'),panel=$('panel'),draw=atmosphere($('stars'));
const paths={
 record:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M14.5 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M6 11a6 6 0 0 1 5-5',
 lyrics:'M4 4h16a1 1 0 0 1 1 1v12H9l-5 4v-4H3V5zM7 9h10M7 13h6',
 message:'M4 4h16v13H10l-5 4v-4H3V5zM8 10h.2M12 10h.2M16 10h.2',
 external:'M6 18 18 6M7 6h11v11',
 folder:'M2 18V5h7l2 3h10v4M2 19l3-8h18l-3 8z',
 queue:'M3 5h18M3 11h11M3 17h9M17 14l5 3-5 3z',
 shuffle:'M3 6h3c4 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c1.6 0 3-2 4-3m4-6c1.1-1.6 2-3 4-3h3m-3-3 3 3-3 3',
 prev:'M5 5v14M19 5 7 12l12 7z',next:'M19 5v14M5 5l12 7L5 19z',
 play:'M7 4 20 12 7 20z',pause:'M6 5h4v14H6zM14 5h4v14h-4z',
 repeat:'M3 11V9a3 3 0 0 1 3-3h14l-3-3m3 3-3 3M21 13v2a3 3 0 0 1-3 3H4l3 3m-3-3 3-3',
 one:'M3 11V9a3 3 0 0 1 3-3h14l-3-3m3 3-3 3M21 13v2a3 3 0 0 1-3 3H4l3 3m-3-3 3-3M11 11l2-1v4',
 volume:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',
 mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
 palette:'M12 3a9 9 0 1 0 0 18c4 0 0-5 3-5h3c6 0 3-13-6-13zM7 11h.2M11 7h.2M16 9h.2M8 15h.2',
 settings:'M3 6h3m4 0h11M3 12h11m4 0h3M3 18h5m4 0h9M10 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M12 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 full:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',close:'M6 6l12 12m0-12L6 18',
 share:'M12 15V3m-5 5 5-5 5 5M5 12v8h14v-8'
};
function icon(el,name){
  el.querySelector('svg')?.remove();
  el.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="'+(['play','pause','prev','next'].includes(name)?'currentColor':'none')+'" d="'+paths[name]+'"/></svg>');
}
document.querySelectorAll('[data-icon]').forEach(el=>icon(el,el.dataset.icon));
const setPressed=(el,on)=>el.setAttribute('aria-pressed',String(on));
const clock=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
let toastTimer;
function notify(s){
  $('notice').textContent=s;clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>$('notice').textContent='',4200);
}
function paintRange(el){
  el.style.setProperty('--value',100*(el.value-el.min)/(el.max-el.min||1)+'%');
}
function restore(key){
  try{return JSON.parse(localStorage.getItem('reverie.web.'+key))||{}}catch{return {}}
}
function persist(key,data){
  try{localStorage.setItem('reverie.web.'+key,JSON.stringify(data))}catch{}
}
const prefs=restore('settings');
let quiet=prefs.quiet??matchMedia('(prefers-reduced-motion: reduce)').matches;
let scene=Number(prefs.scene)||0;
let queue=[],song=null,position=0,started=0,playing=false,view='vinyl',manual=false,shuffle=false,repeat=0;
let seq=0,sourceUrl,artUrl,context,analyser,bins,energy=0,seekDrag=false,isEditing=false;
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const time=()=>song.file?audio.currentTime:Math.min(song.duration,position+(playing?(performance.now()-started)/1000:0));
const seconds=()=>song.file?(Number.isFinite(audio.duration)?audio.duration:0):song.duration;
const makeDemo=d=>({...d,...parse(d.raw,d.duration),offset:0,effect:0,scene});
const saves=new Map();
function keep(){
  const p={scene,offset:song.offset,effect:song.effect};
  Object.assign(song,p);
  if(song.file)saves.set(song.key,p);
}
function applyView(mode,byUser=true){
  manual=byUser;view=mode;
  const vinyl=mode==='vinyl';
  $('disc').hidden=!vinyl;
  $('verse').hidden=vinyl||!song.cues.length;
  $('empty').hidden=vinyl||!!song.cues.length;
  setPressed($('lyrics'),!vinyl);
  setPressed($('vinyl'),vinyl);
  invalidate();
}
function changeScene(n){
  scene=clamp(n,0,6);
  root.style.setProperty('--a',scenes[scene][1]);root.style.setProperty('--b',scenes[scene][2]);
  [...$('scenes').children].forEach((button,i)=>setPressed(button,scene===i));
  invalidate();
}
function caption(){
  $('title').textContent=song.title;
  $('artist').textContent=song.file?song.artist||'Local music':'Silent preview · Open music for audio';
  $('sleeve').style.backgroundImage=artUrl?'url("'+artUrl+'")':'none';
  $('disc').classList.toggle('cover',!!artUrl);
  song.auto=genre(song.genre,song.title);
  document.title=song.title+' · Reverie';
}
function markPlay(on){
  playing=on;
  const label=on?'Pause':'Play';
  icon($('play'),label.toLowerCase());
  $('play').title=label+' (Space)';
  $('play').setAttribute('aria-label',label);
  $('disc').setAttribute('aria-label',label+' '+(song.file?song.title:'silent preview'));
  invalidate();
}
function seek(t){
  const v=clamp(t,0,seconds());
  if(song.file){if(audio.readyState)audio.currentTime=v}
  else{position=v;started=performance.now()}
  invalidate();
}
function pause(){
  if(!song)return;
  if(song.file)audio.pause();else position=time();
  markPlay(false);
}
function spectrum(){
  try{
    if(!context&&window.AudioContext){
      context=new AudioContext();analyser=context.createAnalyser();analyser.fftSize=256;
      const source=context.createMediaElementSource(audio);
      source.connect(context.destination);source.connect(analyser);
      bins=new Uint8Array(analyser.frequencyBinCount);
    }
    context?.resume().catch(()=>{});
  }catch{analyser=null}
}
async function play(){
  const current=song;
  if(!manual&&song.cues.length)applyView('lyrics',false);
  if(time()>=seconds()&&seconds())seek(0);
  if(song.file){
    spectrum();
    try{await audio.play()}catch(e){
      if(song===current&&e.name!=='AbortError'){
        markPlay(false);
        notify(e.name==='NotAllowedError'?'Press Play to start audio.':'This file could not play. Try an MP3 or WAV.');
      }
    }
  }else{started=performance.now();markPlay(true)}
}
function toggle(){if(playing)pause();else play()}
function load(track,start=false){
  pause();seq++;
  audio.removeAttribute('src');audio.load();
  if(sourceUrl)URL.revokeObjectURL(sourceUrl);
  if(artUrl)URL.revokeObjectURL(artUrl);
  sourceUrl=artUrl=null;
  position=0;energy=0;seekDrag=false;
  song=track;manual=false;
  if(song.file){
    sourceUrl=URL.createObjectURL(song.file);audio.src=sourceUrl;
    const id=seq;
    tags(song.file).then(meta=>{
      if(id!==seq)return;
      if(meta.image)artUrl=URL.createObjectURL(meta.image);
      if(meta.title)song.title=meta.title;
      if(meta.artist)song.artist=meta.artist;
      if(meta.genre)song.genre=meta.genre;
      caption();
    }).catch(()=>{});
  }
  changeScene(song.scene??prefs.scene??0);
  caption();markPlay(false);
  applyView(song.cues.length&&start?'lyrics':'vinyl',false);
  if(start)play();
}
function step(dir,ended=false){
  if(isEditing){pause();return}
  const at=queue.indexOf(song);
  if(ended&&repeat===2){seek(0);play();return}
  let next=at+dir;
  if(shuffle&&queue.length>1)next=(at+1+Math.floor(Math.random()*(queue.length-1)))%queue.length;
  if(ended&&next>=queue.length&&!repeat){pause();seek(0);return}
  load(queue[(next+queue.length)%queue.length],true);
}
audio.onplaying=()=>{if(song.file&&!audio.paused)markPlay(true)};
audio.onpause=()=>{if(song.file&&audio.paused)markPlay(false)};
audio.onended=()=>{if(song.file)step(1,true)};
audio.onloadedmetadata=()=>{
  if(song.file&&song.raw)try{Object.assign(song,parse(song.raw,seconds()))}catch{}
  invalidate();
};
$('prev').onclick=()=>step(-1);
$('next').onclick=()=>step(1);
$('play').onclick=$('disc').onclick=toggle;
$('vinyl').onclick=()=>applyView('vinyl');
$('lyrics').onclick=()=>applyView('lyrics');
$('shuffle').onclick=()=>{shuffle=!shuffle;setPressed($('shuffle'),shuffle);notify(shuffle?'Shuffle on':'Shuffle off')};
$('repeat').onclick=()=>{
  repeat=(repeat+1)%3;
  const label=['Repeat off','Repeat queue','Repeat track'][repeat];
  icon($('repeat'),repeat===2?'one':'repeat');setPressed($('repeat'),!!repeat);
  $('repeat').title=label;$('repeat').setAttribute('aria-label',label);notify(label);
};
$('seek').oninput=e=>{seekDrag=true;paintRange(e.target);$('elapsed').textContent=clock(+e.target.value)};
$('seek').onchange=e=>{seekDrag=false;seek(+e.target.value)};
$('seek').onpointercancel=()=>{seekDrag=false};
function setLyrics(track,raw){
  const data=parse(raw,track===song?seconds():0);
  Object.assign(track,data,{raw});
  if(track===song){applyView('lyrics',true);notify('Timed lyrics loaded')}
}
const stem=name=>name.replace(/\.[^.]+$/,'').trim().toLowerCase();
async function openFiles(list){
  if(!list.length)return;
  if(panel.open)panel.close();
  const texts=list.filter(f=>/\.(elrc|lrc|txt)$/i.test(f.name));
  const music=list.filter(f=>f.type.startsWith('audio/')||/\.(wav|m4a|aac|opus|flac|webm|ogg|mp3)$/i.test(f.name));
  if(!texts.length&&!music.length)return notify('Choose songs or a timed LRC file.');
  if(music.length){
    const additions=music.map(file=>{
      const key=file.name+'|'+file.size+'|'+file.lastModified;
      const parts=file.name.replace(/\.[^.]+$/,'').split(' - ');
      return {file,key,title:parts.pop(),artist:parts.join(' - '),offset:0,effect:0,cues:[],scene:prefs.scene??0,...saves.get(key)};
    });
    const replace=!queue.some(s=>s.file);
    queue=replace?additions:queue.concat(additions);
    if(replace)load(queue[0],true);
    else notify('Added '+additions.length+' to the queue.');
  }
  for(const file of texts){
    const target=!music.length&&texts.length===1?song:queue.find(s=>s.file&&stem(s.file.name)===stem(file.name))||(texts.length===1&&music.length<=1?song:null);
    if(!target){notify('Match each LRC filename to its song.');continue}
    if(file.size>500000){notify('Choose an LRC smaller than 500 KB.');continue}
    try{setLyrics(target,await file.text())}catch(error){notify(error.message)}
  }
}
for(const name of ['files','lrc'])$(name).onchange=e=>{openFiles([...e.target.files]);e.target.value=''};
$('add').onclick=$('addMore').onclick=()=>$('files').click();
$('loadText').onclick=$('chooseText').onclick=()=>$('lrc').click();
window.addEventListener('dragover',e=>{e.preventDefault();if(e.dataTransfer.types.includes('Files'))$('drop').hidden=false});
window.addEventListener('dragleave',e=>{if(!e.relatedTarget)$('drop').hidden=true});
window.addEventListener('drop',e=>{e.preventDefault();$('drop').hidden=true;openFiles([...e.dataTransfer.files])});


function show(id,title){
  $('heading').textContent=title;
  for(const section of panel.querySelectorAll('section'))section.hidden=section.id!==id;
  if(!panel.open)panel.showModal();
  panel.scrollTop=0;
}
$('close').onclick=()=>panel.close();
panel.onclick=e=>{
  const box=panel.getBoundingClientRect();
  if(e.target===panel&&(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom))panel.close();
};
panel.onclose=()=>{isEditing=false};
$('showQueue').onclick=()=>{
  $('tracks').replaceChildren();
  for(const track of queue){
    const row=document.createElement('div');row.className='queueRow';
    const b=document.createElement('button');b.textContent=track.title+(track.artist?' · '+track.artist:'');
    if(track===song)b.setAttribute('aria-current','true');
    b.onclick=()=>{panel.close();load(track,true)};
    row.append(b);
    if(track!==song){
      const remove=document.createElement('button');
      icon(remove,'close');remove.setAttribute('aria-label','Remove '+track.title+' from queue');
      remove.onclick=()=>{queue=queue.filter(item=>item!==track);$('showQueue').click()};
      row.append(remove);
    }
    $('tracks').append(row);
  }
  $('samples').hidden=!song.file;
  $('samples').textContent=queue.some(track=>!track.file)?'Play silent previews':'Add silent previews';
  show('queuePanel','Queue · '+queue.length);
};
$('samples').onclick=()=>{
  if(!queue.some(s=>!s.file))queue.push(...demos.map(makeDemo));
  panel.close();load(queue.find(s=>!s.file),true);
};
scenes.forEach(([label],index)=>{
  const btn=document.createElement('button');btn.className='look';
  const img=document.createElement('img');img.src='../orbit'+index+'.png';img.alt='';
  const name=document.createElement('span');name.textContent=label;
  btn.append(img,name);
  btn.onclick=()=>{
    changeScene(index);prefs.scene=index;persist('settings',prefs);keep();panel.close();
  };
  $('scenes').append(btn);
});
styles.forEach((s,i)=>$('breaks').add(new Option(s,String(i))));
$('breaks').onchange=e=>{song.effect=+e.target.value;keep();invalidate()};
$('looks').onclick=()=>{$('breaks').value=song.effect;show('lookPanel','Scenes')};
function refreshOffset(){
  $('offset').value=song.offset;paintRange($('offset'));
  $('shift').textContent=song.offset?Math.abs(song.offset)+' ms '+(song.offset>0?'earlier':'later'):'In sync';
}
$('offset').oninput=e=>{song.offset=+e.target.value;refreshOffset();keep();invalidate()};
$('reset').onclick=()=>{song.offset=0;refreshOffset();keep();invalidate()};
$('settings').onclick=()=>{refreshOffset();show('optionsPanel','Lyrics & display')};
for(const key of ['quiet','large','contrast']){
  $(key).checked=key==='quiet'?quiet:!!prefs[key];
  $(key).onchange=()=>{
    prefs[key]=$(key).checked;persist('settings',prefs);quiet=$('quiet').checked;
    document.body.classList.toggle('high',$('contrast').checked);invalidate();
  };
}
document.body.classList.toggle('high',$('contrast').checked);
$('share').onclick=async()=>{
  const url=new URL('./',location.href).href;
  try{
    if(navigator.share)await navigator.share({title:'Reverie web player',url});
    else{await navigator.clipboard.writeText(url);$('share').textContent='Link copied'}
  }catch(e){if(e.name!=='AbortError')window.prompt('Copy the player link',url)}
};
function volume(){
  $('level').value=audio.muted?0:audio.volume;paintRange($('level'));
  $('percent').textContent=Math.round(+ $('level').value*100)+'%';
  $('mute').textContent=audio.muted?'Unmute':'Mute';
  icon($('volume'),audio.muted||!audio.volume?'mute':'volume');
}
$('level').oninput=e=>{audio.muted=false;audio.volume=+e.target.value;volume()};
$('mute').onclick=()=>{audio.muted=!audio.muted;volume()};
$('volume').onclick=()=>{
  volume();$('soundHint').textContent=song.file?'Some phones use their physical volume buttons.':'This preview is silent. Choose Open music to play local audio.';
  show('soundPanel','Volume');
};
async function fullscreen(){
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else if(root.requestFullscreen)await root.requestFullscreen();
    else document.body.classList.toggle('focus');
  }catch{document.body.classList.toggle('focus')}
}
$('full').onclick=fullscreen;
let taps=[],units=[],rows=[];
function syncPrompt(){
  $('undo').disabled=!taps.length;
  $('save').disabled=!units.length||taps.length!==units.length;
  $('tap').disabled=!units.length||taps.length>=units.length;
  $('prompt').textContent=!units.length?'':taps.length===units.length?'Ready to save':(taps.length+1)+' / '+units.length+'    '+units[taps.length];
}
function clearTaps(){
  taps=[];units=[];rows=[];syncPrompt();
}
$('edit').onclick=$('write').onclick=()=>{
  pause();isEditing=true;clearTaps();
  $('text').value=song.source||'';
  show('syncPanel','Tap to sync');
};
$('text').oninput=$('byWord').onchange=clearTaps;
$('start').onclick=()=>{
  rows=verses($('text').value);
  if(!rows.length){$('prompt').textContent='Enter the lyrics first.';return}
  taps=[];units=rows.flatMap(row=>$('byWord').checked?row.text.split(/\s+/):[row.text]);
  syncPrompt();seek(0);play();$('tap').focus();
};
$('tap').onclick=()=>{
  if(!playing){$('prompt').textContent='Resume playback to mark a cue.';return}
  const at=time();
  if(at>(taps.at(-1)??-1)&&taps.length<units.length)taps.push(at);
  syncPrompt();
};
$('pauseSync').onclick=()=>{toggle();syncPrompt()};
$('undo').onclick=()=>{if(taps.length){seek(taps.pop()-1.5);syncPrompt()}};
$('save').onclick=()=>{
  const raw=serialize(rows,$('byWord').checked,taps);
  try{setLyrics(song,raw)}catch(error){$('prompt').textContent=error.message;return}
  song.offset=0;keep();
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([raw],{type:'text/plain;charset=utf-8'}));
  a.download=song.title+'.lrc';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  panel.close();seek(0);play();
};
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey)return;
  if(panel.open){
    if(isEditing&&e.code==='Space'&&e.target!==$('text')&&!$('tap').disabled){
      e.preventDefault();if(!e.repeat)$('tap').click();
    }
    return;
  }
  if(e.key==='Escape')document.body.classList.remove('focus');
  if(e.target.tagName==='INPUT'&&e.key.startsWith('Arrow'))return;
  if(e.code==='Space' && (e.target===document.body || ['play','disc','seek'].includes(e.target.id))){e.preventDefault();if(!e.repeat)toggle()}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();seek(time()+(e.key==='ArrowRight'?5:-5))}
  if(e.key.toLowerCase()==='l')applyView(view==='lyrics'?'vinyl':'lyrics');
  if(e.key.toLowerCase()==='f')fullscreen();
});
let last=-2,frame=0,raf=0,center=innerHeight*.42;
function resize(){
  const r=$('visual').getBoundingClientRect();
  center=r.top+r.height/2;
  invalidate();
}
function invalidate(){last=-2;if(!raf)raf=requestAnimationFrame(tick)}
function fit(id,text,scale=1){
  const el=$(id);
  el.textContent=text;el.dir='auto';
  el.style.fontSize='';el.style.letterSpacing=/[\u0900-\u0dff]/.test(text)?'normal':'';
  const width=el.offsetWidth;
  if(!width)return;
  el.style.fontSize=(parseFloat(getComputedStyle(el).fontSize)*Math.min(scale,$('visual').clientWidth*.95/width))+'px';
}
function tick(ms){
  raf=0;
  if(!song)return;
  const now=time(),duration=seconds();
  if(!song.file&&playing&&now>=duration){if(isEditing)pause();else step(1,true);return}
  if(playing)raf=requestAnimationFrame(tick);
  if(ms-frame<(quiet?60:24)&&last!==-2&&playing)return;
  frame=ms;
  if(!seekDrag){
    $('seek').max=duration||1;$('seek').value=now;paintRange($('seek'));
    $('elapsed').textContent=clock(now);$('total').textContent=clock(duration);
  }
  if(!quiet&&playing&&song.file&&analyser){
    analyser.getByteFrequencyData(bins);
    energy+=((bins[1]+bins[2]+bins[3])/765-energy)*.18;
  }else energy=0;
  const t=now+song.offset/1000;
  const cues=song.cues;
  const n=indexAt(cues,t),cue=cues[n],next=cues[n+1];
  const words=view==='lyrics';
  if(n!==last){
    if(words){
      fit('prior',cue?.text?cues[n-1]?.text||'':'');
      fit('current',cue?.text||'',$('large').checked?1.25:1);
      const sub=$('translation');
      sub.textContent=cue?.text?cue.sub:'';
      sub.style.fontSize='';
      const limit=$('visual').clientHeight*.22;
      let sz=parseFloat(getComputedStyle(sub).fontSize);
      while(sub.offsetHeight>limit&&sz>12){sz-=2;sub.style.fontSize=sz+'px'}
      if(!quiet&&cue?.text&&playing&&!$('contrast').checked){
        const length=clamp(((next?.at??t+.4)-t)*470,60,270);
        $('current').animate([{opacity:.4,transform:'translateY(12px) scale(.94)'},{opacity:1,transform:'none'}],{duration:length,easing:'ease-out'});
      }
    }
    last=n;
  }
  const rest=words&&cue&&!cue.text?envelope(t-cue.at,(next?.at??duration)-t):0;
  root.style.setProperty('--orb',quiet?'0deg':(now*14%360)+'deg');
  root.style.setProperty('--power',.78+energy*.4+(quiet?0:.08*Math.cos(now*.96)));
  draw(now,scene,energy,song.effect?song.effect-1:song.auto,rest,center,quiet||$('contrast').checked);
}
queue=demos.map(makeDemo);load(queue[0]);resize();
window.addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)resize()});
