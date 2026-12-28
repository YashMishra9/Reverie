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

const notesForm = $('#notesForm');
if (new URLSearchParams(location.search).get('from') === 'player') notesForm.elements.platform.value = 'Web player';
const send = $('#sendNotes');
const noteStatus = $('#noteStatus');
const message = (text, error = false) => {
  noteStatus.toggleAttribute('data-error',error);
  noteStatus.textContent = text;
};
function feedbackText() {
  const data = new FormData(notesForm);
  return ['Reverie 1.1.0','Platform — '+(data.get('platform') || 'Unspecified'),
    'Motion — '+data.get('motion'),'Lyrics — '+data.get('lyrics').trim(),
    'Next change — '+data.get('suggestion').trim()].join('\n\n');
}
$('#saveNotes').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([feedbackText()],{type:'text/plain;charset=utf-8'}));
  a.download = 'Reverie-notes.txt';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  message(submitted ? 'Text file prepared. Your feedback was already sent.' : 'Text file prepared. Your feedback has not been submitted.');
};
$('#copyNotes').onclick = async () => {
  try {
    await navigator.clipboard.writeText(feedbackText());
    message(submitted ? 'Copied. Your feedback was already sent.' : 'Copied to your clipboard. Use Send feedback to submit.');
  } catch { message('Copy unavailable. Try Save text instead.',true); }
};
if (navigator.share) {
  $('#shareNotes').hidden = false;
  $('#shareNotes').onclick = async () => {
    try { await navigator.share({title:'Reverie feedback',text:feedbackText()}); }
    catch (error) { if(error.name!=='AbortError') message('Try Copy or Save text instead.',true); }
  };
}
let submitted = false;
notesForm.addEventListener('input', () => {
  if (submitted) {
    submitted = false;
    send.disabled = false;
    send.textContent = 'Send feedback';
  }
  message('');
});
notesForm.addEventListener('submit', async event => {
  event.preventDefault();
  if(send.disabled) return;
  const data = Object.fromEntries(new FormData(notesForm));
  if(!data.lyrics.trim() && !data.suggestion.trim() && data.motion==='Unsure') {
    message('Choose a motion preference or write a short note before sending.',true);
    notesForm.elements.motion.focus();
    return;
  }
  const controls = notesForm.querySelectorAll('select, textarea, button[type="button"]');
  controls.forEach(field => field.disabled = true);
  send.disabled = true;
  send.textContent = 'Sending…';
  message('');
  const controller = new AbortController();
  const timeout = setTimeout(()=>controller.abort(),15000);
  try {
    const result = await fetch('https://reverieplayer.vercel.app/api/feedback',{
      method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},
      body: JSON.stringify(data),signal:controller.signal
    });
    if(result.status===429) return message('Please wait a minute before sending another note.',true);
    if(result.status!==201 || (await result.json()).ok!==true) throw new Error('Not confirmed');
    submitted = true;
    message('Thank you. Your feedback reached the Reverie team.');
  } catch {
    message('We couldn’t confirm delivery. Your notes are still here. Retry or save a copy.',true);
  } finally {
    clearTimeout(timeout);
    controls.forEach(field => field.disabled = false);
    send.disabled = submitted;
    send.textContent = submitted ? 'Feedback sent' : 'Send feedback';
  }
});
