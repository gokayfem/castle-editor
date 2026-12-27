// Shared GLSL. Hash and noise cores come from github.com/gokayfem/shader-skills (MIT); the material recipes in
// src/styles lean on studies in github.com/gokayfem/glsl-studies (knit, felt, celadon crackle, opal, verdigris, lava, washes).
export const MAT = { WALL: 0, TRIM: 1, ROOF: 2, WOOD: 3, METAL: 4, ROCK: 5, GROUND: 6, PATH: 7, LEAF: 8, TRUNK: 9, FLOWER: 10, GLASS: 11, WATER: 12, HILL: 13, FAR: 14, CLOTH: 15, GLOW: 16, A: 17, B: 18, C: 19, D: 20, E: 21, F: 22, G: 23, H: 24, FIBER: 25, I: 26, J: 27, K: 28, Q: 29, FX: 30 };
export const matDefs = Object.entries(MAT).map(([k, v]) => `#define M_${k} ${v}`).join('\n');

/** sRGB hex -> linear GLSL vec3 literal. */
export const C = h => { const n = parseInt(h.replace('#', ''), 16), f = x => { x /= 255; return (x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4).toFixed(5); }; return `vec3(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
/** sRGB hex -> display-space GLSL vec3 literal (for finish() code, which runs after tonemapping). */
export const S = h => { const n = parseInt(h.replace('#', ''), 16); return `vec3(${[n >> 16, n >> 8 & 255, n & 255].map(x => (x / 255).toFixed(4))})`; };
export const lin = h => { const n = parseInt(h.replace('#', ''), 16), f = x => { x /= 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }; return [f(n >> 16), f(n >> 8 & 255), f(n & 255)]; };

export const NOISE = /* glsl */`
#define PI 3.14159265
#define TAU 6.2831853
float sat(float x){return clamp(x,0.,1.);} vec3 sat(vec3 x){return clamp(x,0.,1.);} vec2 sat(vec2 x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
uint pcgHash(uint v){uint s=v*747796405u+2891336453u;uint w=((s>>((s>>28u)+4u))^s)*277803737u;return (w>>22u)^w;}
float u01(uint h){return float(h>>8u)*(1./16777216.);}
float hash11(float p){return u01(pcgHash(uint(int(floor(p)))));}
float hash12(vec2 p){uvec2 q=uvec2(ivec2(floor(p)));return u01(pcgHash(q.x+pcgHash(q.y)));}
float hash13(vec3 p){uvec3 q=uvec3(ivec3(floor(p)));return u01(pcgHash(q.x+pcgHash(q.y+pcgHash(q.z))));}
vec2 hash22(vec2 p){uvec2 q=uvec2(ivec2(floor(p)));uint a=pcgHash(q.x+pcgHash(q.y));return vec2(u01(a),u01(pcgHash(a)));}
vec3 hash32(vec2 p){uvec2 q=uvec2(ivec2(floor(p)));uint a=pcgHash(q.x+pcgHash(q.y));uint b=pcgHash(a);return vec3(u01(a),u01(b),u01(pcgHash(b)));}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hash12(i),hash12(i+vec2(1,0)),f.x),mix(hash12(i+vec2(0,1)),hash12(i+1.),f.x),f.y);}
`;
export const TEX = /* glsl */`
uniform sampler2D tNoise,tGrain;uniform highp sampler2D tVal;
// baked tiles: R soft fBm, G independent fBm, B billow, A fine grain. One unit of p is about one feature.
/// vnoise with its four lattice values read in one fetch (the same field within 128 units of the origin)
float vnt(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);vec4 c=texelFetch(tVal,(ivec2(i)+128)&255,0);return mix(mix(c.x,c.y,f.x),mix(c.z,c.w,f.x),f.y);}
float nz(vec2 p){return texture(tNoise,p*.0625).r;}
float nz2(vec2 p){return texture(tNoise,p*.0625+vec2(.37,.61)).g;}
float bil(vec2 p){return texture(tNoise,p*.0625).b;}
float grain(vec2 p){return texture(tGrain,p*.0625).r;}
vec2 nz22(vec2 p){return texture(tNoise,p*.0625).rg;}
float fb(vec2 p){return nz(p)*.6+nz(rot(.7)*p*2.7+3.1)*.27+nz2(rot(1.9)*p*6.9)*.13;}
/// triplanar noise on a world point
float nz3(vec3 p,vec3 n){vec3 w=abs(n);w*=w;w/=w.x+w.y+w.z+1e-4;return nz(p.zy)*w.x+nz(p.xz+17.)*w.y+nz(p.xy+31.)*w.z;}
float gr3(vec3 p,vec3 n){vec3 w=abs(n);w*=w;w/=w.x+w.y+w.z+1e-4;return grain(p.zy)*w.x+grain(p.xz)*w.y+grain(p.xy)*w.z;}
vec2 tri2(vec3 p,vec3 n){vec3 a=abs(n);return a.y>a.x&&a.y>a.z?p.xz:a.x>a.z?p.zy:p.xy;}
/// cellular: x=F1, y=distance to border, zw=cell id
vec4 voro(vec2 x){vec2 n=floor(x),f=x-n,mg=vec2(0),mr=vec2(0);float md=8.;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),r=g+hash22(n+g)-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}
 float e=8.;for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 g=mg+vec2(i,j),r=g+hash22(n+g)-f;if(dot(mr-r,mr-r)>1e-5)e=min(e,dot(.5*(mr+r),normalize(r-mr)));}
 return vec4(sqrt(md),e,n+mg);}
