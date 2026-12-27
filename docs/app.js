const $=s=>document.querySelector(s);
const scenes=[["Director’s Cut","Light and camera movement follow changes in vocal pace and energy."],["After Hours","Crimson light and long shadows for a late-night listen."],["Euphoria","Bright coral flares and sweeping movement for the hook."],["Dreamstate","Soft violet light and drifting echoes."],["Noir","Silver light, deep shadows and a steady camera."],["Hyperdrive","Electric blues and fast trails for high-energy tracks."],["Sanctuary","Warm highlights, soft greens and gentle motion."]];
scenes.forEach(([title,info],index)=>{
 const b=document.createElement('button');b.textContent=title;
 b.setAttribute('aria-pressed',index===0);
 b.onclick=()=>{document.querySelectorAll('#chooser button').forEach(btn=>btn.setAttribute('aria-pressed',btn===b));$('#name').textContent=title;$('#detail').textContent=info;$('#sky').src='orbit'+index+'.png'};
 $('#chooser').append(b);
});
for(let h of [9,16,27,12,22,14,7]){let i=document.createElement('i');i.style.height=h+'px';$('.wave').append(i)}
function spin(paused){$('#art').classList.toggle('paused',paused);$('#spin').textContent=paused?'Spin record':'Pause record';$('#spin').setAttribute('aria-pressed',paused)}
spin(matchMedia('(prefers-reduced-motion: reduce)').matches);
$('#spin').onclick=()=>spin(!$('#art').classList.contains('paused'));

const preview=$('#tryLyrics'), stage=$('.scene'), words=$('#words');
const sample=[['City',580],['lights',790],['drift',640],['slowly',900],['past',480],['the',320],['glass',1250]];
let timer;
function stopPreview(){
 clearTimeout(timer);
 stage.classList.remove('showing');
 preview.setAttribute('aria-pressed','false');
 preview.textContent='Preview lyrics';
 words.replaceChildren();
}
function showWord(i){
 if(i===sample.length){stopPreview();return}
 const [word,ms]=sample[i], b=document.createElement('b');
 b.textContent=word;
 if(i===sample.length-1)b.className='finish';
 words.replaceChildren(b);
 timer=setTimeout(()=>showWord(i+1),ms);
}
preview.onclick=()=>{
 if(stage.classList.contains('showing'))return stopPreview();
 stage.classList.add('showing');
 preview.setAttribute('aria-pressed','true');
 preview.textContent='Stop preview';
 showWord(0);
};

const effects = $('#effects');
const clip = effects.querySelector('video');
$('#watch').addEventListener('click', event => {
  if (!effects.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  effects.showModal();
  clip.play().catch(() => { /* Native controls remain available. */ });
});
effects.querySelector('button').onclick = () => effects.close();
effects.addEventListener('close', () => {
  clip.pause();
  clip.currentTime = 0;
});
