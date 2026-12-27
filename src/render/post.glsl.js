// Screen passes. All take a fullscreen triangle.
import { NOISE, TEX } from './common.glsl.js';
export const FSV = `precision highp float;in vec3 position;out vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,1.,1.);}`;
const H = `precision highp float;precision highp int;in vec2 vUv;out vec4 o;uniform vec2 uRes;uniform float uTime,uFocus;`;
const TAIL = `float zAt(vec2 u){return textureLod(tNor,u,0.).w+uFocus;}`;

/** Periodic noise tiles, built once on the GPU. */
export const BAKE_NOISE = `${H}uniform int uKind;${NOISE}
vec2 gr(vec2 i,float per,float s){i=mod(i,per);float a=hash13(vec3(i,s))*TAU;return vec2(cos(a),sin(a));}
float pn(vec2 p,float per,float s){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(dot(gr(i,per,s),f),dot(gr(i+vec2(1,0),per,s),f-vec2(1,0)),u.x),mix(dot(gr(i+vec2(0,1),per,s),f-vec2(0,1)),dot(gr(i+1.,per,s),f-1.),u.x),u.y);}
float vn(vec2 p,vec2 per,float s){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 #define HH(q) hash13(vec3(mod(q,per),s))
 return mix(mix(HH(i),HH(i+vec2(1,0)),f.x),mix(HH(i+vec2(0,1)),HH(i+1.),f.x),f.y);}
float fbp(vec2 u,float per,float s,int n){float a=.5,r=0.;for(int i=0;i<n;i++){r+=a*pn(u*per,per,s+float(i)*7.);per*=2.;a*=.5;}return r;}
float bl(vec2 u,float per,float s){float a=.5,r=0.;for(int i=0;i<5;i++){r+=a*abs(pn(u*per,per,s+float(i)*7.));per*=2.;a*=.52;}return r;}
void main(){vec2 u=vUv;
 if(uKind==0){float a=fbp(u,16.,3.,5),b=fbp(u,16.,51.,5);o=vec4(sat(.5+a*1.05),sat(.5+b*1.05),sat(bl(u,16.,91.)*2.3),vn(u*256.,vec2(256.),5.));}
 else{float g=vn(u*128.,vec2(128.),1.)*.35+vn(u*256.,vec2(256.),2.)*.35+vn(u*512.,vec2(512.),3.)*.3;
  float pap=0.;for(int i=0;i<4;i++){float f=float(i);float A=hash11(f+3.)*3.;mat2 m=mat2(1.);float per=64.*exp2(f*.5+.01);per=floor(per);pap+=abs(pn(u*per,per,f*9.+11.))*(1.-.2*f);}
  float fi=0.;for(int k=0;k<3;k++){vec2 q=u*48.;vec2 c=floor(q);for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 id=c+vec2(i,j);vec2 w=mod(id,48.);vec3 r=vec3(hash13(vec3(w,float(k)*3.+1.)),hash13(vec3(w,float(k)*3.+2.)),hash13(vec3(w,float(k)*3.+3.)));vec2 d=q-id-r.xy;d=rot(r.z*TAU)*d;d.y+=.35*d.x*d.x-.05;d.x=max(abs(d.x)-.55,0.);fi=max(fi,(1.-smoothstep(.02,.07,length(d)))*(.35+.65*fract(r.z*7.)));}}
  float br=vn(u*vec2(24.,512.),vec2(24.,512.),7.)*.6+vn(u*vec2(48.,1024.),vec2(48.,1024.),8.)*.4;
  o=vec4(sat((g-.5)*1.6+.5),sat(pap*.75),fi,sat((br-.5)*1.5+.5));}
}`;