/// running-bond masonry. returns x=distance to joint (world units), y=stone random, zw=stone-local -1..1
vec4 bricks(vec2 p,vec2 s,float irr){float r=floor(p.y/s.y);float rh=hash11(r+71.);
 float w=s.x*(1.+irr*(hash11(r*3.+5.)-.5));float x=p.x/w+rh*.7+.5*mod(r,2.);
 float c=floor(x);float j0=irr*.45*(hash12(vec2(c,r))-.5),j1=irr*.45*(hash12(vec2(c+1.,r))-.5);float fx=x-c;
 if(fx<j0){c-=1.;fx+=1.;j1=j0;j0=irr*.45*(hash12(vec2(c,r))-.5);j1+=1.;}else if(fx>1.+j1){c+=1.;fx-=1.;j0=j1;j1=irr*.45*(hash12(vec2(c+1.,r))-.5)+1.;}else j1+=1.;
 float fy=fract(p.y/s.y);vec2 q=vec2((fx-j0)/(j1-j0),fy)*2.-1.;float dx=min(fx-j0,j1-fx)*w,dy=min(fy,1.-fy)*s.y;
 float k=min(s.y*.3,.09);float d=k-length(max(vec2(k-dx,k-dy),0.));return vec4(min(d,min(dx,dy)+k*.0+d*.0),hash12(vec2(c+11.,r+3.)),q);}
/// rows of overlapping scales. returns x=dist to edge(+inside), y=random, z=0 tip..1 top, w=row
vec4 scales(vec2 p,vec2 s,float round_){vec4 best=vec4(-1,0,0,0);
 for(int k=0;k<2;k++){float r=floor(p.y/s.y)-float(k);float o=.5*mod(r,2.);float c=floor(p.x/s.x+o);vec2 q=vec2(fract(p.x/s.x+o)-.5,(p.y/s.y-r)*.5);
  vec2 e=vec2(abs(q.x)*2.,1.-q.y*1.9);float d=round_>.5?1.-length(vec2(e.x,max(e.y,0.))):min(1.-e.x,1.-e.y);
  if(k==1&&best.x<0.||k==0&&d>0.){best=vec4(d,hash12(vec2(c,r)),q.y,r);if(k==0)break;}}
 return best;}
