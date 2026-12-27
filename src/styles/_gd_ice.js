// Shaders of the winter chalet (22): cumulus at dusk, cracked lake ice, snow crystals, weathered timber and shingles.
import { C, S } from '../render/common.glsl.js';
import { LIB } from './_glsl.js';
import { SKYKIT } from './_e_lib.js';

export const GLSL = {
  lib: LIB + SKYKIT + `
// clouds are drawn from traced puffs: centre x, y and half sizes, in sky units above the horizon, repeating every 48 units
const int NB=34;const vec4 PF[NB]=vec4[NB](
 // left bank
 vec4(.4,5.05,2.4,1.45),vec4(2.4,5.75,1.7,1.35),vec4(3.6,4.30,2.1,.95),vec4(.9,3.85,3.0,.85),
 // centre bank
 vec4(5.0,4.10,2.0,.85),vec4(6.6,4.55,1.7,1.10),vec4(8.0,5.55,1.75,1.45),vec4(9.4,5.60,1.9,1.35),vec4(10.5,5.10,1.4,1.45),vec4(8.9,4.05,2.6,.80),vec4(12.6,4.15,1.9,.85),vec4(14.3,4.30,1.1,.55),
 // right bank
 vec4(20.2,6.45,.95,1.05),vec4(21.6,5.85,2.1,1.20),vec4(23.7,5.55,2.0,1.35),vec4(22.6,4.55,2.7,.75),vec4(18.8,3.95,1.0,.36),
 // the rest of the turn
 vec4(28.0,4.6,2.4,1.1),vec4(30.2,5.4,1.9,1.4),vec4(31.8,4.7,2.0,1.1),vec4(29.8,3.9,3.2,.7),vec4(36.0,5.9,1.8,1.2),vec4(37.8,5.2,2.2,1.3),vec4(39.8,4.8,1.8,1.0),vec4(38.0,4.2,2.9,.7),vec4(44.2,4.5,2.0,.9),vec4(46.0,5.0,1.9,1.2),
 // faint high bank, faint low puffs
 vec4(5.6,8.4,2.4,1.2),vec4(8.0,8.2,2.9,1.35),vec4(10.6,8.7,2.6,1.1),vec4(33.0,8.4,3.4,1.2),vec4(1.4,1.9,2.9,.75),vec4(21.6,2.35,2.7,.65),vec4(34.,2.1,3.,.7));
/// x = density of the big banks, y = of the faint ones
vec2 puffs(vec2 q){vec2 m=vec2(0.);for(int i=0;i<NB;i++){vec4 b=PF[i];vec2 v=vec2(wrp(q.x-b.x,48.),q.y-b.y)/b.zw;if(v.y<0.)v.y*=1.25;float d=dot(v,v);if(d>2.2)continue;float k=sq(1.-d/2.2);if(i<27)m.x+=k;else m.y+=k;}return m;}
float puffN(vec2 q){return bil(q*vec2(.4167,.55)+vec2(uTime*.004,0.))*.46+nz(q*vec2(.8333,1.)+vec2(uTime*.007,3.))*.36+nz2(q*vec2(2.3333,2.6)-vec2(uTime*.010,0.))*.18;}
/// clear air, dark overhead and pale over the ice; t = height
vec3 airC(vec2 q,float t){float r=smoothstep(9.,21.,wrp(q.x-14.,96.)+14.)*smoothstep(61.,40.,wrp(q.x-14.,96.)+14.);vec3 c=mix(${C('#6a93c3')},${C('#4a77aa')},smoothstep(.6,3.0,t));c=mix(c,${C('#2e5484')},smoothstep(2.6,5.6,t));c=mix(c,${C('#21436f')},smoothstep(5.0,8.2,t));vec3 m=mix(${C('#6c94c4')},${C('#93a5d1')},r);return mix(c,m,smoothstep(2.4,.2,t));}
/// colour of the haze where the ice meets the sky
vec3 mistC(vec2 q){return airC(q,q.y+1.2)*(.97+.06*nz(q*vec2(.25,.6)+uTime*.01));}
vec2 bank(vec2 q){vec2 m=puffs(q);float n=puffN(q);return vec2(sqrt(m.x)*1.10+(n-.5)*1.25-.42,sqrt(m.y)*1.05+(n-.5)*1.5-.36);}
vec3 skyC(vec2 q){
 q.y+=1.2;float t=q.y;vec3 c=airC(q,t);c*=.97+.06*nz(q*vec2(.25,.6)-vec2(0.,.72)+uTime*.01);
 // high streaks
 float ci=smoothstep(.62,.88,nz(vec2(q.x*.3333+q.y*.5,q.y*2.2-q.x*.5+4.)+vec2(uTime*.01,0.)))*smoothstep(.45,.65,nz2(q*.3333+9.));c=mix(c,${C('#7690bf')},ci*.34*smoothstep(1.,4.,t)*mix(1.,.35,smoothstep(8.,12.,t)));
 vec2 wq=q+vec2(uTime*.015,0.)+(vec2(nz(q*vec2(.5,.7)),nz2(q*vec2(.5,.7)))-.5)*.55;wq.y+=.8;vec2 d=bank(wq);
 {float fa=smoothstep(.0,.75,d.y)*smoothstep(1.25,2.3,t),up=smoothstep(3.,7.,t);vec3 fc=mix(${C('#87a2ce')},mix(${C('#465c90')},${C('#646a9e')},smoothstep(.3,.65,nz(q*.3333+7.))),up);c=mix(c,fc,fa*mix(.42,.86,up));}
 if(d.x>-.05){vec2 a=bank(wq+vec2(-.22,.42)),b=bank(wq+vec2(.55,-.05));float al=smoothstep(-.02,.46,d.x),tp=sat(.46+(d.x-a.x)*.80),rt=sat(.42+(d.x-b.x)*.75),n=nz(q*vec2(1.6667,1.8)+uTime*.01);
  float hg=smoothstep(3.2,6.6,t+.8+(n-.5)*1.2);vec3 body=mix(${C('#54609a')},${C('#8276ab')},sat(rt*1.15-.18+(nz(q*vec2(.4167,.5)+50.)-.5)*1.3)),low=mix(${C('#46568a')},${C('#625f97')},rt),top=mix(${C('#667fb5')},${C('#8b9cca')},sat(tp*.8+n*.35-.1));
  vec3 cc=mix(low,body,smoothstep(.18,.62,tp*.62+hg*.42));cc=mix(cc,top,smoothstep(.50,.92,tp*.80+hg*.26));c=mix(c,cc,al*.95);}
 return c;}
`,
  sky: `
/// soft flakes far away, two layers falling at their own pace
float flakes(vec2 q,float cell,float sp,float sd){vec2 p=q/cell;p.y+=uTime*sp/cell;vec2 i=floor(p),f=p-i;float N=floor(96./cell+.5);vec3 h=hash32(vec2(i.x-N*floor(i.x/N),i.y)+sd);if(h.z<.62)return 0.;float r=.012+.035*sq(fract(h.z*37.));f.x+=.10*sin(uTime*.4+h.x*20.);return smoothstep(r*1.4,r*.2,length(f-.25-.5*h.xy))*(.25+.75*fract(h.z*91.));}
vec3 sky(vec3 rd,vec2 uv){
 if(uv.x<0.){float y=rd.y;vec3 c=mix(${C('#7f9cca')},${C('#3c5f94')},smoothstep(.0,.6,y));c+=${C('#ffc98a')}*pow(sat(dot(rd,uSun)),6.)*.35;return c;}
 vec2 q=skyQ(uv);vec3 c=skyC(q);c+=${C('#cfdcf2')}*(flakes(q,2.,.32,3.)*.50+flakes(q,1.,.18,40.)*.30)*smoothstep(-.5,1.,q.y);return c;}`,
  vert: `if(vM==M_FX&&vD.z<.5){float s=aDat.y*61.,v=.45+.55*fract(aDat.y*7.3);w.y=mod(w.y-uTime*v,18.)-2.6;w.xyz+=vec3(.35*sin(uTime*.5+s),0.,.35*cos(uTime*.43+s*1.7));}`,
  surface: `
float gPx=.02;
/// long grain: x = colour, y = height. u = (across, along)
vec2 woodG(vec2 u,float id){float wv=nz(u*vec2(2.2,.5)+id*7.),a=nz(vec2(u.x*13.+wv*3.,u.y*.85+id*13.)),b=mix(.5,nz2(vec2(u.x*34.+wv*5.,u.y*1.7+id*5.)),smoothstep(.030,.010,gPx)),k=smoothstep(.80,.92,nz(vec2(u.x*5.+id*3.,u.y*1.4+id*19.)));float cr=smoothstep(.72,.84,nz2(vec2(u.x*24.+wv*4.,u.y*.55+id*29.)));return vec2(a*.55+b*.45-k*.25-cr*.30,a*.5+b*.35-cr*.7);}
/// loose snow caught on a surface that faces up
float dusting(vec3 w,vec3 n,float lo){return smoothstep(lo,lo+.22,n.y+(nz3(w*3.1,n)-.5)*.75+(gr3(w*11.,n)-.5)*.35);}
void snowS(P p,inout S s,float k){vec3 w=p.w;float a=nz3(w*1.3,p.gn),b=nz3(w*5.2+3.,p.gn),g=gr3(w*19.,p.gn),g2=gr3(w*47.,p.gn);vec3 c=mix(${C('#dfe4f0')},${C('#f4f3f6')},a*.6+b*.4);s.alb=mix(s.alb,c*(.93+.10*g),k);s.h+=k*(nz3(w*.9+7.,p.gn)*.16+a*.05+b*.024+g*.005+g2*.0015);s.rough=mix(s.rough,.72,k);s.sss=mix(s.sss,.62,k);s.spec=mix(s.spec,vec3(.03),k);
 // single crystals that flash as the view moves
 vec2 q=(abs(p.gn.y)>.5?w.xz:abs(p.gn.x)>abs(p.gn.z)?w.zy:w.xy)*46.;vec3 h=hash32(q);float fl=pow(sat(dot(normalize(vec3(h.xy-.5,h.z-.2)*1.6+p.gn),normalize(p.V+uSun))),90.)*step(.93,fract(h.z*13.))*smoothstep(.5,.15,length(fract(q)-.5));s.emi+=k*vec3(1.,.93,.86)*fl*1.1*(.25+p.sh)*smoothstep(.030,.006,p.px);}
const vec3 LAMP=vec3(1.,.47,.14);
void surface(P p,inout S s){vec3 w=p.w;gPx=p.px;s.spec=vec3(.035);
 if(p.m==M_GROUND){s.alb=vec3(.8);snowS(p,s,1.);float tr=sat(-p.aux);if(tr>.01){float n=nz(w.xz*2.6),m=nz2(w.xz*7.);s.alb=mix(s.alb,mix(${C('#b9a49c')},${C('#dcd3d8')},smoothstep(.3,.65,n*.6+m*.4)),tr*.85);s.h+=tr*(n*.10+m*.05);}{float q=sat(p.aux);s.alb*=1.-.45*q;s.emi+=s.alb*LAMP*vec3(1.,1.05,.9)*q*(.45+q)*.76;}return;}
 if(p.m==M_C){s.alb=vec3(.8);snowS(p,s,1.);return;}
 if(p.m==M_GLASS){vec2 u=p.l.xy,a=abs(u-.5)*2.;float v=1.-dot(a,a)*.36,n=nz(vec2(u.x*3.+p.tint*40.,u.y*2.2)),cu=smoothstep(.55,1.,a.x+.16*sin(u.y*5.+p.tint*9.))*.45;vec3 hot=mix(${C('#e2761c')},${C('#ffbe58')},sat(v*1.02-cu*.55+(n-.5)*.7));hot=mix(hot,${C('#ffe2a0')},smoothstep(.66,1.,v+(n-.5)*.5)*.7);hot*=mix(.80,1.,smoothstep(.0,.3,u.y));s.alb=vec3(.02);s.emi=mix(${C('#1b1c26')}*(.6+n),hot*vec3(1.,.95,.86)*(1.30+.030*sin(uTime*.7+p.tint*30.)),smoothstep(.05,.8,p.aux));s.rough=.12;s.spec=vec3(.05);return;}
 if(p.m==M_GLOW){float tw=.86+.14*sin(uTime*1.7+w.x*7.+w.z*5.);s.alb=vec3(.1);s.emi=mix(${C('#ffa236')},${C('#ffe39a')},pow(sat(dot(p.gn,p.V)),1.5))*1.9*tw;return;}
 if(p.m==M_FX){vec2 u=p.l.xy;float r=length(u);if(p.aux>.5&&p.aux<.9){float f=sat(1.-r),k=smoothstep(.36,.06,r),tw=.88+.12*sin(uTime*1.7+w.x*7.+w.z*5.);s.emi=(LAMP*vec3(1.,1.1,1.1)*f*f*f*.95*p.tint+mix(${C('#ffa838')},${C('#ffeab0')},smoothstep(.2,.02,r))*k*1.7)*tw;s.alpha=k;if(uPassKind==1){s.emi*=.10;s.alpha=0.;}}else if(p.aux>.5){float f=sat(1.-r),g=f*f*(.35+.65*f);s.emi=LAMP*vec3(1.,1.08,1.1)*g*p.tint*.82*(.94+.06*sin(uTime*.9+w.x*3.+w.z));s.alpha=0.;}else{float a=smoothstep(1.,.05,r)*smoothstep(-2.6,-1.2,w.y)*smoothstep(15.4,13.,w.y)*(.55+.45*p.tint);s.emi=${C('#e6eaf6')}*a*.95;s.alpha=a*.95;}return;}
 if(p.m==M_METAL){float n=nz3(w*9.,p.gn);s.alb=mix(${C('#4d3426')},${C('#7a5138')},n);s.metal=.55;s.rough=.45;return;}
 if(p.m==M_FLOWER){s.alb=mix(${C('#8e1616')},${C('#c22a20')},p.tint);s.rough=.3;s.spec=vec3(.05);s.sss=.2;return;}
 if(p.m==M_LEAF){float t=p.l.z>4.5?p.l.y:.5;vec3 a=mix(${C('#14241a')},${C('#3a4f30')},p.tint*.75+t*.25);a=mix(a,${C('#6f7a45')},smoothstep(.85,1.,p.tint)*.6);s.alb=a*mix(1.,.40,sat(p.aux));s.rough=.62;s.sss=.35;float f=smoothstep(.35,.9,p.gn.y*.6+.5*p.tint+t*.2)*step(p.aux,.45);s.alb=mix(s.alb,${C('#c9d3e4')},f*.16);return;}
 if(p.m==M_TRUNK){float n=nz(vec2(atan(p.gn.x,p.gn.z)*3.,w.y*2.));s.alb=mix(${C('#2c1d16')},${C('#6a4a34')},n);return;}
 if(p.m==M_A){ // dressed stone with frost in the pores
  float id=p.tint,a=nz3(w*2.3+id*9.,p.gn),b=nz3(w*8.,p.gn),g=gr3(w*15.,p.gn);vec3 c=mix(${C('#6d6762')},${C('#a59b92')},a*.6+id*.45);c=mix(c,${C('#7b6a5c')},smoothstep(.6,.9,fract(id*7.))*.6);c*=.70+.30*b+.24*g;s.alb=c;s.h=a*.030+b*.030+g*.010;s.rough=.85;float d=dusting(w,p.gn,.86);d=max(d,smoothstep(.74,.92,b*.6+g*.5)*.22);s.emi=c*LAMP*p.aux*(.3+p.aux)*1.15;s.alb=mix(s.alb,vec3(.80,.83,.92),d);return;}
 if(p.m==M_B||p.m==M_ROCK){ // slabs of the cliff: weathered timber and split rock side by side, frost along the fissures
  vec3 n=p.gn;vec2 u=vec2(p.l.x+p.l.z,p.l.y);float id=floor(p.tint*97.),wd=step(.40,p.tint);vec2 gw=woodG(vec2(u.x*.8,u.y*.9),id*.31);float a=nz3(w*1.7+id,n),b=nz3(w*6.+id,n),g=gr3(w*14.,n);
  float gy=fract(p.tint*23.);vec3 cw=mix(mix(${C('#4a372d')},${C('#4a403d')},gy),mix(${C('#b28a68')},${C('#9c8a7d')},smoothstep(.2,.5,gy)),gw.x*1.10)*mix(.8,1.2,fract(p.tint*11.));cw=mix(cw,${C('#8a817d')},smoothstep(.45,.75,a)*.40);float vs=nz(vec2(u.x*5.,u.y*.8)+id);vec3 cr=mix(${C('#504b4d')},${C('#958b85')},a*.35+b*.30+vs*.45)*(.75+.4*g)*mix(.78,1.2,fract(p.tint*17.));cr=mix(cr,${C('#7d6350')},smoothstep(.5,.8,nz(u*vec2(1.5,.6)+id*3.))*.5);
  s.alb=mix(cr,cw,wd);s.h=mix(a*.05+b*.045+vs*.05+g*.012,gw.y*.055+a*.02,wd);s.rough=.86;float fr=smoothstep(.76,.92,nz2(vec2(u.x*7.,u.y*2.2)+id)*.6+g*.45)*.5;fr=max(fr,dusting(w,n,.70)*.35);fr=max(fr,smoothstep(.5,.0,w.y-uWater)*smoothstep(.42,.60,b*.6+g*.5));s.alb=mix(s.alb,vec3(.78,.82,.92),fr*.85);s.alb*=mix(.55,1.,smoothstep(-.05,-.5,w.y));return;}
 if(p.m==M_ROOF){ // split shingles gone grey, snow blown into the joints
  vec2 u=p.l.xy;float id=p.tint,bt=step(8.,p.l.z),v=bt>.5?0.:p.l.z;vec2 g=woodG(vec2(u.x*1.5,u.y*1.2),id*3.7);vec3 c=mix(${C('#463d3d')},${C('#ab9789')},sat(g.x*1.15+.02))*mix(.62,1.22,fract(id*13.));c=mix(c,${C('#8c6a52')},smoothstep(.72,1.,fract(id*31.))*.45);c*=mix(1.,.38,bt);
  // each course throws a shadow on the one below and keeps blown snow in its lee
  float sh=smoothstep(1.06,.70,v),st=nz2(vec2(u.x*11.+id*40.,u.y*1.6))*.55+nz(vec2(u.x*3.,w.y*2.)+id*9.)*.45,gr=gr3(w*16.,p.gn);c*=mix(.40,1.,sh);s.alb=c;s.h=g.y*.016;s.rough=.82;s.spec=vec3(.04);
  float d=smoothstep(.80,1.14,st*.62+gr*.26+p.aux*(.42+.50*smoothstep(.05,.75,v))-.20*bt);if(d>.01){snowS(p,s,d*.92);s.alb*=mix(.62,1.,sh);}return;}
 if(p.m==M_WALL){s.alb=${C('#2a1a12')}*(.7+.6*nz3(w*4.,p.gn));s.rough=.9;return;}
 // timber: TRIM dark squared beams, WOOD boards, PATH deck
 {vec2 u=p.l.xy;float id=p.tint;vec2 g=woodG(p.l.z>8.5?vec2(length(u-floor(u))*1.6,id):u,id*4.3);vec3 dk,lt;if(p.m==M_TRIM){dk=${C('#3d210f')};lt=${C('#b4733f')};}else if(p.m==M_PATH){dk=${C('#4a2c18')};lt=${C('#b67d52')};}else{dk=${C('#472816')};lt=${C('#bd7f4c')};}
  vec3 c=mix(dk,lt,sat(g.x*1.1-.02))*mix(.66,1.22,id);c=mix(c,vec3(luma(c))*vec3(1.08,1.,.94),.04+.18*smoothstep(.5,.8,nz3(w*1.4,p.gn)));s.alb=c;s.h=g.y*.018;s.rough=.72;s.spec=vec3(.04);
  float d=p.m!=M_TRIM?0.:dusting(w,p.gn,.98)*step(p.aux,.35);d=max(d,(p.m==M_TRIM?1.:0.)*smoothstep(.80,.92,nz2(u*vec2(8.,1.6)+id*20.)*.6+gr3(w*15.,p.gn)*.45)*.16*step(p.aux,.2));s.emi=c*LAMP*vec3(1.,1.12,1.1)*p.aux*(.35+p.aux)*1.0;if(d>.01)snowS(p,s,d*.9);}
}`,
  shade: `
vec3 shade(P p,inout S s){
 if(p.m==M_FX)return s.emi;
 if(p.m==M_WATER){vec2 w=p.w.xz,q=camQ(w),sh=shore(w);float hz=toHz();vec2 sq_=skyQ(gl_FragCoord.xy/uRes);
  // depths of the ice: broad fields of deep blue and turquoise
  vec2 f=w+(vec2(nz(w*.22),nz2(w*.22))-.5)*2.2;float a=nz(f*.10+3.),b=nz2(f*.13+9.),d=nz(f*.40),e=nz2(f*1.2+5.),near=smoothstep(4.2,.4,sh.y),px=p.px;
  // long, nearly straight cracks run right across; every plate between them froze at its own time
  float bw=(nz(w*.17)-.5)*3.4+(nz(w*.5+4.)-.5)*.9+(nz2(w*1.4)-.5)*.11+(nz(w*4.5)-.5)*.022,pt=0.,ck=0.,fb=0.;for(int i=0;i<4;i++){float fi=float(i),big=step(fi,1.5),an=fi*1.22+.36+.22*sin(fi*7.),sp=mix(6.5,13.+2.5*sin(fi*3.+1.),big);vec2 n=vec2(cos(an),sin(an)),tg=vec2(-n.y,n.x);float u=dot(w,n)+bw*(.6+.4*sin(fi*5.)),vv=dot(w,tg),id=floor(u/sp),o=(id+.25+.5*hash12(vec2(id,fi*7.)))*sp,x=u-o,h=hash12(vec2(id*3.+fi,fi*19.)),on=smoothstep(.36,.46,nz(vec2(vv*.075+id*5.3+h*9.,fi*11.+id*3.))),wd=mix(2.4,.02+px,on*big);pt+=big*(smoothstep(-wd,wd,x)*(hash12(vec2(id+1.,fi*3.+50.))-hash12(vec2(id,fi*3.+50.)))+hash12(vec2(id,fi*3.+50.))-.5);float ax=abs(x),wv=nz(vec2(vv*.8,id*7.+fi)),l=smoothstep(mix(.004,.004+.034*wv*wv,big)+px*.9,.0,ax)*on*mix(.36,.78,big)*(.45+.55*smoothstep(.30,.60,nz(vec2(vv*.45,id*7.+fi*3.))));ck=max(ck,l);float sd=h>.5?x:-x;fb=max(fb,smoothstep(.75,.0,sd)*step(0.,sd)*on*big);}
  pt=clamp(pt*.75,-1.,1.);float lr=sin((w.x+w.y)*.085-.25)+.35*sin((w.x-w.y)*.11+1.);
  vec3 c=mix(${C('#17395f')},${C('#4a7ca3')},smoothstep(.20,.80,a*.62+d*.16+.09+pt*.19+lr*.29));float tq=smoothstep(.44,.72,b*.66+d*.16+.03+near*.12+.04*pt+lr*.07);c=mix(c,mix(${C('#2a6880')},${C('#66acb9')},smoothstep(.30,.72,d*.5+a*.4+lr*.10+.05)),tq*.80);c*=1.+.22*pt;
  vec2 wq=w*.62+(vec2(nz(w*.8+7.),nz2(w*.8+7.))-.5)*.7+(vec2(nz(w*3.2),nz2(w*3.2))-.5)*.12+31.;vec4 v2=voro(wq);
  // milky, clouded ice with powder frozen onto it
  float fz=grain(w*7.)*.6+grain(w*17.)*.4,ml=smoothstep(.42,.86,nz(f*.17+20.)*.66+e*.12+d*.20+pt*.24+lr*.10);c=mix(c,${C('#84a4be')},ml*.60);float pz=smoothstep(.50,.80,nz(w*.55+3.)*.6+nz2(w*1.9)*.4);c=mix(c,${C('#aec2d8')},pz*smoothstep(.30,.75,fz)*(.10+.50*ml));
  // reflections: blurred along the view, lamps smear into long streaks
  vec2 j=(vec2(nz(q*vec2(.8,1.6)),nz2(q*vec2(.8,1.6)))-.5)*vec2(.005,.008);vec3 m=vec3(0.);float hot=0.;for(int i=0;i<10;i++){float t=(float(i)+.5)/10.-.5;vec3 e=mirror(j+vec2(.005*sin(float(i)*2.4),t*.060));m+=e;hot+=smoothstep(.50,.92,e.r)*smoothstep(.16,.40,e.r-e.b)*(1.-abs(t)*1.2);}m*=.1;hot=smoothstep(.060,.30,hot*.145);
  float fre=.05+.95*pow(1.-sat(p.V.y),4.),k=mix(.60,.90,fre)*(1.-.55*ml);c=mix(c,c*.36+m*.62,k);float rp=smoothstep(.30,.66,nz(q*vec2(1.4,7.5)+3.+uTime*vec2(.0,.03))*.55+nz2(q*vec2(3.4,17.))*.45);c+=mix(${C('#ff8a30')},${C('#ffc070')},hot)*hot*(.30+1.55*rp)*(1.-ml*.6);
  // the cracks themselves
  c=mix(c,${C('#93b5d0')},fb*fb*(.10+.46*smoothstep(.42,.72,nz2(w*1.4)*.6+fz*.4)));c=mix(c,${C('#cfdfee')},ck*.85);float mk2=max(smoothstep(3.6,.4,sh.x)*smoothstep(.40,.56,nz(w*.42+90.)),smoothstep(.55,.70,nz(w*.17+40.))*.85)*smoothstep(.30,.60,nz2(w*.8+12.)),l2=smoothstep((.003+.010*nz2(w*.9))+px*.45,.0,v2.y-.002)*mk2;c=mix(c,${C('#cbdcec')},l2*.46);
  // chips and scratches lying on top
  {vec2 g=q*vec2(.62,.95),i=floor(g);vec3 h=hash32(i+5.);vec2 u=(g-i-.3-.4*h.xy)*rot(.35*(h.x-.5));float r=.03+.09*fract(h.z*31.);float ch=step(.80,h.z)*smoothstep(r,r*.7,abs(u.x)*(.4+.5*h.y)+abs(u.y)*4.5+(nz(w*7.)-.5)*.09);c=mix(c,${C('#ced9ea')},ch*.75*smoothstep(1.5,5.,hz));}
  // powder drifting over the surface
  float dr=nz(vec2(w.x*.22+w.y*.08,w.y*.42-w.x*.10)+uTime*vec2(-.06,.02)),dr2=nz2(w*vec2(.6,1.0)+uTime*vec2(-.12,.03));float pw=smoothstep(.44,.80,dr*.66+dr2*.36);c=mix(c,${C('#a3bcd9')},pw*(.20+.16*near));
  // broken fringe of snow along the shore
  {float n=nz(w*2.1)*.5+nz2(w*5.3)*.3+grain(w*6.)*.25,ed=smoothstep(.20,-.02,sh.x-(n-.5)*.95)*.92,sp=smoothstep(.62,.80,nz2(w*4.2+8.)*.6+grain(w*5.)*.45)*smoothstep(.9,.1,sh.x)*.8;vec3 sn=mix(${C('#a9bcdc')},${C('#e3e3ee')},p.sh*.8+.2*n);c=mix(c,${C('#79a5bd')},smoothstep(1.7,.2,sh.x)*.30);c=mix(c,sn,sat(ed+sp*.75));}
  c*=mix(.80,1.,p.sh);
  // low sun on the ice: a soft sheen, brighter where the surface is clear
  vec3 N=normalize(vec3((nz(w*.8)-.5)*.10,1.,(nz2(w*.8)-.5)*.10));float gl=sat(dot(N,normalize(p.V+uSun)));{float sp=laneX(96.)-24.+.6*sin(hz*1.3),pth=mix(.22,1.,exp(-sq(sp/(1.6+.30*hz))));c+=${C('#e8c0c0')}*(pow(gl,60.)*.03+pow(gl,500.)*.20*smoothstep(.30,.62,nz(q*vec2(.8,2.4))*.6+e*.4))*pth*(1.-.5*ml)*p.sh;}
  c=mix(c,mistC(sq_),smoothstep(3.6+2.2*smoothstep(8.,22.,wrp(sq_.x-14.,96.)+14.)*smoothstep(61.,40.,wrp(sq_.x-14.,96.)+14.),-.1,hz+(nz(vec2(sq_.x*.35+uTime*.02,hz*.9))-.5)*3.*smoothstep(0.,1.2,hz)));return c;}
 if(p.m==M_GLASS){vec3 r=envMap(reflect(-p.V,p.gn),1.)*.10;return s.emi+r;}if(p.m==M_GLOW)return s.emi;
 p.sh*=smoothstep(.0,.20,dot(p.gn,uSun)); // no shadow-map stripes where the sun only grazes
 return shadeBase(p,s);}`,
  haze: `vec3 haze(vec3 c,P p){if(p.m==M_FX||p.m==M_WATER)return c;float d=smoothstep(2.,30.,p.dist-uFocus);return mix(c,${C('#6d8fc0')},d*.55);}`,
  finish: `vec3 finish(vec2 uv){vec3 c=sample_(uv);c=mix(c,c*c*(3.-2.*c),.16);float v=length((uv-.5)*vec2(1.,.95));c*=1.-.20*smoothstep(.45,.80,v);c+=(grain(uv*uRes/uS*.5)-.5)*.014;return c;}`,
};
