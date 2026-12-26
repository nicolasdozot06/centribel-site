const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const U=(id,w)=>`/assets/photos/${id}-${w<=250?240:w<=650?600:1200}.webp`;

/* anciens liens du site en une page (/#deposer, /#contact…) : ils mènent maintenant à la page du même thème */
{const to={deposer:'/deposer',parcours:'/deposer',chantier:'/quel-materiau',materiaux:'/materiaux',calculateur:'/calculateur',services:'/services',centres:'/centres',faq:'/faq',contact:'/contact'}[location.hash.slice(1)];
  if(to&&location.pathname==='/')location.replace(to)}

/* menu */
const menu=$('#menu'),burger=$('#burger'),root=document.documentElement,hdr=$('header'),hero=$('.hero2'),tcol=$('meta[name="theme-color"]');

/* Couleur des barres du navigateur.
   Safari sur iPhone (iOS 26 et suivants) ne lit plus theme-color : il colore ses zones du haut et du bas avec le fond de la page.
   --edge (fond de <html> et de <body>) prend donc la couleur du bloc qui touche le bas de l'écran : sombre sur la photo d'accueil
   et sur la section sombre, sinon le fond du bloc. Le haut suit l'en-tête, fixe et opaque, sauf tout en haut de l'accueil,
   où l'en-tête n'est pas fixe : la couleur est alors celle de la photo. theme-color reste tenu à jour pour Chrome sur Android.
   Safari garde en mémoire la couleur d'un bloc fixe collé au bord (menu ouvert, en-tête) : le repère .tint, fixe et invisible en haut de page,
   porte donc toujours la couleur voulue pour le haut (--tint), et nudge() le fait relire quand elle change. */
const zones=$$('main>*,footer').map(el=>{const c=getComputedStyle(el).backgroundColor;
  return {el,c:el.classList.contains('hero2')?'#0b1a10':/^transparent$|^rgba\(.*,\s*0\)$/.test(c)?'#ffffff':c}});
let edgeCol='',tintCol='',tintF=0;
function nudge(){cancelAnimationFrame(tintF);root.setAttribute('data-tint','');
  tintF=requestAnimationFrame(()=>{tintF=requestAnimationFrame(()=>root.removeAttribute('data-tint'))})}
function edge(){
  const open=root.classList.contains('menu-open');let c='#ffffff';
  if(!open&&hero&&scrollY<=0)c='#0b1a10';
  else if(!open&&zones.length){const y=innerHeight+30;c=zones[zones.length-1].c;
    for(const z of zones)if(z.el.getBoundingClientRect().bottom>y){c=z.c;break}}
  if(c!==edgeCol){edgeCol=c;root.style.setProperty('--edge',c)}
  const t=!open&&hdr.classList.contains('top')?'#0b1a10':'#ffffff';if(tcol.content!==t)tcol.content=t;
  if(t!==tintCol){tintCol=t;root.style.setProperty('--tint',t);nudge()}
}

/* menu ouvert : la page derrière ne défile plus (classe menu-open sur <html>).
   Fermé, le menu du téléphone est retiré de la page (display:none) : la classe « on » l'affiche juste avant l'animation d'ouverture
   et l'enlève après celle de fermeture. */
let menuT=0;
function setMenu(o){
  clearTimeout(menuT);
  if(o){menu.classList.add('on');void menu.offsetWidth}else menuT=setTimeout(()=>{menu.classList.remove('on');nudge()},300);
  menu.classList.toggle('open',o);burger.classList.toggle('x',o);burger.setAttribute('aria-expanded',o?'true':'false');root.classList.toggle('menu-open',o);
  edge()}
burger.onclick=()=>setMenu(!menu.classList.contains('open'));
/* un lien vers une autre page laisse le menu en place jusqu'à l'arrivée de la page ; il se referme si on y revient avec « Précédent » */
const here=location.pathname.replace(/\/$/,'');
$$('#menu a').forEach(a=>a.addEventListener('click',()=>{if(a.pathname.replace(/\/$/,'')===here)setMenu(false)}));
addEventListener('pageshow',e=>{if(e.persisted)setMenu(false)});
addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)});
matchMedia('(min-width:1001px)').addEventListener('change',e=>{if(e.matches)setMenu(false)});


