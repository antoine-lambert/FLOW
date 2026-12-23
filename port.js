// Second level, "Le port": warehouses, containers, a building site and the quay, at sunset.
export const port={
 id:'port',name:'Le port',version:3,start:4.8,medals:[['Or',51],['Argent',55],['Bronze',62]],
 added:[[63.6,9.1],[70.6,1.2],[81.7,4.2],[91.4,8.5],[113.0,4.5],[121.4,6.6],[128.0,2.2],[139.1,0.7],[150.0,1.9],[197.7,14.0],[203.0,9.0],[210.6,10.4],[219.1,3.0],[272.3,11.6],[279.3,3.9],[287.9,4.1],[297.6,1.7]],
 build({roof,ramp,deck,cargo,put,extra}){
  // Warehouses, then a gangway.
  roof(-20,26,4.8,'gravier');put(4.8,[[13,'bench']]);extra(4.8,[[-4,4.6,'clim'],[6,5,'cheminee'],[17,4.6,'terrasse']]);
  roof(29.4,50,4.5,'halle');put(4.5,[[40,'garden']]);extra(4.5,[[34,4.8,'clim'],[46,4.6,'clim']]);
  ramp(50,58,4.5,2.4,'passerelle');
  cargo(58,64,1);put(2.4,[[61,'wall']]);
  // A gap with a wall on the other side: caught with the hands.
  cargo(66.4,84,2);put(4.8,[[75.5,'rail']]);
  // First fork: a surge jumps straight to the upper deck.
  cargo(84,97,1);cargo(97,110.4,1);deck(89.4,107,4.8);put(2.4,[[95,'gate']]);put(4.8,[[98.5,'bench']]);
  roof(110.4,146,4.8,'tuile');put(4.8,[[116.5,'wall'],[133,'gate']]);extra(4.8,[[113,5.2,'cheminee'],[129,5,'cheminee'],[142,4.6,'clim']]);
  // Second fork: the building site, in steps.
  deck(124,131,7.3);deck(134.2,143,8);deck(146.2,155,8.7);
  roof(146,155,6.55,'echafaudage');
  roof(155,178,8.7,'gravier');put(8.7,[[166,'garden']]);extra(8.7,[[159,4.8,'clim'],[170,4.6,'terrasse'],[175.5,5,'cheminee']]);
  // The great roof, then the third fork: the jib of a crane, far from the edge.
  ramp(178,189,8.7,5.6,'tuile');
  roof(189,195,5.6,'tuile');cargo(195,204,1);deck(193,204,8);put(2.4,[[200,'rail']]);put(8,[[199.5,'wall']]);
  cargo(204,222,2);put(4.8,[[212.5,'wall']]);
  roof(225.4,250,4.4,'place');put(4.4,[[238,'gate']]);extra(4.4,[[229,4.6,'terrasse'],[234,4.8,'palmier'],[246,4.4,'terrasse']]);
  ramp(250,258,4.4,2.4,'passerelle');
  // Fourth fork: down on the quay, or over it.
  cargo(258,266,1);deck(262,273,5.1);deck(276.4,290,5.1);put(0,[[274,'gate']]);put(5.1,[[283,'rail']]);
  extra(0,[[269.5,5,'palmier'],[276,4.6,'glacier'],[283.5,5,'palmier']]);
  cargo(286,293.4,1);
  roof(293.4,312,4.8,'halle');put(4.8,[[302.5,'wall']]);extra(4.8,[[298,4.8,'clim']]);
  ramp(312,321,4.8,2.6,'tuile');
  roof(321,330,2.6,'halle');
  roof(333.4,372,2.8,'belvedere');extra(2.8,[[339,4.6,'terrasse'],[358,4.6,'terrasse'],[364,4.8,'palmier']]);
 },
 saltos:[40,61,75.5,107,116.5,143,155,212.5,222,302.5,330],
 marks:[[64,2.4],[112,4.8],[156,8.7],[224,4.4],[344,2.8]],
 flag:[347.4,2.8],quay:[266,286],mural:[264,1.35,-1.36],
 pigeons:[[9,2.2,4.8],[44,2.4,4.5],[80,.4,4.8],[126,2.6,4.8],[163,2.6,8.7],[218,.4,4.8],[236,2.4,4.4],[281,3,0],[306,2.4,4.8]],
 folk:[[3,3.6,4.8,1,'talk'],[3.9,3.3,4.8,-.62,'arms'],[24,4,4.8,1,'phone'],[37,3.8,4.5,1,'arms'],[112.6,3.8,4.8,1,'talk'],[124,3.6,4.8,1,'phone'],[136,3.8,4.8,.88,'arms'],[157,3.6,8.7,1,'talk'],[173,3.6,8.7,1,'phone'],[190.6,3.8,5.6,1,'arms'],[227,3.4,4.4,1,'talk',{wear:['tablier'],woman:false}],[248,3.8,4.4,1.1,'arms'],[271,3.4,0,1,'talk'],[272,3.1,0,-.62,'arms'],[277.6,5.4,0,1,'arms',{wear:['tablier'],woman:true}],[285,4,0,1,'phone'],[295.6,3.8,4.8,1,'arms'],[309,3.6,4.8,1,'talk'],[343,3.2,2.8,1,'talk'],[349.8,3.4,2.8,1.1,'arms'],[351.6,2.9,2.8,-.62,'talk']],
 mood:{sun:[-17,-15,8.6],lamp:[0xffb072,2.5],shade:[0xa79bff,0xb079c8,.98],sky:[0xffc7a0,0xff9a86,0xa873c4,0x4a4aa0],clouds:['#a678b8','#ff9f8e','#ffd9ae'],halo:[.85,.42,.12],glass:[[1,.62,.42],[.42,.28,.62]],skyLight:[.52,.4,.66],sea:0x4a86b8},
 grid:{from:[-22,0,-9],step:.6,cells:[830,24,26]}
};
