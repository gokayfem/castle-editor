// Cloud bank shared by the embroidered, mosaic and beach skies. Positions are in world units on screen, measured from the
// middle of the default view; the bank repeats every 48 units so it closes on itself after a full turn.
export const BANK = [ // x, y above the horizon, half width, half height
  [-4.9, 6.9, 1.9, .85], [-3.1, 7.45, 2.5, 1.5], [-.6, 7.1, 2.2, 1.15],
  [-11.0, 4.6, 2.2, 1.25], [-9.3, 4.25, 1.4, .75], [-12.2, 3.6, 2.0, .7],
  [-3.6, 4.55, 1.45, 1.2], [-1.7, 4.45, 1.6, 1.3], [-6.6, 2.75, 1.75, .8], [-4.9, 2.6, 1.3, .65],
  [.7, 2.85, 1.2, 1.0], [2.0, 2.65, 1.5, .75], [10.4, 4.15, 2.5, 1.45], [8.4, 5.1, .7, 1.2], [6.2, 2.35, 1.5, .5],
  [8.7, 1.15, 1.45, .72], [10.4, .95, 1.7, .55], [-9.6, 1.05, 1.4, .55], [-8.1, .95, 1.5, .45],
  [15.8, 5.6, 2.6, 1.3], [18.0, 6.3, 2.2, 1.5], [16.9, 2.2, 2.2, .75], [22.4, 3.4, 2.2, 1.2], [24.6, 3.1, 1.6, .8], [20.6, 1.0, 1.9, .5], [28.4, 6.6, 2.7, 1.4], [30.6, 6.2, 1.7, 1.0], [27.6, 2.1, 1.6, .7], [31.4, 1.2, 2.0, .55], [33.2, 3.9, 1.6, 1.1],
];
const f = x => x.toFixed(3);
export const BANKGLSL = /* glsl */`
float wrp(float x,float P){return x-P*floor(x/P+.5);}
/// x runs across the default camera view for any camera angle, y towards the viewer
const vec4 CLB[${BANK.length}]=vec4[${BANK.length}](${BANK.map(b => `vec4(${b.map(f).join()})`).join()});
/// the bank at q (from skyQ): x inside amount (0 on the outline), yz offset inside the front puff (-1..1), w its index. b2: second puff
vec4 bank(vec2 q,float flatK){float x=q.x-12.;vec4 o=vec4(-9.,0.,0.,-1.);for(int i=0;i<${BANK.length};i++){vec4 b=CLB[i];vec2 d=vec2(wrp(x-b.x,48.),q.y-b.y)/b.zw;if(d.y<0.)d.y*=flatK;float e=1.-length(d);if(e>o.x)o=vec4(e,d,float(i));}return o;}
/// smooth union of the same puffs, for soft clouds
float bankS(vec2 q,float flatK,float k){float x=q.x-12.,s=0.;for(int i=0;i<${BANK.length};i++){vec4 b=CLB[i];vec2 d=vec2(wrp(x-b.x,48.),q.y-b.y)/b.zw;if(abs(d.x)>1.8||abs(d.y)>1.8)continue;if(d.y<0.)d.y*=flatK;s+=exp((1.-length(d))*k);}return log(s+1e-6)/k;}
`;