/* ouvert / fermé */
(function(){
  const d=new Date(new Date().toLocaleString('en-US',{timeZone:'Europe/Brussels'})),day=d.getDay(),m=d.getHours()*60+d.getMinutes();
  /* jours fériés légaux belges (fixes + liés à Pâques) */
  const Y=d.getFullYear(),a=Y%19,b=Math.floor(Y/100),c=Y%100,h=(19*a+b-Math.floor(b/4)-Math.floor((b-Math.floor((b+8)/25)+1)/3)+15)%30,l=(32+2*(b%4)+2*Math.floor(c/4)-h-c%4)%7,mm=Math.floor((a+11*h+22*l)/451),
    easter=new Date(Y,Math.floor((h+l-7*mm+114)/31)-1,(h+l-7*mm+114)%31+1),plus=n=>{const x=new Date(easter);x.setDate(x.getDate()+n);return (x.getMonth()+1)+'-'+x.getDate()},
    ferie=['1-1','5-1','7-21','8-15','11-1','11-11','12-25',plus(1),plus(39),plus(50)].includes((d.getMonth()+1)+'-'+d.getDate());
  const o=!ferie&&day>=1&&day<=5&&((m>=420&&m<720)||(m>=750&&m<1020));
  if($('#status')){$('#status').classList.toggle('open',o);$('#status span').textContent=o?'Ouvert maintenant':'Fermé en ce moment';
    const dt=d.toLocaleDateString('fr-BE',{weekday:'long',day:'numeric',month:'long'});$('#today').textContent=dt[0].toUpperCase()+dt.slice(1)}
  $$('[data-open]').forEach(e=>{e.classList.toggle('open',o);e.querySelector('span').textContent=o?'Ouvert maintenant':e.dataset.open==='court'?'Fermé en ce moment':'Fermé · lun–ven, 7h–17h'});
})();

/* apparition au scroll */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:0,rootMargin:'0px 0px 40px 0px'});
$$('.rv').forEach(el=>io.observe(el));

/* effets liés au scroll : la photo d'accueil (page d'accueil) et les cinq étapes (page « Déposer ») */
/* en-tête transparent tant que la photo d'accueil est dessous, puis voilé de sombre dès qu'on descend dans la photo */
const hbg=$('#heroBg');
let heroH=hero?hero.offsetHeight:0;
/* sur écran tactile, pas de parallaxe : le fond reste fixe et le défilement reste fluide */
const lite=matchMedia('(hover:none),(max-width:1000px)').matches;
function onScroll(){
  if(!hero)return;
  const y=scrollY,top=y<heroH-70;
  hdr.classList.toggle('top',top);hdr.classList.toggle('veil',top&&y>0);
  if(reduce||lite)return;
  if(y<innerHeight*1.2)hbg.style.transform=`translateY(${y*.3}px) scale(${1+y/innerHeight*.06})`;
}
/* les 5 étapes (PC) : la ligne avance et les étapes s'allument au rythme du défilement */
const stEl=$('#steps'),stBar=$('#steps .bar'),stItems=$$('#steps .stp');
function stepsProgress(){
  if(!stEl||innerWidth<=1000)return;
  const r=stEl.getBoundingClientRect(),vh=innerHeight;
  const p=Math.min(1,Math.max(0,(vh*.85-r.top)/(r.height*.5+vh*.35)));
  stBar.style.transform=`scaleX(${p})`;
  stItems.forEach((e,i)=>e.classList.toggle('lit',p>0&&p>=i/(stItems.length-1)-.02));
}
/* un seul calcul par image, et la ligne des étapes seulement quand elle est proche de l'écran */
let stNear=true,ticking=false;
if(stEl)new IntersectionObserver(es=>{stNear=es[0].isIntersecting;if(stNear)stepsProgress()},{rootMargin:'400px'}).observe(stEl);
addEventListener('scroll',()=>{if(ticking)return;ticking=true;requestAnimationFrame(()=>{ticking=false;onScroll();edge();if(stNear)stepsProgress()})},{passive:true});
/* page à échelle réduite (PC portables) : Chrome réduit aussi les « vh », Safari non. On mesure le rapport pour que l'accueil fasse un écran partout. */
function vhScale(){const e=document.createElement('i');e.style.cssText='position:absolute;top:0;height:100vh;visibility:hidden';document.body.appendChild(e);const k=e.getBoundingClientRect().height/innerHeight;e.remove();if(k>.5&&k<1.5)document.documentElement.style.setProperty('--vhz',k.toFixed(4))}
addEventListener('resize',()=>{if(hero){vhScale();heroH=hero.offsetHeight}onScroll();edge();stepsProgress()});onScroll();edge();stepsProgress();
/* la page change de hauteur sans défiler (photos chargées, question de la FAQ ouverte) ou revient par « Précédent » : la couleur du bord est recalculée */
if(window.ResizeObserver&&$('main'))new ResizeObserver(edge).observe($('main'));
addEventListener('pageshow',()=>{onScroll();edge();nudge()});

