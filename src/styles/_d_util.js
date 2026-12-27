// Helpers for the shell, volcanic, celestial and porcelain styles.
import * as K from '../kit/lib.js';
import { matDefs } from '../render/common.glsl.js';
const { M, TAU, PI, clamp, mix, rng } = K;
/** World point that sits under a pixel of the 1000 px gallery view, for a plane at height y. Used to compose surroundings. */
export const atScreen = (px, py, y = -2.3) => { const s = 39.5, a = (px - 500) / s, b = (500 - py - (y - 3) * s * .814) / (s * .5807); return [-.8 + (a + b) * .7071, y, 1.5 + (a - b) * .7071]; };
/** Tube along a flat spiral in the local XY plane, centre at the origin. r0 -> r1 over `turns`, tube radius from fn. */
export function spiral(g, o) { const n = o.n ?? 26, P = []; for (let i = 0; i <= n; i++) { const t = i / n, a = (o.a0 ?? 0) + (o.dir ?? 1) * t * o.turns * TAU, r = o.r0 * (1 - t) ** (o.p ?? 1) + o.r1 * (1 - (1 - t) ** (o.p ?? 1)); P.push([Math.cos(a) * r, Math.sin(a) * r, (o.lift ?? 0) * (o.lp ? t ** o.lp : t)]); } g.tube(P, o.rad, { seg: o.seg ?? 9, sub: o.sub ?? 2, ...o.tube }); }
/** Half ring over the top of something: a flat band bent in the YZ plane at offset x. */
export function strap(g, x, prof, w, t) { g.with({ p: [x, 0, 0], r: [0, PI / 2, 0] }, q => q.sweep(prof, K.rrect(t, w, Math.min(t, w) * .3, 2))); }
/** Chamfered-square radius multiplier for a tower of unit half-width. c: 1 = octagon-ish cut, .7 = sharp square. */
export const squarish = (a, c = 1.22) => { const s = Math.abs(Math.sin(a)), k = Math.abs(Math.cos(a)); return Math.min(1 / Math.max(s, k), c / (s + k) * 1.0); };
/** For finish(): material ids plus an edge-curvature probe. */
export const EDGE = matDefs + /* glsl */`
/// +convex / -concave from view-space normals, w in reference pixels
float bend(vec2 u,float w){vec2 t=w*uS/uRes;vec4 l=textureLod(tNor,u-vec2(t.x,0),0.),r=textureLod(tNor,u+vec2(t.x,0),0.),d=textureLod(tNor,u-vec2(0,t.y),0.),e=textureLod(tNor,u+vec2(0,t.y),0.);float k=(r.x-l.x)+(e.y-d.y);float j=max(abs(r.w-l.w),abs(e.w-d.w));return k*smoothstep(.5,.2,j);}
`;
/** Building blocks for painted skies in skyQ() coordinates. Every pattern joins up after a full turn (96 units). */
export const SKYLIB = /* glsl */`
/// noise with r.x whole repeats per turn, 16 features in each; r.y scales the vertical the same way. l: blur level
float nw(vec2 q,vec2 r,float l){return textureLod(tNoise,q*r/96.,l).r;}
float nw2(vec2 q,vec2 r,float l){return textureLod(tNoise,q*r/96.+vec2(.37,.61),l).g;}
/// signed distance in x to a feature at c that returns every per units
float rx(float x,float c,float per){return mod(x-c+.5*per,per)-.5*per;}
/// flat-topped (e large) or pointed silhouette: half width w of the top, foot s, height h
float hump(float x,float w,float s,float h,float e){return h*pow(sat((w+s-abs(x))/s),e);}
/// lumpy cloud top: height of a row of round heads, n cells a turn, 0 .. 1
float cum(float x,float n,float sd){float w=96./n,c=floor(x/w),h=0.;for(int i=-1;i<=1;i++){float k=c+float(i),m=mod(k,n);vec2 a=hash22(vec2(m,sd));float d=(x-(k+.5+(a.x-.5)*.5)*w)/w,r=.50+.22*a.y;h=max(h,(.45*a.y+sqrt(max(r*r-d*d,0.))*1.45)/1.45);}return h;}
/// heap of round puffs on a base line at the origin, w wide and h high. xyz: normal of the front puff, w: signed depth inside the heap
vec4 puffs(vec2 p,float w,float h,float sd){vec4 b=vec4(0,0,1,-9.);float zb=-9.;if(abs(p.x)>w*.75||p.y>h*1.25||p.y<-h*.4)return b;for(int k=0;k<11;k++){float f=float(k),a=hash11(f*7.+sd),e=hash11(f*13.+sd+40.),u=(f+.5)/11.*2.-1.;float r=h*(.25+.20*a)*(1.-.45*u*u);vec2 c=vec2(u*w*.44,(1.-u*u)*h*(.06+.60*e));vec2 d=p-c;float in_=r-length(d);float z=sqrt(max(r*r-dot(d,d),0.))+e*h*.12;if(in_>0.&&z>zb){zb=z;b.xyz=vec3(d/r,sqrt(max(1.-dot(d,d)/(r*r),0.)));}b.w=max(b.w,in_);}return b;}
`;
