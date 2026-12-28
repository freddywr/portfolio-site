// The share picture, built by its dots as REAL balls: they are tipped in from straight above, hit the pile, bounce, knock each other
// and tumble to rest, from the bottom up. Then each settles into its place in the still (share-picture-f.mjs, "larger dots").
// (Freddy, 27 Dec 15:28: "make the dots have a bit more physicality ... bounce as they fall in just so they feel real")
// The one on the site is FROM=top (Freddy's pick, 27 Dec 15:38): the balls come up, bounce off the top edge and build downwards.
// node share-clip-f.mjs <out.mp4> [picture-only seconds...]   needs playwright and ffmpeg
import {chromium} from '@playwright/test';import {spawn} from 'node:child_process';import fs from 'node:fs';
const [out,...only]=process.argv.slice(2);
const E=k=>+process.env[k],FPS=60,POUR=E('POUR')||5,REST=E('REST')||2.2,HOLD=1.6,CRF=process.env.CRF||'26';
const g=10,W=[6,6,2,2,6,6,2,2,2],COLS=120,ROWS=63,N=COLS*ROWS; // the still's own grid
let seed=27;const rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

// 1. The balls. Small steps, one pass over the contacts in each (Macklin and others, "Small Steps in Physics Simulation").
const R=E('R')||5.28,SUB=20,h=1/FPS/SUB,G=1500,BOUNCE=E('BOUNCE')||.5,HEAVY=E('HEAVY')||.08,GRIP=.25,PASS=E('PASS')||150,FRAMES=Math.round((POUR+REST)*FPS);
const x=new Float64Array(N),y=new Float64Array(N),vx=new Float64Array(N),vy=new Float64Array(N),px=new Float64Array(N),py=new Float64Array(N);
const S=2*R,GW=Math.ceil(1200/S)+2,GH=Math.ceil(1100/S)+2,head=new Int32Array(GW*GH),next=new Int32Array(N),light=new Float64Array(N),was=new Float64Array(N),cap=new Float64Array(N);
const ca=new Int32Array(N*8),cb=new Int32Array(N*8),cn=new Float64Array(N*8);let n=0;
const X=[],Y=[];const slots=Array.from({length:Math.floor(1200/(S+.4))},(_,i)=>i);
const step=()=>{
 for(let i=0;i<n;i++){light[i]=vx[i]*vx[i]+vy[i]*vy[i]<8100?HEAVY:1; // a ball at rest is held by the pile, so it takes a hit like a heavy one
  was[i]=cap[i]=Math.hypot(vx[i],vy[i])+G*h;vy[i]+=G*h;px[i]=x[i];py[i]=y[i];x[i]+=vx[i]*h;y[i]+=vy[i]*h}
 head.fill(-1);
 for(let i=0;i<n;i++){const c=(Math.max(0,Math.min(GH-1,(y[i]+440)/S|0)))*GW+Math.max(0,Math.min(GW-1,x[i]/S+1|0));next[i]=head[c];head[c]=i}
 let m=0;
 for(let cy=0;cy<GH;cy++)for(let cx=0;cx<GW;cx++)for(let i=head[cy*GW+cx];i>=0;i=next[i])for(let k=0;k<5;k++){
  const ox=k==0?0:k==1?1:k-3,oy=k<2?0:1;if(cx+ox<0||cx+ox>=GW||cy+oy>=GH)continue;
  for(let j=k?head[(cy+oy)*GW+cx+ox]:next[i];j>=0;j=next[j]){
   let dx=x[j]-x[i],dy=y[j]-y[i];const d2=dx*dx+dy*dy;if(d2>=S*S||d2===0||(light[i]===1&&light[j]===1&&Math.abs(vy[i]-vy[j])>PASS))continue; // one on its way up and one coming down pass each other: in a pour this dense, the next one down would kill every bounce
   const d=Math.sqrt(d2),push=(S-d)/(light[i]+light[j]),wi=push*light[i],wj=push*light[j];dx/=d;dy/=d;
   ca[m]=i;cb[m]=j;cap[i]=Math.max(cap[i],was[j]*.6);cap[j]=Math.max(cap[j],was[i]*.6);cn[m++]=(vx[j]-vx[i])*dx+(vy[j]-vy[i])*dy;
   x[i]-=dx*wi;y[i]-=dy*wi;x[j]+=dx*wj;y[j]+=dy*wj}}
 for(let i=0;i<n;i++){const hx=vx[i],hy=vy[i];let wall=0,floor=0;
  if(x[i]<R){x[i]=R;wall=1}else if(x[i]>1200-R){x[i]=1200-R;wall=1}if(y[i]>630-R){y[i]=630-R;floor=1}
  vx[i]=(x[i]-px[i])/h;vy[i]=(y[i]-py[i])/h;
  if(wall&&Math.abs(hx)>40)vx[i]=-hx*BOUNCE;if(floor){if(hy>40)vy[i]=-hy*BOUNCE;vx[i]*=.995}}
 // Twice over the contacts: first take away the false speed that parting them gave, then give the bounce (in one go, the second
 // neighbour a ball touches would cancel the bounce it just got from the first).
 for(let pass=0;pass<2;pass++)for(let k=0;k<m;k++){const i=ca[k],j=cb[k];let dx=x[j]-x[i],dy=y[j]-y[i];const d=Math.hypot(dx,dy)||1;dx/=d;dy/=d;
  const rx=vx[j]-vx[i],ry=vy[j]-vy[i],vn=rx*dx+ry*dy,want=cn[k]<-40?-cn[k]*BOUNCE:Math.max(0,cn[k]);
  if(pass?vn>=want:vn<=Math.max(0,cn[k]))continue;const fix=(pass?want:Math.max(0,cn[k]))-vn;
  const tx=-dy,ty=dx,vt=rx*tx+ry*ty,ft=Math.max(-Math.abs(vt),-GRIP*(Math.abs(fix)+G*h))*Math.sign(vt),wi=light[i]/(light[i]+light[j]),wj=1-wi;
  vx[i]-=(dx*fix+tx*ft)*wi;vy[i]-=(dy*fix+ty*ft)*wi;vx[j]+=(dx*fix+tx*ft)*wj;vy[j]+=(dy*fix+ty*ft)*wj}
 // No ball leaves faster than it came, or than what hit it.
 for(let i=0;i<n;i++){const s=Math.hypot(vx[i],vy[i]);if(s>cap[i]){vx[i]*=cap[i]/s;vy[i]*=cap[i]/s}}
 // Air and the pile's own friction: without them the balls simmer for ever.
 for(let i=0;i<n;i++){const s=Math.hypot(vx[i],vy[i]),k=s<30?.985:.9998;vx[i]*=k;vy[i]*=k}};
