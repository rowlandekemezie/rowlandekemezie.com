// Render passes (DESIGN-2.md F6), loaded only after the first change away from Combined. usePass()
// builds a PASSES variant of a scene program (once; the build waits for the driver, as the choice is
// the visitor's own) and swaps it into the same Program object, so the engine keeps drawing through
// the objects it holds; poll() brings any other scene program over when the engine next uses it. The
// data passes (Normal, Mist, AO) also swap in a present that copies the values as they are: no
// exposure, tone map, vignette or dither, as Blender shows them. Combined swaps the originals back,
// so its image is exactly the one before.
//
// The variant keeps the scene source whole and replaces only its entry point: one primary ray, then
// Solid (grey studio shading), Normal (n·.5+.5, backdrop 0), Mist (distance / 25, backdrop 1), AO
// (the shader's own occlusion term) or Emission (the emitted radiance of the surface hit).
import { type GLState, type Program, build, poll, uniform } from './gl';
import { presentSource } from './shader';

export type PassName = 'combined' | 'solid' | 'normal' | 'mist' | 'ao' | 'emission';

const PASSES: readonly PassName[] = ['combined', 'solid', 'normal', 'mist', 'ao', 'emission'];
const DATA: readonly string[] = ['normal', 'mist', 'ao'];

const MAIN = `
uniform int uPass;
uniform bool uData;
void main(){
vec2 fc=gl_FragCoord.xy+uFrag0;
cStack=vec3(-HUB_X*uSpread,0.,STACK_Z);
cBob=vec3(HUB_X*uSpread,0.,BOB_Z);
pix=2./(min(uRes.x,uRes.y)*FOCAL);
lit=smoothstep(.05,.5,dot(uVoid,vec3(.2126,.7152,.0722)));
dsk=vec2(0.);
vec2 uv=(2.*(fc+uJitter)-uRes)/min(uRes.x,uRes.y);
vec3 ro=uCamPos,ww=normalize(uCamTgt-ro),uu=normalize(cross(ww,vec3(0.,1.,0.))),vv=cross(uu,ww);
vec3 rd=normalize((uv.x-uShift.x)*uu+(uv.y-uShift.y)*vv+FOCAL*ww);
hub=ro.z<=0.||through(ro,rd);
float tf=rd.y<0.?-ro.y/rd.y:1e4,glow=0.;
vec2 h=trace(ro,rd,min(tf,60.),STEPS,0.,glow);
bool on=h.y>0.||rd.y<0.;
float t=h.y>0.?h.x:tf;
vec3 p=ro+rd*t,n=h.y>0.?nrm(p):vec3(0.,1.,0.),c=vec3(0.);
if(uPass==2)c=on?n*.5+.5:c;
else if(uPass==3)c=vec3(on?min(t/25.,1.):1.);
else if(uPass==4)c=vec3(on?occ(p,n):1.);
else if(uPass==5){if(h.y>0.){shade(p,n,rd,h.y,false);c=em;}else if(on)c=uEmit*MARK_GAIN*mark(p.xz,t*pix/max(-rd.y,.05));}
else c=on?(h.y>0.?vec3(.8):vec3(.5))*(.35+.65*max(dot(n,KEY),0.)):sky(rd);
#if ACCUM==0
if(!uData)c=tone(c*uExposure);
#endif
oCol=vec4(c,1.);
}`;

/** The scene source with PASSES defined and its main() replaced by the pass main. */
const variantSource = (source: string): string =>
  source.replace('\n', '\n#define PASSES 1\n').replace('void main(){', 'void combined(){') + MAIN;

const variants = new WeakMap<Program, Program>();

/** Link now: the first use of a pass waits for the driver once. */
function linked(s: GLState, p: Program): boolean {
  const parallel = s.parallel;
  s.parallel = false;
  poll(s, p);
  s.parallel = parallel;
  return p.status === 'ready';
}

function swap(s: GLState, p: Program, variant: () => Program | null): void {
  if (p.base) {
    p.program = p.base.program;
    p.uniforms = p.base.uniforms;
    p.base = undefined;
  }
  p.pass = s.pass;
  if (!s.pass) return;
  let v = variants.get(p) ?? null;
  if (!v) {
    v = variant();
    if (v) variants.set(p, v);
  }
  if (!v || !linked(s, v)) return;
  p.base = { program: p.program, uniforms: p.uniforms };
  p.program = v.program;
  p.uniforms = v.uniforms;
}

/** Bring one ready scene program (and the present) to the current pass. */
function adopt(s: GLState, p: Program): void {
  const { gl } = s;
  swap(s, p, () => (p.source ? build(s, variantSource(p.source), false) : null));
  if (p.base) {
    gl.useProgram(p.program);
    gl.uniform1i(uniform(s, p, 'uPass'), PASSES.indexOf(s.pass as PassName));
    gl.uniform1i(uniform(s, p, 'uData'), DATA.includes(s.pass as string) ? 1 : 0);
  }
  const present = s.present;
  const raw = DATA.includes(s.pass as string) ? 'raw' : undefined;
  if (present?.status === 'ready' && (present.pass ?? undefined) !== raw) {
    const pass = s.pass;
    s.pass = raw;
    swap(s, present, () => build(s, presentSource(s.accumulate, true), false));
    s.pass = pass;
  }
}

/**
 * Draw the world in `pass` from the next frame on. The engine calls refiner.reset() after it, so the
 * refinement starts again in the new pass.
 */
export function usePass(s: GLState, pass: PassName): void {
  s.pass = pass === 'combined' || !PASSES.includes(pass) ? undefined : pass;
  s.adopt = adopt;
  const current = (s.programs ?? []).find((p) => p.program === s.scene || p.base?.program === s.scene);
  for (const p of current ? [current] : (s.programs ?? [])) if (p.status === 'ready') adopt(s, p);
}
