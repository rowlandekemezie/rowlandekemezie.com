const toks=['the','cat','sat','on','the','mat'];
const K=[[-1.0,0.2],[0.9,0.9],[0.2,-1.0],[-0.6,-0.6],[-0.9,0.4],[0.3,0.2]];
const V=[[-0.8,0.5],[0.9,0.7],[0.6,-0.8],[-0.5,-0.7],[-0.7,0.6],[0.2,0.1]];
const sm=(z)=>{const m=Math.max(...z); const e=z.map(v=>Math.exp(v-m)); const s=e.reduce((a,b)=>a+b); return e.map(v=>v/s)};
const att=(q)=>{ const s=K.map(k=>(q[0]*k[0]+q[1]*k[1])/Math.SQRT2); const w=sm(s); const o=[0,0]; w.forEach((wi,i)=>{o[0]+=wi*V[i][0];o[1]+=wi*V[i][1]}); return {s,w,o}; };
const q=[1.2,0.9]; const r=att(q); console.log('q',q,'scores',r.s.map(v=>v.toFixed(3)).join(' '),'weights',r.w.map(v=>v.toFixed(3)).join(' '),'out',r.o.map(v=>v.toFixed(3)));
console.log('dots', K.map(k=>(q[0]*k[0]+q[1]*k[1]).toFixed(2)).join(' '));
const q2=[2.4,1.8]; const r2=att(q2); console.log('2q weights',r2.w.map(v=>v.toFixed(3)).join(' '));
// feasibility: max weight per token over |q|<=3
for (let t=0;t<6;t++){ let best=0,bq=null; for(let a=0;a<3600;a++){ const th=a/10*Math.PI/180; for (const rr of [1,2,3]) { const qq=[rr*Math.cos(th),rr*Math.sin(th)]; const w=att(qq).w[t]; if(w>best){best=w;bq=qq;} } } console.log(toks[t],t,'max weight',best.toFixed(3),'at',bq.map(v=>v.toFixed(2))); }
// d scaling: std of q.k with unit variance entries = sqrt(d); typical max softmax weight over 8 keys w/ and w/o scaling
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const rnd=mulberry32(3); const g=()=>{const u=1-rnd(),v=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};
for (const d of [2,16,64,256,1024]) { let mU=0,mS=0,trials=400; for(let t=0;t<trials;t++){ const qv=Array.from({length:d},g); const s=Array.from({length:8},()=>{const k=Array.from({length:d},g); return qv.reduce((a,x,i)=>a+x*k[i],0);}); mU+=Math.max(...sm(s)); mS+=Math.max(...sm(s.map(v=>v/Math.sqrt(d)))); } console.log('d',d,'mean max weight unscaled',(mU/trials).toFixed(3),'scaled',(mS/trials).toFixed(3)); }
