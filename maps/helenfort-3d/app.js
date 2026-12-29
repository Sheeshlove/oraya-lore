/* Камера, подписи, карточки и маршруты. */
{
const $=i=>document.getElementById(i),view=$('view'),cv=$('c'),lab=$('lab');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const touch=matchMedia('(pointer:coarse)').matches,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const G={ras:['Рассветный квартал','#f0c75e'],k:['Крепускулийский район','#9a93b8'],s:['Супремийский район','#e0714a'],m:['Мередийский район','#f1e3bd'],v:['Весперийский район','#a9bccb'],wall:['Утренняя стена','#ffd76a'],n:['Ночной город','#b58d5c'],sp:['Спуски в катакомбы','#5fc7b4'],und:['Под городом','#c58bd8']};
const BIG=new Set(['r1','m1','m3','n4','n1','s1','k2','v1','gt2','n5','s2','gt6','gt14']);
/* высота подписи над землёй */
const UP={r1:345,r3:75,r4:52,r5:52,k1:104,k2:82,s1:62,s2:42,s3:40,m1:62,m2:74,m3:50,v1:74,v2:66,v3:62,n1:30,n2:40,n4:88,n6:26,n7:48};
const pt=GEO.pol,OUT=GEO.OUT;
const GEOL=[[pt(330,520),'Рассветный квартал',1],[pt(4,1390),'Крепускулийский район',1],[pt(284,1330),'Супремийский район',1],[pt(140,1300),'Мередийский район',1],[pt(213,1575),'Весперийский район',1],[pt(300,2900),'Ночной город',1],[pt(190,2850),'Ночной город',1],[pt(20,2850),'Ночной город',1],[[4700,6450],'Хеленфортская бухта',1],[[4520,5410],'гавань'],[[4320,7030],'маяк',0,135],[[2550,5880],'Береговая слобода'],[pt(330,2650),'Салотопни'],[pt(203,820),'Посольское кольцо'],[pt(332,1660),'Пристенная улица'],[pt(200,2560),'Ночное кольцо'],[pt(GT2(2)+2.2,3700),'Грассбургский тракт'],[pt(OUT[6]+5,3500),'акведук',0,120],[pt(GT2(14)-3,3500),'Восточный тракт'],[pt(300,3480),'Межевой ров'],[pt(52,430),'Полуденный холм']].map(([p,t,d,u])=>[p[0],p[1],t,d,u]);
function GT2(i){return GEO.GT(i)}
if(!window.THREE){$('lT').textContent='Не загрузилась библиотека 3D. Обновите страницу.'}
else start();
async function start(){
const T=THREE;let rend;
try{rend=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'high-performance'})}catch(e){$('lT').textContent='Браузер не даёт рисовать 3D (WebGL выключен). Откройте карту в другом браузере.';return}
const low=touch||Math.min(innerWidth,innerHeight)<560;
rend.setPixelRatio(Math.min(devicePixelRatio||1,low?1.6:2));rend.outputEncoding=T.sRGBEncoding;rend.toneMapping=T.LinearToneMapping;rend.shadowMap.enabled=true;rend.shadowMap.type=T.PCFSoftShadowMap;rend.shadowMap.autoUpdate=false;
const pause=()=>new Promise(r=>setTimeout(r,20));
$('lT').textContent='Поднимаю рельеф';$('lB').style.width='10%';await pause();
const S=makeScene({low});
for(let i=0;i<S.steps.length;i++){$('lT').textContent=S.steps[i][0];$('lB').style.width=12+i*15+'%';await pause();S.steps[i][1]()}
S.light(0,rend);rend.shadowMap.needsUpdate=true;

/* ---------- камера ---------- */
const cam=new T.PerspectiveCamera(30,1,15,60000),st={x:4500,y:3950,d:14000,a:0,p:.86},V=new T.Vector3(),V2=new T.Vector3();
let W=1,Hh=1,dirty=true,fly=null,night=0,nightTo=0,home=null;
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),PMAX=1.36,PMIN=.02;
function fitD(p){const asp=W/Hh,t=Math.tan(cam.fov*Math.PI/360);const w=8900/(2*t*asp),h=(7900*Math.cos(p)+800*Math.sin(p))*1.04/(2*t);return Math.max(w+3400*Math.sin(p)*.92,h+1300*Math.sin(p))}
function whole(){const tall=W/Hh<.8,p=tall?.62:.86;if(tall){const t=Math.tan(cam.fov*Math.PI/360);return{x:4500,y:4150,a:0,p,d:Math.min(fitD(p),6000/(2*t*W/Hh))}}return{x:4480,y:4000,a:0,p,d:fitD(p)*.86}}
function put(){
  st.x=cl(st.x,B0.x0+200,B0.x1-200);st.y=cl(st.y,B0.y0+200,B0.y1-200);st.p=cl(st.p,PMIN,PMAX);st.d=cl(st.d,170,32000);
  const ty=Math.max(S.H(st.x,st.y),0)*cl(4000/st.d,0,1),sp=Math.sin(st.p),cx=st.x-CX+Math.sin(st.a)*sp*st.d,cz=st.y-CY+Math.cos(st.a)*sp*st.d;let cy=ty+Math.cos(st.p)*st.d;
  const u=cx+CX,v=cz+CY;if(u>B0.x0&&u<B0.x1&&v>B0.y0&&v<B0.y1)cy=Math.max(cy,Math.max(S.H(u,v),0)+45);
  cam.position.set(cx,cy,cz);cam.up.set(0,1,0);cam.lookAt(st.x-CX,ty,st.y-CY);cam.near=Math.max(8,st.d*.02);cam.far=st.d+16000;cam.updateProjectionMatrix();cam.updateMatrixWorld();
  $('cmp').style.transform=`rotate(${st.a*180/Math.PI}deg)`;dirty=true}
