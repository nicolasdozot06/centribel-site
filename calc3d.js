/* Calculateur : maquette 3D du matériau posé dans le terrain.
   Tout est modélisé (pierres, brins d'herbe, relief) : aucune photo plaquée. */
import * as THREE from './vendor/three.module.min.js';

const rng=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const mk=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const mix=(p,q,t,k=1)=>[(p[0]+(q[0]-p[0])*t)*k,(p[1]+(q[1]-p[1])*t)*k,(p[2]+(q[2]-p[2])*t)*k];

/* bruit fractal répétable */
function fbm(n,seed,base=4,oct=5){
  const R=rng(seed),out=new Float32Array(n*n);let amp=.5,tot=0;
  for(let o=0;o<oct;o++){
    const g=base<<o;if(g>n)break;
    const lat=new Float32Array(g*g);for(let i=0;i<g*g;i++)lat[i]=R();
    const k=g/n;
    for(let y=0;y<n;y++){const fy=y*k,y0=fy|0,ty=fy-y0,sy=ty*ty*(3-2*ty),y1=(y0+1)%g;
      for(let x=0;x<n;x++){const fx=x*k,x0=fx|0,tx=fx-x0,sx=tx*tx*(3-2*tx),x1=(x0+1)%g;
        const a=lat[y0*g+x0],b=lat[y0*g+x1],c=lat[y1*g+x0],d=lat[y1*g+x1];
        out[y*n+x]+=amp*(a+(b-a)*sx+(c-a)*sy+(a-b-c+d)*sx*sy)}}
    tot+=amp;amp*=.5}
  for(let i=0;i<out.length;i++)out[i]/=tot;
  return out;
}
function texOf(canvas,srgb,clampV){
  const t=new THREE.CanvasTexture(canvas);t.wrapS=THREE.RepeatWrapping;t.wrapT=clampV?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;
  if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
/* fn(x,y,i,o) remplit o=[r,g,b,hauteur] ; renvoie la couleur et le relief (normal map) */
function pixels(n,fn,str,clampV){
  const c=mk(n),g=c.getContext('2d'),d=g.createImageData(n,n),p=d.data,H=new Float32Array(n*n),o=[0,0,0,0];
  for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){fn(x,y,i,o);p[i*4]=o[0];p[i*4+1]=o[1];p[i*4+2]=o[2];p[i*4+3]=255;H[i]=o[3]}
  g.putImageData(d,0,0);
  const out={ctx:g,map:texOf(c,true,clampV),normalMap:null};
  if(str){
    const c2=mk(n),g2=c2.getContext('2d'),d2=g2.createImageData(n,n),q=d2.data;
    for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){
      const l=H[y*n+(x+n-1)%n],r=H[y*n+(x+1)%n],u=H[((y+n-1)%n)*n+x],dn=H[((y+1)%n)*n+x];
      let nx=(l-r)*str,ny=(dn-u)*str,nz=1;const len=Math.hypot(nx,ny,nz);
      q[i*4]=(nx/len*.5+.5)*255;q[i*4+1]=(ny/len*.5+.5)*255;q[i*4+2]=(nz/len*.5+.5)*255;q[i*4+3]=255}
    g2.putImageData(d2,0,0);out.normalMap=texOf(c2,false,clampV);
  }
  return out;
}

