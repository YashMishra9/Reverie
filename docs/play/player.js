import {parse,verses,indexAt,serialize,envelope,genre} from './timing.js';
import {atmosphere,scenes,styles} from './effects.js';
import {tags,demos} from './media.js';

import {allSaved,forget,saveTracks,identity,related,resumeList,filtered,moveNext,albumGroups} from './library.js';
import {studioClip,saveCard} from './export.js';
const $=id=>document.getElementById(id);
const root=document.documentElement;
const audio=$('audio'),panel=$('panel'),draw=atmosphere($('stars'));
const paths={
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',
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
  (panel.open?panel:document.body).append($('notice'));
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
const library=new Map(),saved=new Set(),playlistData=restore('playlists');
const modes=['lyrics','roam','vinyl','muse'];
let photoUrl,storedAt=0,listened=0,counted=false,markTime=0,loadedSession=false;
const wash=document.createElement('div');wash.id='wash';$('sky').append(wash);
function trackFrom(file,key=identity(file),raw){
  if(library.has(key))return library.get(key);
  const parts=file.name.replace(/\.[^.]+$/,'').split(' - ');
  const track={file,key,title:parts.pop(),artist:parts.join(' - '),offset:0,effect:0,cues:[],scene:prefs.scene??0,...restore('track.'+key)};
  if(raw)try{Object.assign(track,{raw},parse(raw,0))}catch{}
  library.set(key,track);
  return track;
}
function keep(){
  const p={scene,offset:song.offset,effect:song.effect};
  Object.assign(song,p);
  if(song.file)persist('track.'+song.key,p);
}
function applyView(mode,byUser=true){
  manual=byUser;view=mode;
  if(byUser){prefs.mode=mode;persist('settings',prefs)}
  $('mode').value=mode;
  const words=mode==='lyrics'||mode==='roam';
  $('disc').hidden=mode!=='vinyl';
  $('portrait').hidden=mode!=='muse';
  $('underDisc').hidden=words||!song.cues.length;
  $('verse').hidden=!words||!song.cues.length;
  $('empty').hidden=!words||!!song.cues.length;
  for(const m of modes)setPressed($(m),m===mode);
  invalidate();
}
function changeScene(n){
  scene=clamp(n,0,6);
  renderHome();
  root.style.setProperty('--a',scenes[scene][1]);root.style.setProperty('--b',scenes[scene][2]);
  [...$('scenes').children].forEach((button,i)=>setPressed(button,scene===i));
  invalidate();
}
function caption(){
  $('title').textContent=song.title;
  $('artist').textContent=song.file?song.artist||'Local music':phone.matches?'Silent preview':'Silent preview · Open files for audio';
  $('sleeve').style.backgroundImage=artUrl?'url("'+artUrl+'")':'none';
  $('disc').classList.toggle('cover',!!artUrl);
  song.auto=genre(song.genre,song.title);
  document.title=song.file?song.title+' · Reverie':'Reverie · Music in motion';
  $('nowTitle').textContent=song.file?song.title:'Your music';
  $('nowArtist').textContent=song.file?song.artist||'Local music':'Open files or choose from Library';
  $('nowArt').src=artUrl||'../mark.png';
  $('homeTitle').textContent=song.file?song.title:'Music in motion';
  $('mobileStart').textContent=song.file?'Enter player':'Music library';
  $('mobileStart').dataset.do=song.file?'enter':'library';
  setCover();
  if('mediaSession' in navigator&&window.MediaMetadata){
    navigator.mediaSession.metadata=song.file?new MediaMetadata({title:song.title,artist:song.artist,album:song.album||'',artwork:artUrl?[{src:artUrl}]:[]}):null;
  }
}
function markPlay(on){
  playing=on;
  icon($('quickPlay'),on?'pause':'play');
  $('quickPlay').setAttribute('aria-label',on?'Pause':'Play');
  if(!on)checkpoint();
  if('mediaSession' in navigator)navigator.mediaSession.playbackState=song.file?(on?'playing':'paused'):'none';
  const label=on?'Pause':'Play';
  icon($('play'),label.toLowerCase());
  $('play').title=label+' (Space)';
  $('play').setAttribute('aria-label',label);
  $('disc').setAttribute('aria-label','Toggle immersive view');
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
  if(!manual&&song.cues.length)applyView(prefs.mode||'lyrics',false);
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
  song=track;manual=false;listened=0;counted=false;markTime=0;storedAt=0;
  if(song.file){
    sourceUrl=URL.createObjectURL(song.file);audio.src=sourceUrl;
    const id=seq;
    tags(song.file).then(meta=>{
      if(id!==seq)return;
      if(meta.image)artUrl=URL.createObjectURL(meta.image);
      if(meta.title)song.title=meta.title;
      if(meta.artist)song.artist=meta.artist;
      if(meta.genre)song.genre=meta.genre;
      if(meta.album)song.album=meta.album;
      caption();
    }).catch(()=>{});
  }
  changeScene(song.scene??prefs.scene??0);
  caption();markPlay(false);
  applyView(song.cues.length?(prefs.mode||'lyrics'):(prefs.mode==='muse'?'muse':'vinyl'),false);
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
$('play').onclick=toggle;
for(const m of modes)$(m).onclick=()=>applyView(m);
$('shuffle').onclick=()=>{shuffle=!shuffle;setPressed($('shuffle'),shuffle);notify(shuffle?'Shuffle on':'Shuffle off');queueModes()};
$('repeat').onclick=()=>{
  repeat=(repeat+1)%3;
  const label=['Repeat off','Repeat queue','Repeat track'][repeat];
  icon($('repeat'),repeat===2?'one':'repeat');setPressed($('repeat'),!!repeat);
  $('repeat').title=label;$('repeat').setAttribute('aria-label',label);notify(label);queueModes();
};
$('seek').oninput=e=>{seekDrag=true;paintRange(e.target);$('elapsed').textContent=clock(+e.target.value)};
$('seek').onchange=e=>{seekDrag=false;seek(+e.target.value)};
$('seek').onpointercancel=()=>{seekDrag=false};
function setLyrics(track,raw,silent=false){
  const data=parse(raw,track===song?seconds():0);
  Object.assign(track,data,{raw});
  if(saved.has(track.key))saveTracks([track]).catch(()=>notify('Lyrics loaded for this session only.'));
  if(track===song){applyView(prefs.mode||'lyrics',false);if(!silent)notify('Timed lyrics loaded')}
}
async function openFiles(list){
  if(!list.length)return;
  if(panel.open)panel.close();
  const texts=list.filter(f=>/\.(elrc|lrc|txt)$/i.test(f.name));
  const music=list.filter(f=>f.type.startsWith('audio/')||/\.(wav|m4a|aac|opus|flac|webm|ogg|mp3)$/i.test(f.name));
  if(!texts.length&&!music.length)return notify('Choose songs or a timed LRC file.');
  if(music.length){
    const additions=[...new Set(music.map(file=>trackFrom(file)))];
    const replace=!song.file||!$('home').hidden;
    queue=replace?additions:[...new Set(queue.concat(additions))];
    enterPlayer();readCatalog(additions);
    if(replace)load(queue[0],true);
    else notify('Added '+additions.length+' to the queue.');
  }
  for(const file of texts){
    const target=!music.length&&texts.length===1?song:queue.find(s=>s.file&&related(s.file,file))||(texts.length===1&&music.length===1?library.get(identity(music[0])):null);
    if(!target){notify('Match each LRC filename to its song.');continue}
    if(file.size>500000){notify('Choose an LRC smaller than 500 KB.');continue}
    try{setLyrics(target,await file.text(),music.length>0)}catch(error){notify(error.message)}
  }
}
for(const name of ['files','lrc','folder'])$(name).onchange=e=>{openFiles([...e.target.files]);e.target.value=''};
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
panel.onclose=()=>{isEditing=false;document.body.append($('notice'));$('notice').textContent=''};
$('showQueue').onclick=()=>{
  queueModes();$('tracks').replaceChildren();
  for(const track of queue){
    const row=document.createElement('div');row.className='queueRow';
    const b=document.createElement('button');b.textContent=track.title+(track.artist?' · '+track.artist:'');
    if(track===song)b.setAttribute('aria-current','true');
    b.onclick=()=>{panel.close();enterPlayer();load(track,true)};
    row.append(b);
    if(track!==song){
      const remove=document.createElement('button');
      icon(remove,'close');remove.setAttribute('aria-label','Remove '+track.title+' from queue');
      remove.onclick=()=>{queue=queue.filter(item=>item!==track);checkpoint();$('showQueue').click()};
      row.append(remove);
    }
    $('tracks').append(row);
  }
  $('saveList').hidden=!queuedFiles().length;
  $('samples').hidden=!song.file;
  $('samples').textContent=queue.some(track=>!track.file)?'Play silent previews':'Add silent previews';
  show('queuePanel','Queue · '+queue.length);
};
$('samples').onclick=()=>{
  if(!queue.some(s=>!s.file))queue.push(...demos.map(makeDemo));
  panel.close();enterPlayer();load(queue.find(s=>!s.file),true);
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
$('settings').onclick=()=>{refreshOffset();show('optionsPanel','Customize')};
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
$('expand').onclick=()=>{enterPlayer();fullscreen()};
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
  if(!panel.open&&shortcut(e))return;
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
  if(e.key.toLowerCase()==='l')applyView(modes[(modes.indexOf(view)+1)%modes.length]);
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
  if(song.file&&$('player').hidden&&!phone.matches)return;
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
  const words=view==='lyrics'||view==='roam';
  if(n!==last){
    $('underDisc').firstElementChild.textContent=cue?.text||'';
    $('underDisc').lastElementChild.textContent=cue?.text?cue.sub:'';
    if(words){
      fit('prior',cue?.text?cues[n-1]?.text||'':'');
      fit('current',cue?.text||'',$('large').checked?1.25:1);
      const roam=view==='roam'&&!quiet&&!cue?.sub&&!$('contrast').checked&&cue?.text;
      const dx=Math.max(0,Math.min($('visual').clientWidth*.23,($('visual').clientWidth-$('current').offsetWidth)/2-8));
      $('verse').classList.toggle('roaming',!!roam);
      $('verse').style.translate=roam?dx*Math.sin(n*2.31)+'px '+$('visual').clientHeight*.19*Math.cos(n*1.33)+'px':'none';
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
  if($('edges').checked&&!quiet)root.style.setProperty('--glow',.09+.2*energy);
  root.style.setProperty('--orb',quiet?'0deg':(now*14%360)+'deg');
  root.style.setProperty('--power',.78+energy*.4+(quiet?0:.08*Math.cos(now*.96)));
  draw(now,scene,energy,song.effect?song.effect-1:song.auto,rest,center,quiet||$('contrast').checked);
}
// Start once every control is ready.
window.addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)resize()});

const descriptions=[
 'Let the vocals, quiet moments and shifts in energy shape the light and camera.',
 'Crimson light and long shadows for a late-night listen.',
 'Bright coral flares and sweeping movement for the hook.',
 'Soft violet light and drifting echoes.',
 'Silver light, deep shadows and a steady camera.',
 'Electric blues and fast trails for high-energy tracks.',
 'Warm highlights, soft greens and gentle motion.'
];
const phone=matchMedia('(max-width:900px) and (orientation:portrait)');
function setCover(){
  const src=photoUrl||artUrl;
  $('portrait').style.backgroundImage='url("'+(src||'../orbit'+scene+'.png')+'")';
  $('portrait').style.backgroundPosition=src?'center':'70% 50%';
  wash.style.backgroundImage=src?'url("'+src+'")':'none';
}
function element(tag,text,cls){
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(text)el.textContent=text;
  return el;
}
function button(text,click,cls){
  const el=element('button',text,cls);el.onclick=click;return el;
}
function pickScene(i){
  changeScene(i);prefs.scene=i;persist('settings',prefs);keep();
}
function homeLooks(){
  $('looksHome').replaceChildren();
  const picks=phone.matches?[3,2,4]:[0,2,3];
  picks.forEach((i,j)=>{
    const b=button('',()=>pickScene(i));
    const img=element('i');img.style.backgroundImage='url(../orbit'+i+'.png)';
    b.style.setProperty('--tone',scenes[i][1]);
    b.append(img,element('span',phone.matches?['Dream','Ember','Noir'][j]:scenes[i][0]));
    b.dataset.scene=i;$('looksHome').append(b);
  });
  if(phone.matches)$('keysMount').prepend($('caption'));
  else $('stage').append($('caption'));
  renderHome();resize();
}
function renderHome(){
  $('sceneName').textContent=scenes[scene][0];
  $('sceneNo').textContent='0'+(scene+1)+'　 /　 '+(scene?'Scene':'Auto scene');
  $('sceneDesc').textContent=descriptions[scene];
  $('planet').style.backgroundImage='url(../orbit'+scene+'.png)';
  for(const b of $('looksHome').children)setPressed(b,+b.dataset.scene===scene);
  setCover();
}
document.querySelector('.controls').id='keysMount';
phone.addEventListener('change',homeLooks);
function enterPlayer(){
  if(panel.open)panel.close();
  $('home').hidden=true;$('player').hidden=false;
  document.body.classList.remove('mini');resize();
}
function home(){
  if(panel.open)panel.close();
  document.body.classList.remove('focus','mini');
  $('home').hidden=false;$('player').hidden=true;
}
function preview(){
  enterPlayer();
  if(!queue.some(t=>!t.file))queue.push(...demos.map(makeDemo));
  load(queue.find(t=>!t.file),true);
}
function clockFace(){
  const date=new Date();
  for(const el of document.querySelectorAll('.date'))el.textContent=date.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}).replace(',','');
  for(const el of document.querySelectorAll('.clock'))el.textContent=date.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
}
clockFace();setInterval(clockFace,10000);
$('visual').onclick=e=>{
  if(e.target.closest('#empty'))return;
  if(document.body.classList.contains('mini'))return enterPlayer();
  document.body.classList.toggle('focus');resize();
};
$('quickPlay').onclick=()=>song.file||playing?toggle():$('files').click();
$('mode').onchange=()=>{applyView($('mode').value);if(!$('player').hidden)panel.close()};
$('photo').onclick=()=>$('portraitFile').click();
function portrait(url){
  if(photoUrl)URL.revokeObjectURL(photoUrl);
  photoUrl=url;applyView('muse');setCover();panel.close();
}
$('portraitFile').onchange=e=>{
  const f=e.target.files[0];e.target.value='';
  if(f&&['image/png','image/jpeg','image/webp'].includes(f.type))portrait(URL.createObjectURL(f));
};
$('resetPhoto').onclick=()=>portrait(null);
function displayPrefs(){
  document.body.dataset.type=$('type').value;
  document.body.classList.toggle('lit',$('edges').checked&&!quiet&&!$('contrast').checked);
  $('watch').hidden=!$('clockOn').checked;resize();
}
for(const k of ['type','edges','clockOn','remember']){
  const el=$(k);
  if(k==='type')el.value=prefs.type||'Bold';else el.checked=prefs[k]??(k!=='remember');
  el.onchange=()=>{prefs[k]=k==='type'?el.value:el.checked;persist('settings',prefs);displayPrefs()};
}
for(const k of ['contrast','quiet'])$(k).addEventListener('change',displayPrefs);
$('slot').onchange=()=>{
  const preset=prefs.looks?.[$('slot').value];
  $('savedLook').textContent=preset?scenes[preset.scene][0]:'Empty';
  $('loadLook').disabled=!preset;
};
$('saveLook').onclick=()=>{
  prefs.looks??={};
  prefs.looks[$('slot').value]={scene,view,effect:song.effect,type:$('type').value,edges:$('edges').checked};
  persist('settings',prefs);$('slot').onchange();notify('Look saved');
};
$('loadLook').onclick=()=>{
  const look=prefs.looks?.[$('slot').value];if(!look)return;
  song.effect=look.effect;pickScene(look.scene);applyView(look.view);
  $('type').value=look.type;$('edges').checked=look.edges;
  $('type').onchange();$('edges').onchange();panel.close();
};
function shortcut(e){
  const key=e.key.toLowerCase();
  let action;
  if(e.metaKey||e.ctrlKey){
    action={k:()=>openLibrary(true),o:()=>$('files').click(),j:()=>{
      for(let i=0;i<3;i++){
        $('slot').selectedIndex=($('slot').selectedIndex+1)%3;
        $('slot').onchange();
        if(!$('loadLook').disabled)return $('loadLook').click();
      }
      notify('Save a look under Scenes first.');
    }}[key];
  }else if(!e.altKey){
    if(/^[1-7]$/.test(key))action=()=>pickScene(+key-1);
    else if(key==='enter'&&e.target===document.body)action=enterPlayer;
    else if(key===' '&&e.target===document.body&&!$('home').hidden)action=()=>$('quickPlay').click();
    else action={h:home,s:()=>$('settings').click(),m:()=>$('quiet').click(),'?':()=>show('keyPanel','Shortcuts'),p:()=>{
      if(document.body.classList.contains('mini'))enterPlayer();
      else{enterPlayer();document.body.classList.remove('focus');document.body.classList.add('mini');resize()}
    },escape:()=>{document.body.classList.remove('mini','focus');resize()}}[key];
  }
  if(action){e.preventDefault();if(!e.repeat)action();return true}
}
document.addEventListener('click',e=>{
  const action=e.target.closest('[data-do]')?.dataset.do;
  if(!action)return;
  const actions={files:()=>$('files').click(),home,enter:enterPlayer,demo:preview,
    library:()=>openLibrary(),search:()=>openLibrary(true),keys:()=>show('keyPanel','Shortcuts'),memories:memories};
  if(actions[action])actions[action]();else $(action).click();
});
$('slot').onchange();
function queueModes(){
  $('queueShuffle').textContent=shuffle?'Shuffle on':'Shuffle off';
  $('queueRepeat').textContent=$('repeat').getAttribute('aria-label');
}
const queueBar=element('div','','buttons');
for(const id of ['shuffle','repeat']){
  const b=button('',()=>$(id).click(),'pill');
  b.id=id==='shuffle'?'queueShuffle':'queueRepeat';queueBar.append(b);
}
$('tracks').before(queueBar);

