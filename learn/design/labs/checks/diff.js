function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const rnd=mulberry32(7); const gauss=()=>{const u=1-rnd(),v=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};
// two moons, scaled to roughly unit variance
const data=[]; for(let i=0;i<500;i++){ const th=Math.PI*rnd(); if(i%2===0) data.push([Math.cos(th)-0.5, Math.sin(th)-0.25]); else data.push([1-Math.cos(th)-0.5, -Math.sin(th)+0.25]); }
for (const p of data){ p[0]+=0.05*gauss(); p[1]+=0.05*gauss(); }
const mx=data.reduce((a,p)=>a+p[0],0)/500, my=data.reduce((a,p)=>a+p[1],0)/500; const sd=Math.sqrt(data.reduce((a,p)=>a+(p[0]-mx)**2+(p[1]-my)**2,0)/1000); for(const p of data){p[0]=(p[0]-mx)/sd;p[1]=(p[1]-my)/sd;}
const T=1000; const betas=Array.from({length:T},(_,i)=>1e-4+(0.02-1e-4)*i/(T-1)); const abar=[]; let c=1; for(const b of betas){c*=1-b; abar.push(c);}
const cosAbar=(()=>{const s=0.008; const f=t=>Math.cos(((t/T)+s)/(1+s)*Math.PI/2)**2; return Array.from({length:T},(_,i)=>Math.min(Math.max(f(i+1)/f(0),1e-5),0.9999));})();
function eps(x,ab,h){ // ideal eps for data smoothed by N(0,h^2)
  const sa=Math.sqrt(ab), v=1-ab+ab*h*h; let lw=[], mxl=-Infinity;
  for(const p of data){ const dx=x[0]-sa*p[0], dy=x[1]-sa*p[1]; const l=-(dx*dx+dy*dy)/(2*v); lw.push(l); if(l>mxl) mxl=l; }
  let Z=0, sx=0, sy=0; for(let n=0;n<data.length;n++){ const w=Math.exp(lw[n]-mxl); Z+=w; sx+=w*(sa*data[n][0]-x[0]); sy+=w*(sa*data[n][1]-x[1]); }
  const score=[sx/Z/v, sy/Z/v]; return [-Math.sqrt(1-ab)*score[0], -Math.sqrt(1-ab)*score[1]]; }
function sample(K, sampler, sched, h, N=400){
  const ab=sched==='cos'?cosAbar:abar; const ts=Array.from({length:K},(_,k)=>Math.round((T-1)*(K-1-k)/(K-1)));
  const out=[]; for(let s=0;s<N;s++){ let x=[gauss(),gauss()];
    for(let k=0;k<K;k++){ const t=ts[k]; const a=ab[t]; const aprev=k+1<K?ab[ts[k+1]]:1; const e=eps(x,a,h);
      const x0=[(x[0]-Math.sqrt(1-a)*e[0])/Math.sqrt(a),(x[1]-Math.sqrt(1-a)*e[1])/Math.sqrt(a)];
      if(sampler==='ddim'){ x=[Math.sqrt(aprev)*x0[0]+Math.sqrt(1-aprev)*e[0], Math.sqrt(aprev)*x0[1]+Math.sqrt(1-aprev)*e[1]]; }
      else { const bt=1-a/aprev; const mean=[ (Math.sqrt(aprev)*bt/(1-a))*x0[0] + (Math.sqrt(a/aprev)*(1-aprev)/(1-a))*x[0], (Math.sqrt(aprev)*bt/(1-a))*x0[1] + (Math.sqrt(a/aprev)*(1-aprev)/(1-a))*x[1]];
        const vr = k+1<K ? (1-aprev)/(1-a)*bt : 0; x=[mean[0]+Math.sqrt(vr)*gauss(), mean[1]+Math.sqrt(vr)*gauss()]; }
    } out.push(x);} return out; }
function energy(A,B){ const d=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]); let ab=0,aa=0,bb=0; for(const p of A) for(const q of B) ab+=d(p,q); for(const p of A) for(const q of A) aa+=d(p,q); for(const p of B) for(const q of B) bb+=d(p,q); return 2*ab/(A.length*B.length)-aa/(A.length**2)-bb/(B.length**2); }
function nearestDist(S){ let tot=0; for(const p of S){ let best=Infinity; for(const q of data){ const dd=Math.hypot(p[0]-q[0],p[1]-q[1]); if(dd<best) best=dd;} tot+=best;} return tot/S.length; }
// reference: fresh samples from the true moon distribution
const ref=[]; { for(let i=0;i<400;i++){ const th=Math.PI*rnd(); let p= i%2? [1-Math.cos(th)-0.5, -Math.sin(th)+0.25]:[Math.cos(th)-0.5, Math.sin(th)-0.25]; p=[(p[0]+0.05*gauss()-mx)/sd,(p[1]+0.05*gauss()-my)/sd]; ref.push(p);} }
console.log('baseline energy fresh vs data', energy(ref,data).toFixed(4), 'gauss noise vs data', energy(Array.from({length:400},()=>[gauss(),gauss()]),data).toFixed(4));
for (const sched of ['lin','cos']) for (const sampler of ['ddpm','ddim']) for (const K of [5,10,20,50,200]) { const S=sample(K,sampler,sched,0.0); console.log(sched,sampler,'K',K,'energy',energy(S,data).toFixed(4),'meanNN',nearestDist(S).toFixed(4)); }
for (const h of [0,0.05,0.1,0.2]) { const S=sample(50,'ddim','cos',h); console.log('h',h,'energy',energy(S,data).toFixed(4),'meanNN',nearestDist(S).toFixed(4)); }