vec3 hsv(float h,float s,float v){return v*mix(vec3(1),clamp(abs(fract(h+vec3(0,2./3.,1./3.))*6.-3.)-1.,0.,1.),s);}
vec3 spectrum(float t){return .5+.5*cos(TAU*(t+vec3(0.,.33,.67)));}
`;

export const VERT = /* glsl */`precision highp float;precision highp int;
in vec3 position,normal,aLoc;in vec4 aDat;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform float uTime,uPop,uWater;uniform vec3 uPopC;uniform vec4 uClip;uniform int uFrame;
out vec3 vW,vN,vL,vV0;out vec4 vD;flat out int vM;out float vClip;
#ifdef DEPTH
uniform mat4 uLightVP;
#endif
STYLE_VERT_DECL
void main(){
 vec4 w=modelMatrix*vec4(position,1.);vec3 n=normalize(mat3(modelMatrix)*normal);vM=int(aDat.x+.5);vD=aDat;vL=aLoc;
 float sw=aDat.w;
 if(sw>0.){
  if(vM==M_CLOTH){float a=aLoc.x*5.5-uTime*4.2+w.y;w.xyz+=sw*(n*sin(a)+vec3(0,.35,0)*sin(a*.7+1.)*aLoc.x);n=normalize(n+vec3(.5,0,.2)*cos(a)*sw);}
  else{float g=sin(uTime*1.3+w.x*.35+w.z*.2)*.6+sin(uTime*2.7+w.x*1.1+w.y)*.25+sin(uTime*5.1+w.z*3.+w.y*2.)*.08;w.xyz+=vec3(g,g*g*-.2,g*.6)*sw;}
 }
 STYLE_VERT_BODY
#ifndef DEPTH
 // sprites: aLoc.xy is the corner (-1..1), aLoc.z the half size; they turn to face the viewer
 if(vM==M_FX){vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);w.xyz+=(r*vL.x+u*vL.y)*vL.z;n=normalize(cross(r,u));}
#endif
 if(uPop<1.){float t=uPop;float e=1.+pow(1.-t,3.)*sin(t*9.)*.35;float k=smoothstep(0.,.35,t)*e;w.xyz=uPopC+(w.xyz-uPopC)*vec3(mix(.86,1.,k),k,mix(.86,1.,k));}
 vW=w.xyz;vN=n;vClip=dot(w,uClip);
#ifdef DEPTH
 gl_Position=uLightVP*w;if(vM==M_FX)gl_Position=vec4(0.,0.,9.,1.);
#else
 vec4 v=viewMatrix*w;vV0=v.xyz;gl_Position=projectionMatrix*v;
