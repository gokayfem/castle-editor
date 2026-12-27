import { C, S } from '../render/common.glsl.js';
import { defineStyle, DEFAULT } from '../kit/parts.js';
import * as K from '../kit/lib.js';
import { LIB } from './_glsl.js';
import { ALIB, ASKY, ASHADE, INK, ribs, shoreRuns, besideWall, quay, sprig, lightPane } from './_a_lib.js';
const { M, TAU, PI, clamp, mix, rng } = K;

// ---- the painted valley behind the castle. Positions are read off a 1000 px sheet, y down, horizon at 290.
const U = 39.53, HY = 290, f1 = x => { const s = (+x).toFixed(4); return s; }, V = a => `vec${a.length}(${a.map(f1).join(',')})`, X = x => (x - 500) / U, Y = y => (HY - y) / U;
// [peak x, peak y, half-width left, right, steepness], pattern (0 combed, 1 scrollwork, 2 rock, 3 gold), line spacing, edge band width, [ground, line, edge], swirl centre
const HILLS = [
  [75, 150, 85, 105, 1.6, 2, .3, 0, '#8f8894', '#6f687c', '#6f687c', 75, 150], [455, 168, 85, 95, .9, 0, .2, 0, '#6780ac', '#93a0c4', '#5a6590', 455, 100], [580, 206, 90, 90, .7, 0, .2, 0, '#5876aa', '#8d9cc4', '#8d9cc4', 580, 120], [760, 163, 90, 90, .8, 0, .18, 0, '#8f9a7d', '#7a876c', '#6f7a60', 760, 60], [1130, 170, 130, 130, 1.4, 2, .3, 0, '#87819a', '#6b6580', '#6b6580', 1130, 150], [-130, 160, 120, 120, 1.4, 0, .2, .2, '#5f8170', '#b9c4a0', '#40579c', -100, 230],
  [318, 103, 125, 82, 2.3, 4, .17, 0, '#54755f', '#b7bd92', '#3a4c92', 325, 165], [20, 198, 100, 110, 1.7, 0, .22, 0, '#2f5098', '#5f7fbe', '#4467ac', 10, 130], [735, 205, 130, 130, 1.0, 0, .17, 0, '#83a08d', '#b9c7a8', '#6c8a77', 690, 250], [925, 103, 125, 85, 2.0, 5, .3, 0, '#cfbd9c', '#f0e4ca', '#4b62a8', 805, 228], [975, 165, 65, 100, 2.0, 1, .5, .12, '#4a6cb0', '#c9c6b0', '#b08a45', 960, 200],
  [285, 183, 150, 150, 1.5, 1, .34, .10, '#31549c', '#c2ab74', '#b48b45', 300, 230], [300, 206, 118, 92, 1.75, 0, .13, .10, '#9c4530', '#d3a468', '#b98f45', 330, 250], [300, 243, 150, 120, 1.35, 0, .16, .06, '#8ea084', '#c9cba6', '#b79a5e', 333, 290], [430, 312, 70, 60, 1.6, 3, .2, 0, '#a98246', '#c9a05a', '#8a6630', 430, 330], [1140, 310, 140, 140, 1.0, 0, .17, .2, '#7fa08c', '#c4cfae', '#b48b45', 1150, 360],
  [935, 238, 150, 130, 1.25, 6, .4, .06, '#a3432c', '#d08a5a', '#b98f45', 930, 270], [965, 278, 165, 120, 1.05, 0, .13, .05, '#7ea692', '#cfd8b8', '#c3aa6a', 838, 335], [-150, 320, 140, 140, 1.0, 1, .4, .2, '#31549c', '#c2ab74', '#b48b45', -150, 330], [55, 288, 110, 135, 1.0, 1, .34, .26, '#3a5a9e', '#c7b07a', '#ae843f', 90, 320], [900, 335, 70, 90, 1.4, 3, .2, 0, '#b38a45', '#d4ab62', '#8a6630', 900, 350], [965, 312, 65, 90, 1.1, 0, .11, .04, '#a58a64', '#e0cfa8', '#b98f45', 965, 345],
  [40, 326, 135, 130, 1.05, 0, .17, .05, '#6d9c86', '#bccaa4', '#c3aa6a', 60, 290], [895, 380, 75, 65, 1.5, 0, .4, .05, '#33664f', '#4d8066', '#8a9a5e', 895, 300], [990, 372, 55, 90, 1.9, 2, .3, .32, '#8d8790', '#6d6872', '#b48b45', 990, 370], [35, 396, 95, 78, 1.7, 0, .15, .06, '#93402f', '#cf9464', '#b98f45', 62, 462], [878, 438, 48, 48, 1.7, 0, .11, .05, '#933c30', '#cf9464', '#b98f45', 880, 500],
  [28, 508, 90, 110, .85, 0, .13, .08, '#8d9474', '#dccfa6', '#b48b45', 5, 545], [990, 487, 72, 90, 1.05, 0, .12, .10, '#b39a76', '#e9dcbc', '#b48b45', 1000, 535], [-160, 470, 130, 130, .9, 0, .15, .1, '#93402f', '#cf9464', '#b98f45', -160, 520], [1160, 470, 120, 120, .9, 0, .15, .1, '#6d9c86', '#bccaa4', '#c3aa6a', 1160, 520]];
