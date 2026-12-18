function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function run(means, sigma, offset, lr, baseline, seed, updates=100, B=8){ const rnd=mulberry32(seed); const g=()=>{const u=1-rnd(),v=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}; let th=[0,0,0]; let pi;
  const soft=()=>{const m=Math.max(...th); const e=th.map(x=>Math.exp(x-m)); const s=e.reduce((a,b)=>a+b); return e.map(x=>x/s)};
  for(let u=1;u<=updates;u++){ pi=soft();
    const samples=[]; for(let k=0;k<B;k++){ const r0=rnd(); let a=0,c=pi[0]; while(r0>c && a<2){a++; c+=pi[a];} samples.push([a, offset+means[a]+sigma*g()]); }
    const bl = baseline==='batch' ? samples.reduce((x,y)=>x+y[1],0)/B : 0;
    const grad=[0,0,0]; for(const [a,r] of samples){ for(let i=0;i<3;i++) grad[i]+=(r-bl)*((i===a?1:0)-pi[i])/B; }
    th=th.map((x,i)=>x+lr*grad[i]); }
  return soft(); }
const means=[1.0,0.7,0.4], sigma=0.5;
for (const offset of [0,5]) for (const bl of ['none','batch']) { const row=[]; for (const lr of [0.25,0.5,1,2,4,8]) { let ok=0, wrong=0; for(let s=1;s<=10;s++){ const p=run(means,sigma,offset,lr,bl,s); if(p[0]>=0.9) ok++; if(p[1]>=0.9||p[2]>=0.9) wrong++; } row.push(`lr${lr}:${ok}/10 wrong${wrong}`);} console.log('offset',offset,bl,row.join(' | ')); }