#endif
}`;

export const FRAG_HEAD = /* glsl */`precision highp float;precision highp int;precision highp sampler2DShadow;
in vec3 vW,vN,vL,vV0;in vec4 vD;flat in int vM;in float vClip;
uniform float uTime,uGhost,uWater,uFocus,uPx,uFog;uniform vec3 uCam,uSun,uSunCol,uSky,uGnd,uAccent,uGhostC;uniform float uGhostR;uniform vec2 uRes;uniform vec4 uView;uniform int uFrame,uPassKind;
uniform sampler2D tShore,tMirror,tEnv;uniform vec4 uShoreC;uniform sampler2DShadow tShadow;uniform mat4 uShadowVP;uniform float uShadowSoft;
struct P{vec3 w,l,gn,V,rd;float tint,aux,dist,px,sh;int m;bool front;};
struct S{vec3 alb,n,emi,spec;float h,hs,rough,metal,ao,sss,sheen,coat,irid,alpha,ink,env;};
/// x: distance from the real waterline (rocks, piers) in world units, y: the same, smoothed for wide ripples
vec2 shore(vec2 xz){vec2 q=(xz-uShoreC.xy)*vec2(1,-1)/uShoreC.z+.5;vec2 e=max(abs(q-.5)-.49,0.);return texture(tShore,clamp(q,.01,.99)).rg+length(e)*uShoreC.z;}
vec2 shoreDir(vec2 xz){float e=.18;return normalize(vec2(shore(xz+vec2(e,0)).y-shore(xz-vec2(e,0)).y,shore(xz+vec2(0,e)).y-shore(xz-vec2(0,e)).y)+1e-5);}
/// mirror image under a water point, displaced by a screen-space offset
vec3 mirror(vec2 off){return texture(tMirror,gl_FragCoord.xy/uRes+off).rgb;}
/// 0 at the painted horizon .. grows toward the viewer, in world units on screen
float toHz(){return (uView.y-gl_FragCoord.y/uRes.y)*uView.z;}
`;
/** Painted-sky coordinates: world units on screen, y = 0 at the horizon and up, x turning with the camera. Patterns that repeat
 *  every 96, 48, 32 or 24 units in x join up after a full turn. */
export const SKYQ = /* glsl */`
#define SKYR 15.278875
vec2 skyQ(vec2 uv){vec2 q=(uv-vec2(.5,uView.y))*uView.z*vec2(uView.w,1.);q.x-=uView.x*SKYR;return q;}
// Patterns on the water and the far ground are laid out for one view angle, then carried along while the camera turns: with the
// island near it, with the painted sky at the horizon (see anchor() below). gAz is the angle they were laid out for, gDW how far
// the pattern under this pixel has been carried. With the camera at rest gAz is the view angle and gDW is zero.
float gAz=0.;vec2 gDW=vec2(0.);
/// ground to picture for patterns: x to the right, y towards the viewer. Strokes laid out in it stay level at every angle
vec2 camQ(vec2 w){w+=gDW;float c=cos(gAz),s=sin(gAz);return vec2(w.x*c-w.y*s,w.x*s+w.y*c);}
/// the way back: picture to ground
vec2 uncamQ(vec2 q){float c=cos(gAz),s=sin(gAz);return vec2(q.x*c+q.y*s,q.y*c-q.x*s)-gDW;}
uniform vec4 uHz; // distance to the horizon, pivot x z, view angle counted on past full turns
/// picture coordinates of the ground for things as far away as the sky: they only slide sideways as the view turns
vec2 panQ(vec2 w){float c=cos(uView.x),s=sin(uView.x);return vec2(w.x*c-w.y*s-(uHz.w+.7853982)*SKYR,w.x*s+w.y*c);}
/// x of a light lane on the water, in picture units of the front view: lanes stand under the sky and come round every w units (96: one turn)
float laneX(float w){float x=(gl_FragCoord.x/uRes.x-.5)*uView.z*uView.w-(uView.x+.7853982)*SKYR+.495;return x-w*floor(x/w+.5);}
/// the page itself: stays put on screen whatever the angle
vec2 pageQ(vec2 w){float c=cos(uView.x),s=sin(uView.x);return vec2(w.x*c-w.y*s,w.x*s+w.y*c);}
/// ground coordinates for patterns that lie on the ground itself
vec2 landQ(vec2 w){return w+gDW;}
`;
export const FRAG_SKYFN = /* glsl */`
vec3 envMap(vec3 d,float lod){vec2 u=vec2(atan(d.x,-d.z)/TAU+.5,sat(asin(clamp(d.y,-1.,1.))/PI+.5));return textureLod(tEnv,u,lod).rgb;}
`;
export const FRAG_LIGHT = /* glsl */`
float shadow(vec3 w,vec3 n){
 vec3 q=w+n*.05+uSun*.03;vec4 s=uShadowVP*vec4(q,1.);s.xyz=s.xyz*.5+.5;if(any(lessThan(s.xyz,vec3(0)))||any(greaterThan(s.xyz,vec3(1))))return 1.;
 float a=hash12(gl_FragCoord.xy)*TAU,r=0.;
 for(int i=0;i<10;i++){float k=(float(i)+.5)/10.;float t=a+float(i)*2.39996;r+=texture(tShadow,vec3(s.xy+vec2(cos(t),sin(t))*sqrt(k)*uShadowSoft,s.z-.0006));}
 return r*.1;}
