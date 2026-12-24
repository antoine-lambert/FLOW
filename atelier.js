// Test level, not in the menus: ?niveau=atelier. A short line where the figures follow one another without a rest,
// with sizes of obstacles that the other levels do not have. Free to change: no record depends on it.
import {port} from './port.js';
export const atelier={
 id:'atelier',name:'L’atelier',version:4,tall:3.7,start:5,medals:[['Or',46],['Argent',53],['Bronze',61]],
 build({roof,spring,put,side,ledge}){
  // Speed vault, a kong over a tall and wide wall, a dash over a low box, a jump.
  roof(-20,54,5,'gravier');put(5,[[14,'rail'],[24,'wall',.95,1.12],[34.5,'garden',1.25,.68],[45,'bench']]);
  // Gap, cat leap onto a higher edge, climb.
  roof(57.4,74,5,'tuile');
  roof(76.4,92,7.4,'halle');
  roof(92,122,9.6,'gravier');put(9.6,[[102,'gate'],[112,'rail']]);
  // Side flip just above, then down with a roll, a reverse vault and a springboard.
  roof(122,146,6.8,'tuile');put(6.8,[[134,'wall']]);spring(146,6.8,9.4);
  // To finish, the second way over a box and over a rail, then down once more.
  roof(155,190,4.4,'gravier');put(4.4,[[172,'garden'],[182,'rail']]);
  roof(190,212,1.6,'place');put(1.6,[[203,'block']]);
  // Walls: a tic tac up to a higher roof, two in a row, a run along a wall, then up two tall walls, the second with a cornice.
  side(214.3,216.3,2.6,5);roof(217.6,234,2.5,'tuile');
  side(236.2,238.2,3.6,6);side(239.7,241.7,4.9,7.4);roof(243.2,258,4.2,'gravier');
  side(258.4,265.8,4.9,11);roof(265.6,280,4,'tuile');
  roof(280,300,7.3,'gravier');
  roof(300,336,11,'belvedere');ledge(300,9.6);
 },
 saltos:[112],
 marks:[[54,5],[92,7.4],[122,9.6],[146,6.8],[208,1.6],[322,11]],
 flag:[325.5,11],
 pigeons:[],folk:[],
 mood:port.mood,
 grid:{from:[-22,0,-9],step:.6,cells:[610,24,30]}
};