function go(to,ms=1100){const f={...st};let da=(to.a??st.a)-st.a;da=Math.atan2(Math.sin(da),Math.cos(da));const e={x:to.x??st.x,y:to.y??st.y,d:to.d??st.d,p:to.p??st.p,a:st.a+da};
  if(calm){Object.assign(st,e);put();return}const far=Math.hypot(e.x-f.x,e.y-f.y),up=Math.max(0,far*.9-Math.max(f.d,e.d)*.5);fly={f,e,t0:performance.now(),ms,up}}
function resize(){const r=view.getBoundingClientRect();if(!r.width)return;const first=home===null;W=r.width;Hh=r.height;rend.setSize(W,Hh,false);cam.aspect=W/Hh;if(first||home){Object.assign(st,whole());home=true}put()}
const ro=new ResizeObserver(resize);ro.observe(view);
function ground(px,py){ /* точка рельефа под курсором */
  V.set(px/W*2-1,1-py/Hh*2,.5).unproject(cam).sub(cam.position).normalize();const o=cam.position;let t=0;if(V.y>-.02)return null;
  t=Math.max(0,(o.y-420)/-V.y);for(let i=0;i<400;i++){const x=o.x+V.x*t+CX,z=o.z+V.z*t+CY,h=(x>B0.x0&&x<B0.x1&&z>B0.y0&&z<B0.y1)?Math.max(S.H(x,z),0):0,g=o.y+V.y*t-h;if(g<.6)return[x,z];t+=Math.max(.5,g*.55)}return null}
function zoomAt(f,px,py){fly=null;home=false;const g=ground(px??W/2,py??Hh/2),d=cl(st.d*f,170,whole().d*1.15),k=1-d/st.d;if(g&&k>-1){st.x+=(g[0]-st.x)*k;st.y+=(g[1]-st.y)*k}st.d=d;put()}
function pan(dx,dy){const k=st.d*Math.tan(cam.fov*Math.PI/360)*2/Hh,ky=k/Math.max(.35,Math.cos(st.p)),s=Math.sin(st.a),c=Math.cos(st.a),u=-dx*k,v=-dy*ky;st.x+=u*c+v*s;st.y+=-u*s+v*c}

/* ---------- мышь, пальцы, клавиши ---------- */
const ptr=new Map();let moved=0,pinch=null,aim=null;
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,{x:e.offsetX,y:e.offsetY,r:e.button===2||e.button===1||e.shiftKey||e.ctrlKey});moved=ptr.size>1?99:0;pinch=null;fly=null;cv.classList.add('drag')});
cv.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p)return;const dx=e.offsetX-p.x,dy=e.offsetY-p.y;p.x=e.offsetX;p.y=e.offsetY;moved+=Math.abs(dx)+Math.abs(dy);if(moved<5)return;home=false;
  if(ptr.size===1){if(p.r){st.a-=dx*.006;st.p-=dy*.005;vbtn()}else pan(dx,dy);put()}
  else if(ptr.size===2){const[a,b]=[...ptr.values()],n={l:Math.hypot(a.x-b.x,a.y-b.y),g:Math.atan2(b.y-a.y,b.x-a.x),x:(a.x+b.x)/2,y:(a.y+b.y)/2};if(pinch){pan(n.x-pinch.x,0);const dg=Math.atan2(Math.sin(n.g-pinch.g),Math.cos(n.g-pinch.g));st.a-=dg*-1;st.p-=(n.y-pinch.y)*.004;vbtn();zoomAt(pinch.l/Math.max(20,n.l),n.x,n.y)}pinch=n}});
