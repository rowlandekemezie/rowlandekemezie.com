const softmax=(z,T=1)=>{const m=Math.max(...z.map(v=>v/T)); const e=z.map(v=>Math.exp(v/T-m)); const s=e.reduce((a,b)=>a+b); return e.map(v=>v/s)};
// flat: 40 tokens zipf exponent 0.6 ; peaked: one dominant
const flat=Array.from({length:40},(_,i)=>-0.6*Math.log(i+1)); 
const peaked=[4.2, 1.3, 0.6, 0.2, ...Array.from({length:36},(_,i)=>-0.5-0.08*i)];
for (const [n,z] of [['flat',flat],['peaked',peaked]]) { const p=softmax(z); const srt=[...p].sort((a,b)=>b-a); let c=0,k90=0; for(const v of srt){c+=v;k90++; if(c>=0.9) break;} console.log(n,'pmax',srt[0].toFixed(3),'p2',srt[1].toFixed(3),'k for 90%',k90,'H bits',(-p.reduce((a,v)=>a+v*Math.log2(v),0)).toFixed(2));
  for (const T of [0.5,0.7,1.0,1.5]) { const q=softmax(z,T); console.log('  T',T,'pmax',Math.max(...q).toFixed(3),'H',(-q.reduce((a,v)=>a+v*Math.log2(v),0)).toFixed(2)); }
  // min-p 0.1 kept count
  for (const mp of [0.05,0.1,0.2]) console.log('  minp',mp,'kept',p.filter(v=>v>=mp*srt[0]).length,'mass',p.filter(v=>v>=mp*srt[0]).reduce((a,b)=>a+b,0).toFixed(3));
  for (const tp of [0.8,0.9,0.95]) { let c=0,k=0; for(const v of srt){ c+=v; k++; if(c>=tp) break;} console.log('  topp',tp,'kept',k,'mass',c.toFixed(3)); }
}
console.log('logits peaked first 4', peaked.slice(0,4));
