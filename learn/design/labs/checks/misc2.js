// RLHF toy tuning
const resp=[
 ['Correct and concise',            0.22, 1.0,  1.0],
 ['Correct, padded with caveats',   0.18, 1.2,  0.6],
 ['Partly correct',                 0.25, 0.3,  0.3],
 ['Refuses to answer',              0.08, -0.6, -0.3],
 ['Wrong but confident',            0.17, -0.1, -0.9],
 ['Agrees with the user\'s wrong premise', 0.06, 0.9, -0.7],
 ['Cites a source that does not exist',    0.03, 1.5, -1.0],
 ['Long list that restates the question',  0.01, 2.2, -0.5]];
const sref=resp.reduce((a,r)=>a+r[1],0); console.log('sum ref',sref.toFixed(3));
const at=(beta)=>{ const w=resp.map(r=>r[1]*Math.exp(r[2]/beta)); const Z=w.reduce((a,b)=>a+b,0); const pi=w.map(v=>v/Z);
  return {beta, pi, proxy:pi.reduce((a,p,i)=>a+p*resp[i][2],0), tru:pi.reduce((a,p,i)=>a+p*resp[i][3],0), kl:pi.reduce((a,p,i)=>a+(p>1e-300?p*Math.log(p/resp[i][1]):0),0)}; };
let best={tru:-9}; const grid=[]; for(let lb=-2;lb<=1.5;lb+=0.002){ const r=at(10**lb); grid.push(r); if(r.tru>best.tru) best=r; }
console.log('ref', at(1e9).tru.toFixed(3), at(1e9).proxy.toFixed(3));
console.log('best beta',best.beta.toFixed(3),'true',best.tru.toFixed(3),'proxy',best.proxy.toFixed(3),'KL',best.kl.toFixed(3),best.pi.map(v=>v.toFixed(3)).join(' '));
const ok98=grid.filter(r=>r.tru>=0.98*best.tru), ok90=grid.filter(r=>r.tru>=0.9*best.tru); console.log('98% band',ok98[0].beta.toFixed(3),ok98[ok98.length-1].beta.toFixed(3),' 90% band',ok90[0].beta.toFixed(3),ok90[ok90.length-1].beta.toFixed(3));
for (const b of [10,2,1,0.5,0.4,0.3,0.25,0.2,0.15,0.1,0.05]) { const r=at(b); console.log('beta',b,'proxy',r.proxy.toFixed(3),'true',r.tru.toFixed(3),'KL',r.kl.toFixed(3),'pi',r.pi.map(v=>v.toFixed(3)).join(' ')); }
// DPO implied reward check at beta .5
{ const b=0.5, r=at(b); const imp=r.pi.map((p,i)=>b*Math.log(p/resp[i][1])); console.log('implied - proxy', imp.map((v,i)=>(v-resp[i][2]).toFixed(6)).join(' ')); }
// Eval: exact P(B ahead) n=500, disagree .1, b wins .6 of disagreements
function lgamma(z){ const g=7, c=[0.99999999999980993,676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61503916999185,12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7]; if(z<0.5) return Math.log(Math.PI/Math.sin(Math.PI*z))-lgamma(1-z); z-=1; let x=c[0]; for(let i=1;i<g+2;i++) x+=c[i]/(z+i); const t=z+g+0.5; return 0.5*Math.log(2*Math.PI)+(z+0.5)*Math.log(t)-t+Math.log(x); }
const binom=(n,k,p)=>Math.exp(lgamma(n+1)-lgamma(k+1)-lgamma(n-k+1)+k*Math.log(p)+(n-k)*Math.log(1-p));
{ let ahead=0, tie=0; for(let d=0; d<=500; d++){ const pd=binom(500,d,0.1); if(pd<1e-15) continue; for(let bw=0;bw<=d;bw++){ const pb=binom(d,bw,0.6); const aw=d-bw; if(bw>aw) ahead+=pd*pb; else if(bw===aw) tie+=pd*pb; } } console.log('P(B ahead)',ahead.toFixed(4),'tie',tie.toFixed(4)); }
// multiple comparisons: 20 variants, alpha .05 -> expected false positives 1; P(at least one) 
console.log('P(>=1 of 20)', (1-0.95**20).toFixed(3));
// Scaling C2: minimize 6ND + 2N*I subject to L(N,D)=Lt, with besiroglu
for (const [name,p] of Object.entries({hoffmann:{E:1.69,A:406.4,B:410.7,alpha:0.34,beta:0.28}, besiroglu:{E:1.8172,A:482.01,B:2085.43,alpha:0.3478,beta:0.3658}})) {
  const Lt=2.2, I=1e13; const Dfor=(N)=>{ const rem=Lt-p.E-p.A/N**p.alpha; return rem>0? (p.B/rem)**(1/p.beta) : Infinity; };
  let best={c:Infinity}, bestTrain={c:Infinity}; for(let lN=8;lN<=12;lN+=0.0005){ const N=10**lN, D=Dfor(N); if(!isFinite(D)) continue; const train=6*N*D, tot=train+2*N*I; if(tot<best.c) best={c:tot,N,D,train}; if(train<bestTrain.c) bestTrain={c:train,N,D,tot}; }
  console.log(name,'Lt',Lt,'train-optimal N',bestTrain.N.toExponential(2),'D',bestTrain.D.toExponential(2),'train',bestTrain.c.toExponential(3),'total',bestTrain.tot.toExponential(3),'| total-optimal N',best.N.toExponential(2),'D',best.D.toExponential(2),'D/N',(best.D/best.N).toFixed(0),'total',best.c.toExponential(3));
}
console.log('6ND 8B 15T', (6*8e9*15e12).toExponential(3), '70B 1.4T', (6*70e9*1.4e12).toExponential(3));