const up=e=>{if(!ptr.delete(e.pointerId))return;pinch=null;if(!ptr.size)cv.classList.remove('drag');if(e.type==='pointerup'&&moved<5&&!ptr.size){if(aim){const g=ground(e.offsetX,e.offsetY);if(g)setPt(aim,g)}else tap(e.offsetX,e.offsetY)}};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{e.preventDefault();zoomAt(Math.exp(cl(e.deltaY*(e.deltaMode?16:1),-240,240)*.0016),e.offsetX,e.offsetY)},{passive:false});
cv.addEventListener('dblclick',e=>zoomAt(.5,e.offsetX,e.offsetY));
cv.addEventListener('keydown',e=>{const k=e.key.toLowerCase(),m={arrowleft:[90,0],arrowright:[-90,0],arrowup:[0,90],arrowdown:[0,-90]}[k];if(m){home=false;pan(...m);put()}else if(k==='q'||k==='й')turn(-1);else if(k==='e'||k==='у')turn(1);else if(k==='+'||k==='=')zoomAt(.75);else if(k==='-')zoomAt(1.33);else return;e.preventDefault()});
/* подписи не перехватывают мышь: нажатие и наведение ищем по их экранным рамкам */
let hov=null;function labAt(x,y){if(lab.hidden)return null;let b=null;for(const o of els)if(o.p&&o.on){const r=o.box||[o.sx-12,o.sy-12,o.sx+12,o.sy+12];if((x>r[0]&&x<r[2]&&y>r[1]&&y<r[3])||Math.hypot(x-o.sx,y-o.sy)<(touch?18:12)){b=o;break}}return b}
cv.addEventListener('pointermove',e=>{if(ptr.size||e.pointerType==='touch')return;const o=aim?null:labAt(e.offsetX,e.offsetY);if(o===hov)return;if(hov)hov.e.classList.remove('hv');hov=o;if(o)o.e.classList.add('hv');cv.style.cursor=o?'pointer':''});
function tap(x,y){const o=labAt(x,y);if(o){show(o.p.id);return}const g=ground(x,y);if(!g)return;let b=null,m=110;for(const p of all()){const d=Math.hypot(p.x-g[0],p.y-g[1]);if(d<m){m=d;b=p}}if(b)show(b.id)}
const turn=s=>{home=false;go({a:(fly?fly.e.a:st.a)+s*Math.PI/4},450)};
$('zI').onclick=()=>zoomAt(.7);$('zO').onclick=()=>zoomAt(1.42);$('rL').onclick=()=>turn(-1);$('rR').onclick=()=>turn(1);
$('home').onclick=()=>{go(whole());home=true;v2=false;vbtn(true)};$('comp').onclick=()=>go({a:0},500);
let v2=false;function vbtn(f){const t=f?false:st.p<.12;$('v3').setAttribute('aria-pressed',!t);$('v2').setAttribute('aria-pressed',t)}
$('v3').onclick=()=>{go({p:.86},700);vbtn(true)};$('v2').onclick=()=>{go({p:PMIN,a:0},700);$('v2').setAttribute('aria-pressed',true);$('v3').setAttribute('aria-pressed',false)};
const nset=n=>{nightTo=n;$('dD').setAttribute('aria-pressed',!n);$('dN').setAttribute('aria-pressed',!!n);dirty=true};$('dD').onclick=()=>nset(0);$('dN').onclick=()=>nset(1);
$('tog').onclick=()=>{lab.hidden=!lab.hidden;$('tog').setAttribute('aria-pressed',!lab.hidden);dirty=true};
$('menu').onclick=e=>{e.stopPropagation();$('app').classList.add('open')};view.addEventListener('pointerdown',e=>{if($('app').classList.contains('open')&&e.target.id!=='menu')$('app').classList.remove('open')},true);
const shut=()=>$('app').classList.remove('open');

/* ---------- места и подписи ---------- */
let gm=null,cur=null,filt='',els=[];
/* Гуси видят свои места, Пятёрка свои, Мастер все */
let mode='g';try{if(localStorage.getItem('hf-mode')==='p')mode='p'}catch(e){}
const all=()=>gm?PLACES.concat(gm.secret||[]):PLACES.filter(p=>p[mode]),by=i=>all().find(p=>p.id===i),pubt=p=>gm?(p.g||'')+' '+(p.p||''):p[mode]||'';
function mkLabels(){lab.textContent='';els=[];hov=null;
  for(const[x,y,t,d,u]of GEOL){const e=document.createElement('div');e.className='geo'+(d?' d':'');e.textContent=t;lab.append(e);els.push({e,x,y,h:Math.max(S.H(x,y),0)+(u||(d?60:10)),geo:d?2:1})}
  for(const p of all()){const e=document.createElement('button');e.className='lb';e.style.setProperty('--k',(G[p.d]||G.out)[1]);e.innerHTML=`<i></i><span>${esc(p.n)}</span>`;e.setAttribute('aria-label',p.n);e.onclick=()=>show(p.id);lab.append(e);els.push({e,p,x:p.x,y:p.y,h:Math.max(S.H(p.x,p.y),0)+(UP[p.id]||(p.post?96:p.gate?92:p.sec?22:34)),w:BIG.has(p.id)?2:p.post||p.d==='sp'?0:1})}
  for(const o of els){const s=o.geo?o.e:o.e.lastChild;o.tw=s.offsetWidth||80;o.th=o.geo?s.offsetHeight:22}
  order()}