/* ---- matières ---- */
const PAL={
  recy:[[.32,[35,.07,.62]],[.2,[40,.06,.5]],[.14,[38,.14,.7]],[.12,[14,.42,.42]],[.07,[20,.36,.5]],[.06,[220,.05,.27]],[.09,[45,.05,.8]]],
  stone:[[.42,[210,.08,.6]],[.26,[205,.07,.5]],[.22,[215,.06,.7]],[.1,[40,.08,.62]]],
  earth:[[.5,[24,.32,.27]],[.3,[22,.3,.33]],[.2,[28,.26,.22]]],
};
function pick(pal,r){let s=0;for(const [w,c] of pal){s+=w;if(r<s)return c}return pal[0][1]}
function gravelBase(pal,seed){
  const n=256,c=mk(n),g=c.getContext('2d'),R=rng(seed),col=new THREE.Color();
  g.fillStyle='#2b2826';g.fillRect(0,0,n,n);
  for(let i=0;i<5200;i++){const [h,s,l]=pick(pal,R()),x=R()*n,y=R()*n,r=.8+R()*1.9;
    col.setHSL(h/360,s,clamp(l*(.5+R()*.35),0,1),THREE.SRGBColorSpace);g.fillStyle='#'+col.getHexString();
    for(const dx of[-n,0,n])for(const dy of[-n,0,n]){g.beginPath();g.arc(x+dx,y+dy,r,0,7);g.fill()}}
  return {map:texOf(c,true),normalMap:null};
}
const TEXDEF={
  recy:()=>gravelBase(PAL.recy,3),
  stone:()=>gravelBase(PAL.stone,4),
  sand(){const f=fbm(256,11,4,5),h=fbm(256,12,32,3),R=rng(5);
    return pixels(256,(x,y,i,o)=>{const k=.86+.26*f[i]+(R()-.5)*.12,s=R();let d=0;if(s<.02)d=-40;else if(s>.985)d=24;
      o[0]=208*k+d;o[1]=180*k+d;o[2]=136*k+d;o[3]=h[i]*.6+R()*.4},2.6)},
  earth(){const f=fbm(256,21,4,6),h=fbm(256,22,8,5),R=rng(6);
    return pixels(256,(x,y,i,o)=>{const c=mix([52,35,23],[102,74,50],f[i]*.7+h[i]*.3,.82+R()*.36);
      o[0]=c[0];o[1]=c[1];o[2]=c[2];o[3]=h[i]*.8+R()*.2},7)},
  lean(){const f=fbm(256,31,3,5),h=fbm(256,32,32,3),R=rng(7);
    return pixels(256,(x,y,i,o)=>{const c=mix([122,120,114],[168,165,157],f[i],.93+R()*.14),s=R();let d=0;if(s<.06)d=-44;else if(s>.95)d=30;
      o[0]=c[0]+d;o[1]=c[1]+d;o[2]=c[2]+d;o[3]=h[i]*.5+(d<0?-.5:d?.3:0)+R()*.3},2.2)},
  soil(){const f=fbm(256,41,4,6),h=fbm(256,42,16,4),R=rng(8);
    const t=pixels(256,(x,y,i,o)=>{const d=y/256+(f[i]-.5)*.14;let c;
      if(d<.06)c=[34,25,18];else if(d<.3)c=mix([62,44,30],[96,70,47],(d-.06)/.24);else c=mix([96,70,47],[142,110,76],Math.min(1,(d-.3)/.5));
      const k=.8+h[i]*.3+(R()-.5)*.16;o[0]=c[0]*k;o[1]=c[1]*k;o[2]=c[2]*k;o[3]=h[i]*.7+R()*.3},6,true);
    const g=t.ctx;for(let i=0;i<70;i++){const x=R()*256,y=20+R()*236,r=1+R()*3.2,l=120+R()*70|0;
      for(const dx of[-256,0,256]){g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(x+dx+.6,y+.9,r,r*.7,R(),0,7);g.fill();
        g.fillStyle=`rgb(${l},${l-6},${l-16})`;g.beginPath();g.ellipse(x+dx,y,r,r*.7,R(),0,7);g.fill()}}
    return t},
  lawn(){const f=fbm(256,51,6,5),R=rng(9);
    return pixels(256,(x,y,i,o)=>{const c=mix([26,38,17],[48,64,27],f[i],.85+R()*.3);o[0]=c[0];o[1]=c[1];o[2]=c[2];o[3]=0},0)},
};
/* kind, taille de répétition de la texture, relief du dessus, pierres en relief (couverture, rayon), rugosité */
const MATS={
  recy:{tile:1.6,amp:0,cover:1.75,r:.046,rough:.94,sec:.8},
  stone:{tile:1.6,amp:0,cover:1.75,r:.046,rough:.9,sec:.8},
  sand:{tile:1.9,amp:.05,f:1.1,cover:0,rough:1,ns:.9,sec:.86},
  earth:{tile:2.4,amp:.1,f:1.9,cover:.3,r:.05,pal:'earth',rough:1,ns:1.6,sec:.8},
  lean:{tile:2.2,amp:.008,f:.8,cover:0,rough:.9,ns:1,sec:.88},
};