const born=new Float64Array(N);
for(let f=0;f<=FRAMES;f++){
 const t=f/FPS/POUR,rate=t<1?Math.min(1,.35+t*4)*Math.min(1,.4+(1-t)*5):0; // starts and ends as a trickle
 X.push(null);Y.push(null);born[f]=rate}
const total=born.reduce((a,b)=>a+b);let given=0;
for(let f=0;f<=FRAMES;f++){given+=born[f]/total*N;
 for(let i=slots.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[slots[i],slots[j]]=[slots[j],slots[i]]}
 for(let k=0;n<Math.min(N,Math.round(given))&&k<slots.length;k++){x[n]=Math.min(1200-R,Math.max(R,(slots[k]+.5)*1200/slots.length));y[n]=-170-rnd();vx[n]=(rnd()-.5)*24;vy[n]=720+rnd()*20;n++}
 X[f]=Float32Array.from(x);Y[f]=Float32Array.from(y);X[f].n=n;for(let s=0;s<SUB;s++)step()}

// How lively it is: how far each ball jumps back up after its first hit.
{const up=[];for(let b=0;b<N;b++){let f=0;while(X[f].n<=b)f++;while(f<FRAMES&&Y[f+1][b]>Y[f][b])f++;let low=Y[f][b],best=0;for(let k=f;k<Math.min(FRAMES,f+60);k++)best=Math.max(best,low-Y[k][b]);up.push(best)}up.sort((a,b)=>a-b);
 console.log(`jump after the first hit: middle ball ${up[N/2].toFixed(0)}px, one in ten over ${up[N*.9|0].toFixed(0)}px, highest ${up[N-1].toFixed(0)}px`)}
// FROM=top turns the room upside down: the balls come up from below, bounce off the top edge and build downwards.
if(process.env.FROM==='top')for(let f=0;f<=FRAMES;f++)for(let b=0;b<N;b++){Y[f][b]=630-Y[f][b];if(f===FRAMES)y[b]=630-y[b]}

