// The tab icon: the F in red dots on a rounded black square, for browser tabs and iPhones (Freddy, 26 Dec). It is app/icon.svg.
// node docs/drawings/tab-icon-f.mjs, from an empty folder: it writes icon.svg, apple.png and a few test pictures where you run it.
import {chromium} from '@playwright/test';import fs from 'node:fs';const R='#e6555b';
const W=[6,6,2,2,6,6,2,2,2];
// 32-unit grid: on a sharp screen a 16px tab is 32 real pixels, so every dot lands on whole pixels
const dots=(r,c=R)=>`<g fill="${c}">${W.flatMap((n,i)=>Array.from({length:n},(_,k)=>`<circle cx="${9+3*k}" cy="${4+3*i}" r="${r}"/>`)).join('')}</g>`;
const svg=(r,rx)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="${rx}"/>${dots(r)}</svg>\n`;
const im=(s,n,x='')=>`<img width=${n} height=${n} style="${x}" src="data:image/svg+xml;base64,${Buffer.from(s).toString('base64')}">`;
(async()=>{const b=await chromium.launch();
const sh=async(html,w,h,path,d=1)=>{const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:d});await p.setContent(`<style>*{margin:0}img{display:block}</style>`+html);await p.screenshot({path,omitBackground:true});await p.close()};
const T=['#fff','#31403f'].map(c=>`<div style="display:flex;background:${c}">${[1.1,1.2,1.3].map(r=>im(svg(r,7),16)).join('')}</div>`).join('');
await sh(T,48,32,'try1.png');await sh(T,48,32,'try2.png',2);
const S=svg(1.3,7),A=svg(1.2,0).replace("<g ",`<g transform="translate(16 16) scale(.87) translate(-16 -16)" `);fs.writeFileSync('icon.svg',S);
for(const n of [16,32,48])await sh(im(S,n),n,n,`i${n}.png`);await sh(im(A,180),180,180,'apple.png');
const tab=d=>`<div class="bar ${d}"><div class=tab>${im(S,16)}<span>Fred Raistrick – Award-W…</span><b>×</b></div></div>`;
await sh(`<style>body{background:#d9d8d4;font:13px "Liberation Sans"}.w{display:flex;align-items:center;gap:56px;padding:40px}.bar{width:290px;padding:6px 6px 0;box-sizing:border-box;height:42px}.li{background:#c9ccd1}.da{background:#1d2b2a;margin-top:8px}.tab{height:36px;display:flex;align-items:center;gap:9px;padding:0 12px}.li .tab{background:#fff}.da .tab{background:#31403f;color:#eee}b{margin-left:auto;font-weight:400;font-size:17px}</style><div class=w><div>${tab('li')}${tab('da')}</div>${im(S,32)}${im(A,60,'border-radius:13.5px')}${im(S,150)}</div>`,850,230,'sheet.png',2);
await b.close()})()
