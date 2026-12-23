// Second level, "Le port": warehouses, containers, a building site and the quay, at sunset.
export const port={
 id:'port',name:'Le port',version:1,start:4.8,medals:[['Or',40],['Argent',44],['Bronze',50]],
 added:[[55,2],[61,2.5],[112,2],[193,4],[199,1.5],[268,2],[289,2.5]],
 build({roof,deck,cargo,put,extra}){
  // Warehouses.
  roof(-20,26,4.8,'gravier');put(4.8,[[13,'bench'],[20.5,'gate']]);extra(4.8,[[-4,4.6,'clim'],[6,5,'cheminee'],[17,4.6,'terrasse']]);
  roof(29.4,50,4.5,'halle');put(4.5,[[40,'garden']]);extra(4.5,[[34,4.8,'clim'],[46,4.6,'clim']]);
  cargo(50,64,1);put(2.4,[[58.5,'wall']]);
  // A gap with a wall on the other side: caught with the hands.
  cargo(66.4,84,2);put(4.8,[[75.5,'rail']]);
  // First fork: a surge jumps straight to the upper deck.
  cargo(84,97,1);cargo(97,110.4,1);deck(89.4,107,4.8);put(2.4,[[95,'gate'],[103,'gate']]);put(4.8,[[98.5,'bench']]);
  roof(110.4,146,4.8,'tuile');put(4.8,[[116.5,'wall'],[128.5,'gate'],[138,'rail']]);extra(4.8,[[114,5.2,'cheminee'],[133,5,'cheminee'],[142,4.6,'clim']]);
  // Second fork: the building site, in steps.
  deck(124,131,7.3);deck(134.2,143,8);deck(146.2,155,8.7);
  roof(146,155,6.55,'echafaudage');
  roof(155,178,8.7,'gravier');put(8.7,[[162.5,'garden'],[171,'pool']]);extra(8.7,[[159,4.8,'clim'],[167,4.6,'terrasse'],[175.5,5,'cheminee']]);
  // Third fork: the jib of a crane, far from the edge.
  roof(178,191,5.6,'tuile');cargo(191,203,1);deck(187.4,201,8);put(2.4,[[197.5,'rail']]);put(8,[[194.5,'wall']]);extra(5.6,[[186,5.2,'cheminee']]);
  cargo(203,222,2);put(4.8,[[212.5,'wall']]);
  roof(225.4,250,4.4,'place');put(4.4,[[233,'bench'],[242,'gate']]);extra(4.4,[[229,4.6,'terrasse'],[238,4.8,'palmier'],[246,4.4,'terrasse']]);
  // Fourth fork: down on the quay, or over it.
  cargo(250,266,1);deck(260,273,5.1);deck(276.4,290,5.1);put(0,[[274,'gate']]);put(5.1,[[283,'rail']]);
  extra(0,[[269.5,5,'palmier'],[276,4.6,'glacier'],[283.5,5,'palmier']]);
  cargo(286,293.4,1);
  roof(293.4,312,4.8,'halle');put(4.8,[[302.5,'wall']]);extra(4.8,[[298,4.8,'clim']]);
  roof(315.4,352,5.2,'belvedere');extra(5.2,[[321,4.6,'terrasse'],[340,4.6,'terrasse'],[346,4.8,'palmier']]);
 },
 saltos:[40,50,75.5,107,116.5,143,155,171,178,212.5,222,250,302.5,312],
 marks:[[64,2.4],[112,4.8],[156,8.7],[224,4.4],[326,5.2]],
 flag:[329.4,5.2],quay:[266,286],mural:[258,1.35,-1.36],
 pigeons:[[9,2.2,4.8],[44,2.4,4.5],[80,.4,4.8],[126,2.6,4.8],[165,2.6,8.7],[218,.4,4.8],[236,2.4,4.4],[281,3,0],[306,2.4,4.8]],
 folk:[[3,3.6,4.8,1,'talk'],[3.9,3.3,4.8,-.62,'arms'],[24,4,4.8,1,'phone'],[37,3.8,4.5,1,'arms'],[112.6,3.8,4.8,1,'talk'],[124,3.6,4.8,1,'phone'],[136,3.8,4.8,.88,'arms'],[157,3.6,8.7,1,'talk'],[173,3.6,8.7,1,'phone'],[180.6,3.8,5.6,1,'arms'],[227,3.4,4.4,1,'talk',{wear:['tablier'],woman:false}],[248,3.8,4.4,1.1,'arms'],[271,3.4,0,1,'talk'],[272,3.1,0,-.62,'arms'],[277.6,5.4,0,1,'arms',{wear:['tablier'],woman:true}],[285,4,0,1,'phone'],[295.6,3.8,4.8,1,'arms'],[309,3.6,4.8,1,'talk'],[325,3.2,5.2,1,'talk'],[331.8,3.4,5.2,1.1,'arms'],[333.6,2.9,5.2,-.62,'talk']],
 mood:{sun:[-17,-15,8.6],lamp:[0xffb072,2.5],shade:[0xa79bff,0xb079c8,.98],sky:[0xffc7a0,0xff9a86,0xa873c4,0x4a4aa0],clouds:['#a678b8','#ff9f8e','#ffd9ae'],halo:[.85,.42,.12],glass:[[1,.62,.42],[.42,.28,.62]],skyLight:[.52,.4,.66],sea:0x4a86b8},
 grid:{from:[-22,0,-9],step:.6,cells:[626,24,26]}
};
