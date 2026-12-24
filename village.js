// Third level, "Le village": a hill village at dawn, where the walls themselves are part of the way.
export const village={
 id:'village',name:'Le village',version:1,tall:3.7,start:5,medals:[['Or',59],['Argent',64],['Bronze',73]],
 build({roof,ramp,spring,put,extra,side,ledge}){
  // A rail, then the first step on a wall.
  roof(-20,30,4.8,'tuile');put(4.8,[[15,'rail']]);extra(4.8,[[-5,4.6,'terrasse'],[5,5.2,'cheminee'],[23,4.6,'arbre']]);
  side(32.3,34.3,5.8,8.4);
  roof(35.6,60,5.7,'gravier');put(5.7,[[47,'wall']]);extra(5.7,[[41,4.8,'clim'],[55,4.6,'terrasse']]);
  // Over a gap, a high wall, a cat leap and its climb, under a gate.
  roof(63.8,83,5.4,'jardin');put(5.4,[[74,'block']]);extra(5.4,[[68,4.6,'arbre'],[79,4.4,'terrasse']]);
  roof(85.4,103,7.8,'tuile');put(7.8,[[95.5,'gate']]);extra(7.8,[[90,5.2,'cheminee'],[100,5.2,'cheminee']]);
  // Two walls in a row, one foot on each.
  side(105.2,107.2,8.9,11.4);side(108.7,110.7,10.2,12.8);
  roof(112.2,134,9.5,'gravier');put(9.5,[[122.5,'rail']]);extra(9.5,[[117,4.8,'clim'],[129,4.6,'terrasse']]);
  // Down with a roll, then along the wall of the chapel.
  roof(134,160,6.4,'place');put(6.4,[[147.5,'bench']]);extra(6.4,[[140,4.8,'palmier'],[153,4.4,'terrasse']]);
  side(160.4,167.8,7.1,13.2,'pignon');
  roof(167.6,188,6.2,'tuile');put(6.2,[[178,'garden']]);extra(6.2,[[172,5.2,'cheminee'],[184,5.2,'cheminee']]);
  // The first tall wall: two steps up its face.
  roof(188,208,9.3,'gravier');put(9.3,[[198.5,'gate']]);extra(9.3,[[193,4.6,'clim'],[204,4.6,'terrasse']]);
  roof(211.6,231,9,'jardin');put(9,[[221.5,'block']]);extra(9,[[216,4.6,'arbre'],[226,4.4,'terrasse']]);
  side(233.3,235.3,10.0,12.6);
  roof(236.6,254,9.9,'tuile');extra(9.9,[[241,5.2,'cheminee'],[249,5.2,'cheminee']]);
  // The tallest, with a cornice halfway, and the great leap from the top of the village.
  roof(254,277,13.5,'belvedere');ledge(254,12.2);extra(13.5,[[262,4.6,'terrasse']]);spring(277,13.5,8.4);
  roof(287,314,8.8,'tuile');put(8.8,[[303,'wall']]);extra(8.8,[[293,5.2,'cheminee'],[309,5.2,'cheminee']]);
  // Everything once more, faster: the long wall, two short ones, a last tall wall.
  side(314.4,321.8,9.5,15.4,'pignon');
  roof(321.6,340,8.6,'gravier');put(8.6,[[331,'rail']]);extra(8.6,[[326,4.8,'clim'],[336,4.6,'terrasse']]);
  side(342.2,344.2,9.7,12.2);side(345.7,347.7,11.0,13.6);
  roof(349.2,367,10.3,'tuile');put(10.3,[[358.5,'gate']]);extra(10.3,[[354,5.2,'cheminee']]);
  roof(367,412,13.4,'belvedere');extra(13.4,[[379,4.6,'terrasse'],[396,4.4,'terrasse'],[403,4.8,'arbre']]);
 },
 saltos:[122.5,303],
 marks:[[62,5.4],[134,9.5],[209.6,9],[277,13.5],[384,13.4]],
 flag:[387.5,13.4],
 pigeons:[[9,2,4.8],[52,2.4,5.7],[88,2.6,7.8],[126,2.4,9.5],[156,2.4,6.4],[202,2.6,9.3],[268,2.4,13.5],[298,2.6,8.8],[374,2.4,13.4]],
 folk:[[1.5,3.4,4.8,1,'talk'],[2.4,3.1,4.8,-.627,'arms'],[27,4.4,4.8,1,'phone'],[51,4,5.7,1,'arms'],[66,3.8,5.4,1,'phone'],[98,3.8,7.8,1,'arms'],[126.5,4,9.5,1,'talk'],[137,3.6,6.4,1,'phone'],[150.5,3.6,6.4,.84,'talk'],[151.5,3.2,6.4,-.66,'arms'],[175,4,6.2,1,'arms'],[202,3.8,9.3,1,'phone'],[229,3.6,9,1,'talk'],[245,4,9.9,1,'arms'],[258,3.8,13.5,1,'talk'],[266,3.8,13.5,1.1,'arms'],[297,3.8,8.8,1,'phone'],[329,3.8,8.6,1,'arms'],[363,3.8,10.3,1,'phone'],[382,3.6,13.4,1,'talk'],[383,3.3,13.4,-.63,'arms'],[391,3.8,13.4,1,'arms'],[394,3.5,13.4,1,'talk']],
 // Dawn: a low sun, long cool shadows, a pale gold horizon under a sky still blue-green.
 mood:{sun:[-17,-13,9.5],lamp:[0xffd0a0,2.35],shade:[0x9fc0ff,0x7d8fd6,1.02],sky:[0xffe6bf,0xf8c3a4,0x7cb9cf,0x2f6fa3],clouds:['#8d9fcf','#ffc9b0','#fff0d6'],halo:[.8,.5,.2],glass:[[.95,.72,.55],[.2,.4,.66]],skyLight:[.4,.44,.68],sea:0x5fa9b8},
 grid:{from:[-22,0,-9],step:.6,cells:[740,24,34]}
};
