// Computes every number shown in the wireframes.
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const V={};
// ---------- gradient descent on bowl f = 0.5(u^2 + 50 v^2)
const f=(p)=>0.5*(p[0]**2+50*p[1]**2);
const grad=(p)=>[p[0],50*p[1]];
function gd(lr,steps,p0=[-4,1]){const pts=[p0];let p=p0;for(let t=0;t<steps;t++){const g=grad(p);p=[p[0]-lr*g[0],p[1]-lr*g[1]];pts.push(p);if(Math.max(Math.abs(p[0]),Math.abs(p[1]))>1e6)break;}return pts;}
function mom(lr,beta,steps,p0=[-4,1]){const pts=[p0];let p=p0,v=[0,0];for(let t=0;t<steps;t++){const g=grad(p);v=[beta*v[0]+g[0],beta*v[1]+g[1]];p=[p[0]-lr*v[0],p[1]-lr*v[1]];pts.push(p);}return pts;}
V.gd05=gd(0.05,10); V.gd05f=V.gd05.map(f);
V.gd039=gd(0.039,50); V.gd041=gd(0.041,50);
V.gd039f=V.gd039.map(f); V.gd041f=V.gd041.map(f);
V.mom=mom(0.045,0.7,30); V.momf=V.mom.map(f);
V.gd0385=gd(0.0385,100); V.gd0385f=V.gd0385.map(f);
V.momCross=(()=>{let c=0;for(let t=1;t<=10;t++)if(Math.sign(V.mom[t][1])!==Math.sign(V.mom[t-1][1]))c++;return c;})();
V.gdDiv=gd(0.1,100); V.gdDivStep=V.gdDiv.length-1; V.gdDivF=f(V.gdDiv[V.gdDiv.length-1]);
V.gd0385first=V.gd0385f.findIndex(x=>x<0.01);
V.momFirst=V.momf.findIndex(x=>x<0.01);
// ---------- backprop neuron
const sig=z=>1/(1+Math.exp(-z));
function neuron(x,w,b,y){const u=w*x,z=u+b,a=sig(z),d=a-y,L=d*d;return{u,z,a,d,L};}
const n0=neuron(1.5,0.8,-0.5,1);V.nf=n0;
const dL_dd=2*n0.d, dL_da=dL_dd, sp=n0.a*(1-n0.a), dL_dz=dL_da*sp, dL_du=dL_dz, dL_db=dL_dz, dL_dw=dL_du*1.5, dL_dx=dL_du*0.8;
V.nb={dL_dd,dL_da,sp,dL_dz,dL_du,dL_db,dL_dw,dL_dx};
V.nudge=neuron(1.5,0.801,-0.5,1);
const h=1e-5;const fd=(k)=>{const p={x:1.5,w:0.8,b:-0.5};const P={...p},M={...p};P[k]+=h;M[k]-=h;return (neuron(P.x,P.w,P.b,1).L-neuron(M.x,M.w,M.b,1).L)/(2*h);};
V.fd={w:fd('w'),b:fd('b'),x:fd('x')};V.fdRel={w:Math.abs(V.fd.w-dL_dw)/Math.abs(dL_dw),b:Math.abs(V.fd.b-dL_db)/Math.abs(dL_db),x:Math.abs(V.fd.x-dL_dx)/Math.abs(dL_dx)};
// softmax grad (1,3,0) class 2
{const z=[1,3,0];const m=Math.max(...z);const e=z.map(v=>Math.exp(v-m));const s=e.reduce((a,b)=>a+b);const p=e.map(v=>v/s);V.smg=[p[0],p[1],p[2]-1];}
// ---------- attention toy
const K=[[-1,0.2],[0.9,0.9],[0.2,-1],[-0.6,-0.6],[-0.9,0.4],[0.3,0.2]], Vv=[[-0.8,0.5],[0.9,0.7],[0.6,-0.8],[-0.5,-0.7],[-0.7,0.6],[0.2,0.1]];
function attend(q){const s=K.map(k=>(q[0]*k[0]+q[1]*k[1])/Math.SQRT2);const m=Math.max(...s);const e=s.map(v=>Math.exp(v-m));const t=e.reduce((a,b)=>a+b);const w=e.map(v=>v/t);const o=[0,0];w.forEach((wi,i)=>{o[0]+=wi*Vv[i][0];o[1]+=wi*Vv[i][1];});return{dots:K.map(k=>q[0]*k[0]+q[1]*k[1]),w,o};}
V.att05=attend([0.5,0.3]);
const dir=[0.5,0.3],nd=Math.hypot(...dir);V.q3=[3*dir[0]/nd,3*dir[1]/nd];V.att3=attend(V.q3);
V.qsat=[1.33,-2.69];V.attSat=attend(V.qsat);V.qsatLen=Math.hypot(...V.qsat);
V.q12=attend([1.2,0.9]);
// hit target: hidden q* and learner q
V.qstar=[-1.6,1.9];V.star=attend(V.qstar).o;
{let best=null;for(let a=0;a<360;a+=1)for(let r=0.2;r<=3;r+=0.02){const q=[r*Math.cos(a*Math.PI/180),r*Math.sin(a*Math.PI/180)];const o=attend(q).o;const d=Math.hypot(o[0]-V.star[0],o[1]-V.star[1]);if(Math.abs(d-0.09)<0.002&&Math.hypot(q[0]-V.qstar[0],q[1]-V.qstar[1])<0.9){if(!best||Math.hypot(q[0]-V.qstar[0],q[1]-V.qstar[1])<best.dq)best={q,o,d,dq:Math.hypot(q[0]-V.qstar[0],q[1]-V.qstar[1])};}}V.hitTry=best;}
// hull of values
function hull(P){const p=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);const lo=[],up=[];for(const q of p){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],q)<=0)lo.pop();lo.push(q);}for(const q of p.slice().reverse()){while(up.length>=2&&cr(up[up.length-2],up[up.length-1],q)<=0)up.pop();up.push(q);}return lo.slice(0,-1).concat(up.slice(0,-1));}
V.vhull=hull(Vv);
// dimension mode: d=256, 8 keys, unscaled, seed 7
{const r=mulberry32(7);const g=()=>{const u=1-r(),v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};const d=256;const q=[...Array(d)].map(g);const sc=[...Array(8)].map(()=>{let s=0;for(let i=0;i<d;i++)s+=q[i]*g();return s;});
 const sm=(s,T)=>{const m=Math.max(...s);const e=s.map(v=>Math.exp((v-m)/T));const t=e.reduce((a,b)=>a+b);return e.map(v=>v/t)};V.dimScores=sc;V.dimW=sm(sc,1);V.dimWs=sm(sc,16);}
