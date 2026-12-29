/* Сцена: рельеф, бухта, районы, Утренняя стена, Дворец и отдельные здания. Всё строится из geo.js, 1 единица = 1 метр.
   Координаты карты (x, y) переходят в мир как (x - CX, высота, y - CY). */
const CX=4500,CY=3900,B0={x0:100,x1:8900,y0:-250,y1:7750};

function makeScene(opt){
const T=THREE,low=opt.low;
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>v<a?a:v>b?b:v;
const ss=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
let sd=20361;const R=()=>(sd=sd*16807%2147483647)/2147483647;
const pick=a=>a[Math.floor(R()*a.length)];

/* ---------- геометрические помощники ---------- */
function curve(p,closed,k=8){
  const n=p.length,g=i=>closed?p[(i+n)%n]:p[clamp(i,0,n-1)],o=[],m=closed?n:n-1;
  for(let i=0;i<m;i++){const a=g(i-1),b=g(i),c=g(i+1),d=g(i+2),
    e=[b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6],f=[c[0]-(d[0]-b[0])/6,c[1]-(d[1]-b[1])/6];
    for(let j=0;j<k;j++){const t=j/k,u=1-t;o.push([0,1].map(q=>u*u*u*b[q]+3*u*u*t*e[q]+3*u*t*t*f[q]+t*t*t*c[q]))}}
  o.push(closed?o[0]:p[n-1]);return o}
const dSeg=(x,y,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy;let t=L?((x-a[0])*dx+(y-a[1])*dy)/L:0;t=t<0?0:t>1?1:t;return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)};
function field(l){ /* расстояние до ломаной с отсечением по рамке */
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const q of l){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1])}
  return(x,y,far=1e9)=>{const bx=Math.max(x0-x,0,x-x1),by=Math.max(y0-y,0,y-y1);if(bx>far||by>far)return far;
    let m=1e9;for(let i=1;i<l.length;i++){const d=dSeg(x,y,l[i-1],l[i]);if(d<m)m=d}return m}}
/* шум */
const hash=(i,j)=>{let h=(i*374761393+j*668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return lerp(lerp(hash(i,j),hash(i+1,j),a),lerp(hash(i,j+1),hash(i+1,j+1),a),b)};
const fbm=(x,y)=>noise(x,y)*.5+noise(x*2.1+7,y*2.1)*.27+noise(x*4.3,y*4.3+3)*.15+noise(x*9,y*9)*.08;

/* ---------- вода ---------- */
const inP=(x,y,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const rad=d=>d*Math.PI/180,{pol,polar,OUT,Rw,Rout,RP,RR,GT}=GEO,C0=GEO.C;
const fC=field(GEO.COAST),isl=GEO.ISL.map(p=>curve(p,true)),fI=isl.map(field),shoals=GEO.SHOALS.map(p=>curve(p,true));
function water(x,y){ /* >0 суша, <0 вода, метры до берега */
  const dc=fC(x,y);let s=GEO.sea(x,y)?-dc:dc;
  if(y>6800)isl.forEach((p,i)=>{const d=fI[i](x,y);s=Math.max(s,inP(x,y,p)?d:-d)});
  return s}
const CLIFF=[[5520,5520,300,24],[3090,6120,230,20],[4320,7030,140,10],[7600,7150,900,26],[900,7250,900,22]];
function rawH(x,y,s){
  if(s<=0){let h=-10*(1-Math.exp(s/22))-52*ss(60,1500,-s);for(const p of shoals)if(inP(x,y,p))h=Math.max(h,-2.6+noise(x/30,y/30)*1.2);return h}
  const[r,t]=polar(x,y),bank=1-Math.exp(-s/20);let h=6*bank+15*ss(50,800,s);
  for(const[a,b,w,k]of CLIFF)h+=k*ss(w,w*.45,Math.hypot(x-a,y-b))*ss(0,24,s);
  h+=74*ss(RR+130,RP+10,r); /* Полуденный холм */
  if(r>RP+30)h+=bank*(fbm(x/420,y/420)-.5)*9;
  const o=r-Rout(t)-40;
  if(o>0){const n=fbm(x/800+3,y/800+9),rd=1-Math.abs(2*noise(x/620+20,y/620)-1),nw=ss(3400,300,y)*.8+ss(2600,300,x)*.3;
    h+=ss(60,900,o)*ss(30,500,s)*(n*(60+110*nw)+nw*rd*rd*300*ss(250,1300,o))}
  return Math.max(h,1.2*bank)}

/* ---------- сетка высот ---------- */
const st=low?32:22,NX=Math.round((B0.x1-B0.x0)/st)+1,NY=Math.round((B0.y1-B0.y0)/st)+1,dx=(B0.x1-B0.x0)/(NX-1),dy=(B0.y1-B0.y0)/(NY-1);
const hg=new Float32Array(NX*NY),sg=new Float32Array(NX*NY);
for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const x=B0.x0+i*dx,y=B0.y0+j*dy,s=water(x,y);sg[j*NX+i]=s;hg[j*NX+i]=rawH(x,y,s)}
const samp=g=>(x,y)=>{const u=clamp((x-B0.x0)/dx,0,NX-1.001),v=clamp((y-B0.y0)/dy,0,NY-1.001),i=u|0,j=v|0,a=u-i,b=v-j,k=j*NX+i;return(g[k]*(1-a)+g[k+1]*a)*(1-b)+(g[k+NX]*(1-a)+g[k+NX+1]*a)*b};
const H=samp(hg),S=samp(sg);

/* улицы: кольца, лучи и переулки одним списком */
const roads=[];
for(const g of GEO.RINGS)GEO.landRuns(GEO.arc(g.r,g.t0,g.t1,1)).forEach(p=>roads.push({p,w:g.w}));
for(const a of GEO.RAD)GEO.landRuns(Array.from({length:Math.ceil((a.r1-a.r0)/40)+1},(_,i)=>pol(a.t,Math.min(a.r1,a.r0+i*40)))).forEach(p=>roads.push({p,w:a.w}));
for(const l of GEO.LANES){const p=[];for(let r=l.r0;r<=l.r1;r+=40)p.push(pol(GEO.laneT(l,r),r));GEO.landRuns(p).forEach(q=>roads.push({p:q,w:l.w}))}
const ESTATES=[[1200,1500],[7600,2200],[7900,3600],[1000,4200],[6900,900],[2200,700]];

const scene=new T.Scene(),mats={};
const lin=c=>{const k=new T.Color(c);k.convertSRGBToLinear();return k};

/* ---------- текстура земли ---------- */
function groundTexture(){
  const W=low?2560:4096,s=W/(B0.x1-B0.x0),Hh=Math.round((B0.y1-B0.y0)*s),c=document.createElement('canvas');c.width=W;c.height=Hh;
  const g=c.getContext('2d'),sw=600,sh=Math.round(sw*Hh/W),t=document.createElement('canvas');t.width=sw;t.height=sh;
  const tg=t.getContext('2d'),im=tg.createImageData(sw,sh);
  const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
  for(let j=0;j<sh;j++)for(let i=0;i<sw;i++){
    const x=B0.x0+(i+.5)/sw*(B0.x1-B0.x0),y=B0.y0+(j+.5)/sh*(B0.y1-B0.y0),h=H(x,y),wd=S(x,y);let q;
    if(wd<0)q=mix(mix([188,168,116],[52,116,124],ss(1,9,-h)),[16,52,84],ss(10,52,-h));
    else{const sl=Math.hypot(H(x+22,y)-H(x-22,y),H(x,y+22)-H(x,y-22))/44,n=fbm(x/160,y/160);
      q=mix([134,136,72],[172,150,82],n*1.3-.2);q=mix(q,[108,114,60],ss(.5,.75,fbm(x/520+40,y/520)));
      q=mix(q,[136,122,104],ss(.3,.6,sl));q=mix(q,[158,152,142],ss(210,360,h)*.7);q=mix(q,[196,176,128],ss(26,0,wd)*.85)}
    const k=(j*sw+i)*4,e=(hash(i,j)-.5)*9;im.data[k]=q[0]+e;im.data[k+1]=q[1]+e;im.data[k+2]=q[2]+e;im.data[k+3]=255}
  tg.putImageData(im,0,0);g.imageSmoothingQuality='high';g.drawImage(t,0,0,W,Hh);
  g.setTransform(s,0,0,s,-B0.x0*s,-B0.y0*s);g.lineCap=g.lineJoin='round';
  const pg=p=>{g.beginPath();p.forEach(q=>g.lineTo(q[0],q[1]))},line=(p,w,col,a=1)=>{g.globalAlpha=a;g.lineWidth=w;g.strokeStyle=col;pg(p);g.stroke();g.globalAlpha=1};
  /* поля разного цвета с бороздами */
  const fc=['#c9a94e','#a98a45','#8d9a48','#b8994f','#7c6a3e','#cdb566'];
  for(const f of GEO.fields().split('Z')){const n=f.match(/-?[\d.]+/g);if(!n||n.length<8)continue;const q=[0,2,4,6].map(i=>[+n[i],+n[i+1]]);
    const mx=(q[0][0]+q[2][0])/2,my=(q[0][1]+q[2][1])/2;if(S(mx,my)<40||Math.hypot(H(mx+60,my)-H(mx-60,my),H(mx,my+60)-H(mx,my-60))>34||fbm(mx/420+11,my/420)>.58)continue;
    g.fillStyle=pick(fc);g.globalAlpha=.85;pg(q);g.fill();
    g.globalAlpha=.16;g.strokeStyle='#3a2c12';g.lineWidth=4;g.beginPath();for(let k=1;k<9;k++){const t=k/9;g.moveTo(lerp(q[0][0],q[3][0],t),lerp(q[0][1],q[3][1],t));g.lineTo(lerp(q[1][0],q[2][0],t),lerp(q[1][1],q[2][1],t))}g.stroke();g.globalAlpha=1}
  /* городская земля: Ночной город, затем районы внутри стены */
  g.save();pg(GEO.COAST.concat([[9400,-900],[-400,-900]]));g.clip();
  g.fillStyle='#8a7758';pg(GEO.arc(Rout,0,359,1));g.fill();
  for(const[a,b,c]of[[312,397,'#7d7977'],[37,165,'#cdc1a6'],[165,228,'#aeaba4'],[228,312,'#9a6e56']]){g.fillStyle=c;pg(GEO.arc(Rw,a,b,1).concat(GEO.arc(RR-20,a,b,1).reverse()));g.fill()}
  g.fillStyle='#a3a378';g.beginPath();g.arc(C0[0],C0[1],RR,0,7);g.fill();
  line(GEO.arc(t=>Rout(t)+60,GEO.T0-30,GEO.TE+30,1),26,'#5a4a34',.7); /* Межевой ров */
  g.restore();
  g.fillStyle='#7f9148';for(const q of GEO.GARD){g.beginPath();g.ellipse(q[0],q[1],q[2],q[3],0,0,7);g.fill()}
  for(const[x,y]of ESTATES){g.fillStyle='#8f9c4e';g.beginPath();g.ellipse(x,y,170,115,0,0,7);g.fill()}
  for(const r of roads)line(r.p,r.w+10,'#4d3f2c',.4);
  for(const r of roads)line(r.p,r.w,polar(...r.p[r.p.length>>1])[0]>1780?'#b9a47c':'#ddd2b8');
  g.fillStyle='#e0d7c2';for(const q of GEO.SQ){g.beginPath();g.arc(q[0],q[1],q[2],0,7);g.fill()}
  line(GEO.arc(t=>Rw(t)-34,GEO.T0,GEO.TE,1),12,'#cdbf95',.7);
  g.fillStyle='#e4dccb';g.beginPath();g.arc(C0[0],C0[1],RP+22,0,7);g.fill();
  g.strokeStyle='#b8a988';g.lineWidth=2.5;for(let r=20;r<RP;r+=22){g.globalAlpha=.5;g.beginPath();g.arc(C0[0],C0[1],r,0,7);g.stroke()}g.globalAlpha=1;
  const tx=new T.CanvasTexture(c);tx.encoding=T.sRGBEncoding;tx.anisotropy=8;tx.flipY=false;return tx}

function terrain(){
  const g=new T.BufferGeometry(),p=new Float32Array(NX*NY*3),uv=new Float32Array(NX*NY*2),ix=new Uint32Array((NX-1)*(NY-1)*6);
  let k=0;for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const n=j*NX+i;p[n*3]=B0.x0+i*dx-CX;p[n*3+1]=hg[n];p[n*3+2]=B0.y0+j*dy-CY;uv[n*2]=i/(NX-1);uv[n*2+1]=j/(NY-1);
    if(i<NX-1&&j<NY-1){ix[k++]=n;ix[k++]=n+NX;ix[k++]=n+1;ix[k++]=n+1;ix[k++]=n+NX;ix[k++]=n+NX+1}}
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(new T.BufferAttribute(ix,1));g.computeVertexNormals();
  const m=new T.Mesh(g,new T.MeshLambertMaterial({map:groundTexture()}));m.receiveShadow=true;m.castShadow=true;scene.add(m)}