/* rangées à faire glisser (téléphone) : un point par carte, celui de la carte affichée est allumé */
$$('[data-snap]').forEach(row=>{
  const items=[...row.children].filter(e=>!e.classList.contains('bar'));
  const dots=document.createElement('div');dots.className='dots';dots.setAttribute('aria-hidden','true');
  dots.innerHTML=items.map(()=>'<i></i>').join('');row.after(dots);
  const upd=()=>{const x=row.getBoundingClientRect().left+22;let best=0,d=1e9;
    items.forEach((e,i)=>{const k=Math.abs(e.getBoundingClientRect().left-x);if(k<d){d=k;best=i}});
    if(row.scrollLeft+row.clientWidth>=row.scrollWidth-4)best=items.length-1;
    [...dots.children].forEach((e,i)=>e.classList.toggle('on',i===best))};
  let t=0;row.addEventListener('scroll',()=>{if(!t)t=requestAnimationFrame(()=>{t=0;upd()})},{passive:true});upd();
});

/* déchets et recherche (page « Déposer ») */
(()=>{if(!$('#wgrid'))return;
const waste=[
 {name:"Construction",
  ok:["Béton","Tarmac sans goudron","Empierrement","Maçonnerie propre, sans fines","Déchets de sciage de pierre","Mélange béton et maçonnerie","Terre de déblais"],
  no:["Bois, papier, carton","Ordures ménagères","Matériaux contaminés","Béton cellulaire mélangé","Verre et plâtre","Produits chimiques","Amiante","Enrobés goudronneux"],
  extra:'Terre de déblais : traçabilité obligatoire (AGW du 05/07/2018). <a href="/assets/centribel-evacuation-de-terre-explication.pdf" target="_blank" rel="noopener">Fiche explicative</a>'},
 {name:"Déchets verts",
  ok:["Souches sans terre","Paille","Tontes de pelouse","Tailles de haies et feuilles","Branches de moins de 10 cm","Roseaux"],
  no:["Déjections et litières animales","Emballages","Déchets agricoles","Fruits et légumes","Racines et souches avec terre","Déchets non compostables ou dangereux"]},
 {name:"PVC",
  ok:["Goulottes à câbles","Portes et fenêtres sans vitrage","Stores et volets roulants sans câblage","Surtout du PVC blanc (autres couleurs possibles)"],
  no:["Tuyaux","Bois","Vitrages","Plastiques souillés","Déchets dangereux","Lamelles de piscine avec attaches"]},
 {name:"Industriels",
  ok:["Isolants","Tuyaux PVC, PP, HDPE","Plâtre mélangé","Déchets en mélange","Lattis de toiture","Encombrants (fauteuils, matelas…)"],
  no:["Bois traité au carbonyle","Amiante","Aérosols et peintures","Traverses de chemin de fer","Bonbonnes de gaz","Déchets en poudre, charbon"]},
 {name:"Plâtre",
  ok:["Plâtre pur en blocs","Plaques blanches (standard)","Plaques vertes (hydrofuges)","Plaques roses (incombustibles)","Plaques bleues (insonorisantes)"],
  no:["Rails en métal, PVC ou alu","Plâtre collé à du bois ou du plastique","Plâtre renforcé (fibres, polystyrène…)","Poudres et colles","Gravats, béton cellulaire"]},
 {name:"Béton cellulaire",
  ok:["Blocs de béton cellulaire, armés ou non"],
  no:["Plâtre","Poudres en grande quantité","Panneaux de fibres de bois, paille ou fibrociment","Déchets dangereux"]}
];
const WIMG=['photo-1570026990292-2df6b1443cde','photo-1779631572359-c2be9512b317','photo-1496092607007-ca127e0b6a10','photo-1543525324-dc2c9006d03d','photo-1578891482222-6d7832294d63','photo-1620686494410-55f37b073b82'];
waste.forEach((w,i)=>{w.img=WIMG[i];w.both=i===0});
function showWaste(i){
  $$('#wgrid .wtile').forEach((b,j)=>{b.classList.toggle('on',i===j);b.setAttribute('aria-selected',i===j)});
  const w=waste[i];
  $('#wdetail').innerHTML=`<div class="wimg"><img src="${U(w.img,900)}" alt="${w.name}" loading="lazy"></div>
  <div class="wbody"><h3>${w.name}</h3>
   <div class="where">À déposer à :
     <span class="site y">✓ Mariembourg</span>
     <span class="site ${w.both?'y':'n'}">${w.both?'✓':'✕'} Chastrès</span>
     ${w.both?'':'<span>(ce type de déchet n\'est pas accepté à Chastrès)</span>'}</div>
   <div class="wcols">
    <div class="ok"><h4>Accepté</h4><ul>${w.ok.map((x,k)=>`<li style="animation-delay:${k*.02}s">${x}</li>`).join('')}</ul></div>
    <div class="no"><h4>Refusé</h4><ul>${w.no.map((x,k)=>`<li style="animation-delay:${.04+k*.02}s">${x}</li>`).join('')}</ul></div>
   </div>
   <div class="wextra">${w.extra||'Tarifs sur demande au <a href="tel:+3260311438">060 31 14 38</a> ou via le <a href="/contact">formulaire de devis</a>.'}</div>
  </div>`;
}
/* les cartes sont déjà dans la page : on y branche le clic */
$$('#wgrid .wtile').forEach((b,i)=>{b.onclick=()=>{showWaste(i);if(b.parentElement.scrollWidth>b.parentElement.clientWidth)b.scrollIntoView({behavior:reduce?'auto':'smooth',block:'nearest',inline:'center'})}});
showWaste(0);

/* recherche */
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').trim();
const dict=[
 [['beton','dalle','chape','bordure'],'ok','Béton',0],
 [['tarmac','asphalte'],'ok','Tarmac sans goudron',0],
 [['empierrement','gravier','cailloux','pierres','caillasse','gravillons'],'ok','Empierrement, pierres',0],
 [['brique','briques','maconnerie','bloc','blocs','parpaing','parpaings','moellon'],'ok','Maçonnerie propre, sans fines',0],
 [['gravats','debris','decombres','demolition'],'ok','Gravats inertes (béton, maçonnerie)',0],
 [['terre','deblais','terres'],'ok','Terre de déblais (traçabilité obligatoire)',0],
 [['sciage','pierre de taille'],'ok','Déchets de sciage de pierre',0],
 [['tontes','gazon','herbe','pelouse'],'ok','Tontes de pelouse',1],
 [['haie','haies','taille','feuilles','feuille','branches','branche','elagage'],'ok','Tailles, feuilles et branches de moins de 10 cm',1],
 [['souche','souches'],'ok','Souches sans terre (avec terre : refusé)',1],
 [['paille','roseaux','roseau'],'ok','Paille et roseaux',1],
 [['chassis','fenetre','fenetres','porte pvc','volet','volets','store','stores','goulotte','goulottes','pvc'],'ok','Menuiseries PVC sans vitrage',2],
 [['isolant','isolants','laine de verre','laine de roche','polystyrene'],'ok','Isolants',3],
 [['matelas','fauteuil','fauteuils','canape','encombrants','encombrant'],'ok','Encombrants (matelas, fauteuils…)',3],
 [['tuyau','tuyaux','hdpe'],'ok','Tuyaux PVC, PP, HDPE',3],
 [['lattis','lattes','liteaux'],'ok','Lattis de toiture',3],
 [['gyproc','placo','placoplatre','plaque de platre','plaques de platre','platre','carreaux de platre'],'ok','Plâtre pur et plaques de plâtre',4],
 [['ytong','siporex','beton cellulaire'],'ok','Blocs de béton cellulaire',5],
 [['amiante','eternit','fibrociment'],'no','Amiante et fibrociment : refusés',-1],
 [['peinture','peintures','aerosol','aerosols','bombe','solvant','produits chimiques'],'no','Peintures et produits chimiques : refusés',-1],
 [['bonbonne','gaz','bouteille de gaz'],'no','Bonbonnes de gaz : refusées',-1],
 [['traverse','traverses','carbonyle','creosote'],'no','Traverses et bois traité : refusés',-1],
 [['verre','vitre','vitrage','miroir'],'no','Verre et vitrages : refusés',-1],
 [['ordures','poubelle','menagers','sac poubelle'],'no','Ordures ménagères : refusées',-1],
 [['goudron','enrobe goudronneux'],'no','Enrobés goudronneux : refusés',-1],
 [['fumier','litiere','dejections'],'no','Déjections et litières : refusées',-1],
 [['fruits','legumes','dechets de cuisine'],'no','Déchets de cuisine : refusés',-1],
 [['bois','planche','planches','palette','palettes','papier','carton','cartons','emballage','emballages'],'ask','Bois, papier, carton et emballages : refusés avec les déchets de construction et les déchets verts',-1]
];
function search(v){
  const q=norm(v),res=$('#results');$('#hints').style.display=q?'none':'';
  if(q.length<2){res.innerHTML='';return}
  const words=q.split(/\s+/);
  const hits=dict.filter(([keys])=>keys.some(k=>k.startsWith(q)||words.includes(k)||(k.length>=4&&q.includes(k))||(q.length>3&&k.includes(q)))).slice(0,4);
  if(!hits.length){res.innerHTML=`<div class="res unk"><span class="ic">?</span><div><b>Pas trouvé</b><small>Appelez le 060 31 14 38 avant de charger : on vous dira si c'est accepté.</small></div></div>`;return}
  res.innerHTML=hits.map(([,ok,label,i])=>ok==='ok'
   ?`<div class="res ok"><span class="ic">✓</span><div><b>${label}</b><small>Accepté ${waste[i].both?'à Mariembourg et à Chastrès':'uniquement à Mariembourg (pas à Chastrès)'} · <a href="#wgrid" data-w="${i}">voir la liste</a></small></div></div>`
   :ok==='ask'?`<div class="res unk"><span class="ic">?</span><div><b>${label}</b><small>Pour un autre type de dépôt, appelez le 060 31 14 38 avant de charger.</small></div></div>`
   :`<div class="res no"><span class="ic">✕</span><div><b>${label}</b><small>Renseignez-vous auprès de votre parc à conteneurs ou d'un collecteur agréé.</small></div></div>`).join('');
}
$('#q').addEventListener('input',e=>search(e.target.value));
$('#results').addEventListener('click',e=>{const l=e.target.closest('a[data-w]');if(l)showWaste(+l.dataset.w)});
$$('#hints button').forEach(b=>b.onclick=()=>{$('#q').value=b.textContent;search(b.textContent)});
})();

