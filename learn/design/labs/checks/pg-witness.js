function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function run(means,sigma,offset,lr,baseline,seed,updates=100,B=8){const rnd=mulberry32(seed);const g=()=>{const u=1-rnd(),v=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};let th=[0,0,0];let first=null;
 const soft=()=>{const m=Math.max(...th);const e=th.map(x=>Math.exp(x-m));const s=e.reduce((a,b)=>a+b);return e.map(x=>x/s)};
 for(let u=1;u<=updates;u++){const pi=soft();const samples=[];for(let k=0;k<B;k++){const r0=rnd();let a=0,c=pi[0];while(r0>c&&a<2){a++;c+=pi[a];}samples.push([a,offset+means[a]+sigma*g()]);}
  const bl=baseline==='batch'?samples.reduce((x,y)=>x+y[1],0)/B:0;const grad=[0,0,0];for(const [a,r] of samples)for(let i=0;i<3;i++)grad[i]+=(r-bl)*((i===a?1:0)-pi[i])/B;
  th=th.map((x,i)=>x+lr*grad[i]);if(first===null&&soft()[0]>=0.9)first=u;}
 return {p:soft(),first};}
const res=[];for(let s=1;s<=10;s++)res.push(run([1,.7,.4],.5,5,1,'batch',s));
console.log(res.map(r=>[r.p[0].toFixed(3),r.first]));
const f=res.map(r=>r.first).sort((a,b)=>a-b);console.log('median first',(f[4]+f[5])/2);