/* ---------- сборщик низкополигональных тел ---------- */
class Bld{
  constructor(){this.p=[];this.c=[]}
  tri(a,b,c,k){this.p.push(a[0]-CX,a[1],a[2]-CY,b[0]-CX,b[1],b[2]-CY,c[0]-CX,c[1],c[2]-CY);for(let i=0;i<3;i++)this.c.push(k.r,k.g,k.b)}
  quad(a,b,c,d,k){this.tri(a,b,c,k);this.tri(a,c,d,k)}
  mesh(mat,cast=true){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.computeBoundingSphere();
    const m=new T.Mesh(g,mat);m.castShadow=cast;m.receiveShadow=cast;scene.add(m);return m}}
const jit=(c,a=.12)=>{const k=lin(c),f=1+(R()-.5)*2*a;k.r*=f;k.g*=f;k.b*=f;return k};
const hs=new Bld(),lm=new Bld(),win=new Bld(),winD=new Bld(),glow=new Bld(),veinB=new Bld(),bea=new Bld(),jet=new Bld(),wat=new Bld();
/* локальная система: начало (x,y,h), поворот a вокруг вертикали */
function at(x,y,h,a=0,s=1){const c=Math.cos(a),n=Math.sin(a);return(u,v,w)=>[x+(u*c-w*n)*s,h+v*s,y+(u*n+w*c)*s]} /* u вправо, v вверх, w вперёд(юг) */
function box(b,f,u,v,w,du,dv,dw,c,tp=1,noTop){const x=du/2,z=dw/2,k=jit(c,.05),k2=jit(c,.05),q=(a,e,t)=>f(u+a*x*(t?tp:1),v+(t?dv:0),w+e*z*(t?tp:1));
  const lo=[q(-1,-1),q(1,-1),q(1,1),q(-1,1)],hi=[q(-1,-1,1),q(1,-1,1),q(1,1,1),q(-1,1,1)];
  for(let i=0;i<4;i++){const j=(i+1)%4;b.quad(lo[i],lo[j],hi[j],hi[i],i%2?k:k2)}if(!noTop)b.quad(hi[0],hi[1],hi[2],hi[3],k)}
function cyl(b,f,u,v,w,r0,r1,h,n,c,cap=true){const k=jit(c,.05);for(let i=0;i<n;i++){const a=i/n*Math.PI*2,e=(i+1)/n*Math.PI*2,A=f(u+Math.cos(a)*r0,v,w+Math.sin(a)*r0),E=f(u+Math.cos(e)*r0,v,w+Math.sin(e)*r0),C=f(u+Math.cos(e)*r1,v+h,w+Math.sin(e)*r1),D=f(u+Math.cos(a)*r1,v+h,w+Math.sin(a)*r1);
  if(r1>0){b.quad(A,E,C,D,k);if(cap)b.tri(D,C,f(u,v+h,w),k)}else b.tri(A,E,C,k)}}
const cone=(b,f,u,v,w,r,h,n,c)=>cyl(b,f,u,v,w,r,0,h,n,c);
function dome(b,f,u,v,w,r,c,n=10){const st=[[1,0],[.92,.4],[.7,.72],[.38,.93],[0,1.05]];for(let i=0;i<4;i++)cyl(b,f,u,v+st[i][1]*r,w,r*st[i][0],r*st[i+1][0],(st[i+1][1]-st[i][1])*r,n,c,false)}
function gable(b,f,u,v,w,du,dw,h,c,wc){const x=du/2+1.5,z=dw/2+1.5,k=jit(c),k2=jit(c),e=jit(wc||c,.04),A=f(u-x,v,w-z),B=f(u+x,v,w-z),C=f(u+x,v,w+z),D=f(u-x,v,w+z),M=f(u-x,v+h,w),N=f(u+x,v+h,w);b.quad(A,B,N,M,k);b.quad(D,C,N,M,k2);b.tri(A,D,M,e);b.tri(B,C,N,e)}
function hip(b,f,u,v,w,du,dw,h,c){const x=du/2+2,z=dw/2+2,m=Math.max(0,x-z),k=jit(c,.06),k2=jit(c,.06),A=f(u-x,v,w-z),B=f(u+x,v,w-z),C=f(u+x,v,w+z),D=f(u-x,v,w+z),M=f(u-m,v+h,w),N=f(u+m,v+h,w);b.quad(A,B,N,M,k);b.quad(D,C,N,M,k);b.tri(A,D,M,k2);b.tri(B,C,N,k2)}
function crown(b,f,u,v,w,r,n,c){for(let i=0;i<n;i++){const a=(i+.5)/n*Math.PI*2;box(b,f,u+Math.cos(a)*r,v,w+Math.sin(a)*r,r*.32,r*.3,r*.32,c)}}
function tower(b,f,u,w,r,h,c,roof,rh,n=10,v=0){cyl(b,f,u,v,w,r*1.14,r,h*.12,n,c,false);cyl(b,f,u,v+h*.12,w,r,r*.93,h*.76,n,c,false);cyl(b,f,u,v+h*.88,w,r*.93,r*1.22,h*.05,n,c,false);cyl(b,f,u,v+h*.93,w,r*1.22,r*1.22,h*.07,n,c);
  if(roof)cone(b,f,u,v+h+.1,w,r*1.3,rh,n,roof);else crown(b,f,u,v+h,w,r*1.08,8,c);
  for(let i=0;i<Math.floor(h/26);i++)for(let q=0;q<4;q++){const a=q*Math.PI/2+i*.5,ww=r*.13,x=Math.cos(a),z=Math.sin(a),rr=r*1.02,y0=v+h*.25+i*22;
    (R()<.6?win:winD).quad(f(u+x*rr-z*ww,y0,w+z*rr+x*ww),f(u+x*rr+z*ww,y0,w+z*rr-x*ww),f(u+x*rr+z*ww,y0+r*.5,w+z*rr-x*ww),f(u+x*rr-z*ww,y0+r*.5,w+z*rr+x*ww),WK)}}
const WK=new T.Color(1,1,1);
function wins(f,u,v,w,du,dw,n,rows,sz=3,p=.55){ /* окна на двух длинных стенах */
  for(const s of[-1,1])for(let r=0;r<rows;r++)for(let i=0;i<n;i++){const x=u-du/2+du*(i+.5)/n,z=w+s*(dw/2+.35),y=v+r*sz*2.7;(R()<p?win:winD).quad(f(x-sz/2,y,z),f(x+sz/2,y,z),f(x+sz/2,y+sz*1.45,z),f(x-sz/2,y+sz*1.45,z),WK)}}
function hall(x,y,a,du,dw,h,rh,wc,rc,o={}){const f=at(x,y,Math.min(H(x,y),H(x+du/3,y),H(x-du/3,y),H(x,y+dw/3))-1,a);box(lm,f,0,0,0,du,h,dw,wc,1,true);(o.hip?hip:gable)(lm,f,0,h,0,du,dw,rh,rc,wc);if(o.n!==0)wins(f,0,3.5,0,du,dw,o.n||Math.round(du/9),o.r||Math.max(1,Math.floor(h/9)),o.sz||3,o.p);return f}