function order(){els.sort((a,b)=>rank(b)-rank(a))}
const rank=o=>o.p?(o.p.id===cur?100:0)+10+o.w*10+(o.p.id==='r1'?20:0)+(filt&&o.p.d===filt?40:0):o.geo===2?35:2;
function labels(){if(lab.hidden)return;const vr=view.getBoundingClientRect(),box=[...view.querySelectorAll('.tl,.seg,.comp,.menu,.card:not([hidden])')].map(e=>{const b=e.getBoundingClientRect();return[b.left-vr.left,b.top-vr.top,b.right-vr.left,b.bottom-vr.top]}).filter(b=>b[2]>b[0]),dots=box.slice();
  const hit=(a,l)=>l.some(b=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]);
  const vis=[];for(const o of els){V.set(o.x-CX,o.h,o.y-CY).project(cam);const x=(V.x+1)/2*W,y=(1-V.y)/2*Hh;let ok=V.z<1&&x>-20&&x<W+20&&y>8&&y<Hh-6;
    if(o.p&&filt&&o.p.d!==filt&&o.p.id!==cur)ok=false;if(o.geo===2&&(st.d<2600||filt))ok=false;if(o.geo===1&&(st.d>(W<700?6000:8200)||st.d<600))ok=false;
    if(o.p&&o.w===0&&st.d>5200&&!filt&&o.p.id!==cur)ok=false;
    o.on=ok;if(!ok){o.e.style.display='none';continue}o.sx=x;o.sy=y;vis.push(o)}
  for(const o of vis)if(o.p){const r=[o.sx-8,o.sy-8,o.sx+8,o.sy+8];if(o.p.id!==cur&&hit([r[0]+3,r[1]+3,r[2]-3,r[3]-3],dots)){o.on=false;o.e.style.display='none';continue}dots.push(r)}
  for(const o of vis){if(!o.on)continue;const x=o.sx,y=o.sy;
    if(o.geo){let r=null;for(const k of o.geo===2?[0,-18,18,-36,36,-54,54]:[0]){const c=[x-o.tw/2-3,y+k-o.th/2,x+o.tw/2+3,y+k+o.th/2];if(!hit(c,box)&&!hit(c,dots)){r=c;break}}if(!r){o.e.style.display='none';continue}box.push(r);o.e.style.display='';o.e.style.transform=`translate(${r[0]+3}px,${r[1]}px)`;continue}
    const R=[x+10,y-11,x+15+o.tw,y+11],L=[x-15-o.tw,y-11,x-10,y+11],own=dots.filter(d=>!(d[0]===x-8&&d[1]===y-8));let m='n';
    if(R[2]<W-2&&!hit(R,box)&&(o.p.id==='r1'||!hit(R,own)))m='r';else if(L[0]>2&&!hit(L,box)&&!hit(L,own))m='l';if(o.p.id===cur&&m==='n')m=R[2]<W?'r':'l';
    if(m!=='n')box.push(m==='r'?R:L);const c='lb'+(m==='n'?' n':m==='l'?' l':'')+(o.p.id===cur?' on':'');if(o===hov)o.e.className=c+' hv';else if(o.e.className!==c)o.e.className=c;o.box=m==='n'?null:m==='r'?R:L;o.e.style.display='';
    o.e.style.transform=m==='l'?`translate(${x+13}px,${y}px) translateX(-100%)`:`translate(${x-13}px,${y}px)`}}
function drawList(){const q=$('q').value.trim().toLowerCase();let h='';for(const k in G){if(filt&&filt!==k)continue;const l=all().filter(p=>p.d===k&&(!q||(p.n+' '+pubt(p)).toLowerCase().includes(q)));if(!l.length)continue;h+=`<h3>${G[k][0]}</h3>`+l.map(p=>`<button data-id="${esc(p.id)}" aria-current="${p.id===cur}" style="--k:${G[k][1]}"><span class="dia"></span><span>${esc(p.n)}</span><b>${esc(p.post?'№ '+p.c:p.c||'')}</b></button>`).join('')}
  $('list').innerHTML=h||'<p class="mute">Ничего не нашлось. Попробуйте другое слово.</p>'}