// jump flooding: inside texels are seeds, output is distance to the nearest one
export const JSEED = `${H}uniform sampler2D tCol;void main(){ivec2 p=ivec2(gl_FragCoord.xy);float i=texelFetch(tCol,p,0).r;o=i>.5?vec4(vec2(p),0.,1.):vec4(-1.);}`;
export const JUMP = `${H}uniform sampler2D tCol;uniform float uK;void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 b=vec4(-1.);float d=1e9;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ivec2 q=p+ivec2(i,j)*int(uK);if(any(lessThan(q,ivec2(0)))||any(greaterThanEqual(q,ivec2(uRes))))continue;vec4 s=texelFetch(tCol,q,0);if(s.a<0.)continue;vec2 v=s.xy-vec2(p);float e=dot(v,v);if(e<d){d=e;b=s;}}o=b;}`;
export const JDIST = `${H}uniform sampler2D tCol;uniform float uPxW;void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 s=texelFetch(tCol,p,0);float d=s.a<0.?60.:distance(s.xy,vec2(p))*uPxW;d=min(d,60.);o=vec4(d,d,0.,1.);}`;
export const JBLUR = `${H}uniform sampler2D tCol;uniform vec2 uDir;void main(){float a=0.,b=0.,w=0.,v=0.;for(int i=-12;i<=12;i++){float f=float(i);vec2 s=textureLod(tCol,vUv+uDir*f*1.6/uRes,0.).rg;float g=exp(-f*f*.03),h=exp(-f*f*.6);b+=s.g*g;v+=g;a+=s.r*h;w+=h;}o=vec4(a/w,b/v,0.,1.);}`;

export const AO = `${H}uniform sampler2D tNor;uniform vec4 uProj;uniform float uRad;${NOISE}${TAIL}
vec3 pos(vec2 u,float z){return vec3((u*2.-1.)*uProj.xy*z,-z);}
void main(){vec4 g=textureLod(tNor,vUv,0.);float z=g.w+uFocus;if(g.w>200.){o=vec4(1);return;}
 vec3 p=pos(vUv,z),n=normalize(g.xyz+1e-5);float r=uRad/(z*uProj.y*2.);float a0=hash12(gl_FragCoord.xy)*TAU,s=0.;const int N=14;
 for(int i=0;i<N;i++){float k=(float(i)+.5)/float(N);float a=a0+float(i)*2.39996;vec2 u=vUv+vec2(cos(a)*uProj.y/uProj.x,sin(a))*r*k*(.25+.75*k)*2.;float zz=zAt(u);vec3 v=pos(u,zz)-p;float d=length(v)+1e-4;
  s+=max(dot(v,n)/d-.06,0.)*smoothstep(1.,.2,d/(uRad*1.6));}
 o=vec4(vec3(sat(1.-s*2.6/float(N))),1.);}`;
export const AOBLUR = `${H}uniform sampler2D tNor,tA;uniform vec2 uDir;${TAIL}
void main(){float z=zAt(vUv),s=0.,w=0.;for(int i=-3;i<=3;i++){vec2 u=vUv+uDir*float(i);float q=exp(-abs(zAt(u)-z)*4.)*exp(-float(i*i)*.12);s+=textureLod(tA,u,0.).r*q;w+=q;}o=vec4(vec3(s/w),1.);}`;

export const COMPOSE = `${H}uniform sampler2D tCol,tNor,tId,tA;uniform vec3 uAoTint;uniform float uAoK;
void main(){vec4 c=textureLod(tCol,vUv,0.);float a=textureLod(tA,vUv,0.).r;float water=step(.9,textureLod(tId,vUv,0.).a);a=mix(a,1.,water);a=uAoK>0.?pow(a,uAoK):1.;c.rgb*=mix(uAoTint,vec3(1),a);o=vec4(min(c.rgb,vec3(60.)),c.a);}`;

