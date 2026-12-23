// First level, "Les toits": the old quarter, the harbour, then the upper town.
// Raised decks make the upper way; the roofs below them make the lower one.
export const toits={
 id:'toits',name:'Les toits',version:8,start:7,medals:[['Or',50],['Argent',54],['Bronze',61]],
 added:[[20.7,1.9],[55.3,3.0],[66.0,2.6],[75.4,3.7],[85.4,2.8],[100.9,5.1],[108.7,11.0],[115.6,5.3],[140.2,4.9],[170.7,7.3],[176.4,3.2],[185.0,7.4],[192.9,1.7],[204.1,7.8],[215.2,6.3],[221.7,6.3],[227.0,2.1],[229.2,2.2],[236.1,4.3],[280.9,6.4]],
 build({roof,ramp,deck,cargo,put,extra}){
  // The old quarter: a first run, then the first slope.
  roof(-20,31,7,'gravier');put(7,[[15,'wall'],[25,'rail']]);extra(7,[[-3,4.6,'terrasse'],[7,5.4,'cheminee'],[20,4.8,'clim'],[-9,4.6,'arbre']]);
  ramp(31,42,7,3.9,'tuile');
  roof(42,58,3.9,'tuile');put(3.9,[[50,'gate']]);extra(3.9,[[46,5.2,'cheminee'],[54,5.2,'cheminee']]);
  roof(61.4,92,4.4,'jardin');put(4.4,[[70.5,'garden'],[80,'gate']]);extra(4.4,[[66,4.6,'arbre'],[75.5,4.4,'terrasse'],[86,4.8,'arbre']]);
  // First fork.
  roof(92,102.5,4.4,'tuile');roof(102.5,119,2,'halle');roof(119,133,4.4,'tuile');deck(90,102,7.1);deck(105.4,118,7.1);
  put(4.4,[[96.5,'wall']]);put(2,[[111,'gate']]);put(7.1,[[112,'bench']]);extra(4.4,[[99,5.3,'cheminee'],[122.5,5.2,'cheminee'],[130.5,4.8,'clim']]);extra(2,[[107,4.8,'clim']]);
  // The harbour, down a gangway.
  cargo(136.6,149,2);put(4.8,[[143.5,'rail']]);ramp(149,158,4.8,2.4,'passerelle');
  cargo(158,173,1);put(2.4,[[166,'wall']]);
  cargo(173,185.5,2);put(4.8,[[180.5,'garden']]);
  // Second fork.
  roof(189,204.5,4.5,'place');roof(204.5,222,2.1,'place');roof(222,240,4.5,'place');deck(198,209,7.2);deck(212.4,223,7.2);deck(226.4,240,7.2);
  put(4.5,[[201,'gate'],[231.5,'gate']]);put(7.2,[[217.6,'wall'],[233,'rail']]);extra(4.5,[[194,4.4,'terrasse'],[226,4.8,'palmier'],[235,4.6,'clim']]);extra(2.1,[[209,4.8,'palmier'],[213,4.4,'terrasse'],[219,4.8,'palmier']]);
  // The upper town, then the long way down to the finish.
  roof(240,262,7.2,'tuile');put(7.2,[[251.5,'wall']]);extra(7.2,[[245,5.3,'cheminee'],[257,5.2,'cheminee']]);
  ramp(262,271,7.2,5,'tuile');
  roof(271,284,5,'gravier');put(5,[[277,'gate']]);extra(5,[[274,4.7,'clim'],[281,5.2,'cheminee']]);
  roof(284,304,7.6,'belvedere');put(7.6,[[295,'bench']]);extra(7.6,[[288.5,4.6,'terrasse']]);
  ramp(304,315,7.6,4.6,'tuile');
  roof(315,326,4.6,'place');extra(4.6,[[320,4.8,'palmier']]);
  roof(329.4,368,4.8,'jardin');extra(4.8,[[335.4,4.8,'arbre'],[351.4,4.4,'terrasse'],[357.4,4.8,'arbre']]);
 },
 // Obstacles and edges where the figure is a somersault; everywhere else it is the plain one.
 saltos:[25,58,118,133,166,180.5,209,233,251.5,295,326],
 marks:[[58,3.9],[118,4.4],[173,2.4],[240,7.2],[340.4,4.8]],
 flag:[343.8,4.8],
 pigeons:[[9,1.8,7],[47.5,2.4,3.9],[90,3,4.4],[122,2,4.4],[162,.3,2.4],[231,2.6,4.5],[255,2.4,7.2],[299,2,7.6]],
 // Who stands where: x, s, floor, direction (in half turns), gesture.
 folk:[[2.5,3.4,7,1,'talk'],[3.4,3.1,7,-.627,'arms'],[29,4.6,7,1,'phone'],[43.5,4.2,3.9,.873,'arms'],[56.4,3.6,3.9,1,'talk'],[84,3.8,4.4,1,'phone'],[94,5,4.4,1,'arms'],[115.6,3.6,2,.84,'talk'],[116.6,3.2,2,-.66,'arms'],[128.4,4,4.4,1,'arms'],[191.4,3.4,4.5,1,'talk',{wear:['tablier'],woman:false}],[220,3.7,2.1,1.127,'arms'],[232,4,4.5,1,'phone'],[248.6,4,7.2,1,'talk'],[260,3.6,7.2,1,'arms'],[272.6,3.8,5,1,'phone'],[291.6,3.6,7.6,1,'arms'],[301,3.8,7.6,1,'talk'],[342.4,3.2,4.8,1,'talk'],[346,3.4,4.8,1.127,'arms'],[347.8,2.9,4.8,-.66,'talk']],
 // Late afternoon. Sun on the plan (east, north, up), its colour and strength, the shade, then the sky from the horizon up.
 mood:{sun:[-17,-10,14.5],lamp:[0xffdca6,2.25],shade:[0x9db0ff,0x8f86e0,1.02],sky:[0xc4e0f2,0x74c2f0,0x2f86dc,0x1c57b4],clouds:['#8fa9dc','#c9d8f5','#ffffff'],halo:[.62,.46,.2],glass:[[.5,.68,.84],[.1,.33,.7]],skyLight:[.34,.42,.72],sea:0x36b2c2},
 grid:{from:[-22,0,-9],step:.6,cells:[830,24,26]}
};
