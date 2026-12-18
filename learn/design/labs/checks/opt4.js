const rosen = { f:(x,y)=>(1-x)**2+100*(y-x*x)**2, g:(x,y)=>[-2*(1-x)-400*x*(y-x*x), 200*(y-x*x)] }
const bowl = { f:(x,y)=>0.5*(x*x+50*y*y), g:(x,y)=>[x,50*y] }
function traj(surf, opt, p, x0, steps){
  let x=x0[0], y=x0[1], b=[0,0], m=[0,0], v=[0,0]; const fs=[surf.f(x,y)], pts=[[x,y]];
  for(let t=1;t<=steps;t++){ const g=surf.g(x,y);
    if(opt==='gd'){ x-=p.lr*g[0]; y-=p.lr*g[1]; }
    else if(opt==='momentum'){ b=[p.beta*b[0]+g[0], p.beta*b[1]+g[1]]; x-=p.lr*b[0]; y-=p.lr*b[1]; }
    else if(opt==='nesterov'){ b=[p.beta*b[0]+g[0], p.beta*b[1]+g[1]]; x-=p.lr*(g[0]+p.beta*b[0]); y-=p.lr*(g[1]+p.beta*b[1]); }
    else if(opt==='rmsprop'){ v=[p.alpha*v[0]+(1-p.alpha)*g[0]**2, p.alpha*v[1]+(1-p.alpha)*g[1]**2]; x-=p.lr*g[0]/(Math.sqrt(v[0])+1e-8); y-=p.lr*g[1]/(Math.sqrt(v[1])+1e-8); }
    else if(opt==='adam'){ m=[p.b1*m[0]+(1-p.b1)*g[0], p.b1*m[1]+(1-p.b1)*g[1]]; v=[p.b2*v[0]+(1-p.b2)*g[0]**2, p.b2*v[1]+(1-p.b2)*g[1]**2];
      const c1=1-p.b1**t, c2=1-p.b2**t; x-=p.lr*(m[0]/c1)/(Math.sqrt(v[0]/c2)+1e-8); y-=p.lr*(m[1]/c1)/(Math.sqrt(v[1]/c2)+1e-8);}
    fs.push(surf.f(x,y)); pts.push([x,y]); if(!isFinite(fs[t])) break; }
  return {fs,pts}; }
const settledBy=(fs,N,target,win)=>{ if(fs.length<=N) return false; for(let k=N-win;k<=N;k++) if(!(fs[k]<target)) return false; return true; };
const lrs=[]; for(let e=-4;e<=0.5;e+=0.005) lrs.push(+(10**e).toPrecision(3));
const opts=[['gd','gd',{}],['mom.9','momentum',{beta:0.9}],['nest.9','nesterov',{beta:0.9}],['rms.99','rmsprop',{alpha:0.99}],['adam','adam',{b1:0.9,b2:0.999}]];
for (const N of [300,500,1000]) { const r={}; for(const [n,o,e] of opts){ const ok=lrs.filter(lr=>settledBy(traj(rosen,o,{lr,...e},[-1.5,2],N).fs,N,1e-3,20)); r[n]=ok.length?`${ok[0]}..${ok[ok.length-1]}`:'none'; } console.log('rosen settle N',N,r); }
// GD min steps on bowl kappa 50 from (-4,1) final f<0.01
for (let N=60;N<=100;N++){ const ok=lrs.filter(lr=>traj(bowl,'gd',{lr},[-4,1],N).fs[N]<0.01); if(ok.length){ console.log('gd bowl min N',N,ok[0],ok[ok.length-1]); break; } }
// 30-step challenge with PyTorch nesterov form
for (const beta of [0.5,0.6,0.7,0.8,0.9]) { const ok=lrs.filter(lr=>traj(bowl,'nesterov',{lr,beta},[-4,1],30).fs[30]<0.01); console.log('nest',beta, ok.length?`${ok[0]}..${ok[ok.length-1]}`:'none'); }
for (const beta of [0.5,0.6,0.7,0.8,0.9]) { const ok=lrs.filter(lr=>traj(bowl,'momentum',{lr,beta},[-4,1],30).fs[30]<0.01); console.log('mom',beta, ok.length?`${ok[0]}..${ok[ok.length-1]}`:'none'); }
// wireframe values: momentum beta .7 lr .045 on bowl, f at steps
{ const r=traj(bowl,'momentum',{lr:0.045,beta:0.7},[-4,1],30); console.log('mom .7 .045', r.fs.filter((_,i)=>i%5===0).map(v=>v.toPrecision(3)).join(' '), 'f30', r.fs[30]); }
{ const r=traj(bowl,'gd',{lr:0.038},[-4,1],30); console.log('gd .038', r.fs.filter((_,i)=>i%5===0).map(v=>v.toPrecision(3)).join(' '), r.pts[30]); }
{ const r=traj(bowl,'adam',{lr:0.3,b1:0.9,b2:0.999},[-4,1],30); console.log('adam .3', r.fs.filter((_,i)=>i%5===0).map(v=>v.toPrecision(3)).join(' ')); }
{ const r=traj(rosen,'adam',{lr:0.02,b1:0.9,b2:0.999},[-1.5,2],500); console.log('rosen adam .02', [0,50,100,200,300,400,500].map(i=>r.fs[i].toPrecision(3)).join(' ')); }
{ const r=traj(rosen,'momentum',{lr:0.002,beta:0.9},[-1.5,2],500); console.log('rosen mom .002', [0,10,20,37,50,100,200,300,400,500].map(i=>r.fs[i].toPrecision(3)+'@'+r.pts[i].map(v=>v.toFixed(3))).join(' ')); }
