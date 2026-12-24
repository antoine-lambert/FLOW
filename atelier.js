// Test level, not in the menus: ?niveau=atelier. A short line where the figures follow one another without a rest,
// with sizes of obstacles that the other levels do not have. Free to change: no record depends on it.
import {port} from './port.js';
export const atelier={
 id:'atelier',name:'L’atelier',version:1,start:5,medals:[['Or',30],['Argent',34],['Bronze',40]],
 build({roof,spring,put}){
  // Speed vault, a kong over a tall and wide wall, a dash over a low box, a jump.
  roof(-20,54,5,'gravier');put(5,[[14,'rail'],[24,'wall',.95,1.12],[34.5,'garden',1.25,.68],[45,'bench']]);
  // Gap, cat leap onto a higher edge, climb.
  roof(57.4,74,5,'tuile');
  roof(76.4,92,7.4,'halle');
  roof(92,122,9.6,'gravier');put(9.6,[[102,'gate'],[112,'rail']]);
  // Side flip just above, then down with a roll, and a springboard to finish.
  roof(122,146,6.8,'tuile');put(6.8,[[134,'wall']]);spring(146,6.8,8.2);
  roof(155,200,4.4,'place');
 },
 saltos:[112],
 marks:[[54,5],[92,7.4],[122,9.6],[146,6.8],[176,4.4]],
 flag:[179.5,4.4],
 pigeons:[],folk:[],
 mood:port.mood,
 grid:{from:[-22,0,-9],step:.6,cells:[390,24,26]}
};
