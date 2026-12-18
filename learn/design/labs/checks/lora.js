// LoRA: power-law spectrum smallest rank for <=10% rel error; Gaussian 128x128 via one-sided Jacobi
function relErr(s,r){let t=0,a=0;for(let i=0;i<s.length;i++){a+=s[i]*s[i];if(i>=r)t+=s[i]*s[i];}return Math.sqrt(t/a);}
const n=128;const pl=[...Array(n)].map((_,i)=>Math.pow(i+1,-1.5));
for(let r=1;r<=12;r++)console.log('power-law r',r,relErr(pl,r).toFixed(4));
let seed=1;function rnd(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}
function gauss(){let u=rnd(),v=rnd();return Math.sqrt(-2*Math.log(u+1e-300))*Math.cos(2*Math.PI*v);}
function svdVals(M){ // one-sided Jacobi on columns, M n x n array of Float64Array rows -> copy as columns
 const A=[];for(let j=0;j<n;j++){A.push(new Float64Array(n));for(let i=0;i<n;i++)A[j][i]=M[i][j];}
 const t0=Date.now();let sweeps=0;
 for(;sweeps<30;sweeps++){let off=0;
  for(let p=0;p<n-1;p++)for(let q=p+1;q<n;q++){const a=A[p],b=A[q];let al=0,be=0,ga=0;for(let i=0;i<n;i++){al+=a[i]*a[i];be+=b[i]*b[i];ga+=a[i]*b[i];}
   if(Math.abs(ga)<=1e-15*Math.sqrt(al*be))continue;off=Math.max(off,Math.abs(ga)/Math.sqrt(al*be));
   const z=(be-al)/(2*ga);const t=Math.sign(z||1)/(Math.abs(z)+Math.sqrt(1+z*z));const c=1/Math.sqrt(1+t*t),s=c*t;
   for(let i=0;i<n;i++){const x=a[i],y=b[i];a[i]=c*x-s*y;b[i]=s*x+c*y;}}
  if(off<1e-12)break;}
 const s=A.map(col=>Math.sqrt(col.reduce((u,v)=>u+v*v,0))).sort((x,y)=>y-x);return {s,ms:Date.now()-t0,sweeps};}
const G=[...Array(n)].map(()=>[...Array(n)].map(gauss));
const g=svdVals(G);console.log('gauss jacobi ms',g.ms,'sweeps',g.sweeps);
for(const r of [8,16,32,64,90,100,110,115,120])console.log('gauss r',r,relErr(g.s,r).toFixed(4));
let rr=0;while(relErr(g.s,rr)>0.1)rr++;console.log('gauss smallest r<=10%',rr);
// rank4 + noise: U diag(10,8,6,4) V^T + 0.05*gauss ... use random low rank product
const L=[...Array(n)].map(()=>new Float64Array(n));
const u=[...Array(4)].map(()=>[...Array(n)].map(gauss)),v=[...Array(4)].map(()=>[...Array(n)].map(gauss));
const w=[4,3,2,1];for(let i=0;i<n;i++)for(let j=0;j<n;j++){let x=0;for(let k=0;k<4;k++)x+=w[k]*u[k][i]*v[k][j]/n;L[i][j]=x+0.02*gauss()/Math.sqrt(n)*Math.sqrt(n)*0.05;}
const l=svdVals(L);for(let r=1;r<=6;r++)console.log('lowrank r',r,relErr(l.s,r).toFixed(4));
console.log('lora params 128 r8',8*256,'of',128*128,(8*256/16384*100).toFixed(1)+'%');
