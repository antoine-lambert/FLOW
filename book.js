export const figures={
 kong:['Saut de chat','Fonce droit vers un muret à bande orange.'],
 reverse:['Franchissement en rotation','Aborde le muret en diagonale à pleine vitesse.'],
 step:['Passement de sécurité','Approche doucement un banc, un bac ou un muret.'],
 speed:['Passement rapide','Cours de face vers une rambarde.'],
 lazy:['Passement paresseux','Avance au petit trot vers une rambarde.'],
 rail:['Passement latéral','Prends une rambarde en biais à pleine vitesse.'],
 dash:['Saut du voleur','Franchis en courant un bac planté de fleurs.'],
 jump:['Saut en longueur','Cours de face vers un banc.'],
 split:['Saut écart','Attaque un banc en diagonale à pleine vitesse.'],
 precision:['Saut de précision','Approche un bassin en poussant le stick à mi-course.'],
 flip:['Salto avant','Cours droit sur un des deux bassins du nord.'],
 sideflip:['Salto latéral','Cours en diagonale vers un bassin.'],
 twist:['Salto avant vrillé','Prends de face le bassin à l’est, à pleine vitesse.'],
 climb:['Passe-muraille','Rejoins une grande plateforme par une de ses faces.'],
 drop:['Saut de fond et roulade','Sors de la grande plateforme centrale en courant.'],
 tictac:['Tic-tac','Longe de près une plateforme en courant, presque parallèle au mur.'],
 wheel:['Passement en roue','Attaque un bac planté de fleurs en diagonale à pleine vitesse.'],
 gainer:['Gainer','Cours droit sur le bassin de l’ouest : le salto part en arrière.'],
 dropflip:['Salto en contrebas','Sors d’une des petites plateformes à pleine vitesse.'],
 soft:['Saut de fond amorti','Quitte une plateforme au petit trot.'],
 leap:['Saut de toit en toit','Vieille ville : cours vers le bord d’un toit, face à un autre toit proche.'],
 arm:['Saut de bras','Vieille ville : saute un vide vers un mur plus haut et attrape son rebord.'],
 leapflip:['Salto de toit en toit','Vieille ville : glisse FLOW vers le haut avant de sauter vers un autre toit.'],
 droptwist:['Salto vrillé en contrebas','Glisse FLOW vers le haut avant une descente où tu ferais déjà un salto.'],
 slide:['Glissade','Vise l’ouverture sous un portique bleu.']
};
const groups=[
 ['Franchissements','Murets, barrières et tables','Kash vault|Double kong|Kong plongé|Chat inversé|Kong 360°|Kong vers précision|Kong gainer|Kong gainer 360°|Passement du voleur latéral (Thief)|Turn vault|Pop vault|Gate vault|Passement costal à deux mains|Butterfly vault|Passement sur l’épaule|Shoulder spring|Passement de sécurité 360°|Speed vault vrillé|Dash frontflip|Dash roll|Sitting dash gainer|Reverse vault avec appui|Saut de chat vers suspension'],
 ['Appuis et réceptions','Dalles, corniches et petites cibles','Précision sans élan|Précision 360°|Foulées bondissantes|Rebond pliométrique|Saut de bras|Roulade plongée|Planche en force|Dyno|Réception pieds-mains contre un mur|Traversée en suspension|Équilibre sur rail|Marche quadrupède|Lâché de précision'],
 ['Murs et retours','Façades, angles et hauts rebords','Course murale horizontale|Wall spin|Wall spin inversé|Flic mural|Wall flare|Salto arrière mural|Salto arrière avec poussée des mains|Salto latéral avec poussée des mains|Angel drop|Wall inward frontflip|Wall inward sideflip|Pimp backflip|Raiden|Wall cork|Wall backflip 360°|Devil drop|Castaway backflip|Raiden 180°|Hang cast backflip|Hang gainer|Pop castaway|Gargoyle gainer|Wall gainer|Trapdoor wall flip|Castaway depuis l’équilibre|Wall double cork|Palm backflip 360°|Wall gainer 360°|Double salto arrière mural|Double palm flip'],
 ['Barres et balancés','Portiques, barres hautes et échafaudages','Passage sous barre en suspension|Rotation autour d’un poteau|Balancé avec reprise d’appui|Lâché de barre à barre|Balancé vers précision|Demi-tour en suspension|Bascule|Grand tour|Sole circle jambes écartées|Swing gainer|Balancé vers salto avant|Balancé vers salto latéral|Swing gainer 360°|Swing front 180°|Swing front 360°|Swing castaway|Swing counter sideflip|Swing counter frontflip|Gienger|Kip 180 gainer|Swing double gainer|Swing double front|Swing double side|Swing castaway avec reprise|Swing triple gainer|Rail flare|Rail flip|Rail side flip'],
 ['Sol et rotations','Esplanade, tremplins et sorties de bloc','Roue|Rondade|Roue sans les mains|Macaco|Gumbi|Saut de mains|Flic arrière|Palm spin|Pistol spin|Safety spin|Frisbee|Butterfly|Cheat gainer|Salto arrière|Webster|Caster gainer|Caster frontflip|A-twist 180°|B-twist 360°|Salto avant demi-vrille|Gainer|Arabian|Tunnel flip|Raiz|Salto arrière vrillé|Cork|Dark Arabian|Salto latéral vrillé|Kroc|Looser frontflip|Looser sideflip|Gainer 360°|Roll bomb|Double cork|Double kroc|Double salto latéral|Double frisbee|Double salto arrière|Double salto avant|Double gainer|Triple cork|Tsukahara|Cartahara|Salto arrière tendu|Salto avant carpé']
];
export function notebook(seen){
 const el=id=>document.getElementById(id);
 const total=groups.reduce((n,g)=>n+g[2].split('|').length,0);
 const names=Object.keys(figures);
 function render(){
  const filter=el('filter').value;
  const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const q=norm(el('query').value.trim());
  let html='',n=0;
  if(filter!=='ideas'){
   for(const id of names){
    const [name,hint]=figures[id];
    if(filter==='new'&&seen.has(id)||!norm(name+' '+hint+' '+id).includes(q))continue;
    n++;html+='<article><b>'+(seen.has(id)?'✓ ':'')+name+'</b><p>'+hint+'</p></article>';
   }
  }else{
   for(let [head,terrain,data] of groups){
    let list=data.split('|').filter(s=>norm(s+' '+head+' '+terrain).includes(q));
    if(!list.length)continue;
    n+=list.length;html+='<h3>'+head+'</h3><p>'+terrain+'</p><ul>'+list.map(s=>'<li>'+s+'</li>').join('')+'</ul>';
   }
  }
  el('bookCount').textContent=filter==='ideas'?n+' / '+total+' pistes • hors jeu':seen.size+' / '+names.length+' découvertes';
  el('entries').innerHTML=html||'<p>'+(q?'Aucun résultat.': 'Toutes les figures ont été découvertes !')+'</p>';
  el('scroll').scrollTop=0;
 }
 el('filter').onchange=el('query').oninput=render;
 return render;
}
