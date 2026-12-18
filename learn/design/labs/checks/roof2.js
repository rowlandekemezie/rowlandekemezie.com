const g={peak:989e12,bw:3.35e12,mem:80e9};
const m={L:32,d:4096,h:32,kv:8,dh:128,ff:14336,V:128256};
const matmul=7.505e9, total=8.030e9;
function decode(b,ctx,wb,kvb){ const flopsTok=2*matmul+4*m.L*ctx*4096; const kvTok=2*m.L*m.kv*m.dh*kvb; const bytes=wb*matmul+b*ctx*kvTok; const t=Math.max(b*flopsTok/g.peak, bytes/g.bw); return {tps:b/t, mem: wb*total + b*ctx*kvTok, I:b*flopsTok/bytes}; }
for (const [wn,wb] of [['bf16',2],['fp8',1],['int4',0.5]]) for (const [kn,kvb] of [['bf16',2],['fp8',1]]) {
  let best={tps:0}; for(let b=1;b<=2000;b++){ const r=decode(b,8192,wb,kvb); if(r.mem<=0.9*g.mem && r.tps>best.tps) best={...r,b}; }
  console.log('w',wn,'kv',kn,'best b',best.b,'tps',best.tps.toFixed(0),'mem',(best.mem/1e9).toFixed(1),'I',best.I.toFixed(1));
}
console.log('ctx* =', (2*matmul/131072)/(g.peak/g.bw - 4*m.L*4096/131072));
