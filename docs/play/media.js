// Read only bounded ID3v2.3/2.4 metadata. Playback always uses the original File.
export async function tags(file) {
  const head=new Uint8Array(await file.slice(0,10).arrayBuffer());
  const bytes=(data,start,count,sync=false)=>data.slice(start,start+count).reduce((n,v)=>n*(sync?128:256)+v,0);
  if(head[0]!==73||head[1]!==68||head[2]!==51||![3,4].includes(head[3])||head[5]&192)return {};
  const size=bytes(head,6,4,true);
  if(size>6*1024*1024)return {};
  const block=new Uint8Array(await file.slice(10,10+size).arrayBuffer());
  const names={TIT2:'title',TPE1:'artist',TALB:'album',TCON:'genre'};
  const result={};
  for(let i=0;i+10<block.length;){
    const id=String.fromCharCode(...block.slice(i,i+4));
    const n=bytes(block,i+4,4,head[3]===4);
    i+=10;
    if(!n||i+n>block.length)break;
    const frame=block.subarray(i,i+n);i+=n;
    const enc=frame[0];
    if(names[id]&&enc<=3){
      const charset=['windows-1252',frame[1]===254?'utf-16be':'utf-16le','utf-16be','utf-8'][enc];
      const value=new TextDecoder(charset).decode(frame.subarray(1,1024)).replace(/\0/g,'').trim();
      if(value)result[names[id]]=value.slice(0,200);
    }
    if(id==='APIC'&&n<4000000&&!result.image){
      const start=frame.indexOf(0,1)+2;
      if(start<=1)continue;
      const step=enc===1||enc===2?2:1;
      for(let k=start;k<Math.min(2048,n-4);k+=step){
        if(frame[k]||step===2&&frame[k+1])continue;
        const pic=frame.slice(k+step);
        const type=pic[0]===255&&pic[1]===216?'image/jpeg':pic[0]===137&&pic[1]===80?'image/png':'';
        if(type)result.image=new Blob([pic],{type});
        break;
      }
    }
  }
  return result;
}
export const demos=[
 {title:'Starlight',genre:'',duration:30,raw:
`[00:00.00]City lights drift slowly past the glass
[00:04.45]Every window holds a little sky
[00:08.85]
[00:15.00]Somewhere between the stars
[00:18.10]we find a little quiet
[00:21.40]
[00:26.20]Let the night unfold
[00:29.75]`},
 {title:'After Rain',genre:'blues',duration:29,raw:
`[00:00.00]बूँदें गिनती है ये रात | This night counts the raindrops
[00:04.00]धीरे धीरे थमता है शहर | Slowly, the city settles
[00:08.00]
[00:14.50]घर की राह पे चाँद मिला | I met the moon on my way home
[00:19.00]काँच पे लिखा एक नाम | A name written on glass
[00:23.25]`},
 {title:'Polar Light',genre:'ambient',duration:28,raw:
`[00:00.00]Under the pale green sky
[00:03.75]the whole lake learns to glow
[00:07.90]
[00:14.60]Above the sleeping pines
[00:18.15]our breath turns into clouds
[00:22.00]`}
];
