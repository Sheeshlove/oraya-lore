/* Геометрия Хеленфорта в метрах, север вверху: та же, что у плоской «Карты Хеленфорта». */
function makeGeo(){
const W=9000,H=8000,C=[4500,3900],R=1750,RR=820,RP=230;
const rad=d=>d*Math.PI/180;
const pol=(t,r)=>[Math.round(C[0]+r*Math.cos(rad(t))),Math.round(C[1]+r*Math.sin(rad(t)))];
const polar=(x,y)=>{let t=Math.atan2(y-C[1],x-C[0])*180/Math.PI;if(t<0)t+=360;return[Math.hypot(x-C[0],y-C[1]),t]};
let cs=4242;const crnd=()=>(cs=cs*16807%2147483647)/2147483647;
const BASE=[[-200,7500],[700,7300],[1400,7100],[2050,6850],[2650,6500],[3050,6200],[3300,5950],[3480,5720],[3650,5520],[3850,5330],[4100,5200],[4350,5150],[4650,5160],[4900,5230],[5120,5360],[5300,5550],[5420,5780],[5560,6020],[5800,6300],[6150,6600],[6650,6900],[7300,7150],[8100,7350],[9200,7450]];
function rough(p,amp){let out=[p[0]];for(let i=1;i<p.length;i++){let seg=[p[i-1],p[i]],A=amp;for(let l=0;l<2;l++){const n=[seg[0]];for(let k=1;k<seg.length;k++){const u=seg[k-1],v=seg[k],dx=v[0]-u[0],dy=v[1]-u[1],L=Math.hypot(dx,dy)||1,o=(crnd()-.5)*2*A;n.push([Math.round((u[0]+v[0])/2-dy/L*o),Math.round((u[1]+v[1])/2+dx/L*o)],v)}seg=n;A*=.5}out=out.concat(seg.slice(1))}return out}
const COAST=rough(BASE,40);
const SEA=COAST.concat([[9200,9500],[-200,9500]]);
const inPoly=(x,y,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const xi=p[i][0],yi=p[i][1],xj=p[j][0],yj=p[j][1];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c};
const sea=(x,y)=>inPoly(x,y,SEA);
const ISL=[[[4180,6980],[4330,6930],[4420,7020],[4360,7130],[4220,7110]],[[5200,7300],[5300,7260],[5340,7330],[5260,7380]],[[3000,7300],[3090,7280],[3110,7350],[3040,7370]]];
const LIGHT=[4320,7030];
const SHOALS=[[[3600,6550],[3850,6500],[3950,6700],[3750,6800],[3560,6700]],[[5600,6900],[5900,6850],[6000,7050],[5750,7150],[5580,7030]]];
const MOLES=[[[3930,5290],[4060,5420],[4230,5480]],[[5080,5330],[4930,5450],[4720,5500]]];
const Rw=t=>R+40*Math.sin(rad(t)*3);
let T0=100;while(T0<140&&sea(...pol(T0,Rw(T0))))T0+=.25;
let T1=80;while(T1>40&&sea(...pol(T1,Rw(T1))))T1-=.25;
const TE=T1+360;
const OUT=Array.from({length:16},(_,i)=>{const t=T0+(i+.5)*(TE-T0)/16;return t%360});
const GATEI=[0,2,6,14];
const gd=(a,b)=>{let d=Math.abs(a-b)%360;return d>180?360-d:d};
const LOBES=[[118,620,13],[62,620,13]];
const Rout=t=>3150+220*Math.sin(rad(2*t+40))+120*Math.sin(rad(5*t))+LOBES.concat([2,6,14].map(i=>[OUT[i],600,7]),[4,8,10,12].map(i=>[OUT[i],230,5])).reduce((s,[a,h,w])=>s+h*Math.exp(-((gd(t,a)/w)**2)),0);
const inWallArc=t=>{const u=t<T0?t+360:t;return u>=T0&&u<=TE};
const sector=t=>(t>=312||t<37)?'k':t<165?'m':t<228?'v':'s';
function cls(x,y){
  if(sea(x,y))return null;const[r,t]=polar(x,y);
  if(r<RP)return'pal';if(r<RR)return'ras';
  if(r<Rw(t)-24)return sector(t);
  if(r<Rw(t)+24&&inWallArc(t))return'wall';
  if(r<Rout(t))return'n';return null;
}
const RAD=[];
const add=(t,r0,r1,w,n)=>RAD.push({t,r0,r1,w,n});
[90].forEach(t=>add(t,RP,1250,28,'Гаванская улица'));
const GT=i=>OUT[i]+(i===0?-1.6:1.6); /* ворота стоят рядом с аванпостом, улицы идут в ворота */
GATEI.forEach(i=>add(GT(i),RR,Rw(GT(i)),32));
[4,8,10,12].forEach(i=>add(OUT[i],RR,Rw(OUT[i])-60,20));
[OUT[0],OUT[2],OUT[6],OUT[14],OUT[4],OUT[8],OUT[12],190,50].forEach(t=>add(t,RP+10,RR,16));
GATEI.forEach(i=>add(GT(i),Rw(GT(i)),6200,28));
const LANES=[1,3,4,5,7,8,9,10,11,12,13,15].map(i=>({t:OUT[i],w:10,r0:Rw(OUT[i])+20,r1:Rout(OUT[i])-60}));
const laneT=(l,r)=>l.t+2.2*Math.sin(r/260+l.t);
const RINGS=[{r:()=>RR,t0:0,t1:360,w:30,n:'Посольское кольцо'},{r:t=>Rw(t)-90,t0:T0+1,t1:TE-1,w:22,n:'Пристенная улица'},{r:()=>1270,t0:T0,t1:TE,w:18,n:'Мастеровая улица'},{r:t=>2450+90*Math.sin(rad(3*t)),t0:T0-14,t1:TE+14,w:20,n:'Ночное кольцо'}];
const SQ=[[...pol(90,1020),70],[...pol(OUT[2],Rw(OUT[2])+130),90],[...pol(270,2020),60],[...pol(190,520),40]];
const GARD=[[...pol(20,520),90,55],[...pol(330,560),80,60],[...pol(140,600),70,50],[...pol(250,620),60,45],[...pol(355,1150),90,60]];
function free(x,y){
  const[r,t]=polar(x,y);
  for(const a of RAD){if(r<a.r0-a.w||r>a.r1)continue;let d=Math.abs(t-a.t);if(d>180)d=360-d;if(r*rad(d)<a.w/2+6)return false}
  for(const l of LANES){if(r<l.r0||r>l.r1)continue;let d=Math.abs(t-laneT(l,r));if(d>180)d=360-d;if(r*rad(d)<l.w/2+4)return false}
  for(const g of RINGS){const u=t<g.t0?t+360:t;if(u<g.t0||u>g.t1)continue;if(Math.abs(r-g.r(t))<g.w/2+6)return false}
  if(Math.abs(r-Rw(t))<44&&inWallArc(t))return false;
  for(const s of SQ)if(Math.hypot(x-s[0],y-s[1])<s[2]+8)return false;
  for(const g of GARD)if(((x-g[0])/g[2])**2+((y-g[1])/g[3])**2<1)return false;
  return true;
}
const BP={ras:[80,90,.26,.12,RP+40,RR],k:[58,64,.2,.04,RR,R],s:[36,40,.14,.02,RR,R],m:[50,56,.18,.04,RR,R],v:[50,52,.2,.04,RR,R],n:[34,38,.12,.05,R,4300]};
let seed=1;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
const r1=n=>Math.round(n*10)/10;
function blocks(key){
  const[dr,arc,gap,drop,ra,rb]=BP[key];seed=7+key.charCodeAt(0)*31;let out='';
  for(let r=ra;r<rb;r+=dr){
    const n=Math.max(8,Math.round(2*Math.PI*r/arc)),dt=360/n,off=rnd()*dt;
    for(let i=0;i<n;i++){
      const ta=off+i*dt,j=()=>(rnd()-.5)*.35;
      const c=[[ta+j()*dt,r+j()*dr],[ta+j()*dt,r+dr+j()*dr],[ta+dt+j()*dt,r+dr+j()*dr],[ta+dt+j()*dt,r+j()*dr]].map(([t,rr])=>pol(t,rr));
      const cx=(c[0][0]+c[1][0]+c[2][0]+c[3][0])/4,cy=(c[0][1]+c[1][1]+c[2][1]+c[3][1])/4;
      if(rnd()<drop)continue;
      if(cls(cx,cy)!==key||!free(cx,cy))continue;
      const q=c.map(([x,y])=>[r1(x+(cx-x)*gap),r1(y+(cy-y)*gap)]);
      if(q.some(([x,y])=>sea(x,y)))continue;
      out+=`M${q[0]}L${q[1]} ${q[2]} ${q[3]}Z`;
    }
  }
  return out;
}
function fields(){
  seed=99;let out='';const a=-18*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a);
  for(let u=-2000;u<11000;u+=200)for(let v=-3000;v<10000;v+=125){
    const x=u*ca-v*sa,y=u*sa+v*ca;if(x<-100||y<-100||x>W+100||y>H+100)continue;
    if(sea(x,y)||cls(x,y))continue;const[r,t]=polar(x,y);if(r<Rout(t)+80)continue;
    let near=false;for(const i of GATEI){let d=Math.abs(t-OUT[i]);if(d>180)d=360-d;if(r*rad(d)<60)near=true}if(near||rnd()<.33)continue;
    const w=170*(.7+rnd()*.3),h=100*(.7+rnd()*.3),p=[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([p,q])=>[r1(x+p*ca-q*sa),r1(y+p*sa+q*ca)]);
    if(p.some(([x,y])=>sea(x,y)))continue;
    out+=`M${p[0]}L${p[1]} ${p[2]} ${p[3]}Z`;
  }
  return out;
}
function arc(rf,t0,t1,step=2){const p=[];for(let t=t0;t<=t1+.001;t+=step)p.push(pol(t,typeof rf==='function'?rf(t):rf));return p}
function landRuns(p){const runs=[];let cur=[];for(const q of p){if(sea(q[0],q[1])){if(cur.length>1)runs.push(cur);cur=[]}else cur.push(q)}if(cur.length>1)runs.push(cur);return runs}
function areas(){
  const step=25,res={};for(let x=0;x<W;x+=step)for(let y=0;y<H;y+=step){let c=cls(x,y);if(!c)continue;if(c==='pal')c='ras';if(c==='wall')continue;res[c]=(res[c]||0)+step*step/1e4}return res;
}
return{W,H,C,R,GT,sector,inWallArc,RR,RP,pol,polar,COAST,SEA,ISL,LIGHT,SHOALS,MOLES,Rw,Rout,T0,TE,OUT,GATEI,RAD,LANES,laneT,RINGS,SQ,GARD,blocks,fields,arc,landRuns,areas,sea,cls};
}