const BANK = [[-245, 600], [0, 598], [90, 560], [122, 535], [168, 455], [205, 420], [305, 385], [440, 345], [505, 320], [535, 289], [600, 287], [720, 343], [795, 385], [826, 440], [878, 486], [905, 530], [1000, 560], [1245, 600]];
// [base x, base y, size, kind] kind 0 dark tree, 1 teal, 2 gold, 3 cypress
const TREES = [[25, 300, 34, 0], [100, 280, 26, 1], [66, 285, 30, 3], [45, 305, 22, 2], [205, 340, 32, 1], [172, 312, 22, 0], [190, 345, 18, 2], [82, 420, 34, 0], [120, 445, 26, 1], [15, 500, 40, 1], [62, 520, 38, 2], [100, 520, 34, 0], [30, 525, 30, 0], [410, 285, 20, 0], [430, 215, 12, 3], [475, 240, 10, 3], [490, 255, 12, 0], [795, 300, 24, 1], [820, 292, 16, 0], [905, 262, 16, 1], [972, 268, 18, 1], [945, 262, 13, 2], [930, 392, 32, 3], [958, 388, 38, 3], [920, 505, 32, 2], [968, 505, 34, 0], [850, 430, 18, 0], [455, 312, 14, 1], [1090, 330, 30, 0], [1180, 420, 34, 1], [-60, 420, 34, 0], [-120, 300, 28, 1], [-180, 430, 30, 3]];
const arr = (t, n, rows) => `const ${t} ${n}[${rows.length}]=${t}[${rows.length}](${rows.join(',')});`;
// The sheet closes on itself every PER units. Each of its NB columns lists only the hills (front first) and trees that can show there.
const PER = 1490 / U, NB = 30, wrapJ = x => x - PER * Math.floor(x / PER + .5);
const bankJ = x => { x = wrapJ(x); for (let i = 0; i < BANK.length - 1; i++) { const a = X(BANK[i][0]), b = X(BANK[i + 1][0]); if (x >= a && x < b) return Math.min(Y(BANK[i][1]), Y(BANK[i + 1][1])); } return Y(600); };
const topJ = (h, x) => { const d = wrapJ(x - X(h[0])), l = d / ((d < 0 ? h[2] : h[3]) / U); return Y(h[1]) - h[4] * l * l / (1 + .42 * Math.abs(l)) + .06; };
const cols = Array.from({ length: NB }, (_, b) => { const xs = Array.from({ length: 9 }, (_, i) => (-.5 + (b + i / 8) / NB) * PER); let L = HILLS.map((h, i) => i).reverse().filter(i => xs.some(x => topJ(HILLS[i], x) > bankJ(x) - .15)); L = L.filter((i, j) => !xs.every(x => L.slice(0, j).some(k => topJ(HILLS[k], x) > topJ(HILLS[i], x) + .15))); return { h: L, t: TREES.map((t, i) => i).filter(i => xs.some(x => Math.abs(wrapJ(x - X(TREES[i][0]))) < TREES[i][2] / U * 1.15 + PER / NB / 16)) }; });
const NH = Math.max(...cols.map(c => c.h.length)), NT = Math.max(...cols.map(c => c.t.length)), ints = (k, n) => cols.flatMap(c => Array.from({ length: n }, (_, i) => c[k][i] ?? -1));
const VALE = `
${arr('vec4', 'HA', HILLS.map(h => V([X(h[0]), Y(h[1]), h[2] / U, h[3] / U])))}
${arr('vec4', 'HB', HILLS.map(h => V([h[4], h[5], h[6], h[7]])))}
${arr('vec2', 'HS', HILLS.map(h => V([X(h[11]), Y(h[12])])))}
${arr('vec3', 'HC', HILLS.map(h => C(h[8])))}
${arr('vec3', 'HL', HILLS.map(h => C(h[9])))}
${arr('vec3', 'HE', HILLS.map(h => C(h[10])))}
${arr('vec2', 'BK', BANK.map(b => V([X(b[0]), Y(b[1])])))}
${arr('vec4', 'TR', TREES.map(t => V([X(t[0]), Y(t[1]), t[2] / U, t[3]])))}
${arr('int', 'HI', ints('h', NH))}
${arr('int', 'TI', ints('t', NT))}
const float PER=${f1(PER)};
float wrapx(float x){return x-PER*floor(x/PER+.5);}
/// how much the valley is enlarged: from high up it is a map behind the castle, from low down it stands up as scenery
float valeK(){return smoothstep(.54,.32,(uCam.y-3.8)/uFocus);}
/// screen to sheet. Above the horizon the zoom is even, below it the ground is laid back
vec2 valeQ(vec2 uv){vec2 q=(uv-vec2(.5,uView.y))*uView.z*vec2(uView.w,1.);float k=valeK(),a=1./(1.+.75*k),b=1.+.10*k;float sp=.9*(log(1.+exp((q.y+.6)/.9))-1.0776);return vec2(q.x*a-(uView.x+.7854)*${f1(PER / Math.PI)},q.y>12.?a*q.y+(a-b)*(.6-.97):b*q.y+(a-b)*sp);}
/// height of the river bank over the horizon line at x
float bank(float x){x=wrapx(x);float r=BK[0].y;for(int i=0;i<${BANK.length - 1};i++)if(x>=BK[i].x&&x<BK[i+1].x)r=mix(BK[i].y,BK[i+1].y,smoothstep(0.,1.,(x-BK[i].x)/(BK[i+1].x-BK[i].x)));return r+.10*(nz(vec2(x*1.7,3.))-.5)*smoothstep(PER*.5,PER*.5-1.5,abs(x));}
/// vine scroll: alternating spirals with leaf lobes on the outside. unit cells
float vine(vec2 p,float sd){p.y+=.12*sin(p.x*3.14);vec2 id=floor(p),f=fract(p)-.5;f.y*=mod(id.x+id.y,2.)<.5?1.:-1.;f.x*=hash12(id+sd)<.35?-1.:1.;float r=length(f),a=atan(f.y,f.x);float t=r/.205-a/TAU;float l=smoothstep(.13,.05,abs(fract(t)-.5)*mix(1.,1.7,r))*smoothstep(.47,.43,r);float lobe=smoothstep(.05,.0,abs(r-.40)-.06*max(0.,cos(a*5.+1.)))*step(.2,cos(a*5.+1.));float dotc=smoothstep(.07,.045,r);return max(l,max(lobe,dotc));}
float hillTop(int i,float x){float d=wrapx(x-HA[i].x);float l=d<0.?d/HA[i].z:d/HA[i].w;return HA[i].y-HB[i].x*l*l/(1.+.42*abs(l))+.05*sin(d*2.3+float(i)*2.);}
vec3 leafGold(vec2 q){vec3 c=goldLeaf(q*.32+2.)*.92;return c*mix(vec3(.80,.72,.62),vec3(1.14,1.10,1.06),smoothstep(.30,.68,nz(q*.13+4.)));}
/// whirlpool: turns the plane about c, hard at the middle and not at all beyond R
vec2 twirl(vec2 p,vec2 c,float R,float A){vec2 d=p-c;float r=dot(d,d)/(R*R);return r>4.?p:c+rot(A*exp(-1.9*r))*d;}
/// punched and stippled gold sky. q: skyQ
vec3 goldSky(vec2 q){q.x=wrap96(q.x);
 float g1=fb(vec2(q.x*.6667,q.y*.7)),gr=pnz2(q,6.,6.),g3=pnz2(q,16.,16.),big=pnz(q,.167,.17)*.6+pnz(q+vec2(3.,9.),.333,.3)*.4;vec3 c=mix(${C('#a67a35')},${C('#d3a552')},smoothstep(.3,.62,g1*.45+gr*.3+g3*.25));c=mix(c,${C('#f3d795')},smoothstep(.5,.8,g1*.35+gr*.25+g3*.4)*.7);c*=mix(vec3(.78,.70,.58),vec3(1.10,1.07,1.02),smoothstep(.34,.62,big+.05*(gr-.5)));
 c*=1.-.16*smoothstep(.012,.0,abs(pnz(q+vec2(0.,7.),.667,.7)-.5))*step(.5,pnz2(q,.5,.5));
 // punched dots drift in swarms, a few of them inlaid with lapis
 vec4 vv=voroP(q*vec2(2.75,2.75),264.);float h=hash12(vv.zw+3.),r=.13+.16*h,sw=pnz(q,.33,.42);float dn=smoothstep(.10,.0,abs(sw-.52)-.035)+smoothstep(.62,.72,pnz2(q,.33,.5));float on=step(hash12(vv.zw+7.),dn*.95);
 c=mix(c,${C('#f3d190')},smoothstep(.05,.015,abs(length(vec2(vv.x))-r-.035))*on*.5);c=mix(c,h<.12?${C('#2b3560')}:mix(${C('#7a4d1e')},${C('#a8742f')},hash12(vv.zw+1.)),smoothstep(r+.05,r-.05,vv.x)*on);
 vec2 g2=q*.625;vec2 i2=floor(g2);i2.x=mod(i2.x,60.);vec2 h2=hash22(i2+40.),f2=fract(g2)-.5-(h2-.5)*.7;c=mix(c,h2.x<.75?${C('#26305c')}:${C('#8a3a26')},smoothstep(.078,.05,length(f2))*step(hash12(i2+3.),.5));
 // engraved suns
 for(int i=0;i<2;i++)for(int j=0;j<2;j++){vec2 cs=vec2(4.8,3.6);vec2 id3=floor(q/cs-.5)+vec2(i,j),ih=vec2(mod(id3.x,20.),id3.y);if(hash12(ih+5.)<.42)continue;vec2 o=(id3+.5+(hash22(ih+11.)-.5)*.5)*cs,d3=q-o;float r3=length(d3),a3=atan(d3.y,d3.x)*38./TAU;float ln=.5+1.35*hash11(floor(a3)+ih.x*3.);float w=abs(fract(a3)-.5)*r3*TAU/38.;float ray=smoothstep(.026,.006,w)*smoothstep(ln,ln*.6,r3)*step(.2,r3);c=mix(c,${C('#fbe3a8')},ray*.7);c=mix(c,${C('#26305c')},smoothstep(.09,.065,r3));}
 return c;}
/// one tree. d in tree heights from its foot, kd kind. rgb and coverage
vec4 tree(vec2 d,float kd,float sd){
 if(kd>2.5){float t=d.y/2.4;float wd=.30*pow(sat(sin(3.14*sat(t*.9+.09))),.8)*(1.-.35*t)+.05*(nz2(d*vec2(9.,5.)+sd)-.5)-abs(d.x);float m=step(0.,t)*step(t,1.)*smoothstep(.0,.03,wd);float sh=nz2(vec2(d.x*9.+d.y*.8,d.y*2.)+sd);vec3 c=mix(${C('#10241f')},${C('#3c5a45')},smoothstep(.4,.72,sh+.12*step(d.x,0.)));return vec4(mix(c,${C('#a98f4d')},smoothstep(.70,.76,sh)*.6),m);}
 vec2 o=d-vec2(0.,1.08);float e=-1.,lt=0.;for(int k=0;k<7;k++){float a=float(k)*1.0472+sd;vec2 c=k==6?vec2(-.05,-.12):vec2(cos(a)*.52,sin(a)*.46);float r=(k==6?.42:.34+.12*hash11(float(k)+sd*7.)),l=length(o-c);float q=r-l;if(q>e-.10*step(c.y,0.)){e=max(e,q);if(q>-.06)lt=dot(o-c,vec2(-.5,.8))/r;}}
 e+=.09*(nz2(d*6.5+sd)-.5);float m=smoothstep(-.02,.02,e);vec4 lf=voro(d*8.+sd*3.);float leaf=smoothstep(.52,.30,lf.x)*step(hash12(lf.zw),.30+.6*sat(lt+.15));
 vec3 c0=kd<.5?${C('#152b2b')}:kd<1.5?${C('#2b4648')}:${C('#5d4722')},c1=kd<.5?${C('#33524a')}:kd<1.5?${C('#5d7a72')}:${C('#977335')},c2=kd<.5?${C('#74895f')}:kd<1.5?${C('#a3b397')}:${C('#dcbb6c')};
 vec3 c=mix(c0,c1,smoothstep(-.5,.6,lt));c=mix(c,c2,leaf*.75);c=mix(c,c0*.7,smoothstep(.07,.0,e)*.5);
 float tr=smoothstep(.02,.0,abs(d.x+.10*sin(d.y*4.+sd))-.045-.07*smoothstep(.2,.0,d.y));tr=max(tr,smoothstep(.02,.0,abs(abs(d.x)-(d.y-.35)*.6)-.03)*step(.35,d.y))*step(d.y,1.)*step(0.,d.y);
 return m>.5?vec4(c,m):vec4(mix(${C('#2c211b')},c,m),max(m,tr));}
/// the valley: rgb and coverage. q in sheet units, origin at the river's vanishing point
vec4 vale(vec2 q){float X=wrapx(q.x),by=bank(X);if(q.y<by-.02||q.y>6.2)return vec4(0);int col=int(clamp((X/PER+.5)*${NB}.,0.,${NB - 1}.)),k=-1;float dy=0.;
 for(int j=0;j<${NH};j++){int i=HI[col*${NH}+j];if(i<0)break;dy=hillTop(i,X)-q.y;if(dy>0.){k=i;break;}}
 vec4 R=vec4(0);if(k>=0){q.x=HA[k].x+wrapx(X-HA[k].x);float pt=HB[k].y,sp=HB[k].z,eb=HB[k].w;vec2 s=q-HS[k];float sr=length(s*vec2(1.,1.25)),sw=exp(-sr*sr/3.0);float mot=nz(q*1.1+float(k)*3.)*.6+nz2(q*5.)*.4;vec3 A=HC[k]*mix(.74,1.2,smoothstep(.28,.72,mot)),L=HL[k],c=A;const vec3 GD=${C('#c99c4c')};
  A=mix(A,HL[k],.20*smoothstep(.9,.0,dy));A*=mix(1.,.72,smoothstep(.5,2.4,dy));c=A;
  // combed ground: contour lines that wind up into a spiral
  float v=mix(dy,sr*.8,sw)+atan(s.y,s.x)/TAU*sp*2.;v+=.12*(nz(q*.8)-.5);float pc=max(sw*.95,smoothstep(.34,.56,nz(vec2(dy*1.6+3.,q.x*.45)))),lw=.05+.13*nz2(vec2(floor(v/sp),dy*.9)+q*.35);float ln=smoothstep(lw+.07,lw,abs(fract(v/sp)-.5))*pc,g4=step(mod(floor(v/sp),4.),.5);
  if(pt<.5)c=mix(c,mix(L,GD,g4*.8),ln*.72);
  else if(pt<1.5){c=mix(c,mix(L,GD,.5),vine(vec2(q.x,dy)*(.47/sp),float(k))*.8);}
  else if(pt<2.5){float n=fb(vec2(q.x*.9+dy*.5,q.y*.35));c=A*mix(.66,1.25,smoothstep(.42,.54,n));c=mix(c,L*.7,smoothstep(.03,.0,abs(n-.48))*.6);c=mix(c,L*1.35,smoothstep(.5,.0,abs(n-.60)-.02)*.12);}
  else if(pt<3.5)c=leafGold(q*1.3);
  else if(pt<4.5){ // the great green hill: a cameo of gold scrollwork held by ribbons that pour down its far side
   vec2 e=vec2(s.x*.86+.12*s.y,s.y*.74);float r=length(e)-1.36-.10*sin(atan(e.y,e.x)*5.);vec2 tq=twirl(twirl(q,HS[k]+vec2(-.75,-.55),1.0,4.2),HS[k]+vec2(.55,.45),1.1,-4.4);float tv=vine(q*1.25+vec2(.2,.35),2.);
   vec3 in0=mix(HC[k]*mix(.62,.95,mot),mix(L,GD,.65),max(tv*.75,smoothstep(.12,.03,abs(fract(tq.x*2.6+tq.y*1.3)-.5))*.55));c=mix(in0,mix(A,L,ln*.65),smoothstep(-.02,.02,r));c=mix(c,GD*1.1,smoothstep(.07,.03,abs(r)));
   float o=dy+1.75*(1.-smoothstep(-1.1,1.35,s.x))-.12*sin(q.y*1.7);vec3 rb=o<.26?${C('#8b8794')}:o<.34?GD:o<.86?${C('#35549c')}*mix(.75,1.25,mot):o<.94?GD:o<1.22?${C('#25406f')}:GD;if(o>.34&&o<.86)rb=mix(rb,${C('#8ea4cc')},smoothstep(.16,.05,abs(fract(o*8.)-.5))*.4);c=mix(c,rb,smoothstep(1.30,1.27,o));}
  else if(pt<5.5){ // the painted mountain: streams of cream, gold and lapis drawn into whirls
   vec2 b0=vec2(${f1(X(800))},${f1(Y(236))}),b1=vec2(${f1(X(882))},${f1(Y(192))}),b2=vec2(${f1(X(944))},${f1(Y(128))}),b3=vec2(${f1(X(842))},${f1(Y(290))});vec2 p=twirl(twirl(twirl(twirl(q,b0,1.55,5.6),b1,.85,-5.4),b2,1.0,3.6),b3,.8,-3.8);
   float u=dot(p,vec2(.86,-.50))+.22*sin(dot(p,vec2(.5,.86))*1.1+1.)+.04*(nz(q*2.)-.5);float b=u*2.5+40.,id=floor(b),f=fract(b),h=mod(id,9.);
   vec3 w=h<.5?${C('#ece0c6')}:h<1.5?${C('#cf9f4c')}:h<2.5?${C('#e6d6b8')}:h<3.5?${C('#9db3ba')}:h<4.5?${C('#f0e6d0')}:h<5.5?${C('#5b7cb4')}:h<6.5?${C('#e9dcc0')}:h<7.5?${C('#d9b878')}:${C('#dccdb0')};
   w*=mix(.84,1.1,mot);c=mix(w,w*vec3(.80,.74,.66),smoothstep(.16,.04,abs(fract(f*4.)-.5))*.55);c=mix(c,GD*.9,smoothstep(.09,.03,min(f,1.-f)));
   float d5=dy+1.6*(1.-smoothstep(-1.2,1.5,s.x-HA[k].x+HS[k].x));float cr=dy+1.2*(1.-smoothstep(-.2,1.7,q.x-HA[k].x));vec3 e5=cr<.30?${C('#35549c')}:cr<.38?GD:cr<.74?${C('#a5482f')}:cr<.82?GD:${C('#3f62a6')};if(cr<.74&&cr>.38)e5=mix(e5,${C('#dfae74')},smoothstep(.15,.05,abs(fract(cr*9.)-.5))*.6);c=mix(c,e5*mix(.8,1.15,mot),step(cr,1.05));}
  else {vec2 g=vec2(q.x*1.9,dy*1.9);vec2 f=fract(g)-.5;float fl=length(f)+.07*sin(atan(f.x,f.y)*5.);c=mix(c,L,smoothstep(.24,.18,fl)*step(hash12(floor(g)+2.),.6)*.9);}
  if(eb>.01){float e=smoothstep(eb+.02,eb-.02,dy);vec3 E=eb>.2&&pt!=2.?mix(HE[k]*mix(.8,1.2,mot),leafGold(q*1.2),step(HE[k].b,HE[k].r*.5)):HE[k];c=mix(c,E,e);c=mix(c,GD,smoothstep(.035,.01,abs(dy-eb))*step(.05,eb)*.9);}
  if(pt!=2.)c=mix(c,GD*1.05,smoothstep(.035,.015,abs(dy-.065))*.75*smoothstep(.3,.5,nz(q*.7+3.)));
  c*=mix(.9,1.,smoothstep(.0,.12,dy));c=mix(c,${C('#4d3a26')},smoothstep(.040,.012,dy)*.75);c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,.86)*.88;R=vec4(c,1.);}
 // sandy bank
 float b=q.y-by;if(k>=0){R.rgb=mix(R.rgb,mix(${C('#8a7650')},${C('#c9b283')},nz(q*3.)),smoothstep(.20,.12,b));R.rgb=mix(R.rgb,${C('#4a3a26')},smoothstep(.035,.0,b)*.6);}
 for(int j=0;j<${NT};j++){int i=TI[col*${NT}+j];if(i<0)break;vec2 d=vec2(wrapx(X-TR[i].x),q.y-TR[i].y)/TR[i].z;if(abs(d.x)>1.1||d.y<-.05||d.y>2.6)continue;vec4 t=tree(d,TR[i].w,float(i)*1.7);R=mix(R,vec4(t.rgb,1.),t.a);}
 return R;}
`;

