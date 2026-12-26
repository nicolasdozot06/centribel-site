/* Calculateur : dessin 2D de secours.
   Ce fichier n'est chargé que si la maquette 3D (calc3d.js) ne peut pas s'afficher, c'est-à-dire quand WebGL est indisponible
   ou bloqué sur l'appareil. Les autres visiteurs ne le téléchargent jamais.
   Le matériau est dessiné sur un canevas (pas une photo collée), posé dans une parcelle de pelouse coupée à l'avant.
   create(canevas, {reduce, start:[L,W,H,matériau], labels:[L,W,H]}) dessine tout de suite et renvoie {set(L,W,H,matériau,labels)}. */
export function create(isoCv,{reduce,start,labels}){
const isoCx=isoCv.getContext('2d');
const iso={L:start[0],W:start[1],H:start[2],tL:start[0],tW:start[1],tH:start[2],m:start[3],raf:0};
let lab=labels;
const TEX={};
function rnd(s){return()=>(s=(s*16807)%2147483647)/2147483647}
const hsl=(h,s,l,a=1)=>`hsla(${h},${s}%,${Math.max(0,Math.min(100,l))}%,${a})`;
function grain(g,N,amp,r){const d=g.getImageData(0,0,N,N),p=d.data;for(let i=0;i<p.length;i+=4){const n=(r()-.5)*amp;p[i]+=n;p[i+1]+=n;p[i+2]+=n}g.putImageData(d,0,0)}
function wrap(N,x,y,r,fn){for(const dx of[-N,0,N])for(const dy of[-N,0,N]){const X=x+dx,Y=y+dy;if(X>-r*2&&X<N+r*2&&Y>-r*2&&Y<N+r*2)fn(X,Y)}}
function stone(g,x,y,r,c,R,ang,sh=.5){
  const n=ang?5+(R()*3|0):8+(R()*3|0),rot=R()*6.28,sq=.65+R()*.35,v=[];
  for(let i=0;i<n;i++){const t=rot+i/n*6.28+(R()-.5)*(ang?.7:.3),rr=r*(ang?.7+R()*.45:.85+R()*.2);v.push([x+Math.cos(t)*rr,y+Math.sin(t)*rr*sq])}
  const path=(ox,oy)=>{g.beginPath();v.forEach(([a,b],i)=>i?g.lineTo(a+ox,b+oy):g.moveTo(a+ox,b+oy));g.closePath()};
  path(r*.14,r*.2);g.fillStyle=`rgba(0,0,0,${sh})`;g.fill();
  const gr=g.createRadialGradient(x-r*.4,y-r*.45,r*.05,x,y,r*1.25);
  gr.addColorStop(0,hsl(c[0],c[1],c[2]+16));gr.addColorStop(.45,hsl(c[0],c[1],c[2]));gr.addColorStop(1,hsl(c[0],c[1],c[2]-22));
  path(0,0);g.fillStyle=gr;g.fill();
  if(ang&&R()<.6){g.strokeStyle=hsl(c[0],c[1],c[2]+22,.35);g.lineWidth=.8;g.beginPath();g.moveTo(v[0][0],v[0][1]);g.lineTo(v[1][0],v[1][1]);g.stroke()}
}
function makeTex(m){
  const N=512,cv=document.createElement('canvas');cv.width=cv.height=N;const g=cv.getContext('2d'),R=rnd(m.length*977+13);
  const blobs=(n,rmin,rmax,col)=>{for(let i=0;i<n;i++){const x=R()*N,y=R()*N,r=rmin+R()*(rmax-rmin),c=col();wrap(N,x,y,r,(X,Y)=>{const gr=g.createRadialGradient(X,Y,0,X,Y,r);gr.addColorStop(0,c);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(X-r,Y-r,r*2,r*2)})}};
  const stones=(count,rmin,rmax,pal,ang,sh)=>{for(let i=0;i<count;i++){const x=R()*N,y=R()*N,r=rmin+R()*(rmax-rmin),p=pal[R()*pal.length|0],c=[p[0]+(R()-.5)*8,p[1],p[2]+(R()-.5)*14];wrap(N,x,y,r,(X,Y)=>stone(g,X,Y,r,c,rnd(i*31+7+(X|0)*0+1),ang,sh))}};
  if(m==='recy'){ // béton concassé, brique, mortier
    g.fillStyle='#3d3a36';g.fillRect(0,0,N,N);
    const pal=[[30,6,62],[30,5,55],[35,8,68],[40,6,48],[12,38,42],[16,32,50],[28,10,74],[210,4,58]];
    stones(900,3,7,pal,1,.55);stones(1500,6,13,pal,1,.5);stones(500,3,6,pal,1,.4);grain(g,N,26,R);
  }else if(m==='stone'){ // calcaire concassé gris-bleu
    g.fillStyle='#454a4f';g.fillRect(0,0,N,N);
    const pal=[[210,6,62],[205,8,56],[215,5,70],[200,4,50],[40,8,66]];
    stones(900,3,7,pal,1,.55);stones(1500,6,12,pal,1,.5);stones(400,3,5,pal,1,.4);grain(g,N,22,R);
  }else if(m==='sand'){
    g.fillStyle='#c9a774';g.fillRect(0,0,N,N);
    blobs(60,40,110,()=>hsl(36,45,R()<.5?58:76,.35));
    const d=g.getImageData(0,0,N,N),p=d.data;
    for(let i=0;i<p.length;i+=4){const n=(R()-.5)*46,k=R();p[i]+=n;p[i+1]+=n*.9;p[i+2]+=n*.7;if(k<.025){p[i]-=60;p[i+1]-=55;p[i+2]-=45}else if(k<.04){p[i]+=45;p[i+1]+=45;p[i+2]+=40}}
    g.putImageData(d,0,0);
    for(let i=0;i<120;i++){const x=R()*N,y=R()*N,r=1+R()*1.6;{const l=48+R()*25;wrap(N,x,y,r,(X,Y)=>stone(g,X,Y,r,[30,20,l],rnd(i+3),0,.35))}}
  }else if(m==='earth'){
    g.fillStyle='#3b2a1d';g.fillRect(0,0,N,N);
    blobs(140,20,70,()=>hsl(25,30,R()<.5?16:30,.5));
    const pal=[[24,32,26],[22,28,32],[28,26,22],[20,34,36]];
    stones(700,5,13,pal,0,.55);stones(500,2,5,pal,0,.45);
    stones(70,2,4,[[35,12,58],[30,8,50]],1,.5);
    g.strokeStyle='rgba(150,120,80,.35)';g.lineWidth=1;for(let i=0;i<40;i++){const x=R()*N,y=R()*N;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+(R()-.5)*30,y+(R()-.5)*30,x+(R()-.5)*40,y+(R()-.5)*40);g.stroke()}
    grain(g,N,30,R);
  }else{ // béton maigre
    g.fillStyle='#8e8c87';g.fillRect(0,0,N,N);
    blobs(90,30,100,()=>hsl(40,4,R()<.5?48:66,.35));
    for(let i=0;i<2600;i++){const x=R()*N,y=R()*N,r=.6+R()*2.4,l=R();g.fillStyle=l<.35?'rgba(40,38,35,.55)':l<.7?'rgba(205,200,190,.5)':hsl(30,10,45+R()*25,.7);g.beginPath();g.arc(x,y,r,0,6.28);g.fill()}
    for(let i=0;i<160;i++){const x=R()*N,y=R()*N,r=2+R()*4;{const l=52+R()*18;wrap(N,x,y,r,(X,Y)=>stone(g,X,Y,r,[35,8,l],rnd(i+5),1,.4))}}
    grain(g,N,24,R);
  }
  return cv;
}
const tex=m=>TEX[m]||(TEX[m]=makeTex(m));
function isoStep(){
  const k=reduce?1:.16;iso.L+=(iso.tL-iso.L)*k;iso.W+=(iso.tW-iso.W)*k;iso.H+=(iso.tH-iso.H)*k;
  drawIso();
  if(Math.abs(iso.tL-iso.L)+Math.abs(iso.tW-iso.W)+Math.abs(iso.tH-iso.H)>.01)iso.raf=requestAnimationFrame(isoStep);else iso.raf=0;
}
function grassTex(){if(TEX.grass)return TEX.grass;
  const N=512,cv=document.createElement('canvas');cv.width=cv.height=N;const g=cv.getContext('2d'),R=rnd(4242);
  g.fillStyle='#34502a';g.fillRect(0,0,N,N);
  for(let i=0;i<120;i++){const x=R()*N,y=R()*N,r=30+R()*60;wrap(N,x,y,r,(X,Y)=>{const gr=g.createRadialGradient(X,Y,0,X,Y,r);gr.addColorStop(0,hsl(90+R()*20,28,R()<.5?20:32,.45));gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(X-r,Y-r,2*r,2*r)})}
  g.lineCap='round';
  for(let i=0;i<9000;i++){const x=R()*N,y=R()*N,l=3+R()*6,t=-1.57+(R()-.5)*1.2,c=hsl(80+R()*30,22+R()*20,18+R()*24,.85);
    wrap(N,x,y,l,(X,Y)=>{g.strokeStyle=c;g.lineWidth=.7+R()*.8;g.beginPath();g.moveTo(X,Y);g.lineTo(X+Math.cos(t)*l,Y+Math.sin(t)*l);g.stroke()})}
  grain(g,N,16,R);return TEX.grass=cv}
