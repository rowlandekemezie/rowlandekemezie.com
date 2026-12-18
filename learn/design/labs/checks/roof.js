const gpus={H100:{peak:989e12,bw:3.35e12,mem:80e9},A100:{peak:312e12,bw:2.039e12,mem:80e9},L4:{peak:121e12,bw:0.3e12,mem:24e9}};
const m8={L:32,d:4096,h:32,kv:8,dh:128,ff:14336,V:128256,tied:false};
const m70={L:80,d:8192,h:64,kv:8,dh:128,ff:28672,V:128256,tied:false};
function params(m){ const attn=m.d*(m.h*m.dh) + 2*m.d*(m.kv*m.dh) + (m.h*m.dh)*m.d; const mlp=3*m.d*m.ff; const norms=2*m.d; const layer=attn+mlp+norms; const emb=m.V*m.d; const head=m.tied?0:m.V*m.d; return {layer, total:m.L*layer+emb+head+m.d, matmul:m.L*(attn+mlp)+m.V*m.d}; }
for (const [n,m] of [['8B',m8],['70B',m70]]) { const p=params(m); console.log(n,'total',(p.total/1e9).toFixed(3),'B matmul',(p.matmul/1e9).toFixed(3),'kv/token bytes',2*m.L*m.kv*m.dh*2); }
function decode(m,g,b,ctx,wb=2,kvb=2){ const p=params(m); const flopsTok=2*p.matmul+4*m.L*ctx*(m.h*m.dh); const kvTok=2*m.L*m.kv*m.dh*kvb; const bytes=wb*p.matmul+b*ctx*kvTok; const flops=b*flopsTok; const I=flops/bytes; const t=Math.max(flops/g.peak, bytes/g.bw); return {I, t, tps:b/t, mem: wb*p.total + b*ctx*kvTok}; }
const g=gpus.H100; console.log('ridge H100',g.peak/g.bw,'A100',gpus.A100.peak/gpus.A100.bw,'L4',gpus.L4.peak/gpus.L4.bw);
for (const ctx of [512,2048,8192,32768]) { const row=[]; for (const b of [1,8,32,64,128,256,512]) { const r=decode(m8,g,b,ctx); row.push(`b${b}:I=${r.I.toFixed(1)},${(r.mem/1e9).toFixed(0)}GB,${r.tps.toFixed(0)}t/s`);} console.log('8B ctx',ctx,row.join(' | ')); }
// limit intensity as b->inf
for (const ctx of [512,2048,8192,32768]) { const p=params(m8); const lim=(2*p.matmul+4*m8.L*ctx*4096)/(ctx*2*m8.L*m8.kv*m8.dh*2); console.log('limit I ctx',ctx,lim.toFixed(1)); }
// smallest batch compute-bound at ctx 512 on H100
for (const ctx of [128,512,1024]) { let b=1; while(decode(m8,g,b,ctx).I<g.peak/g.bw && b<100000) b++; console.log('ctx',ctx,'min compute-bound batch',b, 'mem', (decode(m8,g,b,ctx).mem/1e9).toFixed(1)); }
// batch 1 tokens/s 8B H100 ctx 512
console.log('b1 ctx512', decode(m8,g,1,512)); 
// prefill intensity: prompt of P tokens, b=1: flops=P*2*matmul + attention ~ 2*L*P^2*d ; bytes = weights + KV write
function prefill(m,g,P){ const p=params(m); const flops=P*2*p.matmul+2*m.L*P*P*(m.h*m.dh); const bytes=2*p.matmul+P*2*m.L*m.kv*m.dh*2; return {I:flops/bytes, t:Math.max(flops/g.peak,bytes/g.bw)}; }
for (const P of [16,128,512,2048]) console.log('prefill P',P, prefill(m8,g,P));
// 70B on 2xH100 (TP2) memory
const p70=params(m70); console.log('70B weights bf16 GB',(2*p70.total/1e9).toFixed(1),'int8',(p70.total/1e9).toFixed(1),'int4',(0.5*p70.total/1e9).toFixed(1));
// max batch for 8B at 8k ctx on H100 80GB bf16 (leave 10% for activations)
{ const p=params(m8); const kvTok=2*32*8*128*2; const free=0.9*80e9-2*p.total; console.log('8B free GB',(free/1e9).toFixed(1),'max seqs at 8k', Math.floor(free/(8192*kvTok)), 'fp8 kv', Math.floor(free/(8192*kvTok/2))); }
// matmul intensity
const mm=(M,N,K,bytes=2)=>2*M*N*K/(bytes*(M*K+K*N+M*N)); console.log('matmul 4096^3', mm(4096,4096,4096), '1x4096x4096',mm(1,4096,4096),'elementwise add', 1/(3*2));
