// FSRS-4.5 and FSRS-5 default params: min reviews (all Good) keeping R>=0.85 for 60 days after first study at day 0
const F=19/81,C=-0.5;const R=(t,S)=>Math.pow(1+F*t/S,C);
const P={ '4.5':[0.4872,1.4003,3.7145,13.8206,5.1618,1.2298,0.8975,0.031,1.6474,0.1367,1.0461,2.1072,0.0793,0.3246,1.587,0.2272,2.8755],
 '5':[0.40255,1.18385,3.173,15.69105,7.1949,0.5345,1.4604,0.0046,1.54575,0.1192,1.01925,1.9395,0.11,0.29605,2.2698,0.2315,2.9898,0.51655,0.6621]};
for(const [ver,w] of Object.entries(P)){
 const D0=g=> ver==='5'? w[4]-Math.exp(w[5]*(g-1))+1 : w[4]-(g-3)*w[5];
 let S=w[2],D=D0(3),last=0,day=0,reviews=[];
 // greedy: review on the last integer day with R>=0.85 (latest review gives max stability gain)
 while(true){let t=1;while(R(t+1,S)>=0.85)t++; // t = last day offset with R>=.85
  if(last+ t>=60 && R(60-last,S)>=0.85)break;
  const r=R(t,S);const g=3;
  S=S*(Math.exp(w[8])*(11-D)*Math.pow(S,-w[9])*(Math.exp(w[10]*(1-r))-1)+1);
  last+=t;reviews.push([last,+r.toFixed(3),+S.toFixed(1)]);if(reviews.length>20)break;}
 console.log('FSRS',ver,'reviews',reviews.length,JSON.stringify(reviews));
}
