// Test level, not in the menus: ?niveau=atelier. A short line where the figures follow one another without a rest,
// with sizes of obstacles that the other levels do not have. Free to change: no record depends on it.
import {port} from './port.js';
export const atelier={
 id:'atelier',name:'L’atelier',version:1,start:5,medals:[['Or',34],['Argent',38],['Bronze',44]],
 build({roof,spring,put}){
  // Speed vault, a kong over a tall and wide wall, a dash over a low box, a jump.
  roof(-20,54,5,'gravier');put(5,[[14,'rail'],[24,'wall',.95,1.12],[34.5,'garden',1.25,.68],[45,'bench']]);
  // Gap, cat leap onto a higher edge, climb.
  roof(57.4,74,5,'tuile');
  roof(76.4,92,7.4,'halle');
  roof(92,122,9.6,'gravier');put(9.6,[[102,'gate'],[112,'rail']]);
  // Side flip just above, then down with a roll, a reverse vault and a springboard.
  roof(122,146,6.8,'tuile');put(6.8,[[134,'wall']]);spring(146,6.8,8.2);
  // To finish, the second way over a box and over a rail, then down once more.
  roof(155,190,4.4,'gravier');put(4.4,[[172,'garden'],[182,'rail']]);
  roof(190,226,1.6,'place');
 },
 saltos:[112],
 marks:[[54,5],[92,7.4],[122,9.6],[146,6.8],[203,1.6]],
 flag:[206.5,1.6],
 pigeons:[],folk:[],
 mood:port.mood,
 grid:{from:[-22,0,-9],step:.6,cells:[436,24,26]}
};