/* coupe de chantier avec vraies photos (page « Quel matériau ? ») */
(()=>{if(!$('#scenes'))return;
const T={
 pavers:'photo-1743802969597-cded1a7356bd',sand:'photo-1643897905124-5f28dfa30096',recy:'photo-1793114545886-f640dbca82f5',
 gravel:'photo-1757029509079-7e4dde28d5bb',stone:'photo-1620914695139-9507be60a425',soil:'photo-1774526380611-d056d8c946dc',
 earth:'photo-1613036582025-ba1d4ccb3226',concrete:'photo-1787602525716-3c36be37d5fb',lean:'photo-1673978483362-7394ef237825',asphalt:'photo-1575722290270-626b0208df99'};
const P={recy:'Granulats recyclés',stone:'Pierre naturelle',sand:'Sable',earth:'Terre',lean:'Béton maigre'};
const scenes=[
 {name:'Allée de garage',photo:'photo-1762117360928-1548ff7ab5a2',tag:'Allée de garage avec voiture',layers:[
   {n:'Pavés',t:'pavers',h:34,d:'Votre revêtement final.'},
   {n:'Lit de pose',t:'sand',h:28,d:'Sable de remblai tamisé pour caler les pavés.',p:'sand'},
   {n:'Fondation',t:'recy',h:64,d:'Granulats recyclés CE2+ compactés : la couche qui porte la voiture.',p:'recy'},
   {n:'Sous-fondation',t:'gravel',h:54,d:'Granulats recyclés ou pierre naturelle pour drainer et répartir la charge.',p:'stone'},
   {n:'Sol en place',t:'soil',h:60,d:'Le terrain naturel, nivelé et compacté.'}]},
 {name:'Terrasse ou dalle',photo:'photo-1711098256574-7b497260cdc9',tag:'Terrasse sur dalle',layers:[
   {n:'Dalle ou carrelage',t:'concrete',h:34,d:'Coulée ou posée par votre maçon.'},
   {n:'Béton maigre',t:'lean',h:30,d:'Couche de propreté bien plane, livrée en mixer.',p:'lean'},
   {n:'Empierrement',t:'recy',h:62,d:'Granulats recyclés compactés pour une base stable.',p:'recy'},
   {n:'Remblai',t:'earth',h:52,d:'Terre de remblai pour remettre le terrain à niveau.',p:'earth'},
   {n:'Sol en place',t:'soil',h:52,d:'Le terrain naturel.'}]},
 {name:'Tranchée',photo:'photo-1630288214173-a119cf823388',tag:'Tranchée pour tuyaux et câbles',trench:true,layers:[
   {n:'Surface',t:'asphalt',h:26,d:'Revêtement remis en place.',full:true},
   {n:'Remblai',t:'earth',h:58,d:'Terre de remblai pour refermer la tranchée.',p:'earth'},
   {n:'Enrobage',t:'sand',h:74,d:'Sable de remblai tamisé : protège le tuyau des pierres.',p:'sand'},
   {n:'Lit de pose',t:'gravel',h:28,d:'Granulats ou pierre pour un fond stable.',p:'recy'},
   {n:'Sol en place',t:'soil',h:44,d:'Le terrain naturel.',full:true}]}
];
let sc=0,act=-1;
const bg=(k,w)=>`url('${U(T[k],w)}')`;
function drawScene(i){
  sc=i;act=-1;
  $$('#scenes button').forEach((b,j)=>{b.classList.toggle('on',i===j);b.setAttribute('aria-selected',i===j)});
  const s=scenes[i],img=$('#scenePhoto');
  /* la photo du premier exemple est déjà dans la page : on ne la recharge pas */
  const src=U(s.photo,1100);
  if(img.getAttribute('src')!==src){img.style.opacity=0;img.onload=()=>img.style.opacity=1;img.srcset=U(s.photo,600)+' 600w, '+src+' 1200w';img.src=src}
  img.alt=s.name+' : exemple de chantier';$('#sceneTag').textContent=s.tag;
  $('#strata').className='strata'+(s.trench?' trench':'');
  const K=1.25;
  let html=s.layers.map((l,k)=>{
    const core=s.trench&&!l.full;
    return `<div class="stratum grow" data-k="${k}" style="height:${l.h*K}px;${core&&l.t==='sand'?'align-items:flex-start;padding-top:8px;':''}background-image:${core?bg('soil',600):bg(l.t,600)};animation-delay:${k*.05}s">${core?`<div class="core" style="background-image:${bg(l.t,500)}"></div>`:''}<span class="tag">${l.n}</span></div>`;
  }).join('');
  if(s.trench){const top=(s.layers[0].h+s.layers[1].h+s.layers[2].h*.7)*K-28;html+=`<div class="pipe grow" style="top:${top}px;animation-delay:.25s"></div>`}
  $('#strata').innerHTML=html;
  $('#legend').innerHTML=s.layers.map((l,k)=>`<div class="leg" data-k="${k}"><span class="sw" style="background-image:${bg(l.t,200)}"></span><div><b>${l.n}</b><small>${l.d}</small>${l.p?`<span class="ours">${P[l.p]} · disponible chez Centribel</span>`:''}</div></div>`).join('');
  const hl=k=>{act=k;$$('.stratum').forEach(e=>{const on=+e.dataset.k===k;e.classList.toggle('on',on);e.classList.toggle('dim',k>=0&&!on)});$$('.leg').forEach(e=>e.classList.toggle('on',+e.dataset.k===k))};
  /* souris : la couche survolée est mise en avant ; doigt : un toucher la met en avant, un second la relâche */
  let touch=false;
  $$('.stratum,.leg').forEach(e=>{const k=+e.dataset.k;e.onpointerdown=ev=>{touch=ev.pointerType!=='mouse'};
    e.onpointerenter=ev=>{if(ev.pointerType==='mouse')hl(k)};e.onclick=()=>hl(touch&&act===k?-1:k)});
  $('#strata').onmouseleave=$('#legend').onmouseleave=()=>hl(-1);
}
/* les onglets sont déjà dans la page (rien ne bouge à l'arrivée du script) : on y branche le clic */
$$('#scenes button').forEach((b,i)=>{b.onclick=()=>drawScene(i)});
drawScene(0);
new IntersectionObserver((es,o)=>{if(es[0].isIntersecting){drawScene(sc);o.disconnect()}},{threshold:.35}).observe($('#strata'));
})();