export const DOF = `${H}uniform sampler2D tCol,tNor;uniform float uNear,uFar,uMaxC,uAsp;uniform vec2 uBand;${NOISE}${TAIL}
float coc(float z){float d=z-uFocus;return d>0.?sat((d-uBand.y)/uFar)*uMaxC:sat((-d-uBand.x)/uNear)*uMaxC;}
void main(){float z=zAt(vUv),c0=coc(z);vec3 s=textureLod(tCol,vUv,0.).rgb;float w=1.;float a0=hash12(gl_FragCoord.xy)*TAU*.25;float mx=c0;
 for(int i=1;i<44;i++){float k=sqrt(float(i)/44.);float a=a0+float(i)*2.39996;vec2 d=vec2(cos(a)/uAsp,sin(a))*k*uMaxC;vec2 u=vUv+d;float zz=zAt(u);float c=coc(zz);if(zz>z+.6)c=min(c,c0);float q=smoothstep(k*uMaxC*.85,k*uMaxC*1.05+1e-4,c+.0004);vec3 cc=min(textureLod(tCol,u,0.).rgb,vec3(6.));s+=cc*q;w+=q;if(zz<z)mx=max(mx,c*q);}
 o=vec4(s/w,sat(mx/uMaxC*2.2));}`;
export const DOWN = `${H}uniform sampler2D tCol;uniform float uTh;void main(){vec2 t=.5/uRes;vec3 s=vec3(0);for(int j=0;j<2;j++)for(int i=0;i<2;i++){vec3 c=min(textureLod(tCol,vUv+t*(vec2(i,j)*2.-1.),0.).rgb,vec3(20.));if(uTh>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(uTh,uTh*2.2,l);}s+=c;}o=vec4(s*.25,1.);}`;
export const UP = `${H}uniform sampler2D tCol,tB;uniform float uK;void main(){vec2 t=1./uRes;vec3 s=vec3(0);for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)s+=textureLod(tB,vUv+t*vec2(i,j),0.).rgb*(i==0?2.:1.)*(j==0?2.:1.);o=vec4(textureLod(tCol,vUv,0.).rgb+s/16.*uK,1.);}`;
export const RAYS = `${H}uniform sampler2D tCol,tNor;uniform vec2 uSunUv;uniform float uLen;${NOISE}${TAIL}
void main(){vec2 d=(uSunUv-vUv)*uLen/40.;vec2 u=vUv+d*hash12(gl_FragCoord.xy);vec3 s=vec3(0);float w=1.;for(int i=0;i<40;i++){float sky=smoothstep(60.,110.,zAt(u)-uFocus);vec3 c=min(textureLod(tCol,u,0.).rgb,vec3(3.));s+=sky*c*w*step(0.,u.x)*step(u.x,1.)*step(u.y,1.);w*=.972;u+=d;}o=vec4(s/40.,1.);}`;

export const TONE = `${H}uniform sampler2D tCol,tD,tBloom,tRays;uniform float uExp,uBloom,uRays,uHasD;uniform vec3 uRayCol;uniform int uTone;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 soft(vec3 x){vec3 y=max(x-.72,0.);return min(x,.72)+.28*(1.-exp(-y/.28));} // straight line with a shoulder: picked colours survive
vec3 enc(vec3 c){return mix(12.92*c,1.055*pow(max(c,1e-6),vec3(1./2.4))-.055,step(.0031308,c));}
void main(){vec3 c=textureLod(tCol,vUv,0.).rgb;float ink=textureLod(tCol,vUv,0.).a;if(uHasD>.5){vec4 d=textureLod(tD,vUv,0.);c=mix(c,d.rgb,d.a);}
 c+=textureLod(tBloom,vUv,0.).rgb*uBloom+textureLod(tRays,vUv,0.).rgb*uRays*uRayCol;c*=uExp;c=uTone==0?soft(c):uTone==1?aces(c*.8):aces(c*.6);o=vec4(enc(c),ink);}`;

export const TENSOR = `${H}uniform sampler2D tCol;void main(){vec2 t=1.5/uRes;
 #define T(x,y) textureLod(tCol,vUv+t*vec2(x,y),0.).rgb
 vec3 gx=(T(1,-1)+2.*T(1,0)+T(1,1)-T(-1,-1)-2.*T(-1,0)-T(-1,1))*.25,gy=(T(-1,1)+2.*T(0,1)+T(1,1)-T(-1,-1)-2.*T(0,-1)-T(1,-1))*.25;o=vec4(dot(gx,gx),dot(gy,gy),dot(gx,gy),1.);}`;
