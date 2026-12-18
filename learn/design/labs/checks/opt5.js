const ravineUV = (kappa, deg) => { const t = deg*Math.PI/180, c=Math.cos(t), s=Math.sin(t);
  const toUV=(x,y)=>[c*x+s*y, -s*x+c*y]; const fromUV=(u,v)=>[c*u - s*v, s*u + c*v];
  return { f:(x,y)=>{const [u,v]=toUV(x,y); return 0.5*(u*u+kappa*v*v)}, g:(x,y)=>{const [u,v]=toUV(x,y); return fromUV(u, kappa*v)}, fromUV } }
function adam(s,lr,x0,N){ let [x,y]=x0, m=[0,0], v=[0,0]; const fs=[s.f(x,y)]; for(let t=1;t<=N;t++){ const g=s.g(x,y); m=[.9*m[0]+.1*g[0],.9*m[1]+.1*g[1]]; v=[.999*v[0]+.001*g[0]**2,.999*v[1]+.001*g[1]**2]; const c1=1-.9**t,c2=1-.999**t; x-=lr*(m[0]/c1)/(Math.sqrt(v[0]/c2)+1e-8); y-=lr*(m[1]/c1)/(Math.sqrt(v[1]/c2)+1e-8); fs.push(s.f(x,y)); } return fs; }
const settle=(fs,target,win=20)=>{ for(let t=0;t+win<fs.length;t++){ let ok=true; for(let k=t;k<=t+win;k++) if(!(fs[k]<target)){ok=false;break;} if(ok) return t;} return Infinity; };
for (const lr of [0.03,0.05,0.08,0.1,0.2]) { const r=[0,45].map(d=>{const s=ravineUV(1000,d); return settle(adam(s,lr,s.fromUV(-4,1),3000),0.01)}); console.log('adam lr',lr,'0deg',r[0],'45deg',r[1]); }
// GD and momentum at kappa 1000 
// bowl k50 GD lr .05 v coordinate after steps
let v=1; const seq=[v]; for(let i=0;i<10;i++){ v*=1-0.05*50; seq.push(v);} console.log('v seq lr .05', seq.map(x=>x.toFixed(2)).join(' '));
let u=-4,vv=1; for(let i=0;i<50;i++){u*=1-0.039; vv*=1-0.039*50;} console.log('after 50 at .039 u',u.toFixed(3),'v',vv.toFixed(4));
// f at 10 steps lr .05
{ let u=-4,v=1; for(let i=0;i<10;i++){u*=0.95; v*=-1.5;} console.log('f10', 0.5*(u*u+50*v*v)); }
// momentum .7 .045 any-step first below .01
{ let x=-4,y=1,b=[0,0]; for(let t=1;t<=30;t++){ const g=[x,50*y]; b=[.7*b[0]+g[0], .7*b[1]+g[1]]; x-=.045*b[0]; y-=.045*b[1]; const f=0.5*(x*x+50*y*y); if(f<0.01){console.log('mom first below .01 at',t); break;} } }
// saddle: grad at (-2,0)
// regression raw kappa