/* ---------- кварталы ---------- */
/* место под отдельные здания: метры вокруг точки */
const PR={r1:0,r3:0,r4:52,r5:34,k1:62,k2:66,s1:78,s2:64,s3:0,m1:92,m2:64,m3:40,v1:92,v2:78,v3:44,n1:92,n2:0,n3:0,n4:96,n5:70,n6:0,n7:44,sp1:30,sp2:30,sp3:34,sp4:30,sp5:30};
const CLEAR=PLACES.filter(p=>PR[p.id]).map(p=>[p.x,p.y,PR[p.id]]);
for(let t=169;t<188;t+=1.2)CLEAR.push([...pol(t,Rw(t)+72),40]); /* рынок Под стеной */
for(const t of OUT)CLEAR.push([...pol(t,Rw(t)+60),48]);
const quads=k=>GEO.blocks(k).split('Z').map(s=>(s.match(/-?[\d.]+/g)||[]).map(Number)).filter(n=>n.length===8).map(n=>[[n[0],n[1]],[n[2],n[3]],[n[4],n[5]],[n[6],n[7]]]);
const mid=(a,b,t=.5)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
function house(q,h,rh,wc,rc,kind,wn,arcs){
  const L=Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1]),M=Math.hypot(q[2][0]-q[1][0],q[2][1]-q[1][1]);if(M>L)q=[q[1],q[2],q[3],q[0]];
  const hh=q.map(p=>H(p[0],p[1])),lo=Math.min(...hh)-1,tp=Math.max(...hh)+h,k=jit(wc,.08),k2=jit(wc,.08),r=jit(rc,.16),r2=r.clone().multiplyScalar(.9);
  const v=(p,y)=>[p[0],y,p[1]];
  for(let i=0;i<4;i++){const j=(i+1)%4;hs.quad(v(q[i],lo),v(q[j],lo),v(q[j],tp),v(q[i],tp),i%2?k:k2)}
  const c=mid(q[0],q[2]),o=q.map(p=>[c[0]+(p[0]-c[0])*1.07,c[1]+(p[1]-c[1])*1.09]);
  if(kind==='flat'){ /* плоская крыша с парапетом */
    const n=q.map(p=>[c[0]+(p[0]-c[0])*.86,c[1]+(p[1]-c[1])*.82]);for(let i=0;i<4;i++){const j=(i+1)%4;hs.quad(v(q[i],tp),v(q[j],tp),v(n[j],tp),v(n[i],tp),k);hs.quad(v(n[i],tp),v(n[j],tp),v(n[j],tp-2),v(n[i],tp-2),k2)}
    hs.quad(v(n[0],tp-2),v(n[1],tp-2),v(n[2],tp-2),v(n[3],tp-2),r);
    if(R()<.3){const z=mid(mid(n[0],n[1],.25),mid(n[3],n[2],.25)),a=Math.atan2(q[1][1]-q[0][1],q[1][0]-q[0][0]);box(hs,at(z[0],z[1],tp-2,a),0,0,0,8,7,7,wc)}
  }else{const y=tp-.6;let m0=mid(o[0],o[3]),m1=mid(o[1],o[2]);if(kind==='hip'){const a=mid(m0,m1,.24),b=mid(m0,m1,.76);m0=a;m1=b}
    hs.quad(v(o[0],y),v(o[1],y),v(m1,tp+rh),v(m0,tp+rh),r);hs.quad(v(o[3],y),v(o[2],y),v(m1,tp+rh),v(m0,tp+rh),r2);hs.tri(v(o[0],y),v(o[3],y),v(m0,tp+rh),kind==='hip'?r2:k);hs.tri(v(o[1],y),v(o[2],y),v(m1,tp+rh),kind==='hip'?r:k2);
    if(R()<.35){const z=mid(mid(q[0],q[1],.3),mid(q[3],q[2],.3),.3);box(hs,at(z[0],z[1],tp),0,0,0,3,rh+3,3,'#6f6257')}}
  for(const[a,b]of[[q[0],q[1]],[q[2],q[3]]]){const ux=(b[0]-a[0]),uy=(b[1]-a[1]),l=Math.hypot(ux,uy)||1,nx=a[0]+ux/2-c[0],ny=a[1]+uy/2-c[1],nl=Math.hypot(nx,ny)||1,ox=nx/nl*.4,oy=ny/nl*.4,n=low?1:wn;
    for(let i=0;i<n;i++){const t=(i+.5)/n+(R()-.5)*.1,w=2.1/l,y=tp-h*(R()<.5?.42:.8),A=mid(a,b,t-w),E=mid(a,b,t+w),d=p=>[p[0]+ox,p[1]+oy];(R()<.42?win:winD).quad(v(d(A),y),v(d(E),y),v(d(E),y+5.4),v(d(A),y+5.4),WK)}
    if(arcs&&!low)for(let i=0;i<4;i++){const t=(i+.5)/4,w=.075,A=mid(a,b,t-w),E=mid(a,b,t+w),d=p=>[p[0]+ox*.9,p[1]+oy*.9];winD.quad(v(d(A),lo+1),v(d(E),lo+1),v(d(E),tp-h+6),v(d(A),tp-h+6),WK)}}}
const splits=(q,n)=>{const L=Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1]),M=Math.hypot(q[2][0]-q[1][0],q[2][1]-q[1][1]);if(M>L)q=[q[1],q[2],q[3],q[0]];const o=[];for(let i=0;i<n;i++)o.push([mid(q[0],q[1],i/n),mid(q[0],q[1],(i+1)/n),mid(q[3],q[2],(i+1)/n),mid(q[3],q[2],i/n)]);return o};

const trees=[],smoke=[];
function city(){
  const aq=OUT[6]+2.2;
  const ok=q=>{const c=mid(q[0],q[2]);const[r,t]=polar(c[0],c[1]);return!(Math.abs(t-aq)*r*Math.PI/180<20&&r>960)&&!CLEAR.some(e=>Math.hypot(c[0]-e[0],c[1]-e[1])<e[2])&&q.every(p=>S(p[0],p[1])>6)};
  const g=(s,k)=>{const c=mid(s[0],s[2]);return s.map(a=>[c[0]+(a[0]-c[0])*k,c[1]+(a[1]-c[1])*k])};
  /* Рассветный: особняки посольств в садах, зелёная медь на крышах */
  for(const q of quads('ras'))if(ok(q)){const p=splits(q,3),wc=pick(['#f3ecdc','#efe3c6','#f6f1e6','#e9ddc4']),rc=pick(['#5d9484','#4f8577','#6ba08e','#557f86']);
    house(g(p[1],.92),24+R()*9,11,wc,rc,'hip',4);if(R()<.7)house(g(p[0],.62),16+R()*5,8,wc,rc,'hip',2);else trees.push([...mid(p[0][0],p[0][2]),1]);
    const t=mid(p[2][0],p[2][2]);for(let i=0;i<4;i++)trees.push([t[0]+(R()-.5)*30,t[1]+(R()-.5)*30,.85]);
    if(R()<.4){const c=mid(p[1][0],p[1][1]);banner(at(c[0],c[1],H(c[0],c[1])),0,0,0,44,pick(['#c9581a','#46607d','#8a2f3c','#d2a12f','#54466f','#3f8a55']))}}
  /* Крепускулийский: тёмный базальт, высокие узкие фасады с гербами */
  for(const q of quads('k'))if(ok(q))for(const s of splits(q,R()<.5?3:2)){const h=22+R()*12;house(g(s,.97),h,13+R()*5,pick(['#5b5a62','#4d4c55','#69666c','#55525e']),pick(['#2f3a4c','#28303f','#3a4457','#332f40']),'gable',3);
    if(R()<.3){const a=s[0],b=s[1],c=mid(s[0],s[2]),m=mid(a,b),y=Math.max(H(a[0],a[1]),H(b[0],b[1]))+h*.5,o=[(m[0]-c[0])*.05,(m[1]-c[1])*.05],k=jit(pick(['#a8322e','#c9a13a','#3f6f9a','#d8d2c4','#5c8a4c'])),P=(t,v)=>{const z=mid(a,b,t);return[z[0]+o[0],y+v,z[1]+o[1]]};lm.quad(P(.36,0),P(.64,0),P(.64,9),P(.36,9),k)}}
  /* Супремийский: обожжённая глина, трубы мастерских */
  let n=0;for(const q of quads('s'))if(ok(q)){for(const s of splits(q,R()<.4?2:1))house(s,12+R()*9,8+R()*4,pick(['#b06048','#a05340','#bd7355','#95503c']),pick(['#7b4032','#6b372c','#884c3a','#5c332c']),'gable',2);
    if(R()<.16){const c=mid(q[0],q[2]),h=34+R()*20;cyl(lm,at(c[0],c[1],H(c[0],c[1])),0,0,0,4.6,3,h,7,'#8f4632');if(n++%6===0)smoke.push([c[0],c[1],h,.8])}}
  /* Мередийский: белый известняк, аркады в первых этажах, черепица */
  for(const q of quads('m'))if(ok(q))for(const s of splits(q,2))house(s,17+R()*9,8+R()*4,pick(['#f4eee0','#efe6d2','#f8f4ea','#e8dcc2']),pick(['#bd6a44','#ad5a3a','#c87c55','#b56141']),'gable',3,1);
  /* Весперийский: бледно-серый туф */
  for(const q of quads('v'))if(ok(q))for(const s of splits(q,R()<.5?2:1))house(s,14+R()*8,7+R()*3,pick(['#c9c7c2','#bdbcb8','#d5d2ca','#b3b2b0']),pick(['#6f7f92','#647386','#7d8a99','#5a6679']),'hip',3);
  /* Ночной город: дощатые дома вплотную, заплаты на крышах */
  const nw=['#8d7355','#7a624a','#9b8160','#6c5743','#a48e70'],nr=['#6b5238','#5a4632','#7d6443','#4c3d30','#8a7450','#6a4a38'];
  for(const q of quads('n'))if(ok(q)){const far=ss(1800,3600,polar(...q[0])[0]),m=low?1:R()<.62-far*.35?2:1;for(const s of splits(q,m)){if(R()<.06+far*.1)continue;const v=s.map(p=>[p[0]+(R()-.5)*5,p[1]+(R()-.5)*5]);house(g(v,m>1?1:.8+R()*.18),(8+R()*8)*(1.15-far*.4),4+R()*4,pick(nw),pick(nr),'gable',R()<.45?1:0)}}
}

/* ---------- стены, ворота, аванпосты ---------- */
const S1='#dcc892';
/* система у стены: u по ходу стены, -w наружу */
const wa=(t,r,h=0)=>{const[x,y]=pol(t,r);return at(x,y,H(x,y)+h,rad(t)+Math.PI/2)};
const GODC=[['#2f7fb0','#7cc4dc','#e8f3f0','#1f4f7a'],['#e9eef0','#9fc3d6','#c9d4da','#6f8ea3'],['#c08a2e','#7f9a45','#e6c76a','#6b4c2a'],['#c8391f','#f0872a','#f6c65a','#5c1c18']];
function mosaic(f,w,n,sg){const c=GODC[n%4];box(lm,f,0,14,w,26,40,.8,'#f3e6bf');
  for(let i=0;i<7;i++)for(let j=0;j<11;j++){const u=-11.2+i*3.2,v=16.5+j*3.2,d=Math.hypot(i-3,(j-5.5)*.8),k=jit(c[d<1.4?2:d<2.8?1:(i+j+(n>>2))%3?0:3],.14),z=w+sg*.6;lm.quad(f(u,v,z),f(u+3,v,z),f(u+3,v+3,z),f(u,v+3,z),k)}}