function chips(){$('chips').innerHTML='<button data-f="" aria-pressed="true">Все</button>'+Object.entries(G).filter(([k])=>all().some(p=>p.d===k)).map(([k,g])=>`<button data-f="${k}" aria-pressed="false">${g[0].replace(/ (район|квартал)$/,'')}</button>`).join('');filt=''}
$('chips').onclick=e=>{const b=e.target.closest('button');if(!b)return;filt=b.dataset.f;for(const x of $('chips').children)x.setAttribute('aria-pressed',x===b);drawList();order();dirty=true};
$('q').oninput=drawList;$('list').onclick=e=>{const b=e.target.closest('[data-id]');if(b){shut();show(b.dataset.id,true)}};
const DIST={r1:1500,m1:760,n5:1000,m3:1150,n6:900,n1:800,r3:1000,s3:700,sp5:700};
/* ракурсы под отдельные места */
const VIEW={r1:{a:.42,p:1.18},m3:{a:-.5,p:1.02},n5:{a:.4,p:1.02},n6:{a:-1.35,p:1},n1:{a:-1.2,p:1.02},gt2:{a:-1.2,p:1.12},gt6:{a:Math.PI+.5,p:1.1},gt14:{a:.9,p:1.12},gt0:{a:-.7,p:1.1},n7:{a:.5,p:1.08},sp5:{a:.2,p:1.1},v3:{a:.3,p:.9},r3:{a:-.9,p:1}};
OUT.forEach((t,i)=>VIEW['w'+(i+1)]={a:Math.PI/2-t*Math.PI/180+.35,p:1.2}); /* аванпосты видны снаружи, где мозаика */
const FIRE=[['off','Погашены','Сейчас маяки не горят.'],['blue','Синий','Синий огонь: торжество.'],['green','Зелёный','Зелёный огонь: война.'],['red','Красный','Красный огонь: нападение на город.'],['white','Белый','Белый огонь: новый Брат Рассвет.']];let fire='off';
function show(id,near=true){const p=by(id);if(!p)return;cur=id;const nt=gm&&(gm.notes||{})[id],ln=(p.l||[]).map(by).filter(Boolean),
  txt=gm?(p.g?`<h3>Видят Гуси</h3><p>${esc(p.g)}</p>`:'')+(p.p?`<h3>Видит Пятёрка</h3><p>${esc(p.p)}</p>`:'')+(!p.g&&!p.p?'<p class="mute">Этого места нет на картах игроков.</p>':''):`<p>${esc(p[mode])}</p>`;
  $('card').innerHTML=`<button class="x" aria-label="Закрыть">×</button><h2>${esc(p.n)}</h2><div class="mute">${esc((p.c&&!p.post?p.c+', ':'')+(G[p.d]||G.n)[0])}</div>`+(id==='r1'?`<h3>Зажечь маяки на башнях</h3><div class="links fire">${FIRE.map(([k,n])=>`<button class="btn" data-fire="${k}" aria-pressed="${k===fire}">${n}</button>`).join('')}</div><p class="mute" id="fT">${FIRE.find(q=>q[0]===fire)[2]}</p>`:'')+txt+(nt?`<h3>Для Мастера</h3><p>${esc(nt)}</p>`:'')
   +`<div class="acts"><button class="btn" data-r="A">Отсюда</button><button class="btn" data-r="B">Сюда</button></div>`+(ln.length?`<h3>Связано</h3><div class="links">${ln.map(q=>`<button class="btn" data-id="${esc(q.id)}">${esc(q.n)}</button>`).join('')}</div>`:'');
  $('card').hidden=false;$('card').scrollTop=0;drawList();order();dirty=true;if(near){home=false;const v={a:0,p:.98,...(VIEW[id]||{})},d=(DIST[id]||(p.post?560:720))*(W<700?1.25:1),o=W<700?0:d*.09,q=W<700?d*.1:d*.02; /* цель сдвинута, чтобы карточка не закрывала место */
    go({x:p.x+Math.cos(v.a)*o+Math.sin(v.a)*q,y:p.y-Math.sin(v.a)*o+Math.cos(v.a)*q,d,...v})}
  try{history.replaceState(null,'','#'+id)}catch(e){}}
$('card').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.className==='x'){$('card').hidden=true;cur=null;drawList();order();dirty=true}else if(b.dataset.fire){fire=b.dataset.fire;S.beacon(fire);for(const q of $('card').querySelectorAll('[data-fire]'))q.setAttribute('aria-pressed',q===b);$('fT').textContent=FIRE.find(q=>q[0]===fire)[2];dirty=true}else if(b.dataset.id)show(b.dataset.id);else if(b.dataset.r){const p=by(cur);setPt(b.dataset.r,[p.x,p.y],p.id);tab(true);if(W<700&&pts.A&&pts.B)$('app').classList.add('open')}};

