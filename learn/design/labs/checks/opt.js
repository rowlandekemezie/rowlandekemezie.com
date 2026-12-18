// Surfaces
const ravine = (kappa, deg) => { const t = deg*Math.PI/180, c=Math.cos(t), s=Math.sin(t);
  return { f:(x,y)=>{const u=c*x+s*y, v=-s*x+c*y; return 0.5*(u*u+kappa*v*v)},
           g:(x,y)=>{const u=c*x+s*y, v=-s*x+c*y; const gu=u, gv=kappa*v; return [c*gu - s*gv, s*gu + c*gv]} } }
const rosen = { f:(x,y)=>(1-x)**2+100*(y-x*x)**2, g:(x,y)=>[-2*(1-x)-400*x*(y-x*x), 200*(y-x*x)] }
function run(surf, opt, p, x0, steps, target){
  let x=x0[0], y=x0[1], vx=0, vy=0, mx=0,my=0,sx=0,sy=0;
  for(let t=1;t<=steps;t++){
    let g;
    if(opt==='nesterov'){ g=surf.g(x+p.beta*vx, y+p.beta*vy); vx=p.beta*vx - p.lr*g[0]; vy=p.beta*vy - p.lr*g[1]; x+=vx; y+=vy; }
    else { g=surf.g(x,y);
    if(opt==='gd'){ x-=p.lr*g[0]; y-=p.lr*g[1]; }
    else if(opt==='momentum'){ vx=p.beta*vx + g[0]; vy=p.beta*vy+g[1]; x-=p.lr*vx; y-=p.lr*vy; }
    else if(opt==='rmsprop'){ sx=p.rho*sx+(1-p.rho)*g[0]**2; sy=p.rho*sy+(1-p.rho)*g[1]**2; x-=p.lr*g[0]/(Math.sqrt(sx)+1e-8); y-=p.lr*g[1]/(Math.sqrt(sy)+1e-8);}
    else if(opt==='adam'){ mx=p.b1*mx+(1-p.b1)*g[0]; my=p.b1*my+(1-p.b1)*g[1]; sx=p.b2*sx+(1-p.b2)*g[0]**2; sy=p.b2*sy+(1-p.b2)*g[1]**2;
      const mhx=mx/(1-p.b1**t), mhy=my/(1-p.b1**t), shx=sx/(1-p.b2**t), shy=sy/(1-p.b2**t);
      x-=p.lr*mhx/(Math.sqrt(shx)+1e-8); y-=p.lr*mhy/(Math.sqrt(shy)+1e-8);} }
    const f=surf.f(x,y); if(!isFinite(f)) return {steps:Infinity, diverged:t};
    if(f<target) return {steps:t, f};
  }
  return {steps:Infinity, f:surf.f(x,y)};
}
const lrs = []; for(let e=-4;e<=0.3;e+=0.02) lrs.push(10**e);
function best(surf, opt, extra, x0, steps, target){
  let b={steps:Infinity}; for(const lr of lrs){ const r=run(surf,opt,{lr,...extra},x0,steps,target); if(r.steps<b.steps) b={...r, lr}; } return b; }
for (const deg of [0,45]) {
  const s = ravine(50,deg);
  // start point in rotated coords u=-4, v=1? choose x0 such that f0 moderate
  const x0=[-4,1.0];
  console.log('ravine k=50 deg',deg,'f0',s.f(...x0).toFixed(2));
  console.log(' gd', best(s,'gd',{},x0,30,0.01));
  for (const beta of [0.5,0.6,0.7,0.8,0.9]) console.log(' momentum beta',beta, best(s,'momentum',{beta},x0,30,0.01));
  console.log(' nesterov 0.9', best(s,'nesterov',{beta:0.9},x0,30,0.01));
  console.log(' adam', best(s,'adam',{b1:0.9,b2:0.999},x0,30,0.01));
  console.log(' rmsprop', best(s,'rmsprop',{rho:0.9},x0,30,0.01));
  // GD best within 1000 steps
  console.log(' gd 1000', best(s,'gd',{},x0,1000,0.01));
}
const x0=[-1.5,2];
console.log('rosen f0', rosen.f(...x0));
for (const N of [100,200,500,1000,5000]) {
 console.log('N',N,'gd',best(rosen,'gd',{},x0,N,1e-3).steps, 'mom.9',best(rosen,'momentum',{beta:0.9},x0,N,1e-3).steps,'nest.9',best(rosen,'nesterov',{beta:0.9},x0,N,1e-3).steps,'adam',best(rosen,'adam',{b1:0.9,b2:0.999},x0,N,1e-3).steps, 'rms', best(rosen,'rmsprop',{rho:0.9},x0,N,1e-3).steps);
}
console.log(best(rosen,'adam',{b1:0.9,b2:0.999},x0,500,1e-3));
console.log(best(rosen,'momentum',{beta:0.9},x0,500,1e-3));
console.log(best(rosen,'gd',{},x0,5000,1e-3));