function walls(){
  let nt=0;const gt=GEO.GATEI.map(GT),near=(t,l,d)=>l.some(g=>{let q=Math.abs(t%360-g%360);if(q>180)q=360-q;return q*30.5<d});
  for(let t=GEO.T0;t<GEO.TE;t+=.4){if(near(t+.2,gt,15))continue;const a=pol(t,Rw(t)),b=pol(t+.4,Rw(t+.4)),m=mid(a,b),L=12.6,y=Math.min(H(...a),H(...b),H(...pol(t,Rw(t)+9)))-3,f=at(m[0],m[1],y,rad(t+.2)+Math.PI/2);
    box(lm,f,0,0,0,L,35,17,S1);for(const s of[-1,1])box(lm,f,0,35,s*7.4,L*.55,5,2.4,S1);box(lm,f,0,20,-8.8,L,2,.8,'#cfae62')}
  for(const[t,s]of[[GEO.T0,1],[GEO.TE,-1]])tower(lm,wa(t,Rw(t),-3),0,0,15,52,S1,null,0,12);
  OUT.forEach((t,i)=>{const f=wa(t,Rw(t),-4);box(lm,f,0,0,0,42,66,40,S1,.92);box(lm,f,0,66,0,44,5,42,'#f0dca2');for(const u of[-18,-6,6,18])for(const w of[-18,18])box(lm,f,u,71,w,7,6,4,S1);
    cyl(lm,f,0,71,0,9,8,14,8,'#f0dca2');cone(lm,f,0,85,0,11,14,8,GODC[i%4][0]);mosaic(f,-20.6,i,-1);mosaic(f,20.6,i,1);
    for(const s of[-1,1]){box(lm,f,s*24,0,-38,2,7,34,'#d9c184');box(glow,f,s*23,7,-54,2.6,3,2.6,'#ffb04a')}box(lm,f,-15,0,-55,17,7,2,'#d9c184');box(lm,f,15,0,-55,17,7,2,'#d9c184');
    const[x,y]=pol(t,Rw(t)+38);guard(x,y);halo.push([x,y,10,60])});
  for(const i of GEO.GATEI){const t=GT(i),f=wa(t,Rw(t),-2);for(const s of[-1,1])tower(lm,f,s*22,0,11,62,S1,'#a8562f',22,10);box(lm,f,0,27,0,36,20,20,S1);for(let k=-1;k<2;k++)box(lm,f,k*11,47,0,5,5,20,S1);box(lm,f,0,0,3,27,27,2,'#4a3524');box(lm,f,0,0,-6,24,25,2,'#2c211a');
    box(glow,f,-13,20,-11,3,5,3,'#ffb04a');box(glow,f,13,20,-11,3,5,3,'#ffb04a');const[x,y]=pol(t,Rw(t)+26);halo.push([x,y,20,90]);for(const s of[-1,1]){const p=f(s*12,0,-20);guard(p[0],p[2])}}
  /* Камень Основания перед Воротами Основания */
  const k=wa(GT(2),Rw(GT(2))+46);cyl(lm,k,16,-1,0,9,7,8,7,'#8d8d8c',true);cyl(lm,k,16,7,0,7,3,3,7,'#9a9a98',true);
  /* акведук с северных холмов, проходит над Кузнечными воротами */
  const at0=OUT[6]+2.2;for(let r=980;r<4560;r+=26){const f=wa(at0,r),g=pol(at0,r),q=pol(at0,r+26),top=r=>Math.max(62+(r-980)*.022,H(...pol(at0,r))+26),y=H(...g),h=top(r)-y;if(g[1]<B0.y0+20)break;
    box(lm,f,0,-3,0,7,h+3,6,'#c9bd9f',.8);const F=at(...mid(g,q),0,rad(at0)+Math.PI/2);box(lm,F,0,top(r)-9,0,6,9,27,'#d3c7a9');box(lm,F,0,top(r),0,8,2.4,27,'#ded3b7')}
  const e=wa(at0,960);box(lm,e,0,0,0,30,54,26,'#d3c7a9');hip(lm,e,0,54,0,30,26,10,'#7d3527');box(lm,e,0,4,14,12,16,1,'#2f6f8c');
}
const guards=[],folk=[],halo=[];
const guard=(x,y)=>guards.push([x,y]);

/* ---------- лодки и корабли ---------- */
function hull(b,f,L,W,h,c){const s=[[-.5,.55,1.25],[-.3,.95,1.02],[.05,1,.95],[.32,.72,1.05],[.52,.04,1.35]];const k=jit(c,.06),k2=jit('#c9a271',.05);
  for(let i=0;i<4;i++){const p=s[i],q=s[i+1];for(const z of[-1,1])b.quad(f(p[0]*L,0,z*W*.32*p[1]),f(q[0]*L,0,z*W*.32*q[1]),f(q[0]*L,h*q[2],z*W/2*q[1]),f(p[0]*L,h*p[2],z*W/2*p[1]),k);b.quad(f(p[0]*L,h*.8,-W*.46*p[1]),f(q[0]*L,h*.8,-W*.46*q[1]),f(q[0]*L,h*.8,W*.46*q[1]),f(p[0]*L,h*.8,W*.46*p[1]),k2)}
  b.quad(f(-.5*L,0,-W*.17),f(-.5*L,0,W*.17),f(-.5*L,h*1.25,W*.27),f(-.5*L,h*1.25,-W*.27),k)}
function boat(x,y,a,s=1){hull(lm,at(x,y,-1,a,s),24,9,5,'#7a5636')}
function ship(x,y,a,s,sail,furl){const f=at(x,y,-3,a,s);hull(lm,f,78,22,14,'#6b4a30');box(lm,f,-30,13,0,16,8,16,'#7d5938');for(const[u,h]of[[-16,58],[8,68],[27,50]]){box(lm,f,u,10,0,1.6,h,1.6,'#4c3724');for(const[v,w]of[[.34,30],[.62,23]]){const y0=10+h*v,wd=w;box(lm,f,u,y0+h*.24,0,1.2,1.2,wd,'#4c3724');if(!furl){const k=jit(sail,.05);lm.quad(f(u+.5,y0+h*.24,-wd/2),f(u+.5,y0+h*.24,wd/2),f(u+5,y0+h*.1,wd/2*1.04),f(u+5,y0+h*.1,-wd/2*1.04),k);lm.quad(f(u+5,y0+h*.1,-wd/2*1.04),f(u+5,y0+h*.1,wd/2*1.04),f(u+1,y0,wd/2),f(u+1,y0,-wd/2),k)}else box(lm,f,u,y0+h*.2,0,2.6,2.6,wd*.92,sail)}}}

/* ---------- отдельные места ---------- */
function banner(f,u,v,w,h,c){box(lm,f,u,v,w,1,h,1,'#4a3a2a');const k=jit(c);lm.quad(f(u+.5,v+h,w),f(u+13,v+h-1,w+1),f(u+13,v+h-10,w+1),f(u+.5,v+h-11,w),k)}
const pl=id=>PLACES.find(p=>p.id===id);
const beacons=[];
function palace(){
  const M='#f2eee4',M2='#e4ddcf',Y='#cfae66',Y2='#bd9a55',[x,y]=C0,h0=H(x,y)-1,f=at(x,y,h0);
  /* основание: глухой жёлтый песчаник в четыре этажа */
  box(lm,f,0,0,0,236,7,206,Y2);box(lm,f,0,7,0,224,56,190,Y,.94);for(let i=1;i<4;i++)box(lm,f,0,7+i*14,0,222-i*3,1.6,189-i*3,Y2);
  /* лестница к южному входу */
  for(let i=0;i<9;i++)box(lm,f,0,0,122-i*4,54-i*1.5,3.4*(i+1),6,M2);box(lm,f,0,0,93,40,44,8,Y2);box(lm,f,0,28,97.5,17,16,1,'#33261c');box(veinB,f,0,46,97.5,34,2,1,'#fff');
  /* сиденье: мраморная терраса */
  box(lm,f,0,63,6,214,6,176,M2);box(lm,f,0,69,40,120,22,80,M,1,true);hip(lm,f,0,91,40,120,80,16,'#d6cfc0');wins(f,0,73,40,120,80,10,2,5,.8);
  /* подлокотники */
  for(const s of[-1,1]){box(lm,f,s*88,69,14,36,46,150,M);box(lm,f,s*88,115,14,42,6,158,M2);wins(f,s*88,78,14,36,150,3,2,5,.7);tower(lm,f,s*88,84,17,140,M,'#d8a24a',30,12,20);for(let i=0;i<6;i++){const z=-44+i*22;(R()<.7?win:winD).quad(f(s*106.4,84,z-3),f(s*106.4,84,z+3),f(s*106.4,96,z+3),f(s*106.4,96,z-3),WK)}}
  /* спинка: высокий мраморный корпус с зубцами-шпилями */
  box(lm,f,0,69,-62,212,120,46,M);box(lm,f,0,189,-62,218,6,52,M2);box(lm,f,0,195,-62,150,34,42,M);box(lm,f,0,229,-62,156,5,48,M2);box(lm,f,0,234,-62,80,30,36,M);
  for(const[u,v,r,h]of[[-98,150,15,150],[98,150,15,150],[-62,190,11,92],[62,190,11,92],[0,240,14,70]])tower(lm,f,u,-62,r,h,M,'#d8a24a',r*2.6,12,v-60);
  for(let r=0;r<4;r++)for(let i=0;i<13;i++){const u=-90+i*15,v=80+r*27;(R()<.72?win:winD).quad(f(u-2.6,v,-38.4),f(u+2.6,v,-38.4),f(u+2.6,v+12,-38.4),f(u-2.6,v+12,-38.4),WK)}
  wins(f,0,205,-62,150,42,9,1,6,.8);cyl(lm,f,0,244,-42,13,13,3,16,'#d8a24a');cyl(veinB,at(x,y-39,h0),0,247,0,0.1,0.1,1,4,'#fff');
  /* прожилки свиткового камня */
  const V=(a,z,w=2.2)=>{for(let i=1;i<a.length;i++){const p=a[i-1],q=a[i],L=Math.hypot(q[0]-p[0],q[1]-p[1]),n=[-(q[1]-p[1])/L*w/2,(q[0]-p[0])/L*w/2];veinB.quad(f(p[0]-n[0],p[1]-n[1],z),f(q[0]-n[0],q[1]-n[1],z),f(q[0]+n[0],q[1]+n[1],z),f(p[0]+n[0],p[1]+n[1],z),WK)}};
  for(const z of[-38,-85.6])for(let k=0;k<7;k++){let u=-90+k*30,v=70;const a=[[u,v]];while(v<186){u+=(R()-.5)*22;v+=16+R()*14;a.push([clamp(u,-103,103),Math.min(v,188)])}V(a,z)}
  for(let k=0;k<4;k++){let u=-54+k*36,v=196;const a=[[u,v]];while(v<226){u+=(R()-.5)*18;v+=12;a.push([u,v])}V(a,-40.4)}
  for(const s of[-1,1])for(const q of[-1,1])for(let k=0;k<6;k++){let z=-50+k*24,v=70;const a=[[z,v]];while(v<112){z+=(R()-.5)*14;v+=12;a.push([z,Math.min(v,114)])}for(let i=1;i<a.length;i++){const X=s*88+q*18.4,p=a[i-1],e=a[i];veinB.quad(f(X,p[1],p[0]-1),f(X,p[1],p[0]+1),f(X,e[1],e[0]+1),f(X,e[1],e[0]-1),WK)}}
  for(const q of[[-88,121],[88,121],[0,264]])banner(f,q[0],q[1],q[0]?80:-62,q[0]?50:92,'#c9581a');
  /* ограда и двенадцать башен с маяками */
  for(let t=0;t<360;t+=3){const c=Math.min(...[0,90,180,270,360].map(g=>Math.abs(t+1.5-g)));if(c<3)continue;const g=wa(t+1.5,RP,-3);box(lm,g,0,0,0,12.4,27,8,M);for(const s of[-1,1])box(lm,g,0,27,s*3,5.5,3.4,1.6,M2)}
  for(let i=0;i<12;i++){const g=wa(i*30+15,RP,-3);cyl(lm,g,0,0,0,23,15,34,12,M,false);cyl(lm,g,0,34,0,15,9,44,12,M,false);cyl(lm,g,0,78,0,9,17,6,12,M2,false);cyl(lm,g,0,84,0,17,17,4,12,M2);crown(lm,g,0,88,0,15,10,M);cyl(lm,g,0,88,0,5,4,10,8,'#6d5a3a');cyl(lm,g,0,98,0,5,9,5,8,'#8a6a34');
    for(let k=0;k<4;k++){const a=k*Math.PI/2+.4;cyl(lm,g,Math.cos(a)*12,88,Math.sin(a)*12,1.1,1.1,28,5,M2,false)}cone(lm,g,0,116,0,14.5,40,12,'#d8a24a');cone(bea,g,0,103,0,7,14,7,'#fff');
    for(let k=0;k<4;k++){const a=k*Math.PI/2+.8,c=Math.cos(a)*12.6,s=Math.sin(a)*12.6;win.quad(g(c-s*.14,50,s+c*.14),g(c+s*.14,50,s-c*.14),g(c*.96+s*.14,58,s*.96-c*.14),g(c*.96-s*.14,58,s*.96+c*.14),WK)}
    const p=pol(i*30+15,RP);beacons.push([p[0],p[1],110])}
  for(const t of[0,90,180,270]){const g=wa(t,RP,-3);for(const s of[-1,1])cyl(lm,g,s*15,0,0,8,6,40,8,M);box(lm,g,0,24,0,24,12,9,M);box(lm,g,0,0,0,20,24,2,'#4a3524');for(const s of[-1,1]){const p=g(s*11,0,-14);guard(p[0],p[2])}}
  for(let i=0;i<40;i++)folk.push([x+34+i%3*4+(R()-.5)*3,y+250+i*4]); /* очередь челобитчиков у южных ворот */
  for(let i=0;i<44;i++){const a=R()*6.28;const X=x+Math.cos(a)*(176+R()*24),Y=y+Math.sin(a)*(176+R()*24);if(Math.abs(X-x)>30)trees.push([X,Y,.7])}
  }