// ---------- eval significance: pA .70 pB .72 d .10 n 500
const pA=0.70,pB=0.72,dd=0.10,n=500,delta=pB-pA;const aOnly=(dd-delta)/2,bOnly=(dd+delta)/2,both=pA-aOnly,neither=1-both-aOnly-bOnly;
V.cells={both:both*n,aOnly:aOnly*n,bOnly:bOnly*n,neither:neither*n};
V.sePaired=Math.sqrt((dd-delta**2)/n);V.seUnpaired=Math.sqrt((pA*(1-pA)+pB*(1-pB))/n);
function Phi(x){// Abramowitz-Stegun 7.1.26 is too coarse; use erf via series/continued fraction
 const t=1/(1+0.5*Math.abs(x)/Math.SQRT2*1);// placeholder not used
 return 0.5*erfc(-x/Math.SQRT2);}
function erfc(x){// Numerical Recipes erfcc, fractional error < 1.2e-7
 const z=Math.abs(x),t=1/(1+0.5*z);const r=t*Math.exp(-z*z-1.26551223+t*(1.00002368+t*(0.37409196+t*(0.09678418+t*(-0.18628806+t*(0.27886807+t*(-1.13520398+t*(1.48851587+t*(-0.82215223+t*0.17087277)))))))));return x>=0?r:2-r;}
