// The tab icon's F (6 x 9 squares, both bars the same length) in fine dots. node share-picture-f.mjs <out folder>
import {chromium} from '@playwright/test';import fs from 'node:fs';const out=process.argv[2]||'.';
const W=[6,6,2,2,6,6,2,2,2]; // how many squares wide each row of the F is, as in the tab icon
(async()=>{const b=await chromium.launch();const p=await b.newPage();
for(const [name,g,n] of [['share-f',6,9],['share-f-larger-dots',10,5]]){const u=await p.evaluate(({W,g,n})=>{
 const c=Object.assign(document.createElement('canvas'),{width:1200,height:630}),x=c.getContext('2d');x.fillRect(0,0,1200,630);
 // The F stands exactly in the middle, and the faint dots share its grid.
 const left=(1200-6*n*g)/2,top=(630-9*n*g)/2;
 for(let r=-Math.ceil(top/g);r*g+top<630;r++)for(let a=-Math.ceil(left/g);a*g+left<1200;a++){
  const row=Math.floor(r/n),on=row>=0&&row<9&&a>=0&&a<W[row]*n;
  x.fillStyle=on?'#e6555b':'rgba(242,241,238,.12)';x.beginPath();x.arc(left+(a+.5)*g,top+(r+.5)*g,g*(on?.43:.26),0,7);x.fill()}
 return c.toDataURL()},{W,g,n});fs.writeFileSync(`${out}/${name}.png`,Buffer.from(u.split(',')[1],'base64'))}
await b.close()})()
