function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const rnd=mulberry32(11); const gauss=()=>{const u=1-rnd(),v=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};
const R=512, C=512; const W=new Float64Array(R*C); for(let i=0;i<R*C;i++) W[i]=gauss()*0.02;
const nOut=Math.round(0.001*R*C); for(let k=0;k<nOut;k++){ const i=Math.floor(rnd()*R*C); W[i]=(rnd()<0.5?-1:1)*0.02*(10+10*rnd()); }
function quant(W, bits, gran, group, keepOutliers){
  const qmax=2**(bits-1)-1; const out=new Float64Array(W.length); const mask=new Uint8Array(W.length); let extraBits=0;
  if(keepOutliers){ const idx=[...W.keys()].sort((a,b)=>Math.abs(W[b])-Math.abs(W[a])).slice(0,Math.round(keepOutliers*W.length)); for(const i of idx){mask[i]=1; out[i]=W[i];} extraBits=idx.length*(16+32); }
  const groups=[]; if(gran==='tensor') groups.push([...W.keys()]); else if(gran==='row'){ for(let r=0;r<R;r++) groups.push(Array.from({length:C},(_,c)=>r*C+c)); } else { for(let r=0;r<R;r++) for(let c0=0;c0<C;c0+=group) groups.push(Array.from({length:group},(_,c)=>r*C+c0+c)); }
  for(const g of groups){ let mx=0; for(const i of g) if(!mask[i]) mx=Math.max(mx,Math.abs(W[i])); const s=mx/qmax||1; for(const i of g) if(!mask[i]) out[i]=Math.max(-qmax,Math.min(qmax,Math.round(W[i]/s)))*s; }
  extraBits+=groups.length*16; let se=0,sw=0; for(let i=0;i<W.length;i++){ se+=(W[i]-out[i])**2; sw+=W[i]**2; }
  return {sqnr:10*Math.log10(sw/se), bpw: bits + extraBits/W.length};
}
for (const bits of [8,4,3]) for (const [gran,group] of [['tensor',0],['row',0],['group',128],['group',64],['group',32]]) for (const ko of [0,0.001]) { const r=quant(W,bits,gran,group,ko); console.log(bits,gran,group,'keep',ko,'SQNR',r.sqnr.toFixed(1),'dB bpw',r.bpw.toFixed(3)); }