const hashN=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s)};
function vnoise(x,z){const xi=Math.floor(x),zi=Math.floor(z),tx=x-xi,tz=z-zi,sx=tx*tx*(3-2*tx),sz=tz*tz*(3-2*tz);
  const a=hashN(xi,zi),b=hashN(xi+1,zi),c=hashN(xi,zi+1),d=hashN(xi+1,zi+1);return a+(b-a)*sx+(c-a)*sz+(a-b-c+d)*sx*sz}

/* still : la maquette remplace une image fixe du même exemple, elle apparaît donc sans rotation d'entrée */
export function create(host,{reduce=false,still=false}={}){
  const low=matchMedia('(max-width:700px)').matches||(navigator.hardwareConcurrency||8)<=4;
  const NS=low?9000:24000,NF=low?1600:3200,NB=low?16000:46000;
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(low?1.5:2,devicePixelRatio||1));
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const cv=renderer.domElement;cv.className='gl';host.appendChild(cv);
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(24,2,1,200);
  scene.add(new THREE.HemisphereLight(0xdfeaff,0x4a3c2c,1.15));
  const sun=new THREE.DirectionalLight(0xfff0dc,2.9);sun.castShadow=true;sun.shadow.mapSize.set(low?1024:2048,low?1024:2048);
  sun.shadow.bias=-.0004;sun.shadow.normalBias=.018;scene.add(sun,sun.target);
  const fill=new THREE.DirectionalLight(0xbcd0ff,.55);scene.add(fill,fill.target);

  const T={},tex=k=>T[k]||(T[k]=TEXDEF[k]());
  const M=.95,DTEX=3.4,G=.42; // marge de pelouse, hauteur couverte par la texture de terre, écart des cotes

  /* quadrilatères à UV calculés en coordonnées réelles */
  function quad(mat,shadow=true){
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(12),3));
    g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(12),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(8),2));
    g.setIndex([0,1,2,0,2,3]);const m=new THREE.Mesh(g,mat);m.receiveShadow=shadow;m.castShadow=shadow;m.frustumCulled=false;scene.add(m);return m;
  }
  function setQuad(mesh,pts,uv){
    const g=mesh.geometry,p=g.attributes.position.array,n=g.attributes.normal.array,u=g.attributes.uv.array;
    for(let i=0;i<4;i++){p[i*3]=pts[i][0];p[i*3+1]=pts[i][1];p[i*3+2]=pts[i][2];const t=uv(pts[i]);u[i*2]=t[0];u[i*2+1]=t[1]}
    const ax=pts[1][0]-pts[0][0],ay=pts[1][1]-pts[0][1],az=pts[1][2]-pts[0][2],bx=pts[3][0]-pts[0][0],by=pts[3][1]-pts[0][1],bz=pts[3][2]-pts[0][2];
    let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;const l=Math.hypot(nx,ny,nz)||1;
    for(let i=0;i<4;i++){n[i*3]=nx/l;n[i*3+1]=ny/l;n[i*3+2]=nz/l}
    g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=g.attributes.uv.needsUpdate=true;
  }
  const soilT=tex('soil'),lawnT=tex('lawn');
  const soilMat=new THREE.MeshStandardMaterial({map:soilT.map,normalMap:soilT.normalMap,normalScale:new THREE.Vector2(1.3,1.3),roughness:1});
  const lawnMat=new THREE.MeshStandardMaterial({map:lawnT.map,roughness:1});
  const sides=[0,1,2,3].map(()=>quad(soilMat)),lawns=[0,1,2].map(()=>quad(lawnMat));
  const topMat=new THREE.MeshStandardMaterial({roughness:1}),secMat=new THREE.MeshStandardMaterial({roughness:1});
  const section=quad(secMat);

  /* dessus du matériau : plan subdivisé avec un vrai relief */
  const SX=low?72:110,SZ=low?44:64,topG=new THREE.PlaneGeometry(1,1,SX,SZ);
  const top=new THREE.Mesh(topG,topMat);top.receiveShadow=true;top.frustumCulled=false;scene.add(top);

  /* pierres concassées : vraie géométrie, une instance par pierre */
  const sg=new THREE.IcosahedronGeometry(1,0);
  {const p=sg.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.72+.5*hashN(Math.round(x*50)+Math.round(z*50)*7,Math.round(y*50));p.setXYZ(i,x*k,y*k,z*k)}sg.computeVertexNormals()}
  const stoneMat=new THREE.MeshStandardMaterial({roughness:.94,metalness:0});
  function pool(n,seed){
    const R=rng(seed),B=new Float32Array(n*9),u=new Float32Array(n),v=new Float32Array(n),w=new Float32Array(n),m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),s=new THREE.Vector3(),z=new THREE.Vector3();
    for(let i=0;i<n;i++){u[i]=R();v[i]=R();w[i]=R();const k=.6+R()*R()*1.1;e.set(R()*6.3,R()*6.3,R()*6.3);q.setFromEuler(e);s.set(k*(.8+R()*.5),k*(.5+R()*.4),k*(.8+R()*.5));m.compose(z,q,s);
      const a=m.elements;B.set([a[0],a[1],a[2],a[4],a[5],a[6],a[8],a[9],a[10]],i*9)}
    const mesh=new THREE.InstancedMesh(sg,stoneMat,n);mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;
    mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(n*3),3);scene.add(mesh);
    return {mesh,B,u,v,w,n,R:rng(seed+99)};
  }
  const stones=pool(NS,71),face=pool(NF,72);
  const colCache={};
  function paint(P,key){
    const id=key+P.n,c=new THREE.Color();let arr=colCache[id];
    if(!arr){arr=colCache[id]=new Float32Array(P.n*3);const R=rng(key.length*31+P.n);
      for(let i=0;i<P.n;i++){const [h,s,l]=pick(PAL[key],R());c.setHSL(h/360,s*(.8+R()*.4),clamp(l+(R()-.5)*.16,.05,.95),THREE.SRGBColorSpace);arr[i*3]=c.r;arr[i*3+1]=c.g;arr[i*3+2]=c.b}}
    P.mesh.instanceColor.array.set(arr);P.mesh.instanceColor.needsUpdate=true;
  }
  function put(P,i,s,x,y,z){const a=P.mesh.instanceMatrix.array,o=i*16,b=i*9,B=P.B;
    a[o]=B[b]*s;a[o+1]=B[b+1]*s;a[o+2]=B[b+2]*s;a[o+3]=0;a[o+4]=B[b+3]*s;a[o+5]=B[b+4]*s;a[o+6]=B[b+5]*s;a[o+7]=0;
    a[o+8]=B[b+6]*s;a[o+9]=B[b+7]*s;a[o+10]=B[b+8]*s;a[o+11]=0;a[o+12]=x;a[o+13]=y;a[o+14]=z;a[o+15]=1}

  /* pelouse : un brin d'herbe par instance */
  const bg=new THREE.BufferGeometry();
  bg.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,0,.5,0,0,-.34,.55,.1,.34,.55,.1,0,1,.3],3));
  bg.setAttribute('color',new THREE.Float32BufferAttribute([.34,.34,.34,.34,.34,.34,.78,.78,.78,.78,.78,.78,1.2,1.2,1.2],3));
  bg.setIndex([0,1,2,1,3,2,2,3,4]);
  const blades=new THREE.InstancedMesh(bg,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),NB);blades.frustumCulled=false;scene.add(blades);
  const bB=new Float32Array(NB*9),bu=new Float32Array(NB),bv=new Float32Array(NB),bs=new Float32Array(NB);
  {const R=rng(123),c=new THREE.Color();
    for(let i=0;i<NB;i++){bu[i]=R();bv[i]=R();bs[i]=R();const th=R()*6.283,ph=(R()-.2)*.75,w=.026+R()*.02,h=.06+R()*R()*.11,ct=Math.cos(th),st=Math.sin(th),cp=Math.cos(ph),sp=Math.sin(ph);
      bB.set([ct*w,0,-st*w,st*sp*h,cp*h,ct*sp*h,st*cp*h,-sp*h,ct*cp*h],i*9);
      const dry=R()<.05;c.setHSL((dry?52:78+R()*30)/360,dry?.28:.3+R()*.18,dry?.38:.17+R()*.14,THREE.SRGBColorSpace);blades.setColorAt(i,c)}}

  /* ombre au sol sous la maquette */
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(80,80),new THREE.ShadowMaterial({opacity:.55}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);

  /* lignes de cote + étiquettes */
  const dimG=new THREE.BufferGeometry();dimG.setAttribute('position',new THREE.BufferAttribute(new Float32Array(18*3),3));
  const dims=new THREE.LineSegments(dimG,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.6}));dims.frustumCulled=false;scene.add(dims);
  const lab=['L','W','H'].map(()=>{const d=document.createElement('div');d.className='dl';host.appendChild(d);return d});
  const hint=document.createElement('div');hint.className='hint';hint.textContent='Faites glisser pour tourner';host.appendChild(hint);
  const labPos=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()];

  const cur={a:10,b:3,c:.6},tgt={a:10,b:3,c:.6};
  let mat='',dirty=true,raf=0,drag=null,shown=false,vis=false,warm=false;
  const AZ0=.6,EL0=.54,view={az:AZ0+(reduce||still?0:.75),el:EL0,taz:AZ0,tel:EL0};

  function setMat(m){
    if(m===mat)return;mat=m;const d=MATS[m],t=tex(m);
    for(const mm of[topMat,secMat]){mm.map=t.map;mm.normalMap=t.normalMap;mm.normalScale.set(d.ns||1,d.ns||1);mm.roughness=d.rough;mm.needsUpdate=true}
    secMat.color.setScalar(d.sec);
    if(d.cover){paint(stones,d.pal||m);paint(face,d.pal||m)}
    stoneMat.roughness=d.rough;dirty=true;
  }

  function rebuild(){
    const {a,b,c}=cur,d=MATS[mat],D=c+.85,Tm=d.tile,x0=-M,x1=a+M,z0=-M;
    const soilUV=h=>p=>[h(p)/2.6,1+p[1]/DTEX],flat=T=>p=>[p[0]/T,-p[2]/T];
    setQuad(sides[0],[[x0,-D,b],[x1,-D,b],[x1,0,b],[x0,0,b]],soilUV(p=>p[0]));
    setQuad(sides[1],[[x1,-D,b],[x1,-D,z0],[x1,0,z0],[x1,0,b]],soilUV(p=>-p[2]+.7));
    setQuad(sides[2],[[x0,-D,z0],[x0,-D,b],[x0,0,b],[x0,0,z0]],soilUV(p=>p[2]+.3));
    setQuad(sides[3],[[x1,-D,z0],[x0,-D,z0],[x0,0,z0],[x1,0,z0]],soilUV(p=>-p[0]));
    setQuad(lawns[0],[[x0,0,b],[0,0,b],[0,0,z0],[x0,0,z0]],flat(2));
    setQuad(lawns[1],[[a,0,b],[x1,0,b],[x1,0,z0],[a,0,z0]],flat(2));
    setQuad(lawns[2],[[0,0,0],[a,0,0],[a,0,z0],[0,0,z0]],flat(2));
    setQuad(section,[[0,-c,b+.004],[a,-c,b+.004],[a,0,b+.004],[0,0,b+.004]],p=>[p[0]/Tm,p[1]/Tm]);
    // dessus
    const P=topG.attributes.position.array,U=topG.attributes.uv.array,amp=d.amp,f=d.f||1;
    for(let iz=0,i=0;iz<=SZ;iz++)for(let ix=0;ix<=SX;ix++,i++){
      const x=ix/SX*a,z=iz/SZ*b,e=Math.min(1,Math.min(x,a-x,z,b-z)/.22);
      P[i*3]=x;P[i*3+2]=z;P[i*3+1]=amp?amp*e*e*(3-2*e)*(vnoise(x*f,z*f)*.6+vnoise(x*f*2.7+9,z*f*2.7)*.3+vnoise(x*f*7,z*f*7+4)*.1):0;
      U[i*2]=x/Tm;U[i*2+1]=-z/Tm}
    topG.attributes.position.needsUpdate=topG.attributes.uv.needsUpdate=true;topG.computeVertexNormals();
    // pierres
    let ns=0,nf=0;
    if(d.cover){
      const area=a*b,r=Math.max(d.r,Math.sqrt(area*d.cover/(Math.PI*NS)));ns=Math.min(NS,Math.round(area*d.cover/(Math.PI*r*r)));
      const {u,v,w}=stones,big=mat==='earth';
      for(let i=0;i<ns;i++){const s=r*(big?.5+w[i]*1.5:1),x=clamp(u[i]*a,s*.6,a-s*.6),z=clamp(v[i]*b,s*.6,b-s*.3);
        put(stones,i,s,x,(amp?amp*.5:0)+s*(big?.05:.12+w[i]*.5),z)}
      const fr=r*.95;nf=Math.min(NF,Math.round(a*c*(big?.5:1.9)/(Math.PI*fr*fr)));
      for(let i=0;i<nf;i++){const s=fr*(big?.5+face.w[i]*1.3:1);put(face,i,s,clamp(face.u[i]*a,s*.5,a-s*.5),-clamp(face.v[i]*c,s*.3,c-s*.4),b-s*(.25-face.w[i]*.3))}
    }
    stones.mesh.count=ns;face.mesh.count=nf;stones.mesh.instanceMatrix.needsUpdate=face.mesh.instanceMatrix.needsUpdate=true;
    // herbe répartie sur les trois bandes de pelouse
    const aL=M*(b+M),aB=a*M,tot=2*aL+aB,nb=Math.min(NB,Math.round(tot*1650)),A=blades.instanceMatrix.array,k=NB/nb>1.6?1:1.25;
    for(let i=0;i<nb;i++){const s=bs[i]*tot;let x,z;
      if(s<aL){x=x0+bu[i]*M;z=z0+bv[i]*(b+M)}else if(s<2*aL){x=a+bu[i]*M;z=z0+bv[i]*(b+M)}else{x=bu[i]*a;z=z0+bv[i]*M}
      const o=i*16,q=i*9;A[o]=bB[q]*k;A[o+1]=bB[q+1];A[o+2]=bB[q+2]*k;A[o+3]=0;A[o+4]=bB[q+3];A[o+5]=bB[q+4];A[o+6]=bB[q+5];A[o+7]=0;A[o+8]=bB[q+6];A[o+9]=bB[q+7];A[o+10]=bB[q+8];A[o+11]=0;A[o+12]=x;A[o+13]=0;A[o+14]=z;A[o+15]=1}
    blades.count=nb;blades.instanceMatrix.needsUpdate=true;
    // sol, lumières
    floor.position.set(a/2,-D-.01,b/2);
    const ctr=new THREE.Vector3(a/2,-D/2,(b-M)/2),rad=.5*Math.hypot(a+2*M,b+M,D)+1.2;
    sun.target.position.copy(ctr);sun.position.set(ctr.x-rad*1.1,ctr.y+rad*2.3,ctr.z+rad*1.35);
    const sc=sun.shadow.camera;sc.left=sc.bottom=-rad;sc.right=sc.top=rad;sc.near=.5;sc.far=rad*6;sc.updateProjectionMatrix();
    fill.target.position.copy(ctr);fill.position.set(ctr.x+rad*2,ctr.y+rad,ctr.z+rad*.4);
    // cotes
    const L=dimG.attributes.position.array,xl=x0-G,zl=b+G,xr=x1+G,t=.1;let n=0;
    const seg=(...v)=>{L.set(v,n);n+=6};
    seg(0,-D,zl,a,-D,zl);seg(0,-D,zl-t,0,-D,zl+t);seg(a,-D,zl-t,a,-D,zl+t);
    seg(xr,-D,0,xr,-D,b);seg(xr-t,-D,0,xr+t,-D,0);seg(xr-t,-D,b,xr+t,-D,b);
    seg(xl,-c,b,xl,0,b);seg(xl-t,-c,b,xl+t,-c,b);seg(xl-t,0,b,xl+t,0,b);
    dimG.attributes.position.needsUpdate=true;
    labPos[0].set(a/2,-D,zl+.4);labPos[1].set(xr+.5,-D,b/2);labPos[2].set(xl-.22,-c/2,b);
    dirty=false;
  }

  const tv=new THREE.Vector3(),off=new THREE.Vector3(),rt=new THREE.Vector3(),up=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0);
  function place(){
    const {a,b,c}=cur,D=c+.85,tg=tv.set(a/2,-D*.45,(b-M)/2+.1).clone(),ce=Math.cos(view.el);
    off.set(Math.sin(view.az)*ce,Math.sin(view.el),Math.cos(view.az)*ce);
    rt.crossVectors(Y,off).normalize();up.crossVectors(off,rt);
    const tV=Math.tan(cam.fov*Math.PI/360),tH=tV*cam.aspect;let d=0;
    const fit=(x,y,z,kx,ky)=>{tv.set(x,y,z).sub(tg);const px=Math.abs(tv.dot(rt)),py=Math.abs(tv.dot(up)),pz=tv.dot(off);d=Math.max(d,px/(kx*tH)+pz,py/(ky*tV)+pz)};
    for(const x of[-M,a+M])for(const y of[-D,.25])for(const z of[-M,b])fit(x,y,z,.95,.9);
    fit(labPos[0].x,labPos[0].y,labPos[0].z,.82,.84);fit(labPos[1].x,labPos[1].y,labPos[1].z,.84,.84);fit(labPos[2].x,labPos[2].y,labPos[2].z,.7,.9);
    cam.position.copy(tg).addScaledVector(off,d);cam.lookAt(tg);
  }
  function labels(){
    const w=host.clientWidth,h=host.clientHeight;
    lab.forEach((el,i)=>{tv.copy(labPos[i]).project(cam);el.style.transform=`translate(${((tv.x*.5+.5)*w).toFixed(1)}px,${((-tv.y*.5+.5)*h).toFixed(1)}px) translate(${i===2?-100:-50}%,-50%)`});
  }
  function size(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();kick()}
  function frame(){
    raf=0;if(!mat||!host.clientWidth)return;
    /* premier passage : les shaders se compilent en tâche de fond avant le premier rendu, sans bloquer la page */
    if(!warm){if(warm===false){warm=null;rebuild();place();const go=()=>{warm=true;kick()};
      try{renderer.compileAsync(scene,cam).then(go,go)}catch(e){go()}}return}
    const snap=reduce||((low||still)&&!shown),k=snap?1:.24;let dd=0;
    for(const key of['a','b','c']){const dl=tgt[key]-cur[key];if(Math.abs(dl)<.002)cur[key]=tgt[key];else{cur[key]+=dl*k;dd+=Math.abs(dl)}}
    if(dirty||dd)rebuild();
    let dv=0;if(!drag){const e=snap?1:.13,da=view.taz-view.az,de=view.tel-view.el;if(Math.abs(da)+Math.abs(de)>.002){view.az+=da*e;view.el+=de*e;dv=1}}
    place();renderer.render(scene,cam);labels();
    if(!shown){shown=true;host.classList.add('ready')}
    if(dd||dv||drag)kick();
  }
  /* aucun rendu tant que la maquette est hors de l'écran */
  function kick(){if(!raf&&vis)raf=requestAnimationFrame(frame)}
  new IntersectionObserver(es=>{vis=es[0].isIntersecting;if(vis)kick()},{rootMargin:'120px'}).observe(host);

  /* rotation à la souris ou au doigt */
  cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,az:view.az,el:view.el};cv.setPointerCapture(e.pointerId);cv.classList.add('drag');hint.style.opacity=0;kick()});
  cv.addEventListener('pointermove',e=>{if(!drag)return;view.az=view.taz=clamp(drag.az-(e.clientX-drag.x)*.008,AZ0-1.25,AZ0+.95);
    if(e.pointerType!=='touch')view.el=view.tel=clamp(drag.el+(e.clientY-drag.y)*.005,.24,1.05);kick()});
  const end=()=>{drag=null;cv.classList.remove('drag')};cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
  new ResizeObserver(size).observe(host);size();

  return {
    set(L,W,H,m,txt){
      L=Math.max(.05,L);W=Math.max(.05,W);const s=10/Math.max(L,W);
      tgt.a=Math.max(L*s,.72);tgt.b=Math.max(W*s,.72);tgt.c=clamp(H/100*s*3,.1,2.6);
      setMat(MATS[m]?m:'recy');
      const f=v=>(+v||0).toLocaleString('fr-BE');lab[0].textContent=f(txt?txt[0]:L)+' m';lab[1].textContent=f(txt?txt[1]:W)+' m';lab[2].textContent=f(txt?txt[2]:H)+' cm';
      kick();
    },
    renderer
  };
}