/* calculateur (page « Calculateur ») */
(()=>{if(!$('#iso'))return;
const dens={recy:1.8,stone:1.7,sand:1.6,earth:1.7,lean:null};
const names={recy:'granulats recyclés',stone:'pierre naturelle',sand:'sable',earth:'terre',lean:'béton maigre'};
const prodName={recy:'Granulats recyclés',stone:'Pierre naturelle',sand:'Sable',earth:'Terre',lean:'Béton maigre'};
function anim(el,to,dec){
  const from=parseFloat(el.dataset.v||0),t0=performance.now(),dur=reduce?0:600;el.dataset.v=to;
  const f=t=>{const p=dur?Math.min(1,(t-t0)/dur):1,e=1-Math.pow(1-p,4);el.textContent=(from+(to-from)*e).toLocaleString('fr-BE',{maximumFractionDigits:dec,minimumFractionDigits:dec});if(p<1)requestAnimationFrame(f)};
  requestAnimationFrame(f);
}
/* La maquette du calculateur.
   La page affiche d'abord une image de la maquette, qui ne coûte rien à l'ouverture.
   La maquette 3D (calc3d.js) se charge à la première interaction (souris, doigt, clavier, défilement)
   et se construit pendant une pause du défilement. Si WebGL est indisponible, un dessin 2D (calc2d.js) est chargé à sa place.
   iso3 est la vue affichée, 3D ou 2D : les deux se pilotent avec set(longueur, largeur, épaisseur, matériau, cotes). */
let iso3=null,isoArgs=[10,3,20,'recy'];
const isoLabels=()=>[$('#L').value,$('#W').value,$('#H').value];
function isoTarget(L,W,H,m){isoArgs=[L,W,H,m];if(iso3){iso3.set(L,W,H,m,isoLabels());return}
  /* l'image d'attente montre l'exemple de départ : dès que les valeurs changent, on l'estompe et on charge la maquette */
  if(L!==10||W!==3||H!==20||m!=='recy'){$('.iso').classList.add('stale');isoWake()}}
let isoMod=null,isoTimer=0,isoAwake=false;
const isoFlat=()=>import('/calc2d.js').then(m=>{$('.iso').classList.add('flat');iso3=m.create($('#iso'),{reduce,start:isoArgs,labels:isoLabels()})}).catch(()=>{});
function isoStart(){clearTimeout(isoTimer);if(iso3||!isoMod)return;removeEventListener('scroll',isoCalm);
  try{iso3=isoMod.create($('.iso'),{reduce,still:true});isoTarget(...isoArgs)}catch(e){isoMod=null;isoFlat()}}
function isoCalm(){if(iso3||!isoMod)return;clearTimeout(isoTimer);
  isoTimer=setTimeout(()=>window.requestIdleCallback?requestIdleCallback(isoStart,{timeout:500}):isoStart(),200)}
const isoEvents=['pointerdown','touchstart','keydown','focusin','scroll'];
/* le navigateur envoie un faux déplacement quand la page s'ouvre sous une souris immobile : on attend un vrai mouvement */
let isoPt=null;
function isoMove(e){if(!isoPt)isoPt=[e.clientX,e.clientY];else if(Math.abs(e.clientX-isoPt[0])+Math.abs(e.clientY-isoPt[1])>6)isoWake()}
function isoWake(){if(isoAwake)return;isoAwake=true;isoEvents.forEach(t=>removeEventListener(t,isoWake,true));removeEventListener('pointermove',isoMove,true);
  import('/calc3d.js').then(m=>{isoMod=m;addEventListener('scroll',isoCalm,{passive:true});isoCalm()}).catch(isoFlat)}
isoEvents.forEach(t=>addEventListener(t,isoWake,{capture:true,passive:true}));addEventListener('pointermove',isoMove,{capture:true,passive:true});
/* les fichiers de la maquette se téléchargent en tâche de fond une fois la page affichée */
const isoWarm=()=>{if(!isoAwake)['/vendor/three.core.min.js','/vendor/three.module.min.js','/calc3d.js'].forEach(u=>fetch(u).then(r=>r.blob()).catch(()=>{}))};
addEventListener('load',()=>window.requestIdleCallback?requestIdleCallback(isoWarm,{timeout:4000}):setTimeout(isoWarm,1500));
function calc(){
  const m=$('input[name=m]:checked').value;
  let capped='';
  const clamp=(id,max,label,unit)=>{const el=$('#'+id);let v=parseFloat(String(el.value).replace(',','.'));
    if(!isFinite(v)||v<0)v=0;
    if(v>max){v=max;el.value=max;capped=`${label} limitée à ${max} ${unit}. Pour un plus grand chantier, appelez-nous au 060 31 14 38.`}
    return v};
  const L=clamp('L',500,'Longueur','m'),W=clamp('W',200,'Largeur','m'),H=clamp('H',200,'Épaisseur','cm');
  const surf=L*W,vol=surf*H/100;
  anim($('#oSurf'),surf,1);anim($('#oVol'),vol,2);
  let q;
  if(dens[m]){$('#oLbl').textContent='Poids estimé';$('#oUnit').textContent='tonnes';anim($('#oBig'),vol*dens[m],1);
    $('#oTip').textContent=`Estimation sur une base d'environ ${dens[m].toLocaleString('fr-BE')} t/m³ (${names[m]}). La quantité exacte est confirmée avec votre devis.`;
    q=`${(vol*dens[m]).toLocaleString('fr-BE',{maximumFractionDigits:1})} t`;}
  else{$('#oLbl').textContent='Volume à commander';$('#oUnit').textContent='m³';anim($('#oBig'),vol,2);
    $('#oTip').textContent='Le béton maigre se commande au m³ et se livre en camion mixer depuis Mariembourg.';
    q=`${vol.toLocaleString('fr-BE',{maximumFractionDigits:2})} m³`;}
  /* le bouton emmène le résultat vers la page de devis, dans l'adresse (rien n'est enregistré sur l'appareil) */
  const msg=`Bonjour, je souhaiterais un devis pour environ ${q} de ${names[m]} (surface de ${L} m × ${W} m, épaisseur ${H} cm).`;
  $('#calcBtn').href='/contact#q='+encodeURIComponent(msg)+'&p='+encodeURIComponent(prodName[m]);
  if(capped)$('#oTip').textContent=capped;
  isoTarget(L||.1,W||.1,H||1,m);
}
$$('.mat input,.dims input').forEach(e=>e.addEventListener('input',()=>{$$('#presets button').forEach(b=>b.classList.remove('on'));calc()}));
$$('#presets button').forEach(b=>b.onclick=()=>{
  const [l,w,h,m]=b.dataset.p.split(',');$('#L').value=l;$('#W').value=w;$('#H').value=h;$(`input[name=m][value=${m}]`).checked=true;
  $$('#presets button').forEach(x=>x.classList.toggle('on',x===b));calc();});
calc();
})();