// 2. Which place in the still each ball ends up in: by column, then by height. So a ball is red if it comes to rest in the F.
const id=Array.from({length:N},(_,i)=>i).sort((a,b)=>x[a]-x[b]),cell=new Int32Array(N);
for(let c=0;c<COLS;c++)id.slice(c*ROWS,(c+1)*ROWS).sort((a,b)=>y[a]-y[b]).forEach((b,r)=>cell[b]=r*COLS+c);
const cxOf=b=>(cell[b]%COLS+.5)*g,cyOf=b=>(Math.floor(cell[b]/COLS)+.5)*g;
const red=b=>{const c=cell[b]%COLS-45,r=Math.floor(cell[b]/COLS)-9,w=Math.floor(r/5);return w>=0&&w<9&&r>=0&&c>=0&&c<W[w]*5};
// Once a ball lies still it eases into its place.
const still=new Float64Array(N);let far=0,sum=0;
for(let b=0;b<N;b++){let f=FRAMES;while(f>0&&X[f-1].n>b&&Math.hypot(X[f-1][b]-x[b],Y[f-1][b]-y[b])<4)f--;still[b]=f;const d=Math.hypot(cxOf(b)-x[b],cyOf(b)-y[b]);far=Math.max(far,d);sum+=d}
const EASE=36;
console.log(`balls ${n}, move into place: mean ${(sum/N).toFixed(1)}px, most ${far.toFixed(0)}px, last at rest ${(Math.max(...still)/FPS).toFixed(2)}s`);
const pos=(b,f)=>{f=Math.max(0,Math.min(FRAMES,f));const i=Math.floor(f),j=Math.min(FRAMES,i+1),u=f-i;if(X[i].n<=b)return null;
 const sx=X[i][b]*(1-u)+X[j][b]*u,sy=Y[i][b]*(1-u)+Y[j][b]*u;let k=Math.max(0,Math.min(1,(f-still[b])/EASE));k=k*k*(3-2*k);return[sx+(cxOf(b)-sx)*k,sy+(cyOf(b)-sy)*k]};
const END=Math.min(FRAMES+EASE,Math.ceil(Math.max(...still))+EASE);

// 3. The pictures.
const order=id.slice().sort((a,b)=>red(a)-red(b));
const frame=f=>{const o=[];for(const b of order){const late=f>FRAMES;let p;
  if(late){const k0=Math.min(1,(f-still[b])/EASE),k=k0*k0*(3-2*k0);p=[x[b]+(cxOf(b)-x[b])*k,y[b]+(cyOf(b)-y[b])*k]}else p=pos(b,f);
  if(!p||p[1]<-12||p[1]>642)continue;const q=late?p:pos(b,f-.5)||p;o.push(red(b)?1:0,+p[0].toFixed(2),+p[1].toFixed(2),+q[0].toFixed(2),+q[1].toFixed(2))}return o};
const draw=()=>{const c=Object.assign(document.createElement('canvas'),{width:1200,height:630}),x=c.getContext('2d');
 return o=>{x.fillStyle='#000';x.fillRect(0,0,1200,630);x.lineCap='round';
  for(let i=0;i<o.length;i+=5){const [on,a,b,c1,d]=[o[i],o[i+1],o[i+2],o[i+3],o[i+4]],size=on?4.3:2.6;x.fillStyle=x.strokeStyle=on?'#e6555b':'rgba(242,241,238,.12)';
   if(Math.hypot(a-c1,b-d)<1.5){x.beginPath();x.arc(a,b,size,0,7);x.fill()}
   else{x.globalAlpha=.8;x.lineWidth=size*1.86;x.beginPath();x.moveTo(c1,d);x.lineTo(a,b);x.stroke();x.globalAlpha=1}} // half a frame of blur
  return c.toDataURL().split(',')[1]}};
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.evaluate(`window.draw=(${draw})()`);
 const get=f=>p.evaluate(o=>window.draw(o),frame(f)).then(u=>Buffer.from(u,'base64'));
 if(only.length){for(const t of only)fs.writeFileSync(`${out}-${t}.png`,await get(Math.min(END,Math.round(t*FPS))));return b.close()}
 const f=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',FPS,'-c:v','png','-i','-','-vf',`tpad=stop_mode=clone:stop_duration=${HOLD},scale=out_color_matrix=bt709:out_range=tv,format=yuv420p`,
  '-c:v','libx264','-preset','veryslow','-tune','animation','-crf',CRF,'-profile:v','high','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart','-an',out],{stdio:['pipe','inherit','inherit']});
 for(let i=0;i<=END;i++)if(!f.stdin.write(await get(i)))await new Promise(r=>f.stdin.once('drain',r));
 f.stdin.end();await new Promise(r=>f.on('close',r));await b.close()})()
