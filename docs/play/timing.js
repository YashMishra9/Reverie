const lineTag=/\[(\d{1,5}):([0-5]\d)(?:[.:](\d{1,3}))?\]/g;
const wordTag=/<(\d{1,5}):([0-5]\d)(?:[.:](\d{1,3}))?>([^<]*)/g;
const seconds=m=>Number(m[1])*60+Number(m[2])+Number('0.'+(m[3]||'0'));
export const verses=text=>text.split(/\r?\n/).map(row=>{
  const [main,...sub]=row.split('|');
  return {text:main.trim(),sub:sub.join('|').trim()};
}).filter(r=>r.text);
export function parse(raw,end){
  if(raw.length>500000)throw Error('Please choose a smaller LRC.');
  const rows=[],output=[],source=[];
  const delay=Number(raw.match(/\[offset:([+-]?\d{1,6})\]/i)?.[1]||0)/1000;
  for(const line of raw.split(/\r?\n/)){
    if(line.length>4096)continue;
    const [left,...other]=line.split('|');
    const tags=[...left.matchAll(lineTag)].slice(0,16);
    const body=left.replace(lineTag,'').trim();
    const exact=[...body.matchAll(wordTag)].slice(0,300);
    if(!tags.length&&!exact.length)continue;
    const sub=other.join('|').trim();
    const text=body.replace(/<\d+:[^>]*>/g,' ').trim().replace(/\s+/g,' ');
    if(text)source.push(text+(sub?' | '+sub:''));
    if(exact.length){
      const prefix=body.slice(0,exact[0].index).trim();
      if(prefix&&tags.length)rows.push({at:seconds(tags[0])-delay,text:prefix,sub,exact:true});
      for(const m of exact)rows.push({at:seconds(m)-delay,text:m[4].trim(),sub,exact:true});
    }else for(const tag of tags)rows.push({at:seconds(tag)-delay,text,sub});
    if(rows.length>30000)throw Error('Too many lyric cues.');
  }
  rows.sort((a,b)=>a.at-b.at);
  const add=(at,text,sub='')=>{
    if(output.length>30000)throw Error('Too many words.');
    const prior=output.at(-1);
    if(prior&&prior.at===at&&prior.text&&text)prior.text+=' '+text;
    else output.push({at,text,sub});
  };
  for(let i=0;i<rows.length;i++){
    const {at,text,sub,exact}=rows[i];
    if(!text||exact){add(at,text,sub);continue}
    const parts=text.split(/\s+/);
    const next=rows[i+1]?.at??(end>at?end:at+4);
    const span=next-at;
    const estimate=Math.max(1.6,parts.length*.64);
    const duration=span>estimate+2.3?estimate:span;
    const weights=parts.map(w=>Math.sqrt(Array.from(w).length));
    const total=weights.reduce((a,b)=>a+b,0);
    let u=0;
    parts.forEach((word,j)=>{add(at+duration*u/total,word,sub);u+=weights[j]});
    if(duration<span)add(at+duration,'');
  }
  if(!output.some(c=>c.text))throw Error('Choose a timed LRC, or paste untimed words in Tap to sync.');
  return {cues:output,source:source.join('\n')};
}
export function indexAt(cues,t){
  let lo=0,hi=cues.length;
  while(lo<hi){const i=(lo+hi)>>1;if(cues[i].at<=t)lo=i+1;else hi=i}
  return lo-1;
}
function time(t){
  const n=Math.round(t*1000);
  return [Math.floor(n/60000),Math.floor(n/1000)%60].map(k=>String(k).padStart(2,'0')).join(':')+'.'+String(n%1000).padStart(3,'0');
}
export function serialize(lines,byWord,times){
  let i=0;
  return lines.map(({text,sub})=>{
    const start=time(times[i]);
    const words=byWord?text.split(/\s+/).map(w=>'<'+time(times[i++])+'>'+w).join(' '):text;
    if(!byWord)i++;
    return '['+start+']'+words+(sub?' | '+sub:'');
  }).join('\n');
}
export function envelope(age,left){
  if(age+left<3.3||age<=1.45||left<=.32)return 0;
  const v=Math.min(1,(age-1.45)/.68,(left-.32)/.7);
  return v*v*(3-2*v);
}
export function genre(tag,title){
  const types=[/rock|metal|punk|grunge|thunder/i,/edm|electronic|techno|house|synthwave|remix|club/i,/hip[ -]?hop|rap\b|trap|phonk/i,/romance|soul|love|ishq|दिल|प्यार/i,/blues|rain|tears|lonely/i,/pop|summer|golden|sunrise/i,/ambient|chill|piano|folk|jazz|lo[ -]?fi/i];
  for(const value of [tag,title]){
    const i=types.findIndex(pattern=>pattern.test(value||''));
    if(i!==-1)return i+1;
  }
  return 0;
}
