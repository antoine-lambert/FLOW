// First level, "Les toits": the old quarter, the harbour, then the upper town.
// Raised decks make the upper way; the roofs below them make the lower one.
export const toits={
 id:'toits',name:'Les toits',version:14,start:7,chase:5.95,medals:[['Or',62],['Argent',70],['Bronze',80]],
 // Six springboards, each followed by a clear roof; between them, the usual figures. The harbour lies between these two marks.
 harbour:[152,226],
 build({roof,ramp,spring,deck,cargo,put,extra}){
  // The old quarter: two figures, then the first great leap.
  roof(-20,34,7,'gravier');put(7,[[16,'wall']]);spring(34,7,9.2);extra(7,[[-3,4.6,'terrasse'],[7,5.4,'cheminee'],[21,4.8,'clim'],[-9,4.6,'arbre']]);
  roof(42.5,70,3.9,'tuile');put(3.9,[[62.5,'gate']]);extra(3.9,[[52,5.2,'cheminee'],[66,5.2,'cheminee']]);
  roof(73.4,91,4.4,'jardin');put(4.4,[[82.5,'garden']]);extra(4.4,[[78,4.6,'arbre'],[87,4.4,'terrasse']]);
  ramp(91,105,4.4,9.2,'tuile');
  roof(105,122,9.2,'belvedere');spring(122,9.2,9.9);extra(9.2,[[110,4.6,'terrasse']]);
  roof(132,161,4.4,'tuile');put(4.4,[[152,'wall']]);extra(4.4,[[139,5.3,'cheminee'],[146,4.8,'clim'],[157,5.2,'cheminee']]);
  // The harbour: from one stack of containers to the next, above the quay.
  cargo(164.4,187,2);put(4.8,[[173.5,'garden']]);spring(187,4.8,9.6);
  cargo(196,220,1);
  cargo(220,238,2);put(4.8,[[230.5,'wall']]);
  // The square: over the deck or under it.
  roof(241.4,281,4.5,'place');deck(251,270,7.2);put(4.5,[[262,'gate']]);put(7.2,[[262.5,'rail']]);extra(4.5,[[246,4.4,'terrasse'],[257,4.8,'palmier'],[275,4.6,'clim']]);
  // The upper town.
  ramp(281,295,4.5,9.4,'tuile');
  roof(295,315,9.4,'gravier');put(9.4,[[301.5,'bench']]);spring(315,9.4,9.9);extra(9.4,[[308,4.6,'clim']]);
  roof(325.5,353,5,'tuile');extra(5,[[333,5.2,'cheminee'],[340,5.2,'cheminee']]);
  roof(353,376,7.4,'belvedere');put(7.4,[[363.5,'bench']]);spring(376,7.4,10.1);extra(7.4,[[368,4.6,'terrasse']]);
  roof(387,416,2.1,'place');put(2.1,[[407,'rail']]);extra(2.1,[[395,4.8,'palmier'],[401,4.4,'terrasse'],[412,4.8,'palmier']]);
  // Up once more, and the last leap down to the finish.
  ramp(416,431,2.1,7.6,'tuile');roof(431,446,7.6,'tuile');spring(446,7.6,10.8);extra(7.6,[[435,5.2,'cheminee']]);
  roof(456,500,4.8,'jardin');extra(4.8,[[461,4.8,'arbre'],[484,4.4,'terrasse'],[492,4.8,'arbre']]);
 },
 // Obstacles and edges where the figure is a somersault; everywhere else it is the plain one.
 saltos:[82.5,161,230.5,363.5],
 marks:[[70,3.9],[161,4.4],[241.4,4.5],[353,7.4],[476,4.8]],
 flag:[479.5,4.8],
 pigeons:[[9,1.8,7],[56,2.4,3.9],[89,3,4.4],[143,2,4.4],[205,.3,2.4],[277,2.6,4.5],[337,2.4,5],[410,2,2.1]],
 // Who stands where: x, s, floor, direction (in half turns), gesture.
 folk:[[2.5,3.4,7,1,'talk'],[3.4,3.1,7,-.627,'arms'],[27,4.4,7,1,'phone'],[48,4.2,3.9,.873,'arms'],[57,3.6,3.9,1,'talk'],[84.6,4.6,4.4,1,'phone'],[107,4.4,9.2,1,'arms'],[116,4,9.2,1,'talk'],[135.5,3.6,4.4,.84,'talk'],[136.5,3.2,4.4,-.66,'arms'],[149,4,4.4,1,'arms'],[248.4,3.4,4.5,1,'talk',{wear:['tablier'],woman:false}],[272,3.7,4.5,1.127,'arms'],[299,4,9.4,1,'phone'],[311,4,9.4,1,'talk'],[330,3.6,5,1,'arms'],[349,3.8,5,1,'phone'],[357,3.6,7.4,1,'arms'],[371,3.8,7.4,1,'talk'],[391,3.6,2.1,1,'arms'],[404,3.8,2.1,1,'talk'],[439,4,7.6,1,'arms'],[458.6,3.4,4.8,1,'talk'],[478,3.2,4.8,1,'talk'],[481.5,3.4,4.8,1.127,'arms'],[483,2.9,4.8,-.66,'talk']],
 // Late afternoon. Sun on the plan (east, north, up), its colour and strength, the shade, then the sky from the horizon up.
 mood:{sun:[-17,-10,14.5],lamp:[0xffdca6,2.25],shade:[0x9db0ff,0x8f86e0,1.02],sky:[0xc4e0f2,0x74c2f0,0x2f86dc,0x1c57b4],clouds:['#8fa9dc','#c9d8f5','#ffffff'],halo:[.62,.46,.2],glass:[[.5,.68,.84],[.1,.33,.7]],skyLight:[.34,.42,.72],sea:0x36b2c2},
 grid:{from:[-22,0,-9],step:.6,cells:[890,24,26]}
};
