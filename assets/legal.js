// Page des mentions légales : permet de retirer l'accord donné pour Google Maps
(function(){var p=document.getElementById('mapsState'),ok=false;
try{ok=localStorage.getItem('cb-maps')==='1'}catch(e){}
if(!p||!ok)return;p.hidden=false;
p.firstElementChild.textContent='Vous avez accepté l\'affichage des cartes sur cet appareil.';
document.getElementById('mapsReset').addEventListener('click',function(){
  try{localStorage.removeItem('cb-maps')}catch(e){}
  p.textContent='C\'est noté : les cartes ne s\'afficheront plus sans un nouveau clic.'})})();