let filter='Songs',catalogRun=0;
const queuedFiles=()=>queue.filter(t=>t.file);
function checkpoint(){
  if(!loadedSession||!song?.file||!saved.has(song.key)||!audio.readyState)return;
  persist('session',{key:song.key,at:time(),order:queuedFiles().filter(t=>saved.has(t.key)).map(t=>t.key)});
}
window.addEventListener('pagehide',checkpoint);
document.addEventListener('visibilitychange',()=>{if(document.hidden)checkpoint()});
async function readCatalog(tracks){
  for(const t of tracks){
    if(t.read)continue;
    t.read=true;
    try{
      const {title,artist,album,genre}=await tags(t.file);
      Object.assign(t,{title:title||t.title,artist:artist||t.artist,album,genre});
    }catch{}
  }
  if(panel.open&&!$('libraryPanel').hidden)renderLibrary();
}
function openLibrary(focus=false){
  filter='Songs';$('search').value='';
  show('libraryPanel','Music library');
  renderLibrary();
  if(focus)$('search').focus();
}
function startList(list,t=list[0]){
  if(!list.length)return;
  checkpoint();queue=[...list];enterPlayer();load(t,true);
}
function row(title,sub,play,actions){
  const el=element('div','','songRow');
  const b=button(title,play);b.append(element('small',sub));el.append(b);
  for(const [name,fn,help] of actions){
    const action=button(name,fn);
    action.title=help||name;action.setAttribute('aria-label',(help||name)+' · '+title);el.append(action);
  }
  $('catalog').append(el);
}
function renderLibrary(){
  const token=++catalogRun;
  const list=filtered([...library.values()],$('search').value);
  const host=$('catalog');host.replaceChildren();
  $('saveTools').hidden=!queuedFiles().length;
  $('store').hidden=!queuedFiles().some(t=>!saved.has(t.key));
  $('libraryStatus').textContent=library.size?library.size+' songs · '+saved.size+' saved on this device':'Open files or a music folder to start your library.';
  for(const b of $('filters').children)setPressed(b,b.dataset.filter===filter);
  if(filter==='Playlists'){
    const entries=Object.entries(playlistData).filter(([,v])=>v.name.toLowerCase().includes($('search').value.toLowerCase()));
    for(const [id,v] of entries){
      const tracks=v.keys.map(k=>library.get(k)).filter(Boolean);
      row(v.name,tracks.length+' songs',()=>startList(tracks),[['Delete',()=>{
        if(confirm('Delete this playlist? Songs stay in your library.')){delete playlistData[id];persist('playlists',playlistData);renderLibrary()}
      }]]);
    }
    if(!entries.length)host.append(element('p','No matching playlists. Save your current queue to make one.'));
    return;
  }
  if(filter==='Albums'){
    for(const [name,tracks] of albumGroups(list)){
      row(name,tracks.length+' songs',()=>startList(tracks),[['+ Queue',()=>enqueue(tracks)]]);
    }
    return;
  }
  if(list.length)host.append(button('Play all',()=>startList(list),'pill'));
  function chunk(start){
    if(token!==catalogRun)return;
    for(const t of list.slice(start,start+60)){
      const detail=[t.artist,t.album,saved.has(t.key)?'Saved':'Session'].filter(Boolean).join(' · ');
      row(t.title,detail,()=>startList(list,t),[
        ['Next',()=>enqueue([t],true),'Play next'],
        ['+',()=>enqueue([t]),'Add to queue'],
        ['×',()=>removeSong(t),'Remove from library']
      ]);
    }
    if(start+60<list.length){
      const more=button('Show more',()=>{more.remove();chunk(start+60)},'pill');
      host.append(more);
    }
  }
  chunk(0);
}
function enqueue(tracks,next=false){
  if(!song.file){queue=tracks.slice();load(queue[0]);}
  else if(next)queue=moveNext(queue,song,tracks[0]);
  else queue=[...new Set([...queue,...tracks])];
  checkpoint();renderLibrary();notify(next?'Up next':'Queue · '+queue.length);
}
async function removeSong(track){
  if(!confirm('Remove '+track.title+' from this browser and any playlists? The original file stays on your device.'))return;
  const key=track.key;
  if(saved.has(key)){
    try{await forget(key)}catch{return notify('Could not remove the stored copy.')}
  }
  saved.delete(key);library.delete(key);
  for(const [id,list] of Object.entries(playlistData)){
    list.keys=list.keys.filter(k=>k!==key);
    if(!list.keys.length)delete playlistData[id];
  }
  persist('playlists',playlistData);
  try{localStorage.removeItem('reverie.web.track.'+key)}catch{}
  queue=queue.filter(t=>t!==track);
  if(!queue.length)queue=demos.map(makeDemo);
  if(song===track)load(queue[0]);
  checkpoint();renderLibrary();
}
async function storeQueue(asList){
  const tracks=queuedFiles();
  if(!tracks.length)return notify('Open music first.');
  const name=asList?prompt('Save a playlist and store copies of the queued songs and lyrics in this browser. Playlist name')?.trim():null;
  if(asList&&!name)return;
  $('store').disabled=$('saveList').disabled=true;
  try{
    await saveTracks(tracks);
    tracks.forEach(t=>saved.add(t.key));
    if(asList){
      playlistData[Date.now()]={name:name.slice(0,120),keys:tracks.map(t=>t.key)};
      persist('playlists',playlistData);filter='Playlists';$('search').value='';
    }
    checkpoint();show('libraryPanel','Music library');renderLibrary();
    notify(asList?'Playlist saved':'Saved on this device');
  }catch{notify('Storage unavailable or full. Your session still works.')}
  finally{$('store').disabled=$('saveList').disabled=false}
}
$('saveList').onclick=()=>storeQueue(true);
$('store').onclick=()=>storeQueue(false);
$('search').oninput=renderLibrary;
for(const b of $('filters').children)b.onclick=()=>{filter=b.dataset.filter;renderLibrary()};
$('openFolder').hidden=!('webkitdirectory' in $('folder'));
$('openFolder').onclick=()=>$('folder').click();
async function restoreMusic(){
  const session=restore('session');
  try{
    const records=await allSaved();
    for(const {key,file,raw} of records){
      saved.add(key);trackFrom(file,key,raw);
    }
    if(records.length&&!song.file&&!playing&&!$('home').hidden){
      const {current,list,at}=resumeList(library,session);
      queue=list;load(current);
      const id=seq;
      audio.addEventListener('loadedmetadata',()=>{
        if(id===seq&&!playing&&at>0&&at<seconds()-.3)seek(at);
      },{once:true});
    }
    readCatalog([...library.values()]);
  }catch{$('offline').textContent='Storage unavailable. Playback works for this session.'}
  finally{loadedSession=true}
}
if('mediaSession' in navigator){
  const handlers={play:()=>play(),pause,previoustrack:()=>step(-1),nexttrack:()=>step(1),
    seekto:d=>seek(d.seekTime),seekbackward:d=>seek(time()-(d.seekOffset||10)),seekforward:d=>seek(time()+(d.seekOffset||10))};
  for(const [key,fn] of Object.entries(handlers))try{navigator.mediaSession.setActionHandler(key,fn)}catch{}
}
function topPlays(){
  const plays=Object.values(restore('history'));
  return plays.sort((a,b)=>b.count-a.count);
}
function memories(){
  show('memPanel','Memories');
  const plays=topPlays(),total=plays.reduce((sum,p)=>sum+p.count,0);
  const list=element('ol');
  for(const p of plays.slice(0,12))list.append(element('li',[p.title,p.artist,p.scene,p.count+' plays'].filter(Boolean).join(' · ')));
  $('stats').replaceChildren(element('h2',total+' listens'),list);
  $('card').disabled=$('clearStats').disabled=!total;
}
$('card').onclick=()=>saveCard(topPlays(),scenes[scene]);
$('clearStats').onclick=()=>{
  if(confirm('Clear your listening history from this browser?')){persist('history',{});memories()}
};
audio.addEventListener('timeupdate',()=>{
  if(!song?.file)return;
  const now=time();
  if(Math.abs(now-storedAt)>=4){checkpoint();storedAt=now}
  if(!counted&&playing&&prefs.remember&&now>markTime&&now-markTime<1.5){
    listened+=now-markTime;
    if(listened>=30){
      const history=restore('history');counted=true;
      history[song.key]={title:song.title,artist:song.artist,scene:scenes[scene][0],count:(history[song.key]?.count||0)+1};
      persist('history',history);
    }
  }
  markTime=now;
});
$('clip').onclick=()=>{
  if(!song.file)return notify('Open a local track first.');
  pause();show('clipPanel','Vertical clip');
  studioClip($,song,time(),scenes[scene],panel);
};
if('serviceWorker' in navigator){
  navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{
    $('offline').textContent='Player available offline in this browser. Save songs from Library for offline playback.';
  }).catch(()=>{$('offline').textContent='Offline mode unavailable here.'});
}
queue=demos.map(makeDemo);
homeLooks();displayPrefs();load(queue[0]);resize();restoreMusic();