const z975=1.959964,z80=0.841621;
const power=(se)=>Phi(delta/se-z975)+Phi(-delta/se-z975);
V.powerPaired500=power(V.sePaired);V.powerUnpaired500=power(V.seUnpaired);
V.powerCurve=[];for(let e=Math.log10(50);e<=Math.log10(20000)+1e-9;e+=0.05){const N=Math.round(10**e);V.powerCurve.push([N,power(Math.sqrt((dd-delta**2)/N)),power(Math.sqrt((pA*(1-pA)+pB*(1-pB))/N))]);}
let req=50;while(power(Math.sqrt((dd-delta**2)/req))<0.8)req++;V.reqPaired=req;let req2=50;while(power(Math.sqrt((pA*(1-pA)+pB*(1-pB))/req2))<0.8)req2++;V.reqUnpaired=req2;
// simulate reruns: discordant count D ~ Bin(n, d); B wins among discordant ~ Bin(D, bOnly/d)
function binom(r,N,p){let k=0;for(let i=0;i<N;i++)if(r()<p)k++;return k;}
function reruns(N,R,seed){const r=mulberry32(seed);const out=[];for(let i=0;i<R;i++){const D=binom(r,N,dd);const B=binom(r,D,bOnly/dd);out.push((B-(D-B))/N);}return out;}
V.re=reruns(500,2000,11);V.reAhead=V.re.filter(x=>x>0).length;V.reTie=V.re.filter(x=>x===0).length;
{const m=V.re.reduce((a,b)=>a+b)/V.re.length;V.reMean=m;V.reSd=Math.sqrt(V.re.reduce((a,b)=>a+(b-m)**2,0)/(V.re.length-1));}
// histogram bins of 0.4 points from -4 to 8
V.bins=[];for(let lo=-4.0;lo<8;lo+=0.4){const c=V.re.filter(x=>x*100>=lo-1e-9&&x*100<lo+0.4-1e-9).length;V.bins.push([+lo.toFixed(1),c]);}
V.binsOut=V.re.filter(x=>x*100<-4||x*100>=8).length;
// achieved power at reqPaired by simulation: fraction of reruns whose paired 95% CI excludes zero (two-sided)
{const r=reruns(V.reqPaired,2000,12);const se=Math.sqrt((dd-delta**2)/V.reqPaired);V.simPower=r.filter(x=>Math.abs(x)/se>z975).length/2000;}
// many variants: 20 variants with true gap 0, paired vs baseline, pBase .70, d .10, n 500, seed 5
{const r=mulberry32(1);const out=[];for(let k=0;k<20;k++){const D=binom(r,500,0.1);const B=binom(r,D,0.5);const diff=(B-(D-B))/500;const se=Math.sqrt(0.1/500);out.push([diff,diff-1.96*se,diff+1.96*se,Math.abs(diff)/se>z975]);}V.many=out;V.manySig=out.filter(x=>x[3]&&x[0]>0).length;V.manySigAny=out.filter(x=>x[3]).length;}
// coin flip SD for 50
V.coinSd=Math.sqrt(50*0.25);
module.exports=V;
if(require.main===module){const show=(k,v)=>console.log(k,JSON.stringify(v,(kk,x)=>typeof x==='number'?+x.toPrecision(6):x));
 for(const k of ['gd05f','momCross','gdDivStep','gdDivF','gd0385first','momFirst','nf','nb','nudge','fdRel','smg','att05','q3','att3','attSat','qsatLen','q12','star','hitTry','vhull','dimW','dimWs','cells','sePaired','seUnpaired','powerPaired500','powerUnpaired500','reqPaired','reqUnpaired','reAhead','reTie','reMean','reSd','bins','binsOut','simPower','manySig','manySigAny','coinSd'])show(k,V[k]);
 show('gd039 50',V.gd039[50]);show('gd039 f50',V.gd039f[50]);show('gd041 50',V.gd041[50]);show('gd041 f50',V.gd041f[50]);show('mom30',V.mom[30]);show('momf30',V.momf[30]);show('gd05 pts',V.gd05);show('dimScores',V.dimScores);show('many',V.many);}
