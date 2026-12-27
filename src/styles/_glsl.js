// Pattern helpers that several styles share. Include with glsl.lib.
export const LIB = /* glsl */`
float band(float x,float c,float w){return smoothstep(w,w*.4,abs(x-c));}
/// expanding rings hugging the real shoreline. k: spacing, returns 0..1 line mask
float rings(vec2 w,float d,float k,float width,float wob){float q=d+(nz(w*.9)-.5)*wob;float f=abs(fract(q/k-uTime*.05)-.5)*2.;return smoothstep(1.-width,1.-width*.4,f);}
/// broken surf line against rocks
float surf(vec2 w,float d,float reach){float n=nz(w*1.5+uTime*.12)*.6+nz2(w*4.-uTime*.1)*.4;float e=reach*(.35+1.3*n)+.05*sin(uTime*1.1+n*9.);return smoothstep(e,e*.45,d);}
/// short horizontal dashes of light, wave crests seen from afar
float dashes(vec2 w,vec2 s,float th){vec2 q=w*s;float n=nz(q+vec2(uTime*.05,0.))*.65+nz2(q*2.1-vec2(uTime*.07,0.))*.35;return smoothstep(th,th+.05,n);}
/// rotates world xz so x runs across the default camera view
vec2 across(vec2 w){return vec2(w.x+w.y,w.y-w.x)*.7071;}
`;
