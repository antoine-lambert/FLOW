// One drawing per figure, in a 48 by 48 square: the runner in full strokes, the obstacle and the rotation thinner.
const man=(x,y,strokes)=>`<circle cx="${x}" cy="${y}" r="4.1" fill="currentColor" stroke="none"/><path d="${strokes}" stroke-width="4.2"/>`;
const thing=d=>`<path d="${d}" stroke-width="3" opacity=".62"/>`,turn=d=>`<path d="${d}" stroke-width="2.8"/>`,small=(s,x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})">${s}</g>`;
const stride=man(27,7,'M25 14L23 24M23 24L33 24L36 32M23 24L16 30L8 29M25 14.5L33 18L37 13M25 14.5L17 17L13 23');
const tuck=man(31.5,19,'M28 23.5Q19 20.5 18 30M18 30L28.5 28L25 35.5M27.5 24.5L30 30.5'),star=man(24,36.5,'M24 30V21M24 21L15 12M24 21L33 12M24 29L14 30M24 29L34 30'),straight=man(24,7,'M24 14V26M24 26L22 41M24 26L26.5 41M23 15L17 23M25 15L31 23');
const tipped=(d,head)=>turn(d)+`<path d="${head}" fill="currentColor" stroke-width="1.5"/>`;
const ahead=tipped('M7 30A18.5 18.5 0 1 1 42 26','M37 26H47L42 34Z'),spin=tipped('M8 24C8 35 39 35 40 26','M35 26H45L40 18Z');
const gap=thing('M3 38H13V46M35 46V38H45'),step=thing('M3 20H13V44H45'),reach='M19 20L16 31M16 31L25 32L27 38M16 31L14 39L8 43';
export const pictos={
 kong:man(37,14,'M32 18L18 16M18 16L22 25L11 26M32 18.500L33 29')+thing('M23 45V33H42V45'),
 speed:man(17,9,'M19 15L24 25M24 25L34 21L43 23M24 25L33 29L40 28M19 16L14 27M19 16L29 13')+thing('M7 31H22M14.500 31V45'),
 jump:stride+thing('M14 38H34M18 38V45M30 38V45'),
 dash:man(16,9,'M18 15L21 26M21 26L32 24L43 21M18 16L12 28')+thing('M8 45V33H29V45'),
 slide:man(12,23,'M15 29L24 37M24 37L34 35L43 38M24 37L30 28L36 34M15 30L10 38')+thing('M8 9H43M8 9V15M43 9V15M5 44H44'),
 climb:man(21,13,reach+'M19 20.500L26 17L33 15')+thing('M35 45V16H46'),
 deck:man(21,14,reach+'M19 20.500L25 16L31 12')+thing('M30 10H46M41 10V45'),
 tictac:small(stride,-2,0,.92)+thing('M34 4V44M41 4V44M34 14H41M34 25H41M34 36H41'),
 double:small(stride,2,-1,.78)+thing('M4 28V45M12 28V45M34 5V22M42 5V22')+gap,
 wallrun:small(stride,3,2,.8)+thing('M3 4H45M3 44H45M10 4V9M24 4V9M38 4V9M10 39V44M24 39V44M38 39V44'),
 runup:man(20,12,'M19 18L17 28M17 28L27 25L30 32M17 28L16 37L10 42M19 18.500L27 13L29 6')+thing('M35 46V4H46'),
 dyno:man(17,17,'M16 23L14 32M14 32L22 36L20 43M14 32L9 38L5 45M16 23.500L24 17L28 9')+thing('M36 46V6H46M36 27H30'),
 pop:man(35,9,'M31 14L20 16M20 16L27 21L22 26M20 16L11 21L7 29M31 14.500L33 23')+thing('M27 45V27H37V45'),
 leap:stride+gap,down:man(29,8,'M27 14L25 24M25 24L33 27L30 35M25 24L28 31L22 36M27 15L36 11M27 15L19 9')+step,
 air:small(tuck+ahead+tipped('M40.500 33A18.500 18.500 0 0 1 14 38','M17 43L11 34L20 34Z'),1,-1,.96),flip:tuck+ahead,gainer:small(tuck+ahead,48,0,'-1 1'),sideflip:star+ahead,
 twist:straight+spin,leapflip:small(tuck+ahead,7,-1,.72)+gap,dropflip:small(tuck+ahead,13,3,.72)+step,droptwist:small(straight+spin,13,3,.74)+step
};