vec3 bumpN(vec3 n,vec3 w,float h,float k){vec3 a=dFdx(w),b=dFdy(w);float dx=dFdx(h),dy=dFdy(h);vec3 r1=cross(b,n),r2=cross(n,a);float d=dot(a,r1);vec3 g=sign(d)*(dx*r1+dy*r2);return normalize(max(abs(d),1e-9)*n-g*k);}
float ggx(float nh,float a){float a2=a*a;float d=nh*nh*(a2-1.)+1.;return a2/(PI*d*d+1e-6);}
vec3 shadeBase(P p,S s){
 vec3 N=s.n,V=p.V,L=uSun,H=normalize(L+V);float nv=min(sat(dot(N,V))+1e-3,1.),nl=dot(N,L);
 float w=s.sss*.6;float d=sat((nl+w)/(1.+w))/(1.+w*.4);float sh=mix(p.sh,1.,s.sss*.12);
 vec3 dif=s.alb*(1.-s.metal);vec3 F0=mix(s.spec,s.alb,s.metal);
 vec3 amb=mix(uGnd,uSky,N.y*.5+.5);
 vec3 c=dif*(uSunCol*d*sh+amb*s.ao);
 c+=dif*s.sss*uSunCol*sh*.25*pow(sat(dot(-V,L)*.5+.5),2.);
 float a=max(s.rough*s.rough,.004),nh=sat(dot(N,H)),vh=sat(dot(V,H));vec3 F=F0+(1.-F0)*pow(1.-vh,5.);
 float k=a*.5+.03;c+=uSunCol*sh*sat(nl)*F*ggx(nh,a)/(4.*(sat(nl)*(1.-k)+k)*(nv*(1.-k)+k)+.001);
 vec3 Fe=F0+(max(vec3(1.-s.rough),F0)-F0)*pow(1.-nv,5.);
 c+=envMap(reflect(-V,N),s.rough*6.)*Fe*s.ao*s.env;
 if(s.coat>0.){float fc=.04+.96*pow(1.-nv,5.);c=c*(1.-fc*s.coat)+s.coat*(envMap(reflect(-V,p.gn),.6)*fc*s.ao+uSunCol*sh*sat(dot(p.gn,L))*ggx(sat(dot(p.gn,H)),.004)*.012);}
 c+=s.sheen*s.alb*pow(1.-nv,2.5)*(uSunCol*sh*.5+amb);
 return c+s.emi;}
`;
/** Defaults a style may override by providing the matching #define. */
export const FRAG_DEFAULTS = /* glsl */`
#ifndef HAS_CUT
float cutout(int m,vec3 l,float t){return 1.;}
#endif
`;
export const FRAG_MAIN = /* glsl */`
layout(location=0) out vec4 oC;layout(location=1) out vec4 oN;layout(location=2) out vec4 oI;
#ifndef ANCHORED
#define ANCHORED vM==M_WATER
#endif
uniform vec4 uAnch[2];uniform float uFade; // angle, pivot x z
/// where the pattern under this pixel lay when it was laid out: turned rigidly near the island, slid sideways like the sky at the horizon
void anchor(vec4 a){
 float t=uView.x-a.x;t-=TAU*floor(t/TAU+.5);gAz=a.x;gDW=vec2(0.);if(abs(t)+length(uHz.yz-a.yz)<1e-5)return;
 float c=cos(uView.x),s=sin(uView.x);vec2 r=vW.xz-uHz.yz,q=vec2(r.x*c-r.y*s,r.x*s+r.y*c);
 float k=smoothstep(0.,max(4.5,abs(q.x)*.42),uHz.x+q.y);q.x-=t*SKYR;c=cos(a.x);s=sin(a.x);
 gDW=(vec2(q.x*c+q.y*s,q.y*c-q.x*s)+a.yz-vW.xz)*(1.-k);}
