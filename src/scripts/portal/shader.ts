// GLSL ES 3.00 for the gateway (DESIGN.md 5.4 and 5.5). The strings carry no comments (bytes
// ship to every visitor); the notes live here in TypeScript. Tier variants come from the
// #define block that scene.ts writes, so one source covers Workbench, Eevee and Cycles.

/**
 * A full-screen triangle from gl_VertexID; no buffers. Float maths only, here and everywhere below:
 * WebKit has returned wrong values from integer bit operations (DESIGN-2.md 3.5, AT-28).
 */
export const VERTEX = `#version 300 es
void main(){float i=float(gl_VertexID);gl_Position=vec4(vec2(mod(i,2.),floor(i*.5))*4.-1.,0.,1.);}`;

// Luminance-only ACES (Narkowicz) so the umber hue survives, then a hue-preserving roll-off
// for channels that still exceed 1 (a filmic shoulder toward the emissive core), then sRGB.
const TONE = `
vec3 tone(vec3 c){
float L=dot(c,vec3(.2126,.7152,.0722));
c*=L*(2.51*L+.03)/(L*(2.43*L+.59)+.14)/max(L,1e-5);
float m=max(c.r,max(c.g,c.b));
if(m>1.)c=mix(c/m,vec3(1.),min(.25,(m-1.)*.2));
c=clamp(c,0.,1.);
return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;

// Uniforms, globals and the signed distance functions. `hub` gates the hub objects per ray (the
// portal rule); `solid` drops the torus from map() for floor reflections. ZERO keeps loops from
// being unrolled, which keeps compiles short on ANGLE/D3D.
//
// Boundary II uniforms (DESIGN-2.md 3.5). Every one is neutral at its GL default of zero, so the
// image is unchanged until the engine sets them: uPlate (index, amount) slides one plate out along
// PULL and eases its twist to PULL_TWIST; uRead holds 24 read flags per component, decoded with
// float maths only; uSwing swings the bob and thread about the pivot at the thread's top (a positive
// angle moves the bob toward +x); uFrag0 offsets the fragment so a realm view renders its part of
// the full frame; uSolid (Eevee and Cycles) draws the stack as one twisted solid when its plates
// would be thinner than a few device pixels. Workbench (PLATE_SOLID 1) always draws the solid, with
// the same shading, so its sides carry no dashed plate edges (F16d). PLATE_DATA (from glslDefines,
// optional) is an array constructor, `float[PLATES](c0,c1,…)` with float literals, one code per
// plate: +1 series (warmer edge), +4 archived (frosted). The `uSwing!=0.` branches keep the resting
// image bit-identical.
const HEAD = `
precision highp float;
uniform vec2 uRes,uShift,uJitter,uFrag0,uPlate;
uniform vec3 uCamPos,uCamTgt,uVoid,uHaze,uFloor,uSteel,uMetal,uBronze,uGlass,uEmit,uEmitCore,uField,uKey,uRead;
uniform float uSpread,uRingGain,uCut,uExposure,uKeyGain,uSwing,uSolid;
uniform int uFrame;
uniform vec4 uHover;
out vec4 oCol;
#ifdef PASSES
vec3 em;
#endif
#define ZERO min(uFrame,0)
bool hub,solid=true;
float lipInk=0.;
vec3 cStack,cBob;
vec2 dsk;
float pix,lit,fog;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float sdBox(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float sdRing(vec3 p){p-=RING_C;return length(vec2(length(p.xy)-RING_R,p.z))-RING_W;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float pull(float i){return uPlate.y*(1.-step(.5,abs(i-uPlate.x)));}
vec3 plate(vec3 q,float i,float k){q-=vec3(PLATE_LEAN*i+PULL.x*k,PLATE_Y0+PLATE_PITCH*i,PULL.z*k);q.xz*=rot(mix(PLATE_TWIST0+PLATE_TWIST*i,PULL_TWIST,k));return q;}
#ifdef PLATE_DATA
const float PD[PLATES]=PLATE_DATA;
float pdata(float i){return PD[int(clamp(i,0.,float(PLATES-1)))];}
#else
float pdata(float i){return 0.;}
#endif
float readf(float i){float c=i<24.?uRead.x:i<48.?uRead.y:uRead.z;return mod(floor(c/exp2(mod(i,24.))),2.);}
vec3 slab(vec3 p){return vec3(PLATE.x,clamp(pix*length(p-uCamPos),PLATE.y,PLATE_PITCH*.5),PLATE.z);}
`;

// The scene. Plates: limited domain repetition over the two plates that bracket p.y, so an
// overhanging corner of the next plate is never stepped through, plus the pulled plate (uPlate) on
// its own: it reaches past the stack, where the two bracketing plates would let a ray step over it.
// Block: optional cutaway of the
// front-right quadrant with a lattice of bars inside it. Bob: sphere smooth-unioned with a cone.
const MAP = `
vec2 map(vec3 p){
vec2 r=vec2(solid?sdRing(p):1e3,1.);
if(!hub)return r;
vec3 q=p-cStack;
float d=sdBox(q-vec3(.035+PULL.x*.5*uPlate.y,.2,PULL.z*.5*uPlate.y),vec3(.54+PULL.x*.5*uPlate.y,.22,.55+PULL.z*.5*uPlate.y),0.);
if(d<.04){
#if PLATE_SOLID==0
if(uSolid<.5){
float i=clamp(floor((q.y-PLATE_Y0)/PLATE_PITCH),0.,float(PLATES-1));
float j=min(i+1.,float(PLATES-1));
vec3 e=slab(p);
float a=sdBox(plate(q,i,pull(i)),e,PLATE_ROUND),b=sdBox(plate(q,j,pull(j)),e,PLATE_ROUND),c=uPlate.y>0.?sdBox(plate(q,uPlate.x,uPlate.y),e,PLATE_ROUND):1e3;
d=min(min(a,b),c);
if(d<r.x)r=vec2(d,10.+(c<=d?uPlate.x:a<b?i:j));
}else
#endif
{
float i=clamp((q.y-PLATE_Y0)/PLATE_PITCH,0.,float(PLATES-1)),h=PLATE_PITCH*float(PLATES-1)*.5;
vec3 c=plate(q,i,0.);c.y=q.y-PLATE_Y0-h;
d=sdBox(c,vec3(PLATE.x,h+PLATE.y,PLATE.z),PLATE_ROUND)*.7;
if(d<r.x)r=vec2(d,6.);
if(uPlate.y>0.){d=sdBox(plate(q,uPlate.x,uPlate.y),slab(p),PLATE_ROUND);if(d<r.x)r=vec2(d,74.+uPlate.x);}
}
}else r.x=min(r.x,d);
q=p-BLOCK_C;
d=sdBox(q,BLOCK_H,BLOCK_ROUND);
if(uCut>.001&&d<.3){
float h=BLOCK_H.y*uCut,c=sdBox(q-vec3(.3,BLOCK_H.y+.05-h,.3),vec3(.3,h+.05,.3),0.);
d=max(d,-c);
vec3 g=q-LATTICE*round(q/LATTICE);
float l=min(min(length(g.xy),length(g.yz)),length(g.xz))-LATTICE_BAR*.5;
l=max(l,max(c+.01,sdBox(q,BLOCK_H-.01,0.)));
if(l<r.x)r=vec2(l,4.);
}
if(d<r.x)r=vec2(d,3.);
q=p-cBob;
if(uSwing!=0.){q.y-=THREAD_Y1;q.xy*=rot(uSwing);q.y+=THREAD_Y1;}
d=length(q-vec3(0.,.88,0.))-.3;
if(d<.04){
float s=length(q-vec3(0.,BOB_Y,0.))-BOB_R;
vec2 w=vec2(length(q.xz),CONE_TIP-q.y),k=vec2(BOB_R,CONE_TIP-CONE_TOP);
vec2 e=w-k*clamp(dot(w,k)/dot(k,k),0.,1.),f=w-k*vec2(clamp(w.x/k.x,0.,1.),1.);
d=smin(s,sqrt(min(dot(e,e),dot(f,f)))*sign(max(w.y*k.x-w.x*k.y,k.y-w.y)),BOB_K);
if(d<r.x)r=vec2(d,5.);
}else r.x=min(r.x,d);
return r;
}
vec3 nrm(vec3 p){
vec3 n=vec3(0.);
for(int i=ZERO;i<4;i++){float f=float(i);vec3 e=.5773*(2.*mod(vec3(floor((f+3.)*.5),floor(f*.5),f),2.)-1.);n+=e*map(p+.0004*e).x;}
return normalize(n);
}
float occ(vec3 p,vec3 n){
float o=0.,s=1.;
for(int i=ZERO;i<5;i++){float h=.015+.09*float(i);vec3 q=p+n*h;o+=(h-min(map(q).x,q.y))*s;s*=.7;}
return clamp(1.-2.2*o,0.,1.);
}
float shadow(vec3 o,vec3 l){
float r=1.;
#if SHADOW_STEPS>0
float t=.015;
for(int i=ZERO;i<SHADOW_STEPS;i++){float h=map(o+l*t).x;r=min(r,10.*h/t);t+=clamp(h,.02,.4);if(r<.002||t>7.)break;}
#endif
return clamp(r,0.,1.);
}
`;

// Lighting. env() is the studio as reflections see it: backdrop, the lit floor (with the contact
// mark), a reflector card behind the camera (never seen directly; it gives the satin metals a
// gradient to show), the key softbox, and the ring's lip as an emissive circle in the plane z = 0
// plus its haze halo. Every term is prefiltered by roughness and keeps its energy as it widens,
// so object reflections converge without noise. Roughness is Blender's: the lobe is about 2·r²
// wide. Metal tokens are the colours a viewer reads, so F0 is their square root (display value).
//
// The white cyc. Light added onto a bright surface vanishes in the tone curve, so in the light
// theme the hub's emitters (lattice, top plate, floor mark) cover the surface under them instead
// of adding to it (`v` and `ink`), and the plates' edges read as dark smoked glass rather than a
// grey highlight. The ring's lip does the same (F16c): on the cyc the inner half of the tube's face
// is the umber emissive as ink, wide enough to keep 3:1 against the white around it on a phone, and
// drawn over the distance fog (lipInk), which would otherwise lift it to a pale pink; the steel
// outside the lip is lifted toward white (STEEL_LIFT), so at rest the lip is one crisp line on the
// cyc rather than ink with a grey band beside it. `lit` is the theme weight, taken from the void's
// luminance so it eases with the palette; it is exactly 0 in the dark studio, where every term
// reduces to plain addition.
//
// Plates (ids 10+i, the pulled one 74+i in solid mode) carry their own data: frost, series gain and
// read dimming. The solid (id 6) stands for plates too thin to draw: its sides are all edge, so
// they take the share of each pitch that the plates' edges cover, and the hover glow is the
// average of the lit plates rather than a lit wall.
const LIGHT = `
vec3 jit(vec3 r,float g){
if(uFrame==0)return r;
vec3 t=normalize(cross(r,vec3(.31,.95,.17)));
g*=2.*g;return normalize(r+g*(dsk.x*t+dsk.y*cross(r,t)));
}
float mark(vec2 xz,float fw){return hub?1.-smoothstep(MARK_W*.5-fw,MARK_W*.5+fw,abs(length(xz-cBob.xz)-MARK_R)):0.;}
vec3 sky(vec3 r){return mix(uHaze,uVoid,smoothstep(0.,.45,r.y));}
vec3 env(vec3 p,vec3 r,float g){
vec3 c=sky(r);
if(r.y<0.){
float t=-p.y/r.y;vec3 f=p+r*t;
float k=mark(f.xz,.01+g*g*t*2.);
c=mix(uFloor*(uKey*uKeyGain*KEY.y+uHaze*AMB)*(1.-k*lit)+uEmit*MARK_GAIN*k,uHaze,1.-exp(-fog*t));
}
c=mix(c,uKey*uKeyGain*CARD,smoothstep(.1,.7,r.z)*smoothstep(-.15,.1,r.y)*smoothstep(.75,.2,r.y));
float d=dot(r,KEY);
if(d>0.){
vec2 s=abs(vec2(dot(r,KEY_U),dot(r,KEY_V)))/d;float w=.02+g*g*3.;
c+=uKey*uKeyGain*SOFTBOX*smoothstep(SB_W+w,SB_W-w,s.x)*smoothstep(SB_H+w,SB_H-w,s.y);
}
float t=-p.z/r.z;
if(t>0.){
float e=abs(length(p.xy+r.xy*t-RING_C.xy)-RING_R),w=RING_W+g*g*t*2.;
c+=uEmit*uRingGain*(LIP*.6*RING_W/w*smoothstep(w,0.,e)+HALO*exp(-GLOW_K*e));
}
return c;
}
vec3 ringLight(vec3 p,vec3 n){
vec3 l=RING_C+RING_R*normalize(vec3(p.xy-RING_C.xy,0.)+vec3(0.,1e-4,0.))-p;
float d=dot(l,l);
return uEmit*uRingGain*max(dot(n,l*inversesqrt(d)),0.)/(1.+RING_FALL*d);
}
vec3 shade(vec3 p,vec3 n,vec3 rd,float id,bool full){
vec3 a=uGlass,e=vec3(0.),ink=vec3(0.);
float m=0.,g=.03,f0=.06,c=max(dot(n,-rd),0.),v=0.;
if(id<1.5){
vec3 q=p-RING_C;
float l=dot(n,normalize(-q));
a=sqrt(uSteel);m=1.;g=.22;
a*=.88+.24*abs(sin(atan(q.y,q.x)*180.));
float u=smoothstep(.45,.65,l);
e=mix(uEmit,uEmitCore,smoothstep(.85,.95,l))*LIP*uRingGain*u;
a*=1.-LIP_MATTE*lit*u;
a=mix(a,vec3(1.),lit*STEEL_LIFT*(1.-u));
v=lit*smoothstep(.1,.2,l);ink=uEmit*LIP_INK;e*=1.-v;lipInk=v;
}else if(id<3.5){
a=sqrt(uMetal);m=1.;g=ROUGH_ALU;
float u=(abs(n.x)>abs(n.z)?p.z:p.x)*40.;
a*=.92+.1*fract(sin(floor(u)*91.7)*4375.)+.06*fract(sin(floor(u*3.7)*47.3)*2113.)*smoothstep(.12,.04,length(p-uCamPos)*pix*150.);
}else if(id<4.5){
a=sqrt(uMetal);m=1.;g=.3;e=uEmit*LATTICE_GAIN;v=lit;
}else if(id<5.5){
a=mix(sqrt(uBronze),uBronze*1.3,lit)*(1.+BRONZE_HOVER*uHover.z);m=1.;g=ROUGH_BRONZE;
}else{
vec3 q=p-cStack;
float i=id-10.,k=0.,b=id<6.5?0.:1.;
if(i>63.5){i-=64.;k=uPlate.y;}
else if(b<.5)i=clamp((q.y-PLATE_Y0)/PLATE_PITCH,0.,float(PLATES-1));
else k=pull(i);
vec3 sl=slab(p);
q=sl-abs(plate(q,i,k));
float w=max(PLATE_EDGE,1.5*pix*length(p-uCamPos)),edge=(1.-smoothstep(.002,w,min(q.x,q.z)))*PLATE_EDGE/w;
float pd=b*pdata(i),fr=step(3.5,pd);
g=mix(g,FROST_GLOSS,fr);f0=mix(f0,FROST_F0,fr);
edge*=(1.+(SERIES_GAIN-1.)*mod(pd,2.))*(1.-READ_DIM*b*readf(i))*(b>.5||n.y>.5?1.:min(1.,2.*sl.y/PLATE_PITCH));
e=edge*(uEmit*((i>float(PLATES)-1.5?PLATE_TOP:0.)+PLATE_TOP*PLATE_HOVER*uHover.x+PLATE_TOP*PULL_GLOW*k)+(uKey*.4+uGlass*8.)*uKeyGain*EDGE_KEY*(.25+.75*max(dot(n,KEY),0.))*(1.-lit));
v=edge*lit*INK;ink=uGlass*INK_TONE;
}
#ifdef PASSES
em=e;
#endif
float o=full?occ(p,n):1.;
vec3 l=KEY;
if(uFrame>0)l=normalize(KEY+PENUMBRA*(dsk.y*KEY_U-dsk.x*KEY_V));
float s=full?shadow(p+n*.003,l):1.;
vec3 F=mix(vec3(f0),a,m);
F+=(1.-F)*pow(1.-c,5.)*(1.-g);
vec3 dif=a*(1.-m)*(uKey*uKeyGain*max(dot(n,l),0.)*s+ringLight(p,n)+mix(uFloor*.5,uHaze,.5+.5*n.y)*AMB*o);
vec3 r=reflect(rd,n),E=env(p,r,g);
if(id>1.5){
E=mix(E,uSteel*FLAG,lit*max(max(smoothstep(.5,.8,abs(r.x))*smoothstep(-.3,.1,r.y)*smoothstep(.7,.3,r.y),HORIZON*smoothstep(.08,0.,abs(r.y-.02))),FLOOR_CARD*smoothstep(.2,.6,r.z)*smoothstep(.1,-.15,r.y)));
E+=uKey*uKeyGain*RIM_STRIP*(1.-lit)*(1.-abs(n.y))*smoothstep(.45,.75,-r.z)*smoothstep(.35,0.,abs(r.y-.15));
}
return mix(dif*(1.-F)+E*F*mix(o,1.,.4)*mix(s,1.,.6),ink,v)+e;
}
`;

// One primary ray: march to the first object or the analytic floor, shade, reflect the floor
// (a second march on Eevee and Cycles, the studio env on Workbench), add fog, the thread, the
// ring's haze glow and the smoked membrane, then fade to the crossing field near the plane z = 0.
// The floor's march leaves the torus out (solid = false) and lets env() draw the lip: a thin
// emitter seen through a glossy lobe is the one thing 16 samples cannot resolve. Traced hits are
// clamped at 1.0 (Cycles' "clamp indirect"). A march that runs out of steps within 2 cm of a
// surface counts as a hit, so grazing rays past the plate stack do not speckle.
const MAIN = `
vec2 trace(vec3 ro,vec3 rd,float tmax,int steps,float t,inout float glow){
vec2 h;
for(int i=ZERO;i<steps;i++){
vec3 p=ro+rd*t;h=map(p);
glow+=exp(-GLOW_K*sdRing(p))*GLOW_A*h.x;
if(h.x<2e-4*t+1e-4)break;
t+=h.x;
if(t>tmax)break;
}
return t<tmax&&h.x<.02?vec2(t,h.y):vec2(tmax,0.);
}
bool through(vec3 o,vec3 d){float t=-o.z/d.z;return t>0.&&length(o.xy+d.xy*t-RING_C.xy)<RING_R;}
vec3 render(vec2 fc){
vec2 uv=(2.*(fc+uJitter)-uRes)/min(uRes.x,uRes.y);
vec3 ro=uCamPos,ww=normalize(uCamTgt-ro),uu=normalize(cross(ww,vec3(0.,1.,0.))),vv=cross(uu,ww);
vec3 rd=normalize((uv.x-uShift.x)*uu+(uv.y-uShift.y)*vv+FOCAL*ww);
bool disc=ro.z>0.&&through(ro,rd);
hub=ro.z<=0.||disc;
bool inHub=hub;
float tf=rd.y<0.?-ro.y/rd.y:1e4,glow=0.;
vec2 h=trace(ro,rd,min(tf,60.),STEPS,uFrame>0?fract(ign(fc)+uJitter.x)*.08:0.,glow);
float th=h.y>0.?h.x:tf;
vec3 p=ro+rd*th,col;
if(h.y>0.)col=shade(p,nrm(p),rd,h.y,true);
else if(rd.y<0.){
vec3 n=vec3(0.,1.,0.),r=jit(reflect(rd,n),ROUGH_FLOOR);
float o=occ(p,n),c=-rd.y,F=.04+.96*pow(1.-c,5.);
vec3 l=uFrame>0?normalize(KEY+PENUMBRA*(dsk.y*KEY_U-dsk.x*KEY_V)):KEY;
vec3 dif=uFloor*(uKey*uKeyGain*KEY.y*shadow(p+n*.003,l)+ringLight(p,n)+uHaze*AMB*o);
vec3 ref;
#if REFL_STEPS>0
hub=p.z>0.?through(p,r):inHub;
float g2=0.;
solid=false;
vec2 k=trace(p,r,30.,REFL_STEPS,.01,g2);
solid=true;
if(k.y>0.){vec3 q=p+r*k.x;ref=shade(q,nrm(q),r,k.y,false);ref=mix(ref*min(1.,mix(REFL_CLAMP,1.,lit)/max(max(ref.r,ref.g),max(ref.b,1e-4))),uHaze,1.-exp(-fog*k.x));}
else ref=env(p,r,ROUGH_FLOOR);
hub=inHub;
#else
ref=env(p,r,ROUGH_FLOOR);
#endif
float mk=mark(p.xz,th*pix/max(c,.05));
col=(dif*(1.-F)+ref*F*mix(o,1.,.5))*(1.-mk*lit)+uEmit*MARK_GAIN*(1.+MARK_HOVER*uHover.w)*mk;
}
else col=sky(rd);
if(h.y>0.||rd.y<0.)col=mix(col,uHaze,(1.-exp(-fog*th))*(1.-lipInk));
if(inHub){
vec3 so=ro,sd=rd;
if(uSwing!=0.){vec3 v=vec3(cBob.x,THREAD_Y1,cBob.z);so-=v;so.xy*=rot(uSwing);so+=v;sd.xy*=rot(uSwing);}
vec2 d=sd.xz;
float t=dot(cBob.xz-so.xz,d)/dot(d,d),y=so.y+sd.y*t;
if(t>0.&&t<th&&y>THREAD_Y0&&y<THREAD_Y1){
float fp=t*pix,w=max(THREAD_R,fp*.5),a=(1.-smoothstep(w-fp*.5,w+fp*.5,length(so.xz+d*t-cBob.xz)))*THREAD_R/w;
col=mix(col,mix(uKey*THREAD_GAIN,uHaze,1.-exp(-fog*t)),a);
}
}
col+=uEmit*uRingGain*glow*GLOW_GAIN;
if(disc){
float t=-ro.z/rd.z,r=length(ro.xy+rd.xy*t-RING_C.xy),fr=pow(1.-abs(rd.z),5.)*.96+.04;
if(t<th)col=mix(col,mix(uGlass,uHaze,1.-exp(-fog*t)),MEMBRANE*(1.-.8*lit))+uEmit*uRingGain*RIM*smoothstep(.8*RING_R,RING_R,r)+env(ro+rd*t,reflect(rd,vec3(0.,0.,1.)),.04)*fr;
}
float f=(1.-smoothstep(.05,.4,abs(ro.z)))*step(length(ro.xy-RING_C.xy),RING_R);
return mix(col,uField,f);
}
void main(){
vec2 fc=gl_FragCoord.xy+uFrag0;
cStack=vec3(-HUB_X*uSpread,0.,STACK_Z);
cBob=vec3(HUB_X*uSpread,0.,BOB_Z);
pix=2./(min(uRes.x,uRes.y)*FOCAL);
lit=smoothstep(.05,.5,dot(uVoid,vec3(.2126,.7152,.0722)));
fog=FOG*(1.-.6*lit);
vec2 u=fract(fract(sin(vec2(dot(fc,vec2(12.9898,78.233)),dot(fc,vec2(39.346,11.135))))*43758.5453)+uJitter+.5);
dsk=sqrt(u.x)*vec2(cos(6.2832*u.y),sin(6.2832*u.y));
vec3 c=render(fc);
#if ACCUM
oCol=vec4(c,1.);
#else
c=tone(c*uExposure);
oCol=vec4(c,1.);
#endif
}
`;

/** Scene pass fragment shader for one tier; `defines` comes from glslDefines(). */
export const sceneSource = (defines: string): string =>
  `#version 300 es\n${defines}\n${EXTRA}${HEAD}${TONE}${MAP}${LIGHT}${MAIN}`;

// Shading constants that are look-development values, not scene geometry.
const EXTRA = `#define SOFTBOX 2.4
#define SB_W .55
#define SB_H .38
#define PENUMBRA .09
#define ROUGH_FLOOR .15
#define ROUGH_ALU .35
#define ROUGH_BRONZE .25
#define PLATE_TOP 2.
#define PLATE_HOVER .4
#define EDGE_KEY .14
#define HALO .08
#define CARD .1
#define LATTICE_GAIN 1.6
#define BRONZE_HOVER .6
#define THREAD_GAIN .5
#define THREAD_R .0012
#define MARK_GAIN 1.2
#define MARK_HOVER 1.
#define INK .8
#define INK_TONE .1
#define FLAG 1.
#define HORIZON .8
#define FLOOR_CARD .9
#define RIM_STRIP .6
#define REFL_CLAMP .3
#define LIP_MATTE .8
#define LIP_INK 1.6
#define STEEL_LIFT .6
#define PULL vec3(.34,0.,.1)
#define PULL_TWIST .12
#define PULL_GLOW 1.2
#define SERIES_GAIN 1.35
#define READ_DIM .6
#define FROST_GLOSS .35
#define FROST_F0 .03
#ifndef PLATE_SOLID
#if TIER==0
#define PLATE_SOLID 1
#else
#define PLATE_SOLID 0
#endif
#endif
`;

/**
 * Present pass: read the accumulated sub-rect, expose, tone-map, vignette and dither to the
 * canvas. Without float targets (ACCUM 0) the scene pass already tone-mapped into RGBA8. uVig
 * scales the 5.5 vignette: 1 in the dark studio, 0.5 on the white cyc (palette.ts VIGNETTE). uVf is
 * the full virtual frame in canvas pixels, so a realm view's canvas takes its part of the frame's
 * vignette, not a vignette of its own. `raw` (the data render passes, F6) copies the values as they are.
 */
export const presentSource = (accumulate: boolean, raw = false): string => `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uOut,uSub,uMax;
uniform vec4 uVf;
uniform float uExposure,uVig;
out vec4 o;
${TONE}
void main(){
vec2 x=gl_FragCoord.xy/uOut,v=(gl_FragCoord.xy-uVf.xy)/uVf.zw;
vec3 c=texture(uTex,min(x*uSub,uMax)).rgb;
${
  raw
    ? 'o=vec4(c,1.);}'
    : `${accumulate ? 'c=tone(c*uExposure);' : ''}
c*=mix(1.,.35+.65*pow(16.*v.x*v.y*(1.-v.x)*(1.-v.y),.18),uVig);
o=vec4(c+(ign(gl_FragCoord.xy)-.5)/255.,1.);
}`
}`;