export const BLUR = `${H}uniform sampler2D tCol;uniform vec2 uDir;void main(){vec4 s=vec4(0);float w=0.;for(int i=-5;i<=5;i++){float q=exp(-float(i*i)*.09);s+=textureLod(tCol,vUv+uDir*float(i),0.)*q;w+=q;}o=s/w;}`;
/** Structure-tensor oriented Kuwahara: four overlapping quadrants stretched along the local stroke direction. */
export const PAINT = `${H}uniform sampler2D tCol,tTen;uniform float uRad,uStretch,uSharp;
void main(){vec3 T=textureLod(tTen,vUv,0.).xyz;float q=sqrt(max((T.x-T.y)*(T.x-T.y)+4.*T.z*T.z,0.));float l1=.5*(T.x+T.y+q),l2=.5*(T.x+T.y-q);vec2 e=vec2(l1-T.x,-T.z);e=dot(e,e)>1e-12?normalize(e):vec2(0,1);float A=l1+l2>1e-6?(l1-l2)/(l1+l2):0.;
 vec2 a=e*uRad*(1.+uStretch*A)/uRes,b=vec2(-e.y,e.x)*uRad/(1.+uStretch*A*.6)/uRes;vec3 res=vec3(0);float W=0.;
 for(int k=0;k<4;k++){vec2 s=vec2(k&1,k>>1)*2.-1.;vec3 m=vec3(0),v=vec3(0);for(int j=0;j<4;j++)for(int i=0;i<4;i++){vec2 d=(vec2(i,j)/3.)*s;vec3 c=textureLod(tCol,vUv+d.x*a+d.y*b,0.).rgb;m+=c;v+=c*c;}m/=16.;v=abs(v/16.-m*m);float w=1./(1.+pow((v.r+v.g+v.b)*uSharp,4.));res+=m*w;W+=w;}
 o=vec4(res/W,textureLod(tCol,vUv,0.).a);}`;

export const FINISH_HEAD = `${H}uniform sampler2D tCol,tNor,tId,tTen,tRaw;uniform float uS;uniform vec4 uView;uniform vec3 uCam,uSun;uniform mat4 uIVP;${NOISE}${TEX}${TAIL}
// uS: pixels per 1/900 of the frame height, so line weights hold at any resolution
int idAt(vec2 u){return int(textureLod(tId,u,0.).r*32.+.5);}
vec4 idv(vec2 u){return textureLod(tId,u,0.);}
bool isSky(vec2 u){return textureLod(tNor,u,0.).w>400.;}
/// ink line coverage from depth, crease and id discontinuities. w in reference pixels. x: silhouettes, y: creases, z: material borders
vec3 lines(vec2 u,float w){vec2 t=w*uS/uRes;vec4 c=textureLod(tNor,u,0.);float z=c.w+uFocus;vec4 i=idv(u);vec3 r=vec3(0);vec2 D[4]=vec2[4](vec2(1,0),vec2(0,1),vec2(.7,.7),vec2(-.7,.7));
 for(int k=0;k<4;k++){vec4 a=textureLod(tNor,u+D[k]*t,0.),b=textureLod(tNor,u-D[k]*t,0.);float za=a.w+uFocus,zb=b.w+uFocus;
  float dd=abs(za+zb-2.*z)/.2;r.x=max(r.x,smoothstep(.5,1.4,dd));
  float same=step(dd,2.);r.y=max(r.y,same*smoothstep(.25,.75,1.-dot(a.xyz,b.xyz)));
  vec4 ia=idv(u+D[k]*t),ib=idv(u-D[k]*t);r.z=max(r.z,step(.02,abs(ia.r-ib.r)));r.y=max(r.y,step(.004,abs(ia.g-ib.g))*step(abs(ia.r-ib.r),.02)*.0);}
 return r;}
/// element borders (individual tiles, planks, stones) from the per-element tint
float seams(vec2 u,float w){vec2 t=w*uS/uRes;vec4 c=idv(u);float r=0.;r=max(r,step(.01,abs(idv(u+vec2(t.x,0)).g-c.g)));r=max(r,step(.01,abs(idv(u+vec2(0,t.y)).g-c.g)));return r;}
vec3 worldAt(vec2 u){vec4 p=uIVP*vec4(u*2.-1.,.5,1.);vec3 d=normalize(p.xyz/p.w-uCam);return d;}
/// stroke direction from the image structure
vec2 flow(vec2 u){vec3 T=textureLod(tTen,u,0.).xyz;float q=sqrt(max((T.x-T.y)*(T.x-T.y)+4.*T.z*T.z,0.));vec2 e=vec2(.5*(T.x+T.y+q)-T.x,-T.z);return dot(e,e)>1e-10?normalize(e):vec2(1,0);}
/// bristle texture combed along the strokes (line-integral of grain), 0..1
float bristle(vec2 u,float len,float sc){vec2 p=u*uRes/uS,q=p;float s=grain(p*sc)*2.,w=2.;for(int k=0;k<2;k++){q=p;float g=k==0?1.:-1.;for(int i=0;i<7;i++){vec2 f=flow(q*uS/uRes);q+=f*g*len;s+=grain(q*sc);w+=1.;}}return sat((s/w-.5)*2.6+.5);}
float paperH(vec2 px){return texture(tGrain,px/1024.).g;}
float fibers(vec2 px){return texture(tGrain,px/1024.).b;}
vec3 sample_(vec2 u){return textureLod(tCol,u,0.).rgb;}
vec3 satu(vec3 c,float k){float l=luma(c);return max(mix(vec3(l),c,k),0.);}
vec3 contrast(vec3 c,float k,float p){return sat((c-p)*k+p);}
`;
export const FINISH_MAIN = `void main(){o=vec4(sat(finish(vUv)),1.);}`;

