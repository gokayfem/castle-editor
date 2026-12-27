// Shader text for the lacquer style: carved clouds from traced outlines, and a sea of overlapping waves cut into comb lines.
import { C } from '../render/common.glsl.js';
import * as DRAW from './_gf_lacquer.js';
const pts = L => L.map(P => Array.from({ length: P.length / 2 }, (_, i) => [P[i * 2], P[i * 2 + 1]])), CLOUDS = pts(DRAW.CLOUDS), LOBES = pts(DRAW.LOBES), GROOVES = pts(DRAW.GROOVES), CRESTS = pts(DRAW.CRESTS), { STROKES, FOIL } = DRAW;
const U = 2000 / 25.3, HY = 643, f = x => (Math.round(x * 1000) / 1000).toString().replace(/^(-?\d+)$/, '$1.'), par = x => x < 0 ? `(${f(x)})` : f(x);
const V = [], B = [], N = 8;
/** Store a line (closed ones end on their first point) and a box for every N segments; returns the shader arguments: first, last, first box. */
const push = (P, closed) => { const a = V.length, c = B.length, Q = closed ? [...P, P[0]] : P; V.push(...Q); if (closed) for (let i = 0; i < Q.length - 1; i += N) { const q = Q.slice(i, i + N + 1), xs = q.map(p => p[0]), ys = q.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); B.push([(x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2]); } return closed ? `${a},${V.length - 1},${c}` : `${a},${V.length}`; };
/** Smooth curve through points, resampled to steps no longer than st. */
const fine = (P, st, closed) => { const O = [], n = P.length, at = i => closed ? P[(i + n) % n] : P[clampi(i, n)], L = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]) + 1e-6; for (let i = 0; i < (closed ? n : n - 1); i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), l = L(b, c), m = Math.max(1, Math.ceil(l / st)), lb = L(a, b), ld = L(c, d); for (let j = 0; j < m; j++) { const t = j / m, t2 = t * t, t3 = t2 * t; O.push([0, 1].map(k => { const m0 = (c[k] - a[k]) / (l + lb) * l, m1 = (d[k] - b[k]) / (l + ld) * l; return (2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * c[k] + (t3 - t2) * m1; })); } } if (!closed) O.push(P[n - 1]); return O; };
const clampi = (i, n) => Math.max(0, Math.min(n - 1, i));
/** A guarded block: bounding box test, local coordinates p, then code(range). */
const item = (P, pad, code, closed) => { const xs = P.map(p => p[0]), ys = P.map(p => p[1]), x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; return { x0, x1, y0, y1, src: `p=q-vec2(${f(cx)},${f(cy)});if(abs(p.x)<${f((x1 - x0) / 2)}&&abs(p.y)<${f((y1 - y0) / 2)}){${code(push(P.map(([x, y]) => [x - cx, y - cy]), closed))}}` }; };
const group = B => { const G = []; for (const b of B) { const g = G[G.length - 1], u = g && { x0: Math.min(g.x0, b.x0), x1: Math.max(g.x1, b.x1), y0: Math.min(g.y0, b.y0), y1: Math.max(g.y1, b.y1) }; if (g && g.src.length < 8 && u.x1 - u.x0 < 9) Object.assign(g, u).src.push(b.src); else G.push({ ...b, src: [b.src] }); } return G.map(g => g.src.length < 3 ? g.src.join('\n ') : `if(abs(q.x-${par((g.x0 + g.x1) / 2)})<${f((g.x1 - g.x0) / 2)}&&abs(q.y-${par((g.y0 + g.y1) / 2)})<${f((g.y1 - g.y0) / 2)}){${g.src.join('\n ')}}`).join('\n '); };
const sky = ([x, y]) => [x / U, (HY - y) / U];
const clouds = group(CLOUDS.map(P => item(fine(P, 11, true).map(sky), .5, r => `e=lkP(p,${r},.36);if(e.x<0.){m=1.;k=-e.x;n+=e.yz*fl*(1.05*rim_(k,.17)-.26*exp(-sq((k-.27)/.09)));g=smoothstep(.15,-.45,e.z)*smoothstep(.30,.55,w2);ao*=1.-.62*g*exp(-sq((k-.215)/.026));n-=e.yz*fl*.55*g*exp(-sq((k-.245)/.035));gd=max(gd,smoothstep(.040,.0,k)*smoothstep(.54,.64,w1));}else{hal=min(hal,e.x);ho=e.yz*fl;}`, true)));
const lobes = group(LOBES.map(P => item(fine(P, 8).map(sky), .3, r => `e4=lkL(p,${r});k=e4.w;if(e4.x>0.)n-=e4.yz*fl*k*(.95*rim_(e4.x,.13)-.22*exp(-sq((e4.x-.20)/.07)));else{ao*=1.-.86*k*exp(e4.x*20.);du=max(du,k*exp(e4.x*30.)*smoothstep(-.004,-.02,e4.x));n+=e4.yz*fl*.50*k*exp(e4.x*11.);}`)));
const grooves = group(GROOVES.map(P => item(fine(P, 8).map(sky), .16, r => `e4=lkL(p,${r});k=e4.w;g=abs(e4.x);n+=e4.yz*sign(e4.x)*fl*-.75*k*exp(-g*g*190.)*smoothstep(.0,.02,g);ao*=1.-.55*k*exp(-g*g*1700.);du=max(du,.6*k*exp(-g*g*3000.));`)));
// each crest in its own frame: origin near its foot, y up, one unit = one world unit in the picture
const O = [[440, 1960], [440, 1960], [440, 1960], [1870, 838], [1870, 838], [1870, 838], [1870, 838], [1000, 1722], [880, 1800], [845, 1812], [1830, 1296], [1830, 1296], [1830, 1296]], cr = CRESTS.map((P, i) => push(fine(P, 7, true).map(([x, y]) => [(x - O[i][0]) / U, (O[i][1] - y) / U]), true));
const un = (L, i) => L.map(k => `e=lkP(p,${cr[k]},.36);if(e.x<b.x)b=e;`).join('');