/* ---------- маршруты: поиск пути по сетке 15 м ---------- */
const NM={0:'Береговые ворота: пошлина 7 мм',2:'Ворота Основания: пошлина 7 мм, взамен деревянная бирка до закатного колокола',6:'Кузнечные ворота: пошлина 7 мм',14:'Базальтовые ворота: пошлины нет, жителям Ночного города нужно письмо от хозяина',30:'Ограда Дворца: стража спросит, по какому делу'};
let grid=null;const C=15,GX=Math.floor((B0.x1-B0.x0)/C),GY=Math.floor((B0.y1-B0.y0)/C);
const day=(x,y)=>{const[r,t]=S.polar(x,y);return r<GEO.Rw(t)}; /* внутри стены идут быстрее */
function build(){const cost=new Float32Array(GX*GY),tag=new Int8Array(GX*GY).fill(-1),ga=GEO.GATEI.map(i=>[i,...GEO.pol(GEO.GT(i),GEO.Rw(GEO.GT(i)))]),pg=[0,90,180,270].map(t=>GEO.pol(t,GEO.RP));
  for(let j=0;j<GY;j++)for(let i=0;i<GX;i++){const x=B0.x0+(i+.5)*C,y=B0.y0+(j+.5)*C,k=j*GX+i;let c=1.3;if(S.S(x,y)<4){cost[k]=0;continue}
    const[r,t]=S.polar(x,y),sl=Math.hypot(S.H(x+20,y)-S.H(x-20,y),S.H(x,y+20)-S.H(x,y-20))/40;c*=1+Math.max(0,sl-.2)*2;
    if(Math.abs(r-GEO.Rw(t))<13&&GEO.inWallArc(t)){const g=ga.find(g=>Math.hypot(g[1]-x,g[2]-y)<26);if(g){c=1;tag[k]=g[0]}else c=0}
    if(Math.abs(r-GEO.RP)<12){if(pg.some(g=>Math.hypot(g[0]-x,g[1]-y)<22)){c=1;tag[k]=30}else c=0}
    if(r<GEO.RP-12)c=1;cost[k]=c}
  for(const o of S.roads){const w=Math.max(11,o.w/2+7);for(let q=1;q<o.p.length;q++){const a=o.p[q-1],b=o.p[q];for(let i=Math.max(0,Math.floor((Math.min(a[0],b[0])-w-B0.x0)/C));i<=(Math.max(a[0],b[0])+w-B0.x0)/C&&i<GX;i++)for(let j=Math.max(0,Math.floor((Math.min(a[1],b[1])-w-B0.y0)/C));j<=(Math.max(a[1],b[1])+w-B0.y0)/C&&j<GY;j++){const k=j*GX+i;if(cost[k]>1&&S.dSeg(B0.x0+(i+.5)*C,B0.y0+(j+.5)*C,a,b)<w)cost[k]=1}}}
  grid={cost,tag}}
const MV=[];for(let i=-2;i<3;i++)for(let j=-2;j<3;j++)if((i||j)&&!(i%2===0&&j%2===0))MV.push([i,j,Math.hypot(i,j)*C]);
function route(A,B){if(!grid)build();const{cost,tag}=grid,N=GX*GY,cs=k=>cost[k];
  const near=p=>{const i0=Math.floor((p[0]-B0.x0)/C),j0=Math.floor((p[1]-B0.y0)/C);let b=-1,m=1e9;for(let r=0;r<14&&b<0;r++)for(let i=i0-r;i<=i0+r;i++)for(let j=j0-r;j<=j0+r;j++){if(i<0||j<0||i>=GX||j>=GY)continue;const k=j*GX+i;if(cs(k)){const d=Math.hypot(i-i0,j-j0);if(d<m){m=d;b=k}}}return b};
  const s=near(A),e=near(B);if(s<0||e<0)return null;const g=new Float32Array(N).fill(1e9),pv=new Int32Array(N).fill(-1),hp=[],ex=e%GX,ey=e/GX|0,hh=k=>Math.hypot(k%GX-ex,(k/GX|0)-ey)*C;
  const push=(k,f)=>{let i=hp.length;hp.push([f,k]);while(i){const p=i-1>>1;if(hp[p][0]<=f)break;hp[i]=hp[p];i=p}hp[i]=[f,k]},pop=()=>{const t=hp[0],l=hp.pop();if(hp.length){let i=0;for(;;){let c=2*i+1;if(c>=hp.length)break;if(c+1<hp.length&&hp[c+1][0]<hp[c][0])c++;if(hp[c][0]>=l[0])break;hp[i]=hp[c];i=c}hp[i]=l}return t};
  g[s]=0;push(s,hh(s));const done=new Uint8Array(N);while(hp.length){const[,k]=pop();if(done[k])continue;done[k]=1;if(k===e)break;const x=k%GX,y=k/GX|0,c0=cs(k);
    for(const[a,b,L]of MV){const u=x+a,v=y+b;if(u<0||v<0||u>=GX||v>=GY)continue;const n=v*GX+u,c=cs(n);if(!c||done[n])continue;let cc=(c+c0)/2;if(Math.abs(a)+Math.abs(b)===3){const p=(y+Math.sign(b))*GX+x+Math.sign(a),q=(y+(Math.abs(b)===2?Math.sign(b):0))*GX+x+(Math.abs(a)===2?Math.sign(a):0),cp=cs(p),cq=cs(q);if(!cp||!cq)continue;cc=(c+c0+cp+cq)/4}else if(a&&b&&(!cs(y*GX+u)||!cs(v*GX+x)))continue;
      const w=g[k]+L*cc;if(w<g[n]){g[n]=w;pv[n]=k;push(n,w+hh(n))}}}
  if(pv[e]<0&&e!==s)return null;const P=[],tg=[];for(let k=e;k>=0;k=pv[k]){P.push([B0.x0+(k%GX+.5)*C,B0.y0+((k/GX|0)+.5)*C]);const t=tag[k];if(t>=0&&!tg.includes(t))tg.push(t)}
  P.reverse();tg.reverse();P[0]=A;P[P.length-1]=B;let q=P;for(let r=0;r<2;r++)q=q.map((p,i)=>i&&i<q.length-1?[(q[i-1][0]+2*p[0]+q[i+1][0])/4,(q[i-1][1]+2*p[1]+q[i+1][1])/4]:p);
  let L=0,mn=0;for(let i=1;i<q.length;i++){const m=[(q[i][0]+q[i-1][0])/2,(q[i][1]+q[i-1][1])/2],k=Math.floor((m[1]-B0.y0)/C)*GX+Math.floor((m[0]-B0.x0)/C),c=cost[k]||1;l=Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1])*Math.min(1.3,Math.max(1,c));L+=l;mn+=l/(day(...m)?80:60)}
  return{p:q,L,mn,tg}}
