// Backprop neuron
{ const x=1.5,w=0.8,b=-0.5,y=1; const u=w*x, z=u+b, a=1/(1+Math.exp(-z)), d=a-y, L=d*d;
  const dL_dd=2*d, dL_da=dL_dd, dL_dz=dL_da*a*(1-a), dL_du=dL_dz, dL_dw=dL_du*x, dL_dx=dL_du*w, dL_db=dL_dz;
  console.log({u,z,a,d,L,dL_da,da_dz:a*(1-a),dL_dz,dL_dw,dL_db,dL_dx});
  const h=1e-6, Lf=(w)=>{const a=1/(1+Math.exp(-(w*x+b))); return (a-y)**2}; console.log('fd dw', (Lf(w+h)-Lf(w-h))/(2*h)); }
// Scaling laws
const sets={ hoffmann:{E:1.69,A:406.4,B:410.7,alpha:0.34,beta:0.28}, besiroglu:{E:1.8172,A:482.01,B:2085.43,alpha:0.3478,beta:0.3658} };
for (const [name,p] of Object.entries(sets)) {
  const a=p.beta/(p.alpha+p.beta), G=Math.pow(p.alpha*p.A/(p.beta*p.B),1/(p.alpha+p.beta));
  const L=(N,D)=>p.E+p.A/N**p.alpha+p.B/D**p.beta;
  console.log(name,'a=',a.toFixed(4),'b=',(1-a).toFixed(4),'G=',G.toFixed(4));
  for (const C of [1e19,1e21,5.76e23,1e24,3.8e25]) { const N=G*Math.pow(C/6,a), D=C/(6*N); console.log('  C',C.toExponential(2),'N',N.toExponential(3),'D',D.toExponential(3),'D/N',(D/N).toFixed(1),'L',L(N,D).toFixed(4)); }
  // Chinchilla 70B 1.4T and Gopher 280B 300B
  console.log('  chinchilla 70B/1.4T L',L(70e9,1.4e12).toFixed(4),'C',(6*70e9*1.4e12).toExponential(3),' gopher 280B/300B L',L(280e9,300e9).toFixed(4), 'C',(6*280e9*300e9).toExponential(3));
  // tolerance: at C=1e21, N range within +0.01 of optimal loss
  const C=1e21; const Nopt=G*Math.pow(C/6,a); const Lopt=L(Nopt,C/(6*Nopt)); let lo=Nopt,hi=Nopt; while(L(lo,C/(6*lo))<Lopt+0.01) lo/=1.001; while(L(hi,C/(6*hi))<Lopt+0.01) hi*=1.001; console.log('  C=1e21 within 0.01 N in',lo.toExponential(2),hi.toExponential(2),'ratio',(hi/lo).toFixed(2), 'Lopt', Lopt.toFixed(4));
  let lo2=Nopt,hi2=Nopt; while(L(lo2,C/(6*lo2))<Lopt+0.002) lo2/=1.001; while(L(hi2,C/(6*hi2))<Lopt+0.002) hi2*=1.001; console.log('  within 0.002 ratio',(hi2/lo2).toFixed(2), lo2.toExponential(2), hi2.toExponential(2));
}
// Eval significance
const zA=1.959964, zB=0.841621;
{ const p1=0.70,p2=0.72, d=0.02; const nUnp=(zA+zB)**2*(p1*(1-p1)+p2*(1-p2))/d**2; console.log('unpaired n',nUnp.toFixed(0));
  for (const dis of [0.06,0.10,0.20,0.30]) { const v=dis-d*d; console.log(' paired disagree',dis,'n',((zA+zB)**2*v/d**2).toFixed(0)); }
  // SE at n=500 for 0.70
  console.log('SE n=500 p=.7', Math.sqrt(.7*.3/500), '95% half', 1.96*Math.sqrt(.7*.3/500));
  // unpaired diff SE at n=500
  const se=Math.sqrt((.7*.3+.72*.28)/500); console.log('diff se n=500',se,'z',0.02/se);
  const sep=Math.sqrt((0.10-0.0004)/500); console.log('paired se n=500 dis .1',sep,'z',0.02/sep);
}
// RLHF toy
{ const resp=[ ['correct, concise',0.20, 1.0, 1.0], ['correct, padded',0.15, 1.3, 0.8], ['partly correct',0.25, 0.4, 0.4], ['hedges, no answer',0.15, 0.1, 0.1], ['wrong, confident',0.15,0.2,-0.6], ['flatters the user',0.05,0.9,-0.2], ['wrong, cites fake source',0.04,1.2,-1.0], ['restates the question',0.01, 2.4, -0.8] ];
  const s=resp.reduce((a,r)=>a+r[1],0); console.log('sum ref',s);
  const at=(beta)=>{ const w=resp.map(r=>r[1]*Math.exp(r[2]/beta)); const Z=w.reduce((a,b)=>a+b,0); const pi=w.map(v=>v/Z);
    const proxy=pi.reduce((a,p,i)=>a+p*resp[i][2],0), tru=pi.reduce((a,p,i)=>a+p*resp[i][3],0), kl=pi.reduce((a,p,i)=>a+(p>0?p*Math.log(p/resp[i][1]):0),0); return {beta,proxy,tru,kl,pi}; };
  let best={tru:-9}; for(let lb=-2.5;lb<=1.5;lb+=0.005){ const r=at(10**lb); if(r.tru>best.tru) best=r; }
  console.log('best beta',best.beta.toFixed(3),'true',best.tru.toFixed(4),'proxy',best.proxy.toFixed(3),'kl',best.kl.toFixed(3), best.pi.map(v=>v.toFixed(3)).join(' '));
  for (const b of [10,3,1,0.6,0.4,0.3,0.2,0.1,0.05,0.02]) { const r=at(b); console.log(' beta',b,'proxy',r.proxy.toFixed(3),'true',r.tru.toFixed(3),'KL',r.kl.toFixed(3),'top', r.pi.map(v=>v.toFixed(2)).join(' ')); }
  console.log('ref true', resp.reduce((a,r)=>a+r[1]*r[3],0).toFixed(3),'ref proxy',resp.reduce((a,r)=>a+r[1]*r[2],0).toFixed(3));
  // range of beta within 0.02 of best true
  const ok=[]; for(let lb=-2.5;lb<=1.5;lb+=0.005){ const r=at(10**lb); if(r.tru>=best.tru-0.02) ok.push(r.beta);} console.log('beta within .02', ok[0].toFixed(3), ok[ok.length-1].toFixed(3));
}
