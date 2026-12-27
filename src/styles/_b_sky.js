// Backdrop helpers for the hand-made styles. All noise wraps every 96 units, so a painted panorama closes on itself after one turn.
export const SKYLIB = `
float sAA(){return uView.z/uRes.y;}
/// coverage of a shape whose signed inside distance is d (world units on screen)
float over_(float d){return smoothstep(-.8,.8,d/sAA());}
/// value noise with n cells per turn: one dimensional, two dimensional
float s1(float x,float n,float s){float t=x*n/96.,i=floor(t),f=t-i;f=f*f*(3.-2.*f);return mix(hash12(vec2(mod(i,n),s)),hash12(vec2(mod(i+1.,n),s)),f);}
float s2(vec2 q,float n,float s){vec2 t=q*n/96.+vec2(0.,s*19.),i=floor(t),f=t-i;f=f*f*(3.-2.*f);float a=mod(i.x,n),b=mod(i.x+1.,n);return mix(mix(hash12(vec2(a,i.y)),hash12(vec2(b,i.y)),f.x),mix(hash12(vec2(a,i.y+1.)),hash12(vec2(b,i.y+1.)),f.x),f.y);}
/// the same noise with straight runs between the points: whittled, angular
float j1(float x,float n,float s){float t=x*n/96.,i=floor(t);return mix(hash12(vec2(mod(i,n),s)),hash12(vec2(mod(i+1.,n),s)),t-i);}
/// rolling ridge line, amplitude 1
float roll_(float x,float n,float s){return s1(x,n,s)*.68+s1(x,n*2.+1.,s+3.)*.24+s1(x,n*5.,s+5.)*.08;}
/// tiling texture grain, a and b cells per turn across and up
float sg_(vec2 q,float a,float b){return texture(tGrain,q*vec2(a,b)/96.).r;}
/// slot k of a row of n per turn: x offset from the slot's centre in units, two random numbers, slot id
vec4 slot_(float x,float n,float s){float w=96./n,t=x/w,i=floor(t),id=mod(i,n);vec2 r=hash22(vec2(id+s*37.,s+5.));return vec4((t-i-.5-(r.x-.5)*.35)*w,r,id);}
/// row of peaks. o: offset from the summit, summit height, id, slope on this side
float peaks_(float x,float n,float s,float lo,float hi,float sl,out vec4 o){float w=96./n,i0=floor(x/w),h=-9.;o=vec4(0);for(int k=-1;k<=1;k++){float i=i0+float(k),id=mod(i,n);vec2 r=hash22(vec2(id+s*31.,s+7.));float dx=x-(i+.22+.56*r.x)*w,ph=mix(lo,hi,r.y),g=sl*(dx<0.?mix(.78,1.25,fract(r.x*7.3)):mix(.78,1.25,fract(r.y*9.1))),v=ph-abs(dx)*g;if(v>h){h=v;o=vec4(dx,ph,id,g);}}return h;}
/// row of rounded domes. o as above, w: half width of a dome
float domes_(float x,float n,float s,float lo,float hi,float wd,float pw,out vec4 o){float w=96./n,i0=floor(x/w),h=-9.;o=vec4(0);for(int k=-1;k<=1;k++){float i=i0+float(k),id=mod(i,n);vec2 r=hash22(vec2(id+s*31.,s+7.));float dx=x-(i+.25+.5*r.x)*w,ph=mix(lo,hi,r.y),q=wd*mix(.8,1.2,fract(r.x*7.3)),v=ph*(1.-pow(abs(dx)/q,pw));if(v>h){h=v;o=vec4(dx,ph,id,q);}}return h;}`;