function drawIso(){
  const cw=isoCv.clientWidth,ch=isoCv.clientHeight,dpr=Math.min(2,devicePixelRatio||1);if(!cw)return;
  if(isoCv.width!==Math.round(cw*dpr)){isoCv.width=Math.round(cw*dpr);isoCv.height=Math.round(ch*dpr)}
  const g=isoCx;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,cw,ch);
  const L=Math.max(.1,iso.L),W=Math.max(.1,iso.W),H=Math.max(1,iso.H),C=.866,S=.5;
  // le matériau est posé dans une parcelle de pelouse, coupée à l'avant comme une vraie allée
  const geo=sc=>{const a=L*sc,b=W*sc,m=Math.max(a,b)*.1+8,c=Math.min(ch*.36,Math.max(9,H/100*sc*3.5)),A2=a+2*m,B2=b+m;return{a,b,m,c,A2,B2,w:(A2+B2)*C,h:(A2+B2)*S+c}};
  let sc=270/Math.max(L,W),G=geo(sc);sc*=Math.min(cw*.86/G.w,ch*.8/G.h);G=geo(sc);
  const {a,m,c,A2,B2}=G,ox=cw/2-(A2-B2)*C/2,oy=(ch-G.h)/2+c;
  const P=(x,y,z)=>[ox+(x-y)*C,oy+(x+y)*S-z];
  const poly=pts=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath()};
  const line=(p,q,st,w=1)=>{g.strokeStyle=st;g.lineWidth=w;g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.stroke()};
  const f=Math.min(1.1,Math.max(.32,sc*.0025));
  const face=(pts,o,ux,vy,T,shade)=>{g.save();poly(pts);g.clip();
    g.setTransform(dpr*ux[0]*f,dpr*ux[1]*f,dpr*vy[0]*f,dpr*vy[1]*f,dpr*o[0],dpr*o[1]);
    g.fillStyle=g.createPattern(T,'repeat');g.fillRect(-4000,-4000,8000,8000);g.setTransform(dpr,0,0,dpr,0,0);
    if(shade){g.fillStyle=shade;g.fillRect(0,0,cw,ch)}g.restore()};
  const X=[C,S],Y=[-C,S],Z=[0,1];
  const soil=tex('earth'),M=tex(iso.m),gr=grassTex();
  // parcelle : coins
  const o0=P(0,0,c),o1=P(A2,0,c),o2=P(A2,B2,c),o3=P(0,B2,c),b1=P(A2,0,0),b2=P(A2,B2,0),b3=P(0,B2,0),b0=P(0,0,0);
  g.save();g.shadowColor='rgba(0,0,0,.75)';g.shadowBlur=30;g.shadowOffsetY=12;poly([b0,b1,b2,b3]);g.fillStyle='rgba(0,0,0,.6)';g.fill();g.restore();
  face([o3,o2,b2,b3],o3,X,Z,soil,'rgba(0,0,0,.3)');
  face([o2,o1,b1,b2],o1,Y,Z,soil,'rgba(0,0,0,.55)');
  face([o0,o1,o2,o3],o0,X,[-C,S],gr,null);
  // bande de racines sous la pelouse
  const gz=Math.min(4,c*.25);
  face([o3,o2,P(A2,B2,c-gz),P(0,B2,c-gz)],o3,X,Z,gr,'rgba(0,0,0,.35)');
  face([o2,o1,P(A2,0,c-gz),P(A2,B2,c-gz)],o1,Y,Z,gr,'rgba(0,0,0,.55)');
  // le matériau
  const x0=m,x1=m+a,y0=m,y1=B2;
  const t0=P(x0,y0,c),t1=P(x1,y0,c),t2=P(x1,y1,c),t3=P(x0,y1,c),f2=P(x1,y1,0),f3=P(x0,y1,0);
  face([t0,t1,t2,t3],t0,X,[-C,S],M,'rgba(0,0,0,.04)');
  face([t3,t2,f2,f3],t3,X,Z,M,'rgba(0,0,0,.3)');
  // ombre de la pelouse sur les bords du matériau, reflet sur l'arête avant
  g.save();poly([t0,t1,t2,t3]);g.clip();
  line(t0,t1,'rgba(0,0,0,.45)',5);line(t0,t3,'rgba(0,0,0,.35)',5);line(t1,t2,'rgba(0,0,0,.2)',3);g.restore();
  line(o3,o2,'rgba(255,255,255,.16)');line(o2,o1,'rgba(255,255,255,.12)');line(t3,t2,'rgba(255,255,255,.28)');
  line(o2,b2,'rgba(0,0,0,.35)');
  // cotes
  g.font='600 12px Inter,sans-serif';g.fillStyle='#d2d2d7';
  const fmt=i=>(+lab[i]||0).toLocaleString('fr-BE');
  g.textAlign='center';g.fillText(fmt(0)+' m',(f3[0]+f2[0])/2-6,(f3[1]+f2[1])/2+22);
  const mW=P(x1,(y0+y1)/2,c);g.save();g.shadowColor='rgba(0,0,0,.9)';g.shadowBlur=4;g.fillStyle='#fff';
  g.textAlign='left';g.fillText(fmt(1)+' m',mW[0]+12,mW[1]+4);g.restore();
  /* l'épaisseur s'écrit à gauche du bloc ; sur un écran étroit elle sortirait du cadre : elle est alors ramenée dedans, en blanc ombré pour rester lisible sur le matériau */
  const hT=fmt(2)+' cm',hX=(t3[0]+f3[0])/2-10,hY=(t3[1]+f3[1])/2+4,hMin=g.measureText(hT).width+4;
  g.textAlign='right';
  if(hX<hMin){g.save();g.shadowColor='rgba(0,0,0,.9)';g.shadowBlur=4;g.fillStyle='#fff';g.fillText(hT,hMin,hY);g.restore()}else g.fillText(hT,hX,hY);
}
addEventListener('resize',()=>{if(!iso.raf)drawIso()});
drawIso();
return {set(L,W,H,m,l){iso.tL=L;iso.tW=W;iso.tH=H;iso.m=m;lab=l;if(!iso.raf)iso.raf=requestAnimationFrame(isoStep)}};
}