function places(){
  palace();
  const h=(p,a,...r)=>hall(p.x,p.y,a,...r);let p,f;
  { /* Р3 Посольская улица: четыре больших посольства со знамёнами */
    p=pl('r3');for(const[t,r,c]of[[184,470,'#46607d'],[196,480,'#54466f'],[183,640,'#3f8a55'],[197,650,'#d2a12f']]){const[x,y]=pol(t,r);const g=hall(x,y,rad(t)+Math.PI/2,64,34,30,13,'#f6f1e6','#5d9484',{hip:1,n:7,r:3,sz:4,p:.8});box(lm,g,0,30,0,18,16,18,'#f6f1e6');dome(lm,g,0,46,0,10,'#5d9484');for(const s of[-1,1])banner(g,s*24,30,18,30,c)}}
  { /* Р4 Подворье Принца Батакии: белый двор, над воротами башня */
    p=pl('r4');f=h(p,0,74,26,26,11,'#fbf8f0','#4c4a52',{hip:1,n:7,r:2,sz:4});yard(f,46,46);tower(lm,f,0,46,7,38,'#fbf8f0','#c9581a',14,8);box(glow,f,0,22,54,3,8,1,'#ff8a2a')}
  { /* Р5 лавка Рэдвуда: три этажа, вывеска с чашей и кольцом */
    p=pl('r5');f=h(p,.3,26,22,30,11,'#efe0bd','#8a3f34',{n:3,r:3,sz:3.6,p:.9});box(lm,f,16,20,12,6,1,1,'#3a2a1c');cyl(lm,f,17,13,12,1.4,3.4,5,8,'#e0b13a');cyl(lm,f,17,19,12,2.6,2.6,1,8,'#e0b13a');halo.push([p.x,p.y+14,10,40])}
  { /* К1 дом Хальмгардов: старый базальтовый особняк, герб с башней и колосом */
    p=pl('k1');f=h(p,rad(338)+Math.PI/2,78,34,36,18,'#45444d','#262b38',{n:8,r:3,sz:4,p:.45});for(const s of[-1,1])tower(lm,f,s*42,0,11,66,'#45444d','#262b38',30,8);box(lm,f,0,14,17.6,12,15,1.4,'#c9a13a');box(lm,f,-2,17,18.6,4,9,.6,'#45444d');box(lm,f,3,17,18.6,1.4,10,.6,'#6b7a2e');yard(f,56,46)}
  { /* К2 «Медный очаг»: каменный купол над вечным огнём */
    p=pl('k2');f=at(p.x,p.y,H(p.x,p.y)-1,rad(8)+Math.PI/2);cyl(lm,f,0,0,0,44,43,4,16,'#77737a');for(let i=0;i<12;i++){const a=i/12*6.283;cyl(lm,f,Math.cos(a)*30,4,Math.sin(a)*30,3.2,2.8,26,7,'#5a5560')}cyl(lm,f,0,30,0,35,35,6,16,'#5a5560',false);dome(lm,f,0,34,0,34,'#b8703a',16);cyl(lm,f,0,4,0,11,8,7,10,'#b8703a');cone(glow,f,0,11,0,8,17,8,'#ff7a22');
    for(let i=0;i<20;i++){const a=i/20*6.283;if(i===5)continue;box(lm,at(...(q=>[q[0],q[2],q[1]])(f(Math.cos(a)*54,0,Math.sin(a)*54)),rad(98)+a+Math.PI/2),0,0,0,17,9,3,'#5a5560')}for(const s of[-1,1])box(lm,f,s*7,0,54,7,16,2,'#c77f45');halo.push([p.x,p.y,24,150]);smoke.push([p.x,p.y,70,.35])}
  { /* С1 Свитковая Компания: мастерские за высоким забором */
    p=pl('s1');for(const[a,b,c]of[[-30,-24,0],[30,-24,0],[0,22,0]])f=hall(p.x+a,p.y+b,c,46,22,20,10,'#a9512f','#4c2a26',{n:5,p:.9});f=at(p.x,p.y,H(p.x,p.y)-2);for(const s of[-1,1]){box(lm,f,s*66,0,0,4,18,116,'#8c4230');box(lm,f,0,0,s*58,132,18,4,'#8c4230')}for(let i=0;i<8;i++){const u=-46+i*13;box(lm,f,u,2,44,9,8,8,'#9a7a4e');box(glow,f,u,5,44,9.4,1.2,8.4,'#ff8a2a')}cyl(lm,f,48,0,20,5,3.4,54,8,'#8f4632');smoke.push([p.x+48,p.y+20,56,.6]);halo.push([p.x,p.y+44,10,90])}
  { /* С2 кузнечные дворы: горны под навесами */
    p=pl('s2');for(let i=0;i<9;i++){const x=p.x-44+i%3*44,y=p.y-40+(i/3|0)*38;const g=hall(x,y,.5,24,15,11,7,'#8a4a34','#3c2a28',{n:0});box(lm,g,0,0,12,20,2,9,'#6b5a4a');box(glow,g,-5,2,12,6,4,5,'#ff5a20');cyl(lm,g,9,8,-3,2.8,2.2,24,6,'#5f3a30');if(i%3===0)smoke.push([x,y,34,.8]);folk.push([x+6,y+17])}halo.push([p.x,p.y,10,150])}
  { /* С3 Серная улица: цветные дымы, бочки у дверей */
    p=pl('s3');for(let i=0;i<8;i++){const x=p.x-75+i*21,y=p.y+(i%2?16:-16),g=at(x,y,H(x,y));cyl(lm,g,0,0,0,2.4,2.4,5,7,'#7a5430');cyl(lm,g,5,0,1,2.4,2.4,5,7,'#7a5430');box(lm,g,-6,0,0,5,3,4,'#cdb98f')}smoke.push([p.x-30,p.y,26,.6,'#b9a63c'],[p.x+40,p.y-10,26,.6,'#7c9a5a']);
    const[bx,by]=[p.x+55,p.y+30],g=at(bx,by,H(bx,by));for(const s of[-1,1])box(lm,g,s*11,0,0,3,17,18,'#2c2322');box(lm,g,0,0,-9,24,9,3,'#2c2322')} /* сгоревший дом */
  { /* М1 фонтан Глассии */
    p=pl('m1');f=at(p.x,p.y,H(p.x,p.y));cyl(lm,f,0,0,0,58,58,2,24,'#efe8d8');for(let i=0;i<28;i++){const a=i/28*6.283,e=(i+1)/28*6.283,q=(a,r,v)=>f(Math.cos(a)*r,v,Math.sin(a)*r),k=jit('#f6f1e4',.04);wat.tri(f(0,4.6,0),q(a,37,4.6),q(e,37,4.6),WK);lm.quad(q(a,37,6),q(e,37,6),q(e,42,6),q(a,42,6),k);lm.quad(q(a,42,6),q(e,42,6),q(e,42,0),q(a,42,0),k);lm.quad(q(a,37,6),q(e,37,6),q(e,37,2),q(a,37,2),k);if(i%2)box(lm,at(p.x+Math.cos(a)*52,p.y+Math.sin(a)*52,H(p.x,p.y),a+Math.PI/2),0,2,0,9,3.4,3.4,'#dcd2bd')}
    cyl(lm,f,0,2,0,8,6,16,10,'#f6f1e4');cyl(lm,f,0,18,0,6,19,5,14,'#f6f1e4',false);cyl(wat,f,0,21.5,0,17,17,.2,14,'#fff');cyl(lm,f,0,18,0,4,3,16,8,'#f6f1e4');cyl(lm,f,0,34,0,3,9,3.4,10,'#f6f1e4',false);cyl(jet,f,0,36,0,1.6,.4,15,6,'#fff');for(let i=0;i<10;i++){const a=i/10*6.283;for(const[r0,r1,v0,v1]of[[17,24,22,18],[24,27,18,5],[8.5,12,37,33],[12,13.5,33,22]]){const c=Math.cos(a),s=Math.sin(a);jet.quad(f(c*r0-s*1.3,v0,s*r0+c*1.3),f(c*r0+s*1.3,v0,s*r0-c*1.3),f(c*r1+s*1.3,v1,s*r1-c*1.3),f(c*r1-s*1.3,v1,s*r1+c*1.3),WK)}}
    for(let i=0;i<46;i++){const a=R()*6.28,r=46+R()*28;folk.push([p.x+Math.cos(a)*r,p.y+Math.sin(a)*r])}}
  { /* М2 Торговая палата: колоннада */
    p=pl('m2');const a=.35;f=at(p.x,p.y,H(p.x,p.y)-1,a);for(let i=0;i<4;i++)box(lm,f,0,i*2,4,98-i*4,2,60-i*4,'#efe8d8');box(lm,f,0,8,-6,78,32,34,'#f8f4ea',1,true);gable(lm,f,0,46,2,92,54,16,'#c25e38','#f8f4ea');box(lm,f,0,40,2,92,6,54,'#efe8d8');for(let i=0;i<10;i++)cyl(lm,f,-41+i*9.1,8,25,2.6,2.2,32,8,'#fbf8f0');for(const s of[-1,1])for(let i=0;i<4;i++)cyl(lm,f,s*43,8,-20+i*13,2.4,2,32,7,'#fbf8f0');wins(f,0,14,-6,78,34,8,2,4,.8)}
  { /* М3 гавань: молы, причалы, отдельный Батакийский причал, таможня */
    for(const m of GEO.MOLES){const l=curve(m);for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i],q=mid(a,b);box(lm,at(q[0],q[1],-14,Math.atan2(b[1]-a[1],b[0]-a[0])),0,0,0,Math.hypot(b[0]-a[0],b[1]-a[1])+3,21,30,'#b7ab93',.9)}const e=l[l.length-1];tower(lm,at(e[0],e[1],5),0,0,9,34,'#efe6d2',null,0,10);cyl(glow,at(e[0],e[1],5),0,34,0,4,4,6,8,'#ffb347');halo.push([e[0],e[1],42,130])}
    for(let i=0;i<8;i++){const x=4130+i*88;let y=5100;while(S(x,y)>2&&y<5500)y+=4;pier([x,y-10],[x+(i%2?4:-4),y+118],15,'#a88a60');if(i%2)ship(x+34,y+66,Math.PI/2+.05,.95,'#efe6d2',true);else boat(x+22,y+60,1.5,1.3)}
    pier([5046,5352],[4968,5290],22,'#c7a673');f=at(4990,5345,6,-.68);for(let i=0;i<8;i++){const u=-34+i*9,w=(i%3)*9-9;box(lm,f,u,0,w,7.6,7+i%3*3,7,'#9a7a4e');box(glow,f,u,3,w,8,1,7.4,'#ff8a2a')}for(let i=0;i<12;i++)box(lm,f,-54+i*9,0,-20,1.6,10,1.6,'#6b4d31');box(lm,f,-4,5,-20,102,1.4,1,'#6b4d31');halo.push([4990,5345,12,120]);
    ship(4905,5345,.9,1.15,'#3a3440',true);for(const q of[[4972,5322],[5012,5318],[4960,5362]])guard(...q);
    hall(4640,5085,0,70,24,20,10,'#f4eee0','#b9552f',{n:7,r:2,sz:4});hall(4310,5080,.1,54,22,16,9,'#e8dcc2','#c25e38',{n:5});
    for(let i=0;i<9;i++){const x=4180+i*66,y=5128,g=at(x,y,H(x,y),R());box(lm,g,0,0,0,9,7,8,'#9a7a4e');box(lm,g,8,0,5,7,5,7,'#8a6a45');folk.push([x+14,y+3],[x-9,y-5])}}
  { /* В1 архив: серые корпуса с крытыми переходами */
    p=pl('v1');const a=rad(184)+Math.PI/2;for(let i=0;i<3;i++)for(const s of[-1,1]){const x=p.x+s*38*Math.cos(a)-(i-1)*52*Math.sin(a)*1,y=p.y+s*38*Math.sin(a)+(i-1)*52*Math.cos(a);hall(x,y,a,50,28,24,10,'#d5d2ca','#647386',{hip:1,n:6,r:2,sz:3.6,p:.5})}
    f=at(p.x,p.y,H(p.x,p.y)-1,a);for(const w of[-52,0,52])box(lm,f,0,12,w,30,9,8,'#c9c7c2');for(const s of[-1,1])box(lm,f,s*38,12,-26,8,9,28,'#c9c7c2'),box(lm,f,s*38,12,26,8,9,28,'#c9c7c2');box(lm,f,0,0,0,18,50,18,'#d5d2ca');hip(lm,f,0,50,0,18,18,14,'#647386')}
  { /* В2 Анненшафт: учебный корпус и библиотека с куполом */
    p=pl('v2');f=h(p,.5,96,28,28,12,'#cfccc4','#4f5f78',{hip:1,n:10,r:3,sz:3.6,p:.75});cyl(lm,f,0,0,34,22,22,30,14,'#d8d5cd');dome(lm,f,0,30,34,22,'#4f5f78',14);for(let i=0;i<8;i++){const q=i/8*6.28;(i%3?win:winD).quad(f(Math.cos(q)*22.4-2,14,34+Math.sin(q)*22.4),f(Math.cos(q)*22.4+2,14,34+Math.sin(q)*22.4),f(Math.cos(q)*22.4+2,23,34+Math.sin(q)*22.4),f(Math.cos(q)*22.4-2,23,34+Math.sin(q)*22.4),WK)}for(const s of[-1,1])tower(lm,f,s*50,0,9,50,'#cfccc4','#4f5f78',22,8)}
  { /* В3 крыша Вентуса: плоская крыша без перил, круг из шестнадцати столбиков с лентами */
    p=pl('v3');f=at(p.x,p.y,H(p.x,p.y)-1,.2);box(lm,f,0,0,0,62,34,62,'#c9c7c2');for(const s of[0,1])wins(f,0,8,0,62,62,7,2,4,.4);box(lm,f,0,34,0,64,1.4,64,'#dedbd2');for(let i=0;i<16;i++){const a=i/16*6.283,u=Math.cos(a)*22,w=Math.sin(a)*22;box(lm,f,u,35,w,2.4,14,2.4,'#efece4');const k=jit(pick(['#f3efe6','#9fc3d6','#c94f3a','#e3c27f','#7da7b8']));lm.quad(f(u,48,w),f(u+10,50,w+3),f(u+10,48,w+3),f(u,46,w),k);lm.quad(f(u,45,w),f(u+8,44,w+4),f(u+8,42.4,w+4),f(u,43,w),k)}for(let i=0;i<9;i++)box(lm,f,-26+i*6,0,34,6,i*4+2,6,'#bdbcb8')}
  { /* Н1 Пошлинный двор: очередь, менялы */
    p=pl('n1');for(let i=0;i<90;i++){const k=i/90,[x,y]=pol(GT(2)+(R()-.5)*.35,Rw(GT(2))+30+k*230);folk.push([x+(i%3-1)*4,y+(R()-.5)*4])}for(let i=0;i<14;i++){const a=i/14*6.28;if(Math.abs(Math.sin(a))<.35)continue;const x=p.x+Math.cos(a)*66,y=p.y+Math.sin(a)*66;stall(x,y,a+1.57)}
    const[x,y]=pol(GT(2)+1.5,Rw(GT(2))+62);hall(x,y,rad(GT(2))+Math.PI/2,28,14,12,7,'#d9c184','#a8562f',{n:3,p:1})}
  { /* Н6 рынок вдоль стены */
    for(let t=170;t<187.5;t+=.75)for(const r of[58,82,104]){if(R()<.12)continue;const[x,y]=pol(t+R()*.3,Rw(t)+r+R()*8);if(S(x,y)<6)continue;stall(x,y,rad(t)+Math.PI/2+(R()-.5)*.5);if(R()<.7)folk.push([x+7,y+6])}}
  { /* Н2 Пепельный квартал: дом старосты с пепельно-серой крышей и посты на углах */
    p=pl('n2');hall(p.x,p.y,.7,34,20,17,9,'#a39c8f','#77736d',{n:4,p:.9});for(const[a,b]of[[-60,-50],[60,-40],[-50,60],[55,55]]){const g=at(p.x+a,p.y+b,H(p.x+a,p.y+b));box(glow,g,0,8,0,2.4,3,2.4,'#ffb04a');box(lm,g,0,0,0,1.2,8,1.2,'#4c3724');folk.push([p.x+a+4,p.y+b,1])}}
  p=pl('n3');hall(p.x,p.y,.3,30,18,15,9,'#8d8474','#4f5b60',{n:3});
  { /* Н4 Полуночный двор: двор-каре и колокольня */
    p=pl('n4');f=at(p.x,p.y,H(p.x,p.y)-1);for(const[a,b,c,l]of[[0,-52,0,110],[-58,0,1.5708,86],[58,0,1.5708,86]])hall(p.x+a,p.y+b,c,l,22,18,10,'#8b8074','#4a3f3a',{n:7,r:2,p:.7});tower(lm,f,0,-52,10,58,'#8b8074',null,0,8);for(const s of[-1,1])box(lm,f,s*6,58,-52,2,16,12,'#6b5a4a');hip(lm,f,0,74,-52,16,14,10,'#4a3f3a');dome(lm,f,0,61,-52,4.6,'#b08a3c',8);box(lm,f,22,0,-20,14,12,1.4,'#6b4d31');for(const s of[-1,1]){cyl(lm,f,s*9,0,12,5,5,6,8,'#3b3533');box(glow,f,s*9,0,17,3,2,2,'#ff7a30')}for(let i=0;i<44;i++)folk.push([p.x-40+i%22*4,p.y+22+(i/22|0)*7+R()*2]);halo.push([p.x,p.y+10,12,130])}
  { /* Н5 Береговая слобода: лодки на гальке, сети, коптильни */
    p=pl('n5');for(let i=0;i<9;i++){const x=p.x-190+i*46;let y=5650;while(S(x,y)>14&&y<6700)y+=4;if(y>6600)continue;hullOn(x,y-4,1.2+R()*.7);if(i%3===0)pier([x+16,y+4],[x+30,y+70],8,'#8d6f4c'),boat(x+44,y+58,1.3,1);if(i%2){const g=at(x-10,y-34,H(x-10,y-34),R());for(const s of[-1,1])box(lm,g,s*9,0,0,1,10,1,'#5b452d');box(lm,g,0,3,0,17,6,.4,'#b9ad8c')}}hall(p.x-10,p.y-26,.3,36,16,13,8,'#7a624a','#4c3d30',{n:3});hall(p.x-60,p.y-50,.1,18,14,14,9,'#5f4b3a','#3c3028',{n:0});smoke.push([p.x-60,p.y-50,24,.4])}
  { /* Н7 «Шестнадцатый» */
    p=pl('n7');f=h(p,.7,42,24,18,12,'#94714c','#5a3a2a',{n:5,r:2,p:1});box(lm,f,-14,0,15,14,12,10,'#94714c');box(lm,f,12,14,14,1,1,6,'#3a2a1c');box(lm,f,12,6,17,8,8,1,'#e0c070');halo.push([p.x,p.y+16,12,60]);folk.push([p.x+18,p.y+22],[p.x+12,p.y+26])}
  /* каменные колодцы и навесы в Ночном городе */
  for(const id of['sp1','sp2','sp4'])well(pl(id).x,pl(id).y);
  p=pl('sp3');for(let i=0;i<3;i++){const g=hall(p.x-36+i*30,p.y-26,0,24,18,12,8,'#77624a','#433529',{n:1});cyl(lm,g,8,10,0,2.4,2,20,6,'#5a4a40')}smoke.push([p.x,p.y-26,30,.5]);well(p.x,p.y);
  p=pl('sp5');{let y=p.y;while(S(p.x,y)>3&&y<6500)y+=3;f=at(p.x,y,0,0);box(lm,f,0,0,-6,16,12,6,'#6d6258');box(lm,f,0,0,-2.6,9,8,1,'#14100e')}
  { /* маяк */
    const[x,y]=GEO.LIGHT;f=at(x,y,H(x,y)-1);tower(lm,f,0,0,15,92,'#f4eee0',null,0,12);cyl(glow,f,0,92,0,8,8,12,8,'#ffb347');cone(lm,f,0,104,0,12,14,8,'#c25e38');halo.push([x,y,98,340]);hall(x-46,y+20,.2,30,16,12,7,'#e8dcc2','#c25e38',{n:3})}
  ESTATES.forEach(([x,y],i)=>{const a=rad(i*13-20),g=hall(x,y,a,66,32,22,13,'#f4eee0','#b9552f',{hip:1,n:6,sz:4});for(const s of[-1,1])box(lm,g,s*58,0,12,26,12,18,'#cdb98f');for(let k=0;k<14;k++){const q=k/14*6.283;trees.push([x+Math.cos(q)*152,y+Math.sin(q)*98,1])}});
  /* корабли в бухте */
  for(const[x,y,a,s,c]of[[4420,5640,.4,1.5,'#efe6d2'],[4760,5760,-.5,1.6,'#e6d9bd'],[4560,6250,1.3,1.7,'#efe6d2'],[5150,6500,.2,1.6,'#3a3440'],[3700,6250,2.7,1.5,'#e6d9bd'],[4950,7000,.9,1.8,'#efe6d2'],[2700,7100,.1,1.7,'#c9581a'],[6000,7450,2.9,1.7,'#efe6d2'],[4350,5560,1.6,1.2,'#efe6d2']])ship(x,y,a,s,c,false);
  for(let i=0;i<22;i++){const x=3300+R()*2200,y=5500+R()*1300;if(S(x,y)<-40)boat(x,y,R()*6,1.4)}
}
function stall(x,y,a){const f=at(x,y,H(x,y),a);for(const s of[-1,1])box(lm,f,s*5,0,0,.9,9,.9,'#5b452d');gable(lm,f,0,8,0,11,9,4,pick(['#b4492d','#e3c27f','#4f7a82','#8a9a50','#efe6d2','#8c6a4a']));box(lm,f,0,0,2,10,3.4,3,'#8a6a45')}
function well(x,y){const f=at(x,y,H(x,y));cyl(lm,f,0,0,0,10,10,5,10,'#8d8a84');cyl(lm,f,0,5,0,7,7,.3,10,'#1a1614');for(const s of[-1,1])box(lm,f,s*9,0,0,2,17,2,'#5b452d');gable(lm,f,0,16,0,22,14,7,'#5a4632')}
function hullOn(x,y,a){hull(lm,at(x,y,H(x,y)+.3,a,1.3),24,9,5,pick(['#7a5636','#5f7680','#8a4a34']))}
function pier(a,b,w,c){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),f=at(a[0],a[1],0,Math.atan2(b[1]-a[1],b[0]-a[0]));const n=Math.round(L/9);for(let i=0;i<n;i++){const u=L*(i+.5)/n;box(lm,f,u,6,0,L/n-.5,1.6,w,c);if(i%2)for(const s of[-1,1])box(lm,f,u,-10,s*(w/2-1),2,18,2,'#5b452d')}}
function yard(f,x,z){for(const s of[-1,1]){for(let i=0;i<5;i++)box(lm,f,s*x,0,-z*.5+z*1.5*i/4,2.4,11,2.4,'#cfc8bb');box(lm,f,s*x,0,z*.25,1.4,7,z*1.5,'#cfc8bb');box(lm,f,s*(x*.56),0,z,x*.86,7,1.4,'#cfc8bb')}for(const s of[-1,1])box(lm,f,s*8,0,z,3,15,3,'#cfc8bb')}