/* pied de page et contact */
$('#year').textContent=new Date().getFullYear();
/* téléphone : les adresses e-mail secondaires s'affichent à la demande */
if($('#mailsMore'))$('#mailsMore').onclick=()=>$('.mails').classList.add('all');
// Cartes Google : chargées seulement après un clic (aucun cookie tiers avant)
const maps=$$('.map');
function loadMaps(from){maps.forEach(m=>{if(m.classList.contains('on'))return;
  const f=document.createElement('iframe');f.loading='lazy';f.title=m.dataset.title;f.referrerPolicy='no-referrer';f.src=m.dataset.src;
  m.textContent='';m.appendChild(f);m.classList.add('on');if(m===from)f.focus()})}
let mapsOk=false;try{mapsOk=localStorage.getItem('cb-maps')==='1'}catch(e){}
if(mapsOk)loadMaps();
maps.forEach(m=>m.querySelector('button').addEventListener('click',()=>{try{localStorage.setItem('cb-maps','1')}catch(e){}loadMaps(m)}));
/* formulaire de devis (page « Devis ») */
if($('#form')){
/* demande préparée par le calculateur : elle arrive dans l'adresse (#q=…&p=…) et remplit le message */
if(location.hash.startsWith('#q=')){const h=new URLSearchParams(location.hash.slice(1)),q=h.get('q'),p=h.get('p');
  if(q){$('#msg').value=q.slice(0,600);$$('.chk input').forEach(c=>{if(c.value===p)c.checked=true})}
  history.replaceState(null,'',location.pathname)}
$('#form').onsubmit=e=>{
  e.preventDefault();const v=id=>$('#'+id).value,msg=$('#formMsg');
  if(!v('nom').trim()||!v('email').trim()||!$('#rgpd').checked){msg.style.color='#c83a26';msg.textContent="Indiquez au moins votre nom et votre e-mail, et cochez l'accord.";return}
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('email').trim())){msg.style.color='#c83a26';msg.textContent="Cette adresse e-mail n'a pas l'air complète. Vérifiez-la pour que nous puissions vous répondre.";$('#email').focus();return}
  const sujets=$$('.chk input:checked').map(c=>c.value).join(', ')||'-';
  const body=`${$('input[name=type]:checked').value}\n${v('nom')} ${v('prenom')}\nSociété : ${v('societe')||'-'}\nE-mail : ${v('email')}\nTéléphone : ${v('tel')||'-'}\nConcerne : ${sujets}\n\n${v('msg')}`;
  location.href=`mailto:info@centribel.com?subject=${encodeURIComponent(v('raison')+' - '+v('nom'))}&body=${encodeURIComponent(body)}`;
  msg.style.color='#1f8a37';msg.textContent="Votre messagerie s'ouvre avec la demande prête à envoyer.";
};
}

/* la page visée commence à se charger dès que la souris ou le doigt arrive sur un lien */
const warmed=new Set([here,here+'/']);
function warm(e){const a=e.target.closest&&e.target.closest('a[href^="/"]');
  if(!a||a.target||warmed.has(a.pathname)||/\.\w+$/.test(a.pathname))return;
  warmed.add(a.pathname);const l=document.createElement('link');l.rel='prefetch';l.href=a.pathname;document.head.appendChild(l)}
addEventListener('mouseover',warm,{passive:true});addEventListener('touchstart',warm,{passive:true});
