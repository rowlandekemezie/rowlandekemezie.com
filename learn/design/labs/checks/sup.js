// Toy model of superposition: h = W x, xhat = ReLU(W^T h + b); loss = sum_i I_i (x_i - xhat_i)^2 averaged over batch
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function train({n=5,m=2,S=0.9,impBase=0.9,steps=4000,batch=1024,lr=5e-3,seed=1}){
  const rnd=mulberry32(seed); const W=new Float64Array(m*n), b=new Float64Array(n);
  // xavier normal init
  const gauss=()=>{const u=1-rnd(),v=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};
  for(let k=0;k<m*n;k++) W[k]=gauss()*Math.sqrt(2/(m+n));
  const I=Array.from({length:n},(_,i)=>impBase**i);
  const mW=new Float64Array(m*n),vW=new Float64Array(m*n),mb=new Float64Array(n),vb=new Float64Array(n);
  const x=new Float64Array(n), h=new Float64Array(m), gW=new Float64Array(m*n), gb=new Float64Array(n), dpre=new Float64Array(n), dh=new Float64Array(m);
  let loss=0;
  for(let t=1;t<=steps;t++){
    gW.fill(0); gb.fill(0); loss=0;
    for(let s=0;s<batch;s++){
      for(let i=0;i<n;i++) x[i]= rnd()<S?0:rnd();
      for(let j=0;j<m;j++){ let a=0; for(let i=0;i<n;i++) a+=W[j*n+i]*x[i]; h[j]=a; }
      dh.fill(0);
      for(let i=0;i<n;i++){ let pre=b[i]; for(let j=0;j<m;j++) pre+=W[j*n+i]*h[j]; const y=pre>0?pre:0; const e=y-x[i]; loss+=I[i]*e*e; const dy=2*I[i]*e/batch; const dp=pre>0?dy:0; dpre[i]=dp; gb[i]+=dp; for(let j=0;j<m;j++){ gW[j*n+i]+=dp*h[j]; dh[j]+=dp*W[j*n+i]; } }
      for(let j=0;j<m;j++) for(let i=0;i<n;i++) gW[j*n+i]+=dh[j]*x[i];
    }
    loss/=batch;
    const b1=0.9,b2=0.999,c1=1-b1**t,c2=1-b2**t;
    for(let k=0;k<m*n;k++){ mW[k]=b1*mW[k]+(1-b1)*gW[k]; vW[k]=b2*vW[k]+(1-b2)*gW[k]**2; W[k]-=lr*(mW[k]/c1)/(Math.sqrt(vW[k]/c2)+1e-8); }
    for(let i=0;i<n;i++){ mb[i]=b1*mb[i]+(1-b1)*gb[i]; vb[i]=b2*vb[i]+(1-b2)*gb[i]**2; b[i]-=lr*(mb[i]/c1)/(Math.sqrt(vb[i]/c2)+1e-8); }
  }
  const cols=Array.from({length:n},(_,i)=>Array.from({length:m},(_,j)=>W[j*n+i]));
  const norms=cols.map(c=>Math.hypot(...c)); const ang=cols.map(c=>Math.atan2(c[1],c[0])*180/Math.PI);
  return {loss,norms,ang,b:[...b]};
}
const t0=Date.now();
for (const S of [0,0.5,0.7,0.8,0.9,0.95,0.99]) { const r=train({S}); console.log('S',S,'loss',r.loss.toFixed(4),'norms',r.norms.map(v=>v.toFixed(2)).join(' '),'angles',r.ang.map(v=>v.toFixed(0)).join(' '),'represented',r.norms.filter(v=>v>0.5).length); }
console.log('ms',Date.now()-t0);
for (const seed of [2,3]) for (const S of [0.8,0.9]) { const r=train({S,seed}); console.log('seed',seed,'S',S,'norms',r.norms.map(v=>v.toFixed(2)).join(' '),'angles',r.ang.map(v=>v.toFixed(0)).join(' ')); }