/* ---------- деревья ---------- */
function forest(){
  const mw=880,s=mw/(B0.x1-B0.x0),mh=Math.round((B0.y1-B0.y0)*s),c=document.createElement('canvas');c.width=mw;c.height=mh;const g=c.getContext('2d',{willReadFrequently:true}),pg=p=>{g.beginPath();p.forEach(q=>g.lineTo(q[0],q[1]))};
  g.fillStyle='#fff';g.fillRect(0,0,mw,mh);g.setTransform(s,0,0,s,-B0.x0*s,-B0.y0*s);g.fillStyle=g.strokeStyle='#000';pg(GEO.arc(t=>Rout(t)+110,0,359,1));g.fill();
  for(const r of roads){g.lineWidth=r.w+50;pg(r.p);g.stroke()}for(const[x,y]of ESTATES){g.beginPath();g.ellipse(x,y,165,112,0,0,7);g.fill()}
  const at6=OUT[6]+2.2;g.lineWidth=70;pg([pol(at6,1700),pol(at6,4700)]);g.stroke();
  const d=g.getImageData(0,0,mw,mh).data,free=(x,y)=>{const i=Math.floor((x-B0.x0)*s),j=Math.floor((y-B0.y0)*s);return i>=0&&j>=0&&i<mw&&j<mh&&d[(j*mw+i)*4]>200};
  const pts=[],N=low?3600:8200;let tries=0;
  while(pts.length<N&&tries++<N*14){const x=B0.x0+15+R()*(B0.x1-B0.x0-30),y=B0.y0+15+R()*(B0.y1-B0.y0-30);if(S(x,y)<26||!free(x,y))continue;const n=fbm(x/420+11,y/420);if(n<.52&&R()>.03)continue;const h=H(x,y),sl=Math.hypot(H(x+20,y)-h,H(x,y+20)-h)/20;if(sl>.75)continue;pts.push([x,y,1.25+R()*.9,h>70?R()<.6:R()<.3])}
  for(const q of GEO.GARD)for(let i=0;i<q[2]*q[3]/170;i++){const a=R()*6.28,r=Math.sqrt(R())*.92;trees.push([q[0]+Math.cos(a)*q[2]*r,q[1]+Math.sin(a)*q[3]*r,1])}
  for(const t of trees)if(S(t[0],t[1])>6)pts.push([t[0],t[1],t[2]*(.65+R()*.3),R()<.3]);
  const O=new T.Object3D(),mk=(geo,list,cols)=>{const m=new T.InstancedMesh(geo,new T.MeshLambertMaterial({flatShading:true}),list.length);list.forEach((p,i)=>{const k=p[2];O.position.set(p[0]-CX,H(p[0],p[1])+(cols===FR?9*k:11*k),p[1]-CY);O.scale.set(k*(.85+R()*.3),k*(.85+R()*.45),k*(.85+R()*.3));O.rotation.set(0,R()*6.28,cols===FR?R()*.5:0);O.updateMatrix();m.setMatrixAt(i,O.matrix);m.setColorAt(i,jit(pick(cols),.14))});m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scene.add(m)};
  const FR=['#6f7f35','#83883a','#5d7438','#978c3a','#a8843a','#b5752f','#6a7a3e','#7f7a34'],EV=['#2f4a38','#38563c','#294236'];
  mk(new T.IcosahedronGeometry(13,0),pts.filter(p=>!p[3]),FR);mk(new T.ConeGeometry(8,32,6),pts.filter(p=>p[3]),EV)}

