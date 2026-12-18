const ravineUV = (kappa, deg) => { const t = deg*Math.PI/180, c=Math.cos(t), s=Math.sin(t);
  const toUV=(x,y)=>[c*x+s*y, -s*x+c*y]; const fromUV=(u,v)=>[c*u - s*v, s*u + c*v];
  return { f:(x,y)=>{const [u,v]=toUV(x,y); return 0.5*(u*u+kappa*v*v)}, g:(x,y)=>{const [u,v]=toUV(x,y); return fromUV(u, kappa*v)}, fromUV } }
function traj(surf, opt, p, x0, steps){
  let x=x0[0], y=x0[1], vx=0, vy=0, mx=0,my=0,sx=0,sy=0; const fs=[surf.f(x,y)];
  for(let t=1;t<=steps;t++){ const g=surf.g(x,y);
    if(opt==='gd'){ x-=p.lr*g[0]; y-=p.lr*g[1]; }
    else if(opt==='momentum'){ vx=p.beta*vx + g[0]; vy=p.beta*vy+g[1]; x-=p.lr*vx; y-=p.lr*vy; }
    else if(opt==='adam'){ mx=p.b1*mx+(1-p.b1)*g[0]; my=p.b1*my+(1-p.b1)*g[1]; sx=p.b2*sx+(1-p.b2)*g[0]**2; sy=p.b2*sy+(1-p.b2)*g[1]**2;
      const mhx=mx/(1-p.b1**t), mhy=my/(1-p.b1**t), shx=sx/(1-p.b2**t), shy=sy/(1-p.b2**t);
      x-=p.lr*mhx/(Math.sqrt(shx)+1e-8); y-=p.lr*mhy/(Math.sqrt(shy)+1e-8);}
    fs.push(surf.f(x,y)); }
  return fs; }
const settle=(fs,target,win=20)=>{ for(let t=0;t+win<fs.length;t++){ let ok=true; for(let k=t;k<=t+win;k++) if(!(fs[k]<target)){ok=false;break;} if(ok) return t;} return Infinity; };
const lrs=[]; for(let e=-4;e<=0.5;e+=0.02) lrs.push(+(10**e).toPrecision(3));
for (const kappa of [50, 1000]) for (const deg of [0,15,45]) {
  const s=ravineUV(kappa,deg); const x0=s.fromUV(-4,1);
  const bestOf=(opt,extra)=>{ let b={t:Infinity}; for(const lr of lrs){ const t=settle(traj(s,opt,{lr,...extra},x0,3000),0.01); if(t<b.t) b={t,lr}; } return b; };
  console.log('kappa',kappa,'deg',deg,'gd',bestOf('gd',{}),'mom.9',bestOf('momentum',{beta:0.9}),'adam',bestOf('adam',{b1:0.9,b2:0.999}));
}