const pts={A:null,B:null},pin={};let lineM=[];
function opts(){for(const s of['A','B'])$('r'+s).innerHTML='<option value="">Выберите место</option><option value="*" hidden>Точка на карте</option>'+Object.keys(G).map(k=>`<optgroup label="${G[k][0]}">${all().filter(p=>p.d===k).map(p=>`<option value="${esc(p.id)}">${esc(p.n)}</option>`).join('')}</optgroup>`).join('')}
function setPt(s,xy,id){pts[s]={xy,id};$('r'+s).value=id||'*';aim=null;$('hint').hidden=true;cv.classList.remove('aim');drawPins();if(pts.A&&pts.B)run();else clr()}
function drawPins(){for(const s of['A','B']){if(!pin[s]){pin[s]=document.createElement('div');pin[s].className='pin';pin[s].textContent=s==='A'?'А':'Б';view.append(pin[s])}pin[s].hidden=!pts[s]}dirty=true}
function placePins(){for(const s of['A','B'])if(pin[s]&&pts[s]){const[x,y]=pts[s].xy;V.set(x-CX,Math.max(S.H(x,y),0)+6,y-CY).project(cam);pin[s].style.transform=`translate(${(V.x+1)/2*W-14}px,${(1-V.y)/2*Hh-36}px)`}}
const clr=()=>{drawPins();for(const m of lineM){S.scene.remove(m);m.geometry.dispose()}lineM=[];dirty=true};
function run(){clr();if(!pts.A||!pts.B){$('rOut').innerHTML='Выберите обе точки: откуда и куда.';return}const r=route(pts.A.xy,pts.B.xy);
  if(!r){$('rOut').innerHTML='Пешком туда не пройти: путь закрывают вода или стена.';return}
  const w=Math.max(9,Math.min(44,r.L/75));lineM=[S.ribbon(r.p,w*1.7,0x1a0610,{z:5,op:.7}),S.ribbon(r.p,w,0xff4f9a,{z:6,op:1})];
  const m=Math.round(r.L/10)*10,mn=Math.max(1,Math.round(r.mn)),ti=mn<90?mn+' мин':Math.floor(mn/60)+' ч '+mn%60+' мин';
  const li=r.tg.map(t=>NM[t]).filter(Boolean);
  $('rOut').innerHTML=`<strong>${m.toLocaleString('ru-RU')} м</strong>${ti} пешком, без очередей у ворот${li.length?`<ul>${li.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}`;
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const[x,y]of r.p){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}home=false;const t=2*Math.tan(cam.fov*Math.PI/360);go({x:(x0+x1)/2,y:(y0+y1)/2,a:0,p:.72,d:Math.max(700,(x1-x0+260)/(t*W/Hh)*1.15,(y1-y0+260)/t*1.2)})}
$('rGo').onclick=()=>{run();if(pts.A&&pts.B&&W<700)shut()};
$('rX').onclick=()=>{pts.A=pts.B=null;$('rA').value=$('rB').value='';clr();$('rOut').textContent='Выберите два места из списка или поставьте точки на карте. Маршрут идёт по улицам и через ворота.'};
$('rSw').onclick=()=>{[pts.A,pts.B]=[pts.B,pts.A];for(const s of['A','B'])$('r'+s).value=pts[s]?pts[s].id||'*':'';if(pts.A&&pts.B)run()};
for(const s of['A','B']){$('r'+s).onchange=e=>{const p=by(e.target.value);if(p)setPt(s,[p.x,p.y],p.id);else{pts[s]=null;clr()}};$('a'+s).onclick=()=>{aim=s;shut();cv.classList.add('aim');$('hint').textContent=s==='A'?'Нажмите на карту: откуда идём':'Нажмите на карту: куда идём';$('hint').hidden=false}}
function tab(r){$('tR').setAttribute('aria-selected',r);$('tP').setAttribute('aria-selected',!r);$('pR').hidden=!r;$('pP').hidden=r}
$('tP').onclick=()=>tab(false);$('tR').onclick=()=>tab(true);

/* ---------- Мастер ---------- */
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));let gml=[],keep=null;
async function unlock(pw){const n=pw.trim().toUpperCase().replace(/Ё/g,'Е'),b=await crypto.subtle.importKey('raw',new TextEncoder().encode(n),'PBKDF2',false,['deriveKey']),k=await crypto.subtle.deriveKey({name:'PBKDF2',salt:b64(GM_BLOB.s),iterations:GM_BLOB.i,hash:'SHA-256'},b,{name:'AES-GCM',length:256},false,['decrypt']);return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64(GM_BLOB.v)},k,b64(GM_BLOB.c))))}
const SUB={g:'Город, каким его знает партия «Нитей»',p:'Город, каким его знает Пятёрка Треф'},pp=l=>l.map(q=>GEO.pol(q[0],q[1]));
function refresh(){$('mG').setAttribute('aria-pressed',!gm&&mode==='g');$('mP').setAttribute('aria-pressed',!gm&&mode==='p');$('sub').textContent=gm?'Все места и заметки Мастера':SUB[mode];
  if(cur&&!by(cur)){cur=null;$('card').hidden=true}for(const s of['A','B'])if(pts[s]&&pts[s].id&&!by(pts[s].id)){pts[s]=null;clr()}
  chips();mkLabels();drawList();opts();for(const s of['A','B'])$('r'+s).value=pts[s]?pts[s].id||'*':'';if(cur)show(cur,false);dirty=true}
function setMode(m){mode=m;try{localStorage.setItem('hf-mode',m)}catch(e){}if(gm)setGM(null);else refresh()}
$('mG').onclick=()=>setMode('g');$('mP').onclick=()=>setMode('p');
function setGM(d){if(d)d.secret=(d.secret||[]).map(s=>{const[x,y]=GEO.pol(s.t,s.r);return{...s,x,y,sec:1}});gm=d;for(const m of gml){S.scene.remove(m);m.geometry.dispose()}gml=[];
  if(gm){for(const l of gm.tun||[])gml.push(S.ribbon(pp(l),20,0x5fe0c8,{dash:1,z:4}));for(const l of gm.sh||[])gml.push(S.ribbon(pp(l),18,0xffa24d,{dash:1,z:4}))}
  $('gmF').hidden=!!gm;$('gmX').hidden=!gm;$('gmS').textContent=gm?'Мастер: заметки открыты':'Вкладка Мастера';$('gmE').textContent=gm?'На карте видны катакомбы (бирюзовый пунктир) и тайные ходы (оранжевый).':'Пароль тот же, что у плоской карты.';refresh()}
$('gmF').onsubmit=async e=>{e.preventDefault();$('gmE').textContent='Проверяю пароль';try{const d=await unlock($('gmP').value);$('gmP').value='';setGM(d)}catch(x){$('gmE').textContent=window.crypto&&crypto.subtle?'Пароль не подошёл.':'Этот браузер не умеет расшифровывать заметки.'}};
$('gmX').onclick=()=>setGM(null);

/* ---------- запуск и цикл ---------- */
refresh();resize();await Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,2500))]);mkLabels();$('load').remove();
const t0=performance.now();let last=0;
function frame(n){if(!window.__stop)requestAnimationFrame(frame);
  if(fly){const k=cl((n-fly.t0)/fly.ms,0,1),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,{f,e:q}=fly;for(const i of['x','y','a','p'])st[i]=f[i]+(q[i]-f[i])*e;st.d=Math.exp(Math.log(f.d)+(Math.log(q.d)-Math.log(f.d))*e)+fly.up*Math.sin(e*Math.PI);if(k>=1){fly=null}put()}
  if(night!==nightTo){night=calm?nightTo:cl(night+Math.sign(nightTo-night)*.035,0,1);S.light(night,rend);view.style.setProperty('--n',night);dirty=true}
  const amb=!calm&&!document.hidden&&n-last>(low?90:45);if(!dirty&&!amb)return;last=n;if(amb)S.tick((n-t0)/1000);if(dirty){labels();placePins()}rend.render(S.scene,cam);dirty=false}
requestAnimationFrame(frame);
const h=location.hash.slice(1);if(by(h))show(h);addEventListener('hashchange',()=>{const i=location.hash.slice(1);if(i!==cur&&by(i))show(i)});
window.__map={get els(){return els},st,put,show,S,rend,cam,route,setGM,setMode,beacon:S.beacon,labels,go,draw:()=>{S.tick(8);placePins();rend.render(S.scene,cam);labels()},night:v=>{night=nightTo=v;S.light(v,rend)},flyEnd:()=>{if(fly){Object.assign(st,fly.e);fly=null}put()},whole};
}}
