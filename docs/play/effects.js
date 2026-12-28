export const scenes=[
 ['Director’s Cut','167 126 255','255 149 120'],['After Hours','224 47 103','255 121 85'],
 ['Euphoria','244 99 58','255 77 174'],['Dreamstate','140 102 255','245 136 225'],
 ['Noir','153 165 198','226 229 246'],['Hyperdrive','47 139 255','57 236 255'],['Sanctuary','74 193 153','241 189 114']
];
export const styles=['Auto','Meteor shower','Rising sparks','Light beams','Pulse waves','Rose glow','Silver rain','Golden ripples','Aurora'];
const TAU=2*Math.PI;
const particles=Array.from({length:480},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
export function atmosphere(canvas) {
  const c=canvas.getContext('2d');
  let w,h,unit,a,b,tint,base,baseKey;
  function resize(){
    w=innerWidth;h=innerHeight;unit=Math.min(w,h);
    const ratio=Math.min(1.7,devicePixelRatio||1);
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    c.setTransform(ratio,0,0,ratio,0,0);
    base=null;
  }
  resize();
  addEventListener('resize',resize);
  const dot=(x,y,r)=>{
    c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
  };
  function backdrop(){
    base=document.createElement('canvas');base.width=w;base.height=h;
    const g=base.getContext('2d');
    g.translate(w*.5,h*.42);
    g.rotate(-.35);
    const span=Math.hypot(w,h)*.65;
    for(let j=0;j<2;j++){
      const sign=j?1:-1;
      const glow=g.createLinearGradient(-span,0,span,0);
      [0,.3,.5,.7,1].forEach((stop,i)=>glow.addColorStop(stop,'rgb('+(i<2?a:b)+' / '+[0,.085,0,.08,0][i]+')'));
      g.strokeStyle=glow;g.lineWidth=.65;
      for(let i=0;i<38;i++){
        let d=sign*(.06+i*.006)*unit;
        g.beginPath();g.moveTo(-span,d*1.5);
        g.bezierCurveTo(-span*.55,-d*(1.8+i*.02),span*.52,d*(1.4+i*.02),span,-d*.4);
        g.stroke();
      }
    }
  }
  function draw(t,scene,energy,fx,strength,center,quiet) {
    const key=scene;
    if(!base||baseKey!==key){
      baseKey=key;[,a,b]=scenes[scene];tint='rgb('+a+')';backdrop();
    }
    c.clearRect(0,0,w,h);
    c.globalAlpha=.7+energy*.26;c.drawImage(base,0,0);
    const clock=quiet?0:t;
    for(let j=0;j<Math.min(480,Math.max(76,w*h/4150));j++){
      const [x,y,z,q]=particles[j];
      const X=(x*w+clock*(.6+z)*1.9)%w,Y=y*h+Math.sin(clock*.21+j)*z*9;
      c.fillStyle=j%6===0?tint:'#fff8fc';
      c.globalAlpha=(.18+q*.55)*(.76+.22*Math.cos(clock*(.45+z)+j));
      if(Math.abs(X-w*.5)<unit*.3&&Math.abs(Y-center)<unit*.19)c.globalAlpha*=.25;
      const size=.36+z*z*1.18;
      dot(X,Y,size);
      if(j%25===0){
        c.globalAlpha*=.7;c.fillRect(X-.5,Y-4*size,1,size*8);c.fillRect(X-3*size,Y-.5,size*6,1);
      }
    }
    c.globalAlpha=1;
    if(quiet||strength<=0)return;
    c.save();c.translate(w*.5,center);
    c.globalCompositeOperation='lighter';
    const radius=Math.min(w*.45,h*.27);
    c.scale(radius,radius);
    c.lineCap='round';
    const alpha=strength*(.78+.2*energy);
    if([0,1,5].includes(fx)){
      for(let i=0;i<(fx===0?16:94);i++){
        const [x,y,z,q]=particles[i],spark=fx===1,rain=fx===5;
        const progress=(t*(spark?.24:rain?.77:.34)*(1+z)+y)%1;
        const dx=spark?.15*Math.sin(i+progress*6):rain?-.31:-1.45;
        const dy=spark?-1.85:1.85;
        const px=(x-.5)*2.5+dx*(progress-.5),py=dy*(progress-.5);
        const length=spark?.027:rain?.073:.24;
        const trail=c.createLinearGradient(px,py,px-dx*length,py-dy*length);
        const color=spark?'255 132 42':rain?'155 195 232':i%2?a:b;
        trail.addColorStop(0,'rgb('+color+')');trail.addColorStop(1,'rgb('+color+' / 0)');
        c.globalAlpha=Math.sin(Math.PI*progress)*alpha*(.32+.53*q);
        c.lineWidth=.004+z*.009;c.strokeStyle=trail;
        c.beginPath();c.moveTo(px,py);c.lineTo(px-dx*length,py-dy*length);c.stroke();
        c.fillStyle='#ffeddc';const head=spark?.008:.005+z*.005;
        dot(px,py,head);
        if(!spark&&!rain){
          const glow=c.createRadialGradient(px,py,0,px,py,.07);
          glow.addColorStop(0,'rgb('+color+' / .6)');glow.addColorStop(1,'rgb('+color+' / 0)');
          c.fillStyle=glow;dot(px,py,.07);
        }
      }
    }else if(fx===2){
      for(let i=0;i<11;i++){
        c.save();c.translate((i-5)*.24,-.8);c.rotate(Math.sin(i+t*.79)*.57);
        const beam=c.createLinearGradient(0,0,0,1.5);
        beam.addColorStop(0,'transparent');beam.addColorStop(.42,'rgb('+(i%2?a:b)+')');beam.addColorStop(1,'transparent');
        c.fillStyle=beam;c.globalAlpha=alpha*.21;c.fillRect(-.036,0,.072,1.6);c.restore();
      }
    }else if(fx===4||fx===6){
      for(let i=0;i<12;i++){
        const d=(i/12+t*.18)%1;
        c.strokeStyle=fx===4?'#ff719a':'#ffc267';c.lineWidth=.006;
        c.globalAlpha=alpha*.64*Math.sin(Math.PI*d);
        c.beginPath();
        for(let k=0;k<=180;k++){
          const phi=k/180*TAU;
          const r=d*(1+(fx===4?.15*Math.sin(5*phi+t-d*3):.015*Math.sin(8*phi+t)));
          c.lineTo(Math.cos(phi)*r,Math.sin(phi)*r*(fx===4?.84:.45));
        }
        c.stroke();
      }
    }else{
      for(let i=0;i<52;i++){
        const u=i/52;
        c.beginPath();c.lineWidth=fx===7?.014:.006;
        c.globalAlpha=alpha*(fx===7?.15:.26)*Math.sin(u*Math.PI);
        c.strokeStyle=fx===7?(i<25?'#51e6bb':'#927bff'):i%3?tint:'rgb('+b+')';
        for(let j=0;j<=150;j++){
          const x=(j/75-1)*1.6;
          const y=fx===7?.22*Math.sin(3*x+t*.68+u)+.58*u-.32:
            Math.sin(7*x+u*4+t*3)*(.18+.16*energy)+.1*Math.sin(3*x-t);
          c.lineTo(x,y*Math.cos(x*.98));
        }
        c.stroke();
      }
    }
    c.restore();
  }
  return draw;
}
