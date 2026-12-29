import {indexAt} from './timing.js';

function paint(g,scene,t){
  const [,a,b]=scene;
  g.fillStyle='#090713';g.fillRect(0,0,720,1280);
  for(let i=0;i<2;i++){
    const x=360+Math.cos(i*3+t*.26)*325,y=620+Math.sin(i*3+t*.31)*415;
    const glow=g.createRadialGradient(x,y,0,x,y,670);
    glow.addColorStop(0,'rgb('+(i?a:b)+' / .55)');glow.addColorStop(1,'transparent');
    g.fillStyle=glow;g.fillRect(0,0,720,1280);
  }
  g.fillStyle='#ffffff80';
  for(let i=0;i<175;i++){
    g.beginPath();g.arc((i*47.8+t*3)%720,(i*93.3+t*5)%1280,i%3*.6+.55,0,Math.PI*2);g.fill();
  }
  g.textAlign='center';g.fillStyle='#fff';g.font='italic 48px Georgia';g.fillText('Reverie',360,126);
}
export function saveCard(plays,scene){
  const canvas=document.createElement('canvas');canvas.width=720;canvas.height=1280;
  const g=canvas.getContext('2d');paint(g,scene,1);
  g.font='60px Georgia';g.fillText('Memories',360,320);
  g.font='28px system-ui';g.fillText(plays.reduce((n,p)=>n+p.count,0)+' listens',360,383);
  plays.slice(0,5).forEach((p,i)=>{
    g.font='bold 38px system-ui';g.fillText(p.title,360,540+i*126,618);
    g.font='25px system-ui';g.fillText([p.artist,p.count+' plays'].filter(Boolean).join(' · '),360,585+i*126,618);
  });
  const link=document.createElement('a');link.download='Reverie Memories.png';link.href=canvas.toDataURL();link.click();
}
export function studioClip($,song,start,scene,panel){
  const canvas=$('poster'),g=canvas.getContext('2d'),save=$('saveClip'),info=$('clipStatus'),record=$('recordClip');
  let recorder,frame,url,stream,closed=false;
  function draw(t){
    const cue=song.cues[indexAt(song.cues,start+t+song.offset/1000)];
    paint(g,scene,t);
    g.strokeStyle='#ffffff77';g.lineWidth=1.5;
    for(let i=0;i<4;i++){
      g.beginPath();g.ellipse(360,630,405+i*20,196,Math.sin(t*.27+i*.2)*.55,0,Math.PI*2);g.stroke();
    }
    g.font='bold 96px system-ui';g.fillText(cue?.text||(!song.cues.length?song.title:''),360,650,632);
    g.font='28px system-ui';g.fillText(cue?.sub||'',360,725,615);
    g.font='42px Georgia';g.fillText(song.title,360,1100,636);
    g.font='26px system-ui';g.fillText(song.artist||scene[0],360,1155,600);
  }
  save.hidden=true;draw(0);
  const type=window.MediaRecorder&&canvas.captureStream&&['video/mp4','video/webm;codecs=vp8','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));
  info.textContent=type?'15 seconds from the current position, without audio. Keep this tab visible. Only share material you have permission to use.':'Recording is unavailable in this browser.';
  record.disabled=!type;
  function release(){stream?.getTracks().forEach(t=>t.stop());cancelAnimationFrame(frame)}
  function failed(){release();record.disabled=false;info.textContent='Recording failed. Try a different browser.'}
  record.onclick=()=>{
    save.hidden=true;record.disabled=true;
    try{
      stream=canvas.captureStream(30);recorder=new MediaRecorder(stream,{mimeType:type});
      const chunks=[];
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
      recorder.onerror=failed;
      recorder.onstop=()=>{
        release();if(closed)return;
        if(!chunks.length)return failed();
        if(url)URL.revokeObjectURL(url);
        url=URL.createObjectURL(new Blob(chunks,{type}));
        save.href=url;save.download='Reverie.'+(type.includes('mp4')?'mp4':'webm');
        save.hidden=false;record.disabled=false;info.textContent='Your silent video is ready.';
      };
      recorder.start();
      const began=performance.now();
      function update(){
        if(closed||recorder.state!=='recording')return;
        const t=(performance.now()-began)/1000;
        draw(t);info.textContent='Recording · '+Math.min(15,Math.floor(t))+' of 15 s';
        if(t>=15)recorder.stop();else frame=requestAnimationFrame(update);
      }
      update();
    }catch{failed()}
  };
  panel.addEventListener('close',()=>{
    closed=true;if(recorder?.state==='recording')recorder.stop();release();
    if(url)URL.revokeObjectURL(url);
  },{once:true});
}
