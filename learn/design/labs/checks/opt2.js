const ravineUV = (kappa, deg) => { const t = deg*Math.PI/180, c=Math.cos(t), s=Math.sin(t);
  const toUV=(x,y)=>[c*x+s*y, -s*x+c*y]; const fromUV=(u,v)=>[c*u - s*v, s*u + c*v];
  return { f:(x,y)=>{const [u,v]=toUV(x,y); return 0.5*(u*u+kappa*v*v)},
           g:(x,y)=>{const [u,v]=toUV(x,y); return fromUV(u, kappa*v)}, fromUV } }
const rosen = { f:(x,y)=>(1-x)**2+100*(y-x*x)**2, g:(x,y)=>[-2*(1-x)-400*x*(y-x*x), 200*(y-x*x)] }
function traj(surf, opt, p, x0, steps){
  let x=x0[0], y=x0[1], vx=0, vy=0, mx=0,my=0,sx=0,sy=0; const fs=[surf.f(x,y)];
  for(let t=1;t<=steps;t++){
    let g;
    if(opt==='nesterov'){ g=surf.g(x+p.beta*vx, y+p.beta*vy); vx=p.beta*vx - p.lr*g[0]; vy=p.beta*vy - p.lr*g[1]; x+=vx; y+=vy; }
    else { g=surf.g(x,y);
    if(opt==='gd'){ x-=p.lr*g[0]; y-=p.lr*g[1]; }
    else if(opt==='momentum'){ vx=p.beta*vx + g[0]; vy=p.beta*vy+g[1]; x-=p.lr*vx; y-=p.lr*vy; }
    else if(opt==='adam'){ mx=p.b1*mx+(1-p.b1)*g[0]; my=p.b1*my+(1-p.b1)*g[1]; sx=p.b2*sx+(1-p.b2)*g[0]**2; sy=p.b2*sy+(1-p.b2)*g[1]**2;
      const mhx=mx/(1-p.b1**t), mhy=my/(1-p.b1**t), shx=sx/(1-p.b2**t), shy=sy/(1-p.b2**t);
      x-=p.lr*mhx/(Math.sqrt(shx)+1e-8); y-=p.lr*mhy/(Math.sqrt(shy)+1e-8);} }
    fs.push(surf.f(x,y));
  }
  return fs;
}
const finalBelow=(fs,N,target)=>fs[N]<target;
const lrs=[]; for(let e=-4;e<=0.5;e+=0.01) lrs.push(+(10**e).toPrecision(3));
for (const deg of [0,45]) {
  const s=ravineUV(50,deg); const x0=s.fromUV(-4,1);
  console.log('deg',deg,'x0',x0.map(v=>v.toFixed(3)),'f0',s.f(...x0));
  const report=(name,opt,extra)=>{ const ok=lrs.filter(lr=>finalBelow(traj(s,opt,{lr,...extra},x0,30),30,0.01)); console.log(' ',name, ok.length? `${ok[0]}..${ok[ok.length-1]} (${ok.length})`:'none'); };
  report('gd','gd',{});
  for(const beta of [0.5,0.6,0.7,0.8,0.9,0.95]) report('mom '+beta,'momentum',{beta});
  for(const beta of [0.7,0.8,0.9]) report('nest '+beta,'nesterov',{beta});
  report('adam','adam',{b1:0.9,b2:0.999});
  // adam within 100/300 steps
  for (const N of [100,300]) { const ok=lrs.filter(lr=>traj(s,'adam',{lr,b1:0.9,b2:0.999},x0,N)[N]<0.01); console.log('  adam N',N, ok.length?`${ok[0]}..${ok[ok.length-1]}`:'none'); }
  for (const N of [100]) { const ok=lrs.filter(lr=>traj(s,'gd',{lr},x0,N)[N]<0.01); console.log('  gd N',N, ok.length?`${ok[0]}..${ok[ok.length-1]}`:'none'); }
}
// rosenbrock final-step criterion
const x0=[-1.5,2];
for (const N of [200,500,1000,2000]) {
  const r={};
  for (const [name,opt,extra] of [['gd','gd',{}],['mom.9','momentum',{beta:0.9}],['nest.9','nesterov',{beta:0.9}],['adam','adam',{b1:0.9,b2:0.999}]]) {
    const ok=lrs.filter(lr=>traj(rosen,opt,{lr,...extra},x0,N)[N]<1e-3); r[name]=ok.length?`${ok[0]}..${ok[ok.length-1]} (${ok.length})`:'none';
  }
  console.log('rosen N',N,r);
}
// GD on rosen: steps to f<1e-3 staying below with lr 0.001, 0.002
for (const lr of [0.0005,0.001,0.0015,0.002]) { const fs=traj(rosen,'gd',{lr},x0,20000); let last=-1; for(let i=fs.length-1;i>=0;i--){ if(fs[i]>=1e-3){last=i;break;} } console.log('gd lr',lr,'stays below after',last+1, 'f20000',fs[20000]); }
