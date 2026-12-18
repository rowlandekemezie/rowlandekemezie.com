function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const means=[1.0,0.8,0.2], sigma=0.5;
function run(lr, baseline, seed, updates=100, B=8){ const rnd=mulberry32(seed); const g=()=>{const u=1-rnd(),v=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}; let th=[0,0,0];
  for(let u=1;u<=updates;u++){ const m=Math.max(...th); const e=th.map(x=>Math.exp(x-m)); const s=e.reduce((a,b)=>a+b); const pi=e.map(x=>x/s);
    const samples=[]; for(let k=0;k<B;k++){ const r0=rnd(); let a=0,c=pi[0]; while(r0>c && a<2){a++; c+=pi[a];} samples.push([a, means[a]+sigma*g()]); }
    const bl = baseline==='batch' ? samples.reduce((x,y)=>x+y[1],0)/B : 0;
    const grad=[0,0,0]; for(const [a,r] of samples){ for(let i=0;i<3;i++) grad[i]+=(r-bl)*((i===a?1:0)-pi[i])/B; }
    th=th.map((x,i)=>x+lr*grad[i]);
    const m2=Math.max(...th); const e2=th.map(x=>Math.exp(x-m2)); const s2=e2.reduce((a,b)=>a+b); if(e2[0]/s2>=0.9) return u; }
  return Infinity; }
for (const bl of ['none','batch']) for (const lr of [0.5,1,2,4,8,16]) { let ok=0; const ts=[]; for(let s=1;s<=10;s++){ const t=run(lr,bl,s); ts.push(t); if(t<=100) ok++; } console.log(bl,'lr',lr,'seeds ok',ok, ts.join(',')); }
// CLIP numbers
const loss=(img,txt,tau)=>{ const N=img.length; let L=0; for(let dir=0;dir<2;dir++){ for(let i=0;i<N;i++){ const z=[]; for(let j=0;j<N;j++){ const a=dir?txt[i]:img[i], b=dir?img[j]:txt[j]; z.push(Math.cos(a-b)/tau);} const m=Math.max(...z); const lse=m+Math.log(z.reduce((s,v)=>s+Math.exp(v-m),0)); L+=lse-z[i]; } } return L/(2*N); };
const ev=n=>Array.from({length:n},(_,i)=>2*Math.PI*i/n);
console.log('16 even tau .07', loss(ev(16),ev(16),0.07), '4 even', loss(ev(4),ev(4),0.07), 'all same N=4', loss([0,0,0,0],[0,0,0,0],0.07));
const d=Math.PI/180; const img=[0,90,180,270].map(x=>x*d), txt=[50,90,180,270].map(x=>x*d);
let best={L:Infinity}; for(let lt=-3;lt<=1;lt+=0.001){ const t=10**lt; const L=loss(img,txt,t); if(L<best.L) best={L,t}; } console.log('hard neg best tau',best, 'at .07', loss(img,txt,0.07), 'at 1', loss(img,txt,1));
const band=[]; for(let lt=-3;lt<=1;lt+=0.001){ const t=10**lt; if(loss(img,txt,t)<=best.L*1.02) band.push(t);} console.log('2% band', band[0], band[band.length-1]);