const cone = (r, h) => K.conical(r, h, .13, .03);
/** Smooth cone whose loc counts scales: x around, y up the slope. */
const scaled = (g, pr, n, rows) => { g.set(M.ROOF, .5, 0); g.surf((u, v) => { const [r, y] = pr(v), a = -u * TAU; return [Math.sin(a) * r, y, Math.cos(a) * r]; }, 40, 14, { flip: true, loc: (u, v) => [u * n, rows * (1 - (1 - v) ** 1.25), 1] }); };

export default defineStyle({
  id: 'manuscript', n: 1, name: 'Gilded manuscript', blurb: 'Limestone and lapis on a page of gold leaf.', accent: '#e8b64c', chrome: { bg: '#e8d9bf', ink: '#3b2a1a', hi: '#2c3f8f' },
  sun: { az: -80, el: 44, color: '#ffeccb', int: 2, soft: .0011 }, amb: { sky: '#d8cbb4', gnd: '#9c8262', k: .8 }, exposure: 1, tone: 'none', horizon: 16.6,
  post: { ao: { r: .8, k: .9, tint: '#5a3f28' }, mirror: true },
  land: { rough: .14, wob: .5, dome: .12, tm: 1.75 },
  metrics: { slit: { shape: 'round', w: .26, h: .8 }, win: { shape: 'round', w: 1.05, h: 1.75 }, gate: { shape: 'round', w: 1.45, h: 2.6 }, gateH: 4.9, roofH: 3.2 },
  kit: {
    prof: t => 1 + .24 * (1 - clamp(t / .24)) ** 1.35, ringOut: 1.2, corbelN: 22, merlonN: 11, merlonH: .36, wallMerlonH: .36, drumR: .93, drumH: 1.22, niche: null, pilasters: false, stringcourse: true,
    merlon(g, w, h, d, c, i) { g.with({ p: [0, h / 2 - .02, 0] }, q => { q.set(M.WALL, .9 + .05 * K.hash(i, 3)); q.box(w * 1.12, h, d, { r: .025, jit: .01, seed: i * 2.1 }); }); },
    corbels(g, c) { const { R, H, k } = c, r = R * k.prof(1), ro = R * k.ringOut, d = ro - r; g.set(M.WALL, .5); g.lathe([[r - .02, H - .75], [r + .02, H - .42], [r + d * .5, H - .16], [ro - .05, H - .02]], { seg: 44, vy: true }); K.ring(g, k.corbelN, r, H - .36, (q, i) => { g.set(M.TRIM, K.hash(i, 3)); q.with({ p: [0, 0, d * .5] }, z => z.box(TAU * r / k.corbelN * .42, .66, d + .06, { r: .06, div: [0, 3, 0], seed: i, warp: s => { const t = clamp((s[1] + .33) / .56); s[2] = (s[2] + d * .5) * (.08 + .92 * t ** 1.3) - d * .5; } })); }); g.set(M.TRIM, .7); g.lathe([[r, H - .82], [r + .05, H - .77], [r, H - .72]], { seg: 44 }); },
    towerDeco(g, c) { const { R, H, k } = c; g.set(M.TRIM, .7); for (const [y, d, h] of [[H * .235, .07, .10], [H * .56, .045, .06]]) { const r = R * k.prof(y / H); g.lathe(K.fillet([[r - .03, y - h], [r + d, y - h * .3], [r + d, y + h * .3], [r - .03, y + h]], .02, 2), { seg: 44, vy: true }); } for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * TAU, P = K.sample(t => { const y = mix(H * .57, H - .8, t), r = R * k.prof(y / H) + .01; return [Math.sin(a) * r, y, Math.cos(a) * r]; }, 4); g.tube(P, .034, { seg: 5, sub: 1, cap: false }); } },
    drum(g, c) { const { R, H, k } = c, r = R * k.drumR, y = H + .04, h = k.drumH; g.set(M.WALL, .5); g.lathe([[r, y], [r, y + h]], { seg: 44, vy: true }); K.ring(g, 10, r, y + h * .52, q => { q.set(M.E, .1); q.box(.13, .3, .05, { r: .01 }); q.set(M.TRIM, .8); q.with({ p: [0, .19, .01] }, z => z.box(.22, .06, .08, { r: .015 })); }, .1); },
    roof(g, c) {
      const { R, H, k, kk } = c, y = H + k.drumH + .02, r = R * 1.03, h = c.m.roofH * kk, pr = cone(r, h); g.with({ p: [0, y, 0] }, q => {
        q.set(M.WALL, .5); q.lathe([[.02, -.02], [r * .97, -.04]], { seg: 28 }); scaled(q, pr, 20, 11);
        q.set(M.METAL, .5); q.lathe([[r - .05, -.06], [r + .035, -.03], [r + .045, .02], [r - .02, .07]], { seg: 44 }); ribs(q, pr, 6, .036, { off: .03, t1: .97, a0: -PI / 4 });
        for (let i = 0; i < 4; i++) q.with({ r: [0, -PI / 4 + (i + .5) * TAU / 4 + .06, 0] }, z => z.with({ p: [0, -.1, r * .98], s: 1.22 }, t => { // side turrets
          t.set(M.WALL, .5); t.lathe([[.02, -.24], [.12, -.08], [.155, .02], [.155, .56], [.19, .60]], { seg: 14, vy: true }); t.set(M.E, .1); t.with({ p: [0, .36, .15] }, w => w.box(.06, .2, .03, { r: .008 })); t.with({ p: [0, .6, 0] }, w => scaled(w, cone(.225, .8), 8, 6)); t.set(M.METAL, .5); t.lathe([[.18, .57], [.235, .60], [.2, .64]], { seg: 14 }); K.finial(t, [0, 1.32, 0], .36, .05); }));
        for (let i = 0; i < 4; i++) q.with({ r: [0, -PI / 4 + i * TAU / 4 + .36, 0] }, z => z.with({ p: [0, .02, r * .92], s: 1.18 }, t => { // gabled dormers
          t.set(M.WALL, .5); t.with({ p: [0, .3, -.14] }, w => w.box(.34, .62, .4, { r: .015 })); t.with({ p: [0, .6, -.32] }, w => w.extrude([[-.19, 0], [.19, 0], [0, .36]], .36, { bevel: .01, bs: 1 })); t.set(M.E, .1); t.with({ p: [0, .34, .06] }, w => w.box(.12, .32, .03, { r: .01 })); t.set(M.METAL, .5); for (const s of [1, -1]) t.tube([[s * .21, .58, .07], [0, .99, .07]], .024, { seg: 5, sub: 1 }); K.finial(t, [0, .96, .05], .24, .04); t.set(M.B, .3); for (const s of [1, -1]) t.with({ p: [s * .11, .80, -.16], r: [0, 0, -s * 1.08] }, w => w.box(.44, .02, .44, { r: .005, loc: [0, 0, 9] })); }));
      });
    },
    finial(g, c) { K.finial(g, [0, c.H + c.k.drumH + c.m.roofH * c.kk - .30, 0], .95, .16, { prof: [[1.05, 0], [.8, .1], [.42, .3], [.4, .34], [1, .42], [1, .50], [.35, .60], [.25, .7], [.55, .76], [.2, .84], [.02, 1]] }); },
    flag(g, c) { const y = c.H + c.k.drumH + c.m.roofH * c.kk + .5; K.flag(g, [0, y, 0], { pole: .62, w: 1.2, h: .4, dir: -.7, swallow: true, r: .025 }); },
    slit(g, c) { g.set(M.TRIM, .8); K.mould(g, { ...c.m.slit, tw: .08, td: .07 }); }, slitFill(g, c) { g.set(M.E, .1); K.pane(g, { shape: 'round', w: c.m.slit.w * 1.5, h: c.m.slit.h * 1.1 }); },
    winTrim(g, c) { const z = c.m.win; g.set(M.TRIM, .7); K.mould(g, { ...z, tw: .13, td: .1 }); K.mould(g, { ...z, w: z.w + .26, h: z.h + .13, tw: .07, td: .15 }); K.slab(g, z.w + .5, .12, .2, [0, -.06, .04], { r: .02 }); for (const s of [1, -1]) K.slab(g, .24, .1, .2, [s * (z.w / 2 + .12), z.h * .68, .03], { r: .02 }); },
    battlement(g, c, a, b, s) { DEFAULT.battlement(g, c, a, b, s); const n = Math.round((b - a) / .42); for (let i = 0; i < n; i++) { g.set(M.TRIM, K.hash(i, 6)); g.with({ p: [mix(a, b, (i + .5) / n), c.h - .53, s * (c.t / 2 + .02)] }, q => q.box(.16, .24, .16, { r: .03, taper: -.25 })); } if (s > 0) { g.set(M.B, .5); g.with({ p: [(a + b) / 2, c.h - .24, 0] }, q => q.box(b - a, .1, c.t - .5, { r: .01, loc: [(a + b) / 2, 0, 0] })); } },
    gatehouse(g, c, o) {
      DEFAULT.gatehouse(g, c, o); const { m } = c, w = m.gateW, T = m.gateT, H = m.gateH, L = w * .82, D = T * .74, hr = .98, y = H - .06; // small gabled roof between the parapets
      g.with({ p: [o.u, y, 0] }, q => {
        q.set(M.WALL, .9); for (const s of [1, -1]) q.with({ p: [s * L / 2, 0, 0], r: [0, s * PI / 2, 0] }, z => { z.set(M.WALL, .9); z.with({ p: [0, 0, -.09] }, t => t.extrude([[-D / 2, -.1], [D / 2, -.1], [D / 2, .1], [0, hr + .04], [-D / 2, .1]], .16, { bevel: .012, bs: 1 })); z.set(M.E, .1); z.with({ p: [0, .42, .085] }, t => t.box(.12, .26, .03, { r: .01 })); z.set(M.METAL, .5); for (const e of [1, -1]) z.tube([[e * (D / 2 + .03), .1, .03], [0, hr + .08, .03]], .035, { seg: 6, sub: 1 }); K.finial(z, [0, hr + .04, .02], .42, .06); });
        const a = Math.atan2(hr - .06, D / 2), l = Math.hypot(hr - .06, D / 2); for (const s of [1, -1]) q.with({ r: [0, s > 0 ? 0 : PI, 0] }, z => z.with({ p: [0, hr / 2 + .02, D / 4 + .01], r: [a, 0, 0] }, t => { t.set(M.B, .8); t.box(L - .04, .06, l + .08, { r: .01, loc: [0, 0, 0] }); })); q.set(M.METAL, .5); q.tube([[-L / 2, hr + .05, 0], [L / 2, hr + .05, 0]], .04, { seg: 6, sub: 1 });
      });
      for (const s of [1, -1]) for (const e of [1, -1]) for (let i = 0; i < 2; i++) { g.set(M.TRIM, .5); g.with({ p: [o.u + e * (w / 2 - .22 - i * .28), H - .62, s * (T / 2 + .06)] }, q => q.box(.2, .38, .22, { r: .05, taper: -.3 })); }
    },
    gateTrim(g, c) { const z = c.m.gate; g.set(M.TRIM, .6); K.arch(g, { ...z, tw: .2, td: .14, len: .3, seed: 4, key: true }); K.mould(g, { ...z, w: z.w + .46, h: z.h + .23, tw: .09, td: .24 }); K.mould(g, { ...z, w: z.w + .1, h: z.h + .05, tw: .07, td: .22 }); for (const s of [1, -1]) { K.slab(g, .36, .13, .3, [s * (z.w / 2 + .16), z.h * .68, .06], { r: .03 }); K.slab(g, .38, .3, .3, [s * (z.w / 2 + .16), .12, .06], { r: .03 }); } },
    railH: .36, bargeMat: M.METAL,
    deck(g, c) { DEFAULT.deck(g, c); g.set(M.B, .2); g.with({ p: [0, .062, .55] }, q => q.box(c.w * .62, .02, 1.7, { r: .004, loc: [0, 0, 0] })); },
    bridgeDeco(g, c) { const { L, w } = c; for (const s of [1, -1]) { g.set(M.METAL, .5); K.finial(g, [s * (w / 2 - .11), .62, L - .25], .3, .07); } },
    landing: null,
    turfOpt: { droop: .2, out: .1, drip: .7 }, cliffOpt: { w: [.35, 1.5], flare: .3, bevel: .035, round: .2, out: .22, jz: .75, drop: .55, split: .5, jit: .03 }, boulderOpt: null,
    cliff(g, c, loop, y1) {
      const { land, plan, k } = c, by = besideWall(land, plan, .7, 4.4); for (const run of shoreRuns(loop, by)) { if (!run.on) { g.set(M.ROCK, .5, land.isIslet(run[0].x, run[0].z) ? 0 : .3); K.columns(g, run, { y1, ...k.cliffOpt }); continue; }
        g.set(M.A, .5); const V = [[.02, .02], [.14, -.12], [.26, -.7], [.42, -1.5], [.60, y1]]; quay(g, run, V); }
    },
    dress(g, c) {
      const { land, plan } = c; c.k.rimTufts(g, c, { s: .7, skip: .5 });
      K.scatter(land, .55, 1, (x, z, d, f, r) => { if (d > -.18 || f < .08 || c.onPath(x, z)) return; if (r() < .5) K.tuft(g, [x, land.top(x, z), z], r.range(.13, .28), 7, r); });
      K.scatter(land, .95, 3, (x, z, d, f, r) => { if (d > -.35 || f < .2 || c.onPath(x, z, .1)) return; if (r() < .45) { const n = 1 + Math.floor(r() * 3); for (let i = 0; i < n; i++) K.flower(g, [x + r.range(-.2, .2), land.top(x, z), z + r.range(-.2, .2)], r.range(.2, .36), r.range(.06, .1), { R: r, petals: 5, tint: r(), eyeMat: M.METAL }); } });
      const ok = (x, z) => land.d(x, z) < -.25 && !c.onPath(x, z, .35); // tall page-border foliage against the masonry, on the side that faces out
      plan.s.towers.forEach((t, i) => { const r = rng(i + 7), q = plan.tr(t); for (const [a, h] of [[-1.75, 2.3], [-.15, 1.2], [.75, 2.2], [2.5, 1.7]]) { const x = t.x + Math.sin(a) * q * 1.42, z = t.z + Math.cos(a) * q * 1.42; if (ok(x, z)) sprig(g, [x, land.top(x, z) - .03, z], h, clamp(a, -1.2, .4), r, { stems: h > 1.5 ? 4 : 3, leaf: .5, lw: .8, gap: .24, size: .2 }); } });
      const T = new Map(plan.s.towers.map(t => [t.id, t])); plan.s.walls.forEach((w, j) => { const a = T.get(w.a), b = T.get(w.b), l = Math.hypot(b.x - a.x, b.z - a.z), ex = (b.x - a.x) / l, ez = (b.z - a.z) / l, r = rng(j + 40), s = -ez * 0 + ex > 0 || (Math.abs(ex) < .01 && ez < 0) ? 1 : -1; for (const u of [.24, .40, .62, .78]) { const x = mix(a.x, b.x, u) - ez * s * .95, z = mix(a.z, b.z, u) + ex * s * .95; if (ok(x, z)) sprig(g, [x, land.top(x, z) - .03, z], r.range(1.3, 2.1), Math.atan2(-ez * s, ex * s), r, { stems: 3, leaf: .46, lw: .8, gap: .23, size: .19 }); } });
    },
  },
  glsl: {
    lib: LIB + ALIB + ASKY + VALE,
    sky: `vec3 sky(vec3 rd,vec2 uv){if(uv.x<-.5){float y=max(rd.y,0.);return mix(${C('#8f7a50')},${C('#d3a95c')},sqrt(y));}vec4 v=vale(valeQ(uv));return v.a>.99?v.rgb:mix(goldSky(skyQ(uv)),v.rgb,v.a);}`,
    surface: `
vec3 ashl(P p,inout S s,float show){vec4 b=bricks(p.l.xy,vec2(.62,.30),.6);float n=nz3(p.w*1.1,p.gn),n2=nz2(p.l.xy*1.6);vec3 c=mix(${C('#dccbb2')},${C('#f3e6d4')},sat(n*.8+b.y*.35));c=mix(c,${C('#cfae86')},smoothstep(.60,.78,n2)*.45);float k=mix(show,1.,smoothstep(1.7,.6,p.w.y))*smoothstep(.22,.5,nz(p.l.xy*.8+6.));c=mix(c,${C('#a98863')},smoothstep(.020,.004,b.x)*k*.75);c*=mix(1.,mix(.94,1.05,b.y),k);s.h=b.x*.02;return c;}
/// lapis tiles with gold ones let in
vec3 lapis(vec2 q,float gold){vec2 g=vec2(q.x/.17,q.y/.26);g.x+=0.;vec2 id=floor(g),f=fract(g);float h=hash12(id);vec3 c=mix(${C('#232c63')},${C('#4557a0')},h*.7+.3*nz2(q*9.));c=mix(c,mix(${C('#a9782f')},${C('#dcb060')},nz2(q*14.)),step(1.-gold,hash12(id+9.)));return mix(c,${C('#161b3d')},smoothstep(.10,.03,min(min(f.x,1.-f.x)*.8,min(f.y,1.-f.y)))*.8);}
/// painted cliff: fans at the water, scrollwork above, gilded outlines between
vec3 panel(vec2 p){float w=2.9;float id=floor(p.x/w);vec2 f=vec2(p.x-(id+.5)*w,p.y+2.35);float h=hash11(id+3.),R=1.30+.25*h;float r=length(f*vec2(1.,.95));vec3 cr=${C('#d9c4a0')},gd=mix(${C('#96692a')},${C('#dcb163')},nz2(p*9.));vec3 a=h<.33?${C('#3c4d8c')}:h<.62?${C('#6d8a78')}:h<.8?${C('#8a7f7c')}:${C('#4d6f69')};
 vec3 c=a*mix(.8,1.15,nz(p*3.));c=mix(c,h<.33?${C('#d0b06c')}:${C('#d8c6a2')},vine(p*1.35+vec2(h*3.,.2),h*9.)*.85);
 // second arch springing between the fans
 float id2=floor(p.x/w+.5);vec2 f2=vec2(p.x-id2*w,p.y+.85);float r2=length(f2*vec2(1.,1.1)),h2=hash11(id2+17.);if(r2<.62){c=(h2<.5?${C('#9a4632')}:h2<.75?${C('#40518f')}:${C('#b88d48')})*mix(.85,1.15,nz(p*4.));c=mix(c,${C('#d9ba7a')},smoothstep(.2,.08,abs(fract(r2/.15)-.5))*.7);}c=mix(c,gd,smoothstep(.045,.02,abs(r2-.62)));
 if(r<R){float an=atan(f.x,f.y)*7.;float fan=abs(fract(an)-.5);vec3 b=h<.4?gd:h<.7?${C('#b7a07a')}:${C('#8c8078')};c=b*mix(.86,1.1,nz(p*3.+4.));float ra=fract(r/.22);c=mix(c,h<.4?${C('#6b4a1c')}:cr,(r>.46&&r<R-.3?smoothstep(.12,.04,abs(fan-.42)):smoothstep(.22,.1,abs(ra-.5)))*.7);}
 c=mix(c,gd,smoothstep(.055,.03,abs(r-R)));c=mix(c,${C('#5a3c20')},smoothstep(.02,.005,abs(abs(r-R)-.05))*.6);c=mix(c,gd,smoothstep(.10,.06,abs(p.y+.12)));return c;}
void surface(P p,inout S s){vec3 w=p.w;float n=nz3(w*1.4,p.gn);
 if(p.m==M_WALL){s.alb=ashl(p,s,.35);s.alb*=mix(vec3(1),vec3(.62,.54,.46),smoothstep(.08,.45,p.aux));}
 else if(p.m==M_TRIM)s.alb=mix(${C('#d5c0a0')},${C('#f1e3cf')},sat(p.tint*.6+n*.5));
 else if(p.m==M_ROOF){float j=floor(p.l.y);vec2 q=vec2(fract(p.l.x+.5*mod(j,2.))-.5,fract(p.l.y));float e=length(vec2(q.x,(q.y-.52)*1.04))-.5;bool low=q.y<.5&&e>0.;vec2 id=vec2(floor(p.l.x+.5*mod(j,2.)+(low?.5:0.)),low?j-1.:j);float h=hash12(id+3.);vec3 c=mix(${C('#2a3570')},${C('#5063ab')},sat(h*.55+n*.5));c=mix(c,${C('#8391bd')},smoothstep(.58,.78,nz2(w.xz*4.+w.y*3.))*.45);c*=mix(1.12,.80,low?1.-e*2.:q.y);float ln=q.y<.52?smoothstep(.085,.035,abs(e)):0.;s.alb=mix(c,mix(${C('#9a6d2c')},${C('#e2b968')},nz2(w.xy*13.)),ln);s.h=low?0.:.02*(1.-q.y);s.ink=.45;}
 else if(p.m==M_WOOD){float g=nz(vec2((w.x+w.z)*8.,w.y*1.1));s.alb=mix(${C('#5a3a24')},${C('#96683f')},g);s.ink=.6;}
 else if(p.m==M_METAL)s.alb=${C('#c1913f')};
 else if(p.m==M_A)s.alb=panel(p.l.xy);
 else if(p.m==M_B)s.alb=p.tint<.3?mix(lapis(p.l.zx*vec2(1.,1.)+vec2(0.,3.),.0),mix(${C('#a9782f')},${C('#dcb060')},n),step(.48,fract(p.l.z*2.9))*step(.42,fract(p.l.x*3.6+.2))):lapis(p.l.xz,p.tint>.7?.26:.06);
 else if(p.m==M_E)s.alb=${C('#3a2a1e')};
 else if(p.m==M_PATH){vec4 b=bricks(vec2(p.l.x,p.l.z),vec2(.55,.36),.7);s.alb=mix(${C('#d3bd9c')},${C('#f2e4cf')},b.y*.7+n*.4);s.alb=mix(s.alb,${C('#a98863')},smoothstep(.022,.004,b.x)*.7);}
 else if(p.m==M_ROCK){float f=fb(tri2(w,p.gn)*1.1);s.alb=mix(${C('#a98f72')},${C('#dcc7a6')},smoothstep(.3,.7,f*.65+p.tint*.35));s.alb=mix(s.alb,${C('#8f7f76')},step(.66,p.tint)*.65);s.alb=mix(s.alb,${C('#b98d6c')},step(p.tint,.2)*.5);s.alb=mix(s.alb,s.alb*.62,smoothstep(.5,.0,w.y-uWater)*.6);vec2 cq=tri2(w,p.gn)*vec2(1.3,.5);float ck=voro(cq+nz2(cq*3.)*.3+p.tint*9.).y;s.alb=mix(s.alb,${C('#7d6248')},smoothstep(.035,.010,ck)*.6*step(.38,nz(cq*1.7+2.)));if(p.aux>.2&&p.aux<.4){float ed=p.l.y+1.05+.42*sin(p.l.x*1.35)+.2*sin(p.l.x*2.9+1.);float on=smoothstep(.44,.47,nz(vec2(p.l.x*.23+1.5,2.)));vec3 pn=panel(p.l.xy*vec2(.9,1.));pn=mix(pn,${C('#c79a4c')},smoothstep(.07,.04,abs(ed)));s.alb=mix(s.alb,pn*mix(.86,1.05,f),on*step(-.05,ed));}s.h=f*.09;}
 else if(p.m==M_GROUND){float f=fb(w.xz*1.2);s.alb=mix(${C('#828650')},${C('#b9b27c')},smoothstep(.28,.7,f));s.alb=mix(s.alb,${C('#667143')},smoothstep(.55,.7,nz2(w.xz*1.7))*.5);s.ink=mix(.25,1.,step(p.gn.y,.6));}
 else if(p.m==M_LEAF){if(p.l.z<1.5&&p.l.z>.5){s.alb=mix(${C('#5f7441')},${C('#a5ad68')},p.tint);s.ink=.1;}else{s.alb=mix(${C('#2f4b35')},${C('#74895a')},sat(p.tint*1.1));s.alb=mix(s.alb,${C('#cdc48e')},smoothstep(.06,.02,abs(p.l.x))*.6*step(1.5,p.l.z));s.ink=.2;}}
 else if(p.m==M_FLOWER){s.alb=p.tint<.45?${C('#b8412c')}:p.tint<.8?${C('#efd9c4')}:${C('#d99a86')};s.alb*=.85+.3*p.l.y;s.ink=.4;}
 else if(p.m==M_CLOTH)s.alb=mix(${C('#b23a22')},${C('#d4552f')},n);
 else if(p.m==M_TRUNK)s.alb=${C('#5f4a34')};
 else if(p.m==M_WATER){s.alb=vec3(1);s.ink=smoothstep(.1,.35,toHz());}
}`,
    shade: ASHADE + `
/// silver fish seen from above the page. p: x nose +1 .. tail -1. rgba
vec4 fish(vec2 p,float sd){p.y+=.10*sin(p.x*2.4+sd*6.+uTime*.8)*(1.-p.x*.4);float t=(p.x+.72)/1.7;float b=.24*pow(sat(sin(3.14*pow(sat(t),.72))),.85);float d=abs(p.y)-b;float m=smoothstep(.02,-.01,d)*step(0.,t)*step(t,1.);float tx=(-.60-p.x)/.38;float tl=step(0.,tx)*step(tx,1.)*smoothstep(.02,-.01,abs(abs(p.y)-tx*.20)-.035-.07*tx*(1.-.6*tx));float fn=smoothstep(.02,-.01,abs(p.x+.02+(abs(p.y)-.2)*.8)-.16+.5*max(abs(p.y)-.2,0.))*step(abs(p.y),.37)*step(.1,abs(p.y));fn=max(fn,0.)*step(.5,1.);float all=max(m,max(tl,fn*.9));if(all<.01)return vec4(0);
 vec2 g=vec2(p.x*13.,p.y*15.);g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g)-.5;float sc=smoothstep(.30,.48,length(f-vec2(.2,0.)));vec3 c=mix(${C('#77736f')},${C('#d6cdbd')},smoothstep(-.24,.2,p.y+.2*nz2(p*6.)));c=mix(c,c*.62,sc*.6*step(p.x,.55)*m);c=mix(c,${C('#c39a4c')},smoothstep(.60,.72,nz2(p*5.+sd*9.))*.6);if(m<.5)c=mix(${C('#8d857a')},${C('#cbbfa9')},.5+.5*sin((p.y*.8+p.x)*46.));c=mix(c,${C('#4a4038')},smoothstep(.022,.006,abs(length(p-vec2(.38,0.))-.24+.03))*step(.45,p.x)*.6);c=mix(c,${C('#c9a04c')},smoothstep(.055,.045,length(p-vec2(.80,.045))));c=mix(c,${C('#1c1a1c')},smoothstep(.032,.024,length(p-vec2(.80,.045))));c=mix(c,${C('#3b3431')},smoothstep(-.035,-.008,d)*m*.6);return vec4(c,all);}
vec3 shade(P p,inout S s){
 if(p.m==M_WATER){vec2 w=p.w.xz;vec2 q=valeQ(gl_FragCoord.xy/uRes);vec4 v=vale(q);if(v.a>.99)return v.rgb;
  vec2 sh=shore(w);vec2 u=vec2(w.x+w.y,w.y-w.x)*.7071;float n1=nz(w*.33),n2=nz2(w*1.2+2.),gr=grain(w*2.5),tm=uTime*.05;
  float bd=(bank(q.x)-q.y)*1.7;
  vec3 c=mix(${C('#1a2339')},${C('#2d415b')},smoothstep(.25,.75,n1*.55+n2*.45));c=mix(c,${C('#4d6a86')},smoothstep(.55,.85,n1*.6+gr*.4)*.5);c=mix(c,${C('#10182b')},smoothstep(1.3,.1,sh.y+(n2-.5)*.6)*.75);c*=.9+.2*gr;
  c*=mix(1.,.62,1.-smoothstep(.3,.7,p.sh));
  vec3 mr=mirror(vec2((nz(vec2(u.y*4.,uTime*.25))-.5)*.012,0.));c=mix(c,c*.62+mr*vec3(.11,.11,.12),smoothstep(2.4,.2,sh.x)*.75);
  // current lines: pale round the rocks and banks, gilded further out
  float l1=brushRings(w,sh.y,.27,.030,.36,4.)*smoothstep(2.4,.6,sh.y);float l2=brushRings(w*.9,bd+30.,.30,.030,.40,8.)*smoothstep(2.4,.3,bd);float ph=u.y+.5*sin(u.x*.55+nz(w*.15)*5.);float l3=brushRings(w,ph+20.,.62,.03,.56,12.),lg=brushRings(w,sh.y+3.3,.72,.032,.44,21.)*smoothstep(4.4,1.4,sh.y),l4=brushRings(w,ph*1.0+53.,1.9,.026,.52,31.);
  vec3 pale=mix(${C('#8fa9c4')},${C('#e4e8e4')},n2),gd=mix(${C('#a87630')},${C('#efc674')},gr);c=mix(c,pale,max(l1*.85,l2*.7));c=mix(c,${C('#6485a4')},l3*.6);c=mix(c,gd,max(lg,l4*.85)*.95);
  float wl=smoothstep(.11,.05,abs(sh.x-.06-.05*nz2(w*3.)));c=mix(c,${C('#d9dfe2')},wl*.8);
  // one motif to each cell of open water: a whirl of drawn lines, or a fish. Both stand upright on the page from any side
  vec4 F=vec4(0);
  for(int i=0;i<2;i++)for(int j=0;j<2;j++){vec2 cs=vec2(4.9,4.6);vec2 id=floor(u/cs-.5)+vec2(i,j);vec2 h=hash22(id+13.);vec2 o=(id+.5+(h-.5)*.34)*cs;vec2 ow=vec2(o.x-o.y,o.x+o.y)*.7071;float so=shore(ow).y;vec2 d=scr(w-ow);vec2 oq=valeQ(gl_FragCoord.xy/uRes-d/(uView.z*vec2(uView.w,1.)));float ob=bank(oq.x)-oq.y;if(so<1.2||ob<.8)continue;d.x*=h.y<.5?-1.:1.;float kn=hash12(id+77.);
   if(kn<.62-.24*valeK()){float a=(h.x-.5)*1.1;vec2 e=rot(a)*d;float sz=.98+.25*h.x;vec4 f=fish(e/sz,h.x);float wk=smoothstep(.025,.01,abs(abs(e.y+.05*sin(e.x*3.))-.42-.05*h.x))*smoothstep(1.5,.6,abs(e.x))*smoothstep(.4,.6,nz(e*2.+h*9.));c=mix(c,pale,wk*.55);if(f.a>F.a)F=f;}
   else{ // lines stream in from one side, wind up in the eye and run out as a gilt curl
    // nested crescents, open to one side, winding in on a gilt curl
    vec2 e=rot(.34*(h.x-.5))*d*vec2(1.,1.+.4*valeK());float rr=length(e*vec2(.60,1.)),an=atan(e.y,e.x*.60);if(rr<1.15){float t=rr/.118-an/TAU,li=floor(t),f=abs(fract(t)-.5)*.118,hh=hash11(li+h.x*31.),h2=hash11(li*3.+h.y*17.),x=an/PI+.10*sin(tm*5.+li*1.3);
     float arc=smoothstep(-.96+.55*hh,-.45+.45*hh,x)*smoothstep(.97-.6*h2,.45-.45*h2,x)*smoothstep(.17,.24,rr)*smoothstep(1.12,1.0,rr);float lw=(.010+.034*hh*hh)*arc,fw=fwidth(rr)*.8;vec3 lc=hh>.72?gd:hh>.34?pale:${C('#6f93b4')};
     c=mix(c,c*vec3(.60,.72,.95),smoothstep(1.1,.5,rr)*.5);c=mix(c,lc,smoothstep(lw+fw,lw-fw*.5,f)*step(.12,arc)*sat(lw/fw*1.5+.2));}
    for(int m=0;m<3;m++){vec2 g=m==0?e:m==1?vec2(-1.,1.)*(e-vec2(-1.55,.62)):e-vec2(-1.35,-.72);float R0=m==0?.21:m==1?.30:.24,r=length(g);if(r>R0+.1)continue;float k=r/.135-atan(g.y,g.x)/TAU;c=mix(c,m==2?pale:gd,smoothstep(.028,.010,abs(fract(k)-.5)*.135)*smoothstep(R0,R0-.04,r)*step(.03,r));}}}
  c=mix(c,F.rgb,F.a);
  vec4 fl=voro(w*.9);c=mix(c,gd,smoothstep(.11,.08,fl.x)*step(.74,hash12(fl.zw))*.85);
  return mix(c,v.rgb,v.a);}
 if(p.m==M_METAL)return giltShade(p,s);bool rk=p.m==M_ROCK||p.m==M_A;
 return washShade(p,s,vec3(1.03,.995,.94),p.m==M_ROOF||p.m==M_B?vec3(.62,.60,.72):rk?vec3(.62,.54,.50):vec3(.66,.56,.47),.35);}`,
    finish: `${INK}
vec3 finish(vec2 uv){vec3 c=sample_(uv);c=inkSoft(c,uv,${S('#6b4322')},.62,.9,.36,.36);
 // the sheet shows at the lower corners under a torn gilt edge
 float as=uRes.x/uRes.y;vec2 a=vec2(uv.x*as,uv.y)*1000.,b=vec2((1.-uv.x)*as*1000.,a.y);float wv=(nz(a*.02)-.5)*16.+(nz2(a*.07)-.5)*7.;
 float oL=132.*(1.-pow(a.x/174.,1.9))+wv-a.y,iL=84.*(1.-pow(a.x/114.,2.2))+wv-a.y,oR=108.*(1.-pow(b.x/292.,1.35))-a.y,iR=86.*(1.-pow(b.x/238.,1.5))-a.y,mR=98.*(1.-pow(b.x/266.,1.42))-a.y;
 float g=nz2(a*.06)*.5+grain(a*.05)*.5;vec3 gd=mix(${S('#7d5727')},${S('#c8953f')},smoothstep(.3,.6,g));gd=mix(gd,${S('#efcf8a')},smoothstep(.58,.72,g));vec3 pp=${S('#e6d6c0')}*(.96+.06*nz(a*.01));
 c=mix(c,gd,smoothstep(-1.,1.,max(oL,oR)));c=mix(c,pp,smoothstep(-1.,1.,iL));c=mix(c,pp,smoothstep(-1.,1.,mR));c=mix(c,gd,smoothstep(3.5,2.,abs(iR+2.)));c=mix(c,${S('#5a3c1e')},smoothstep(1.6,.4,min(min(abs(oL),abs(iL)),min(abs(oR),abs(mR))))*.7);
 c=deckle(c,uv,.08);return contrast(satu(c,1.02),1.04,.5);}`,
  },
});