vec3 lit(P p,out S s){
 s.alb=vec3(.7);s.n=p.gn;s.emi=vec3(0);s.spec=vec3(.04);s.h=0.;s.hs=1.;s.rough=.8;s.metal=0.;s.ao=1.;s.sss=0.;s.sheen=0.;s.coat=0.;s.irid=0.;s.alpha=1.;s.ink=1.;s.env=1.;
 surface(p,s);
#ifndef GLASSPASS
 if(s.alpha<.5)discard;
#endif
 s.n=bumpN(s.n,vW,s.h,s.hs);
 s.ao*=1.-.55*sat(p.aux)*step(float(vM),1.5);
 vec3 c=shade(p,s);
 return max(haze(c,p),0.);}
void main(){
 if(vClip<0.)discard;
#ifndef GLASSPASS
 if(vM==M_WATER&&gl_FragCoord.y/uRes.y>uView.y)discard;
#endif
 P p;p.w=vW;p.l=vL;p.front=gl_FrontFacing!=(uPassKind==1);p.gn=normalize(vN)*(p.front?1.:-1.);p.m=vM;p.tint=vD.y;p.aux=vD.z;
 vec3 tc=uCam-vW;p.dist=length(tc);p.V=tc/p.dist;p.rd=-p.V;p.px=p.dist*uPx;
 if(cutout(vM,vL,vD.y)<0.)discard;
 p.sh=uFrame==1||uPassKind==1&&vM==M_HILL?1.:shadow(vW,p.gn);
 S s;gAz=uView.x;gDW=vec2(0.);if(ANCHORED)anchor(uAnch[0]);
 vec3 c=lit(p,s);
#ifndef GLASSPASS
 // while the camera turns, a fresh layout for the new angle fades in, patch by patch
 if(uFade>0.&&(ANCHORED)){S s2;anchor(uAnch[1]);vec3 c2=lit(p,s2);float k=smoothstep(0.,1.,uFade*1.7-.7*nz(vW.xz*.22+3.));c=mix(c,c2,k);s.n=normalize(mix(s.n,s2.n,k));s.ink=mix(s.ink,s2.ink,k);}
#endif
 float z=-vV0.z;
 if(uGhost>0.){float f=uGhostR>0.?smoothstep(uGhostR,uGhostR*.55,distance(vW,uGhostC)):1.;float fr=pow(1.-sat(dot(p.gn,p.V)),2.);float sw=.5+.5*sin(uTime*4.-vW.y*1.6);
  vec3 g=uAccent;c=mix(c,mix(c,g*(luma(c)*1.6+.12),.42)+g*(fr*.8+.10+.12*sw),f*min(uGhost,1.));}
 if(uGhost<0.){float d=hash12(floor(gl_FragCoord.xy/2.));if(d<.45+.12*sin(uTime*5.))discard;c=mix(c,uAccent*(luma(c)+.25),.65);}
#ifdef GLASSPASS
 // c is the light added in front, alpha how much of what lies behind is held back; normals and ids stay as they were
 oC=vec4(max(c,0.),uGhost>0.?max(sat(s.alpha),.22):sat(s.alpha));oN=vec4(0);oI=vec4(0);return;
#endif
 oC=vec4(max(c,0.),s.ink);oN=vec4(normalize(mat3(uVM)*s.n),z-uFocus);oI=vec4(float(vM)/32.,fract(p.tint*.97+.01),uGhost>0.?1.:0.,vM==M_WATER?1.:uFrame==1?.5:0.);
}`;
export const DEPTH_FRAG = /* glsl */`precision highp float;precision highp int;in vec3 vL;in vec4 vD;flat in int vM;in float vClip;out vec4 o;
DEFAULTS
void main(){if(vM==M_WATER)discard;
#ifdef GLASS_IDS
 if((GLASS_IDS)&&(int(gl_FragCoord.x)&1)+(int(gl_FragCoord.y)&1)>0)discard; // see-through parts cast a quarter shadow
#endif
if(cutout(vM,vL,vD.y)<0.)discard;o=vec4(1);}`;