export const OUT = `${H}uniform sampler2D tCol,tPrev;uniform float uFx,uWipe,uPix;uniform vec2 uOut,uSrc;${NOISE}${TEX}
vec3 S(vec2 u){return textureLod(tCol,u,0.).rgb;}
vec3 fxaa(vec2 u){vec2 t=1./uSrc;vec3 L=vec3(.299,.587,.114);vec3 m=S(u);float lm=dot(m,L),nw=dot(S(u+t*vec2(-1,-1)),L),ne=dot(S(u+t*vec2(1,-1)),L),sw=dot(S(u+t*vec2(-1,1)),L),se=dot(S(u+t*vec2(1,1)),L);
 float mn=min(lm,min(min(nw,ne),min(sw,se))),mx=max(lm,max(max(nw,ne),max(sw,se)));vec2 d=vec2(-((nw+ne)-(sw+se)),(nw+sw)-(ne+se));float r=max((nw+ne+sw+se)*.03125,.0078125);d=clamp(d/(min(abs(d.x),abs(d.y))+r),-8.,8.)*t;
 vec3 a=.5*(S(u+d*(1./3.-.5))+S(u+d*(2./3.-.5))),b=a*.5+.25*(S(u-d*.5)+S(u+d*.5));float lb=dot(b,L);return lb<mn||lb>mx?a:b;}
void main(){vec3 c;if(uPix>1.)c=texelFetch(tCol,ivec2(vUv*uSrc),0).rgb;else c=uFx>.5?fxaa(vUv):S(vUv);
 if(uWipe<1.){vec2 q=(vUv-.5)*vec2(uOut.x/uOut.y,1.);float n=nz(q*5.)*.55+nz2(q*17.)*.2+length(q)*.62;float e=uWipe*1.55-.12;float k=smoothstep(e-.03,e+.03,n);float ed=smoothstep(.07,0.,abs(n-e));vec3 p=textureLod(tPrev,vUv,0.).rgb;c=mix(c,p,k);c=mix(c,vec3(1.),ed*.35);}
 c+=(hash12(gl_FragCoord.xy+floor(uTime*60.))-.5)/255.;o=vec4(c,1.);}`;