/* ---------- люди и гвардия ---------- */
function people(){
  const O=new T.Object3D(),mk=(list,geo,mat,dy,col)=>{const m=new T.InstancedMesh(geo,mat,list.length);list.forEach((p,i)=>{O.position.set(p[0]-CX,H(p[0],p[1])+dy,p[1]-CY);O.rotation.set(0,i,0);O.updateMatrix();m.setMatrixAt(i,O.matrix);if(col)m.setColorAt(i,jit(p[2]?'#8b8d90':pick(['#5a4636','#6e3f33','#42505a','#7a6a4a','#e0d6c4','#4a5a40'])))});m.castShadow=true;m.frustumCulled=false;scene.add(m)};
  mk(folk,new T.ConeGeometry(2,7,5),new T.MeshLambertMaterial({flatShading:true}),4,true);
  mk(guards,new T.CylinderGeometry(1.9,2.6,9,6),new T.MeshLambertMaterial({color:lin('#2b2a2e'),flatShading:true}),4.5);
  mats.armor=new T.MeshBasicMaterial({color:'#ff8a2a'});mk(guards,new T.CylinderGeometry(2.35,2.45,1.5,6),mats.armor,6);
  for(const g of guards)halo.push([g[0],g[1],6,22,1])}

/* ---------- дым и сияние ---------- */
let puffs=[],halos=[];
function soft(a,b){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,32);r.addColorStop(0,a);r.addColorStop(.5,b);r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)}
function fx(){
  const st=soft('rgba(255,255,255,.75)','rgba(255,255,255,.3)');
  for(const[x,y,h,k,sc]of smoke)for(let i=0;i<7;i++){const m=new T.Sprite(new T.SpriteMaterial({map:st,color:lin(sc||(k>=.8?'#6d6762':'#a49d95')),transparent:true,depthWrite:false}));m.userData={x:x-CX,z:y-CY,y:H(x,y)+h,k,t:i/7};scene.add(m);puffs.push(m)}
  const ht=soft('rgba(255,170,80,.9)','rgba(255,110,20,.25)');mats.halo=new T.SpriteMaterial({map:ht,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.2});
  for(const[x,y,h,s]of halo){const m=new T.Sprite(mats.halo);m.position.set(x-CX,Math.max(H(x,y),0)+h,y-CY);m.scale.set(s,s,1);scene.add(m);halos.push(m)}
  tick(0)}