export const LIB35 = () => `
const vec2 lkV[${V.length}]=vec2[${V.length}](${V.map(v => `vec2(${f(v[0])},${f(v[1])})`).join(',')});
const vec4 lkB[${B.length}]=vec4[${B.length}](${B.map(v => `vec4(${v.map(f).join(',')})`).join(',')});
/// closed outline: x signed distance, negative inside, exact up to sqrt(far); yz outward direction. Whole boxes of segments are skipped when they are out of reach.
vec3 lkP(vec2 p,int a,int b,int c,float far){float d=far,s=1.;vec2 r=vec2(0);for(int i=a;i<b;i+=${N},c++){vec4 B=lkB[c];vec2 m=max(abs(p-B.xy)-B.zw,0.);int z=min(i+${N},b);vec2 vj=lkV[i];if(dot(m,m)<d){for(int k=i+1;k<=z;k++){vec2 vi=vj;vj=lkV[k];vec2 e=vj-vi,w=p-vi,q=w-e*clamp(dot(w,e)/dot(e,e),0.,1.);float l=dot(q,q);if(l<d){d=l;r=q;}if((vi.y<=p.y)!=(vj.y<=p.y)&&(e.x*w.y-e.y*w.x)*e.y>0.)s=-s;}}else if(p.x<B.x&&(vj.y<=p.y)!=(lkV[z].y<=p.y))s=-s;}d=sqrt(d);return vec3(s*d,r/max(d,1e-4)*s);}
/// slope of a quarter-round edge of radius R at distance d from its foot
float rim_(float d,float R){float t=1.-sat(d/R);return t/sqrt(max(1.-t*t,.14));}
/// open line: x distance, positive on the right hand; yz direction towards that side; w fades at both ends
vec4 lkL(vec2 p,int a,int b){float d=1e9,u=0.,s=1.;vec2 r=vec2(0);for(int i=a;i<b-1;i++){vec2 vi=lkV[i],e=lkV[i+1]-vi,w=p-vi;float t=clamp(dot(w,e)/dot(e,e),0.,1.);vec2 q=w-e*t;float l=dot(q,q);if(l<d){d=l;r=q;u=float(i-a)+t;s=e.x*w.y-e.y*w.x<0.?1.:-1.;}}d=sqrt(d);float n=float(b-a-1);return vec4(d*s,r/max(d,1e-4)*s,smoothstep(0.,.9,u)*smoothstep(n,n-.9,u));}
/// light direction in picture space: x right, y up, z to the eye
vec3 lkSun(){return normalize(vec3(-.50,.62,.60));}
vec3 gold_(vec3 n,vec2 u){vec3 L=lkSun();float d=sat(dot(n,L)),g=mix(grain(u*46.),grain(u*21.),.4),g2=nz2(u*9.),g3=nz2(u*vec2(3.1,3.7)+5.),sp=pow(sat(dot(n,normalize(L+vec3(0,0,1)))),18.);float t=sat(d*(.62+.76*g)+(g3-.5)*.20);vec3 c=mix(${C('#1f1006')},${C('#8a5d28')},smoothstep(.10,.58,t));c=mix(c,${C('#dcb467')},smoothstep(.56,.95,t));c=mix(c,${C('#4a2a12')},.65*smoothstep(.60,.76,g2*.7+g*.3));c+=${C('#fff0c8')}*sp*(.25+1.3*g*g)*.75;return c;}
const uint lkF[${FOIL.length / 8}]=uint[${FOIL.length / 8}](${Array.from({ length: FOIL.length / 8 }, (_, i) => '0x' + [...FOIL.slice(i * 8, i * 8 + 8)].reverse().join('') + 'u').join(',')});
float foil1(int x,int y){if(x<0||x>103)return 0.;y=((y%96)+96)%96;int i=y*104+x;return float((lkF[i>>3]>>uint((i&7)*4))&15u)/15.;}
/// gold foil on still water, at x and v from the patch's upper left corner
float foil_(vec2 u){vec2 q=vec2((u.x+.0424*u.y)*20.5534,u.y*64.315)-.5,f=fract(q);ivec2 i=ivec2(floor(q));return mix(mix(foil1(i.x,i.y),foil1(i.x+1,i.y),f.x),mix(foil1(i.x,i.y+1),foil1(i.x+1,i.y+1),f.x),f.y);}
`;
export const SKY35 = `
float hoff(vec3 rd,float v){return 1.11*max(sin(asin(clamp(-rd.y,-1.,1.))+(v-.5)*.0873),.05);}
/// a brush stroke of worn foil from a to b
float stroke_(vec2 q,vec2 a,vec2 b,float w){vec2 d=b-a,r=q-a;float l=length(d);d/=l;vec2 u=vec2(dot(r,d),dot(r,vec2(-d.y,d.x)));float t=u.x/l;if(t<-.1||t>1.1||abs(u.y)>w*2.)return 0.;float n=nz(vec2(u.x*1.3+a.x*7.,u.y*26.+a.y)),n2=nz2(vec2(u.x*3.5,u.y*30.));float e=w*(.35+.65*sin(3.1416*clamp(t,.02,.98)))*(.6+.8*nz(vec2(u.x*5.,a.y*9.)));return smoothstep(e,e*.55,abs(u.y))*smoothstep(-.02,.10,t)*smoothstep(1.02,.86,t)*smoothstep(.30,.62,n*.70+n2*.35)*.9;}
/// q painted-sky units: x right, y above the horizon
vec3 skyP(vec2 Q){vec2 q;float X=mod(Q.x-12.+12.65,48.),fl=1.;if(X>25.3){X=25.3-(X-25.3)*1.114549;fl=-1.;}float Y=mod(abs(Q.y),16.268),fy=1.;if(Y>8.134){Y=16.268-Y;fy=-1.;}q=vec2(X,Y);
 vec2 fv=vec2(fl,fy),n=vec2(0),p,ho=vec2(0);vec3 e;vec4 e4;float m=0.,gd=0.,hal=9.,ao=1.,du=0.,k,g,w1=nz(q*2.3+3.),w2=nz2(q*vec2(1.3333,1.7)+9.),gr=grain(Q*vec2(17.,17.));
 ${clouds.replaceAll('*fl', '*fv')}
 vec3 L=lkSun(),c;
 if(m>.5){
 ${lobes.replaceAll('*fl', '*fv')}
 ${grooves.replaceAll('*fl', '*fv')}
  vec2 E=vec2(.10,0);float d0=nz(q*vec2(.75,1.0)+1.)+.22*nz2(q*vec2(2.7,3.3)+4.);vec2 dn=vec2(nz((q+E.xy)*vec2(.75,1.0)+1.)+.22*nz2((q+E.xy)*vec2(2.7,3.3)+4.),nz((q+E.yx)*vec2(.75,1.0)+1.)+.22*nz2((q+E.yx)*vec2(2.7,3.3)+4.))-d0;n-=dn*fv*.62;n+=(vec2(nz2(q*7.),nz2(q*7.+5.3))-.5)*.05;
  vec3 N=normalize(vec3(n,1.)),H=normalize(L+vec3(0,0,1));float d=sat(dot(N,L));
  c=mix(${C('#300a06')},${C('#98321f')},smoothstep(.06,.56,d));c=mix(c,${C('#bd4d3e')},smoothstep(.56,.80,d));c=mix(c,${C('#d4705f')},smoothstep(.80,1.,d));c*=.90+.16*nz2(q*vec2(2.1,2.7)+4.)+.10*(gr-.5);
  float W=dot(N,normalize(vec3(-.30,.74,.66)));c+=${C('#ffeee6')}*(.85*smoothstep(.955,.995,W)*smoothstep(.30,.75,length(n))*(.35+.65*w1)+.10*smoothstep(.80,.97,W));
  c*=vec3(ao*.90+.10,ao*ao*.92+.08,ao*ao*.92+.08);c=mix(c,${C('#6e5142')},du*.50*(.3+.9*gr));
  gd=max(gd,du*smoothstep(.63,.72,nz(q*1.1+11.)));c=mix(c,gold_(N,q),gd*smoothstep(.30,.55,gr*.5+w1*.6));
  return c;}
 // black lacquer: brushed streaks, dust and shadow around the relief
 float br=nz(vec2(Q.x*2.6667+w1*.8,q.y*13.+w2*3.)),b2=nz(vec2(Q.x*.6667+w2*.6,q.y*1.4+w1*.8));c=${C('#161311')}*(.76+.12*br+.42*b2);c+=${C('#5a6068')}*.045*smoothstep(.40,.90,b2)*smoothstep(-2.,-8.,Q.x-12.);c*=.92+.16*gr;
 if(hal<.5){float dn=dot(ho,normalize(vec2(-.35,.94)));c+=${C('#6a5f58')}*.55*exp(-hal*17.)*(.35+.65*w1)*smoothstep(-.6,.4,dn);c+=${C('#5b5250')}*.20*exp(-sq((hal-.17)/.09))*smoothstep(.42,.60,w1*.6+br*.4);c*=mix(1.,.18,exp(-hal*9.)*smoothstep(.15,-.75,dn));c=mix(c,gold_(vec3(ho*.6,.8),q),smoothstep(.05,.012,hal)*smoothstep(.56,.66,w1)*step(.42,gr*.5+w2*.5));}
 ${STROKES.map(([w, au, x0, y0, x1, y1]) => { const a = sky([x0, y0]), b = sky([x1, y1]), cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, r = Math.hypot(a[0] - b[0], a[1] - b[1]) / 2 + .1; return `if(abs(q.x-${f(cx)})<${f(r)}&&abs(q.y-${f(cy)})<${f(r)})c=mix(c,mix(${C('#7a2c1c')},gold_(vec3(0,.3,.95),q),${f(au)}),stroke_(q,vec2(${f(a[0])},${f(a[1])}),vec2(${f(b[0])},${f(b[1])}),${f(w / U)}));`; }).join('\n ')}
 vec2 sc=Q*9.,si=floor(sc);vec3 sh=hash32(si);c+=.10*step(.965,sh.z)*smoothstep(.10,.03,length(sc-si-.2-.6*sh.xy));return c;}

/// rows of waves. r counts rows towards the eye, finer in the distance
float rowOf(float v){return .93*v-4.1667*log(cosh(.12*v));}
float rowK(float r){return mix(1.30,.545,smoothstep(-9.,6.,r));}
/// height of crest j at x, in rows; xy: height and slope along x, z: gold on the crest 0..1
vec3 crestAt(float x,float j,float t){vec3 h=hash32(vec2(j*1.37+40.,7.));float K=rowK(j)*.172*48.,n1=max(3.,floor(K*(.82+.34*h.x)+.5)),n2=max(2.,floor(K*(.48+.2*h.y)+.5)),n3=floor(K*(1.7+.5*h.z)+.5),w=TAU/48.;vec3 a=x*w*vec3(n1,n2,n3)+h.yzx*TAU*3.+t*vec3(.020,-.013,.028)*(h.x>.5?1.:-1.);vec3 A=vec3(.40,.20,.05)*(.75+.5*h.y);
 return vec3(dot(sin(a),A),dot(cos(a),A*vec3(n1,n2,n3))*w,smoothstep(-.10,.45,sin(a.y+1.2)*.55+sin(a.x+.9)*.45+(h.z-.5)*.9));}
/// comb-cut lacquer. ph: line phase, wd: lines per pixel, up: uphill direction on screen, lip: roundness at the crest, lit: how far the wave faces the light
vec3 comb(float ph,float wd,vec2 up,float lip,vec2 u,float lit){float f=fract(ph),fd=smoothstep(.72,.26,wd),id=floor(ph);float s=cos(3.1416*pow(f,.62));s*=s>0.?1.45:1.05;vec2 n=up*(s*fd+lip);vec3 N=normalize(vec3(n,1.)),L=lkSun(),W=normalize(vec3(-.30,.66,.70));
 float d=sat(dot(N,L)),gv=smoothstep(-.02,max(wd*1.1,.10),f)*smoothstep(1.02,min(1.-wd*1.1,.84),f),g=mix(grain(u*46.),grain(u*23.),.5),w=nz(vec2(u.x*.75+id*.41,u.y*.9)),w2=nz2(vec2(u.x*2.3+id*1.7,u.y*2.)),dw=dot(N,W);
 vec3 c=mix(${C('#080606')},${C('#544a45')},smoothstep(.10,1.,d))*(.50+1.45*lit)*(.60+.80*g);c+=${C('#5a493c')}*(.10+.22*smoothstep(.3,.7,w))*(.3+.9*g)*(.35+.65*lit)*mix(1.,1.-.4*gv,fd);c*=mix(1.,.14+.86*gv,fd);c=mix(c,${C('#2e2621')}*(.45+.95*lit),(1.-fd)*.7);
 float sp=smoothstep(.90,.995,dw)*gv,gl=smoothstep(.40,.70,w)*(.25+.75*w2);c+=${C('#d9dce4')}*sp*(.12+1.75*gl*(.20+.80*lit))*mix(.50,lit,.70)*mix(.35,1.,fd)*(.4+1.2*g);return c;}
/// gold crest k: x distance (negative inside), yz outward direction
vec3 clawAt(int k,vec2 p){vec3 e,b=vec3(9,0,1);if(k==0){${un([0, 1, 2])}}else if(k==1){${un([3, 4, 5, 6])}}else if(k==2){${un([10, 11, 12])}}else if(k==3){${un([7])}}else{${un([8])}p-=vec2(-.44,-.15);${un([9])}}return b;}
const vec4 clawL[9]=vec4[9](vec4(-6.590,8.860,0.,1.0),vec4(-10.370,6.840,0.,0.85),vec4(-10.760,2.100,0.,0.9),vec4(11.500,-5.330,1.,1.0),vec4(0.495,5.850,3.,1.0),vec4(-1.020,6.840,4.,1.0),vec4(11.000,0.460,2.,1.0),vec4(16.600,4.200,1.,0.8),vec4(16.400,8.400,0.,0.8));
/// the carved sea at x (world units, right) and v (down the picture). back: rows of the painted distance only. a: coverage
vec4 sea_(float x,float v,float hz,float el,bool back,float sh){
 float t=uTime,r=rowOf(v),K=rowK(r),px=uView.z/uRes.y,dv=px*.58/max(el,.12);r-=sh;float J=0.,E=9.,F=9.,Fg=9.;vec3 cr=vec3(0);bool hit=false;float j0=floor(r)+2.,pc=crestAt(x,j0+1.,t).x,G=1.;
 // the nearest gold crest around this point
 int ck=-1;vec2 cp;float cs=1.,cr0=0.;if(!back)for(int i=0;i<9;i++){vec4 a=clawL[i];vec2 d=vec2(mod(x-a.x+17.,34.)-17.,-(mod(v-a.y+13.,26.)-13.));float s=abs(a.w),h=d.x*sign(a.w)*(a.z<.5||a.z>3.5?1.:-1.);if(h>-2.0*s&&h<2.65*s&&d.y>-.4&&d.y<2.5*s){ck=int(a.z);cp=d/s;if(a.w<0.)cp.x=-cp.x;cs=a.w;cr0=ceil(rowOf(v+d.y)+.10);break;}}
 vec3 cl=vec3(9,0,1);if(ck>=0)cl=clawAt(ck,cp);vec2 sg=vec2(sign(cs),1.);
 for(int i=0;i<5;i++){float j=j0-float(i),kj=rowK(j);
  vec3 c=crestAt(x,j,t);float hj=hz+(j-r)/K*el/.58,sk=0.;if(back){if(j<-9.5)continue;}else{if(hj<.45)continue;sk=1.-smoothstep(.45,1.35,hj);}
  float e=r-(j-c.x)-sk*1.8;if(e>0.){J=j;E=e;cr=c;G=1.+c.x-pc;hit=true;break;}F=min(F,-e);if(j>=cr0)Fg=min(Fg,-e);pc=c.x;}
 // the gold crest itself, puffed up and speckled
 vec4 cg=vec4(0);if(ck>=0&&cl.x<.02&&(!hit||J<cr0)){vec3 N=normalize(vec3(cl.yz*sg*1.05*rim_(-cl.x,.10)+(vec2(nz2(cp*9.),nz2(cp*9.+4.))-.5)*.35,1.));cg=vec4(gold_(N,vec2(x,v))*(1.-.65*exp(-max(Fg,0.)*18.)),smoothstep(px,-px,cl.x*abs(cs)));}
 if(!hit)return cg.a>.5?vec4(cg.rgb,1.):vec4(0);
 // comb lines follow the crest and crowd together where the next wave rises in front
 float kj=rowK(J),hJ=hash11(J*7.3+2.),NL=mix(7.6,mix(9.6,14.0,hJ),smoothstep(-9.,4.,J)),g=max(mix(1.,G,.78),.28),y=E/g,e0=.24,ls=length(vec2(cr.y/kj,1.)),ph=NL*(y-.40*e0*(1.-exp(-y/e0))),wd=NL*kj*dv/g*ls*(1.-.40*exp(-y/e0));vec2 up=normalize(vec2(-cr.y/kj,1.)),u=vec2(x,v);
 float ao=1.-.80*exp(-max(F,0.)*mix(8.,11.,step(J,0.))),lip=.60*exp(-y*6.),lit=1.15*smoothstep(.36,.98,dot(normalize(vec3(up*mix(.80,-.20,smoothstep(0.,.75,y)),1.)),lkSun()))*(.55+.75*nz(vec2(x*.32+J*5.,J*1.7)));float fan=0.;
 // lines sweeping out from under a gold crest: round its stem, along the foot and away to the side
 if(ck>=0&&J<cr0){vec2 cc=ck==0?vec2(.42,.93):ck==1?vec2(-.48,.86):ck==2?vec2(-.55,.72):ck==3?vec2(-.50,.02):vec2(.35,.10),rr=ck==0?vec2(1.42,1.12):ck==1?vec2(.98,.86):ck==2?vec2(1.12,.98):vec2(.75,.62);float sd=ck==0||ck==4?1.:-1.;vec2 dd=(cp-cc)/rr;dd.x*=sd;float tp=-smoothstep(0.,1.55,dd.x),ro=dd.x<0.?(dd.y>0.?-dd.x:length(dd)):-dd.y;bool in_=dd.x<0.?ro<1.02&&dd.y<.45*smoothstep(-.02,-.42,dd.x):dd.x<1.55&&dd.y<tp&&dd.y>-1.02;
  if(in_){fan=1.;float w=dd.x<0.?1.:max(1.+tp,.12),q=dd.x<0.?1.02-ro:(1.02+dd.y)/w;ph=q*rr.y*6.4+.1;wd=6.4*dv/abs(cs)/w;vec2 dr=dd.x<0.?normalize(-vec2(dd.x,min(dd.y,0.))/rr):normalize(vec2(dd.x*.35*w,1.));dr.x*=sd*sign(cs);up=dr;lip=0.;lit=mix(.95,.45,smoothstep(-1.,.4,dd.y))*smoothstep(1.55,.9,dd.x);ao*=mix(.22,1.,smoothstep(.12,.70,1.02-q))*mix(1.,.25,smoothstep(-.05,.40,dd.y));}}
 lit*=mix(.62,1.,smoothstep(-7.5,-1.,J));vec3 c=comb(ph,wd,up,lip,u,lit);if(wd>.10)c=(c+comb(ph+wd*.36,wd,up,lip,u,lit)+comb(ph-wd*.36,wd,up,lip,u,lit))/3.;
 // foil on the crest line, wide in places, a worn red-brown thread elsewhere
 float gw=max(cr.z*mix(.050,.100,smoothstep(-6.,6.,J)),.016)*(.8+.4*nz2(vec2(x*2.1,J))),gl=smoothstep(gw,gw*.80,E)*smoothstep(.002,.012,E+.01)*(1.-fan);if(gl>0.){float q=E/max(gw,.001);vec3 gg=gold_(normalize(vec3(up*(1.-2.*q)*1.1,1.)),u*1.3);gg=mix(${C('#7a3a1e')}*(.4+lit),gg,smoothstep(.16,.30,cr.z));c=mix(c,gg,gl*smoothstep(.18,.40,nz2(u*vec2(3.1,5.))+cr.z*.35));}
 float id=floor(ph),fp=fract(ph),th=smoothstep(.60,.76,nz(vec2(x*.38+hash11(id*3.3+J)*40.,.5)))*smoothstep(.06,.14,fp)*smoothstep(.40,.26,fp)*smoothstep(.5,.3,wd);c=mix(c,gold_(normalize(vec3(up*.6,1.)),u*1.7),.8*th);
 if(ck>=0&&cl.x>0.)ao*=1.-.85*exp(-cl.x*9.)*smoothstep(.65,-.6,dot(cl.yz*sg,normalize(vec2(-.5,.86))));
 return vec4(mix(c*ao*smoothstep(-.3,1.6,E/(kj*dv)),cg.rgb,cg.a),1.);}
/// everything above and just below the painted horizon
vec3 far_(vec2 Q){vec3 c=vec3(0);vec4 s=vec4(0);if(Q.y<.9)s=sea_(Q.x,-Q.y-7.8,-Q.y,.58,true,0.);if(s.a<.5)c=skyP(Q)*mix(.55,1.,smoothstep(-.2,.9,Q.y));else c=s.rgb*mix(1.15,1.,smoothstep(0.,-3.,Q.y));return c;}
vec3 sky(vec3 rd,vec2 uv){if(uv.x<-.5){float a=smoothstep(.0,.9,rd.y);return mix(${C('#241d1a')},${C('#3a3634')},a);}
 return far_(skyQ(uv)+vec2(0.,hoff(rd,uv.y)));}`;
export { V as VERTS };
