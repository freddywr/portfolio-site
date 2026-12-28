// The share picture, filled by ALL its dots, the faint ones too, like balls tipped into a container from straight above
// (Freddy, 27 Dec 15:24). For the link preview in Apple Messages (og:video). It starts EMPTY, every dot drops straight down its own
// column, never sideways, and they pile up from the bottom. It ends on exactly the still (share-picture-f.mjs, "larger dots").
// node share-clip-f-no-bounce.mjs <out.mp4> [picture-only seconds...]   needs playwright and ffmpeg
import {chromium} from '@playwright/test';import {spawn} from 'node:child_process';import fs from 'node:fs';
const [out,...only]=process.argv.slice(2);const FPS=60,POUR=5,LAST=5.7,HOLD=1.6;
const draw=POUR=>{
 const W=[6,6,2,2,6,6,2,2,2],g=10,n=5,left=(1200-6*n*g)/2,top=(630-9*n*g)/2;
 let seed=27;const rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 const c=Object.assign(document.createElement('canvas'),{width:1200,height:630}),x=c.getContext('2d');const dots=[];
 const G=1500,from=-200,gap=.014,rows=[];for(let r=-Math.ceil(top/g);r*g+top<630;r++)rows.unshift(r); // lowest row first
 const at=(d,t)=>{const s=t-d.go;return s<0?null:[d.X,Math.min(d.Y,from+G*s*s/2)]};
 for(let a=-Math.ceil(left/g);a*g+left<1200;a++){
  // Each column is let go at its own random moments, one dot after another, so the pile grows unevenly but never leaves a hole.
  const go=rows.map(()=>rnd()*POUR).sort((p,q)=>p-q);go.forEach((_,i)=>{if(i)go[i]=Math.max(go[i],go[i-1]+gap)});
  rows.forEach((r,i)=>{const row=Math.floor(r/n);
   dots.push({on:row>=0&&row<9&&a>=0&&a<W[row]*n,X:left+(a+.5)*g,Y:top+(r+.5)*g,go:go[i]-.45})})}
 dots.sort((a,b)=>a.on-b.on); // the red ones in front
 return t=>{x.fillStyle='#000';x.fillRect(0,0,1200,630);x.lineCap='round';
  for(const d of dots){const p=at(d,t);if(!p)continue;const q=at(d,t-1/120)||p,far=Math.hypot(p[0]-q[0],p[1]-q[1]);
   x.fillStyle=x.strokeStyle=d.on?'#e6555b':'rgba(242,241,238,.12)';const size=g*(d.on?.43:.26);
   if(far<1.5){x.beginPath();x.arc(p[0],p[1],size,0,7);x.fill()}
   else{x.globalAlpha=.8;x.lineWidth=size*1.86;x.beginPath();x.moveTo(q[0],q[1]);x.lineTo(p[0],p[1]);x.stroke();x.globalAlpha=1}} // half a frame of blur
  return c.toDataURL().split(',')[1]}};
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.evaluate(`window.frame=(${draw})(${POUR})`);
 const get=t=>p.evaluate(t=>frame(t),t).then(u=>Buffer.from(u,'base64'));
 if(only.length){for(const t of only)fs.writeFileSync(`${out}-${t}.png`,await get(+t));return b.close()}
 const f=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',FPS,'-c:v','png','-i','-','-vf',`tpad=stop_mode=clone:stop_duration=${HOLD},scale=out_color_matrix=bt709:out_range=tv,format=yuv420p`,
  '-c:v','libx264','-preset','veryslow','-tune','animation','-crf','18','-profile:v','high','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart','-an',out],{stdio:['pipe','inherit','inherit']});
 for(let i=0;i<=LAST*FPS;i++)if(!f.stdin.write(await get(i/FPS)))await new Promise(r=>f.stdin.once('drain',r));
 f.stdin.end();await new Promise(r=>f.on('close',r));await b.close()})()