function tick(t){for(const m of puffs){const d=m.userData,p=(d.t+t*.035)%1,s=(24+p*130)*(.45+d.k*.55);m.position.set(d.x+p*p*150*d.k,d.y+p*210*(.5+d.k*.5),d.z+p*120*d.k);m.scale.set(s,s,1);m.material.opacity=(p<.1?p*10:1-p)*(.62*Math.min(1,.5+d.k*.5))}if(mats.wn){mats.wn.offset.set(t*.004,t*.006)}}

/* ---------- море и срез макета ---------- */
function sea(){
  const n=128,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),im=g.createImageData(n,n),h=(x,y)=>{const a=x/n*6.2832,b=y/n*6.2832;return Math.sin(a*3+Math.sin(b*2)*1.3)+Math.sin(b*4+Math.sin(a*3)*1.1)*.8+Math.sin(a*5+b*3)*.5+Math.sin(a*7-b*6)*.3};
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=(j*n+i)*4;im.data[k]=128+(h(i-1,j)-h(i+1,j))*70;im.data[k+1]=128+(h(i,j-1)-h(i,j+1))*70;im.data[k+2]=255;im.data[k+3]=255}g.putImageData(im,0,0);
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(44,40);t.anisotropy=4;mats.wn=t;
  mats.water=new T.MeshPhongMaterial({color:lin('#2f86a4'),specular:lin('#8fb8c4'),shininess:60,normalMap:t,normalScale:new T.Vector2(.35,.35),transparent:true,opacity:.8});
  const w=B0.x1-B0.x0,l=B0.y1-B0.y0,m=new T.Mesh(new T.PlaneGeometry(w,l),mats.water);m.rotation.x=-Math.PI/2;m.position.set((B0.x0+B0.x1)/2-CX,0,(B0.y0+B0.y1)/2-CY);m.receiveShadow=true;m.renderOrder=1;scene.add(m);
  mats.canal=new T.MeshLambertMaterial({color:lin('#2d7f9c'),side:T.DoubleSide,flatShading:true});wat.mesh(mats.canal,false).receiveShadow=true;
  /* срез: порода, над ней вода */
  const e=new Bld(),v=new Bld(),D=-190,a=[];for(let i=0;i<NX;i++)a.push([B0.x0+i*dx,B0.y1]);for(let j=NY-1;j>=0;j--)a.push([B0.x1,B0.y0+j*dy]);for(let i=NX-1;i>=0;i--)a.push([B0.x0+i*dx,B0.y0]);for(let j=0;j<NY;j++)a.push([B0.x0,B0.y0+j*dy]);
  const k1=lin('#6b5842'),k2=lin('#443830'),k3=lin('#2c2624'),kw=new T.Color(1,1,1);
  for(let i=1;i<a.length;i++){const p=a[i-1],q=a[i];if(p[0]===q[0]&&p[1]===q[1])continue;const hp=H(p[0],p[1]),hq=H(q[0],q[1]),P=(o,y)=>[o[0],y,o[1]],b1=o=>lerp(o,D,.22)+noise(p[0]/60+p[1]/60,2)*3,b2=o=>lerp(o,D,.6);
    e.quad(P(p,hp),P(q,hq),P(q,b1(hq)),P(p,b1(hp)),k1);e.quad(P(p,b1(hp)),P(q,b1(hq)),P(q,b2(hq)),P(p,b2(hp)),k2);e.quad(P(p,b2(hp)),P(q,b2(hq)),P(q,D),P(p,D),k3);if(hp<0||hq<0)v.quad(P(p,0),P(q,0),P(q,Math.min(hq,0)),P(p,Math.min(hp,0)),kw)}
  e.mesh(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true}),false);v.mesh(new T.MeshLambertMaterial({color:lin('#2f86a4'),transparent:true,opacity:.7,side:T.DoubleSide,flatShading:true}),false)}

/* ---------- свет ---------- */
const sun=new T.DirectionalLight('#fff',1),hemi=new T.HemisphereLight('#fff','#888',1);
sun.position.set(-6000,5000,3400);sun.castShadow=true;sun.shadow.mapSize.set(low?2048:4096,low?2048:4096);
Object.assign(sun.shadow.camera,{left:-6300,right:6300,top:5200,bottom:-5200,near:400,far:17000});sun.shadow.bias=-.0009;scene.add(sun,hemi);
const DAY={sun:lin('#ffdcab'),si:1.62,sky:lin('#9fbfe0'),gr:lin('#7d6a55'),hi:.62,win:lin('#3a3230'),ha:.16,ex:1,wat:lin('#1c5f7d'),can:lin('#235f7a'),ve:lin('#dba877')},
NIGHT={sun:lin('#7f9fd6'),si:.5,sky:lin('#4a639a'),gr:lin('#231f33'),hi:.62,win:lin('#ffc463'),ha:.95,ex:1.02,wat:lin('#17405e'),can:lin('#173c56'),ve:lin('#ff8a2a')};
function light(k,renderer){const m=(o,p)=>o.copy(DAY[p]).lerp(NIGHT[p],k),n=p=>lerp(DAY[p],NIGHT[p],k);m(sun.color,'sun');sun.intensity=n('si');m(hemi.color,'sky');m(hemi.groundColor,'gr');hemi.intensity=n('hi');m(mats.win.color,'win');mats.halo.opacity=n('ha');m(mats.vein.color,'ve');nk=k;mats.lamp.opacity=k*.8;mats.far.opacity=k*.85;mats.pal.opacity=k*.3;mats.jet.opacity=.7-.4*k;mats.halo2.opacity=.75+.25*k;m(mats.water.color,'wat');m(mats.canal.color,'can');renderer.toneMappingExposure=n('ex')}

/* маяки на башнях Дворца: погашены или горят одним из четырёх огней */
const BC={off:null,blue:'#3f8dff',green:'#39e06a',red:'#ff3324',white:'#fff6df'};let bk='off',bs=[],nk=0;
function beacon(k){bk=k;const c=BC[k];mats.bea.color.copy(lin(c||'#4a3a2c'));for(const m of bs){m.visible=!!c;if(c)m.material.color.copy(lin(c))}mats.halo2.opacity=.75+.25*nk}
function lights(){ /* уличные фонари Дневного города */
  const p=[];for(const r of roads){let acc=0;for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);acc+=L;if(acc<44)continue;acc=0;const q=polar(b[0],b[1])[0];if(q>1720&&(q>2600||R()<.8))continue;if(Math.hypot(b[0]-4500,b[1]-4920)<62)continue;p.push(b[0]-CX,H(b[0],b[1])+13,b[1]-CY)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));mats.lamp=new T.PointsMaterial({map:mats.halo.map,size:95,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0,color:lin('#ffd9a0')});const m=new T.Points(g,mats.lamp);m.frustumCulled=false;scene.add(m);
  /* издали фонари и окна видны точками */
  const q=[];for(let i=0;i<win.p.length;i+=18*(low?9:23)){q.push(win.p[i],win.p[i+1]+2,win.p[i+2])}const g2=new T.BufferGeometry();g2.setAttribute('position',new T.Float32BufferAttribute(p.concat(q),3));
  mats.far=new T.PointsMaterial({map:mats.halo.map,size:low?5:7,sizeAttenuation:false,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0,color:lin('#ffc978')});const m2=new T.Points(g2,mats.far);m2.frustumCulled=false;scene.add(m2);
  mats.pal=new T.SpriteMaterial({map:mats.halo.map,transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,opacity:0});const pg=new T.Sprite(mats.pal);pg.position.set(0,H(CX,CY)+150,0);pg.scale.set(760,620,1);scene.add(pg);
  mats.halo2=new T.SpriteMaterial({map:soft('rgba(255,255,255,1)','rgba(255,255,255,.28)'),transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  for(const[x,y,h]of beacons){const m=new T.Sprite(mats.halo2);m.position.set(x-CX,H(x,y)+h,y-CY);m.scale.set(190,190,1);scene.add(m);bs.push(m)}beacon('off')}

/* ---------- порядок сборки ---------- */
const steps=[['Поднимаю Полуденный холм',terrain],['Строю кварталы',city],['Ставлю Утреннюю стену',walls],['Возвожу Полуденный Дворец',places],['Сажаю рощи',forest],['Наливаю бухту',()=>{people();
  mats.hs=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true});hs.mesh(mats.hs);lm.mesh(mats.hs);mats.win=new T.MeshBasicMaterial({color:'#fff',side:T.DoubleSide});win.mesh(mats.win,false);winD.mesh(new T.MeshLambertMaterial({color:lin('#352e2e'),side:T.DoubleSide}),false);
  mats.glow=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});glow.mesh(mats.glow,false);mats.vein=new T.MeshBasicMaterial({side:T.DoubleSide});veinB.mesh(mats.vein,false);mats.bea=new T.MeshBasicMaterial({side:T.DoubleSide});bea.mesh(mats.bea,false);
  mats.jet=new T.MeshBasicMaterial({color:lin('#d6eef4'),transparent:true,opacity:.7,side:T.DoubleSide});jet.mesh(mats.jet,false);sea();fx();lights()}]];

/* лента поверх рельефа: маршруты и линии Мастера */
function ribbon(l,w,color,o={}){const p=[],pt=[];for(let i=1;i<l.length;i++){const L=Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]),n=Math.max(1,Math.ceil(L/22));for(let k=0;k<n;k++)pt.push(mid(l[i-1],l[i],k/n))}pt.push(l[l.length-1]);
  const nn=pt.map((_,i)=>{const a=pt[Math.max(0,i-1)],b=pt[Math.min(pt.length-1,i+1)],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[-(b[1]-a[1])/L*w/2,(b[0]-a[0])/L*w/2]}),y=q=>Math.max(H(q[0],q[1]),6)+5;
  for(let i=1;i<pt.length;i++){if(o.dash&&i%3===0)continue;const a=pt[i-1],b=pt[i],A=nn[i-1],B=nn[i],v=(q,n,s)=>[q[0]+n[0]*s-CX,y(q),q[1]+n[1]*s-CY];p.push(...v(a,A,-1),...v(b,B,-1),...v(b,B,1),...v(a,A,-1),...v(b,B,1),...v(a,A,1))}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));const m=new T.Mesh(g,new T.MeshBasicMaterial({color,transparent:true,opacity:o.op||.92,depthTest:false,side:T.DoubleSide,toneMapped:false}));m.renderOrder=o.z||5;m.frustumCulled=false;scene.add(m);return m}

return{scene,steps,H,S,tick,light,ribbon,dSeg,field,roads,polar,beacon,sun}}
