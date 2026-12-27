import type { CrossSection, Manifold, ManifoldToplevel, Vec2 } from 'manifold-3d';
import { envelopeHeight, type ModelData, type SectionData, type Settings } from './topology.ts';
import { optimizeTruss } from './truss.ts';

function truss(api: ManifoldToplevel, c: Settings) {
  const { bars, mounts } = optimizeTruss(c);
  const C = api.CrossSection;
  const temp: CrossSection[] = [];
  const own = (s: CrossSection) => { temp.push(s); return s; };
  const disk = (p: Vec2, r: number) => own(own(C.circle(r, 48)).translate(p));
  try {
    const struts = bars.map(({a,b,width}) => own(C.hull([disk(a,width/2), disk(b,width/2)])));
    const pads = mounts.map(p=>disk(p,c.bore/2+3.2));
    const bores = mounts.map(p=>disk(p,c.bore/2));
    const outline = own(C.union([...struts,...pads]));
    const fillet = own(own(outline.offset(1.5,'Round',2,32)).offset(-1.5,'Round',2,32));
    const shape = own(own(fillet.subtract(own(C.union(bores)))).simplify(0.025));
    return { solid: shape.extrude(c.thickness), members:bars, step: 0 };
  } finally {
    temp.reverse().forEach(s=>s.delete());
  }
}

function lattice({ Manifold: M }: ManifoldToplevel, c: Settings) {
  const h = envelopeHeight(c);
  const r = c.size/2;
  const period = c.size/c.periods;
  const step = Math.max(period/(c.fine ? 14 : 10), Math.cbrt(h*c.size*c.size)/(c.fine ? 51 : 39));
  const k = 2*Math.PI/period;
  const phase = c.phase*Math.PI/180;
  const twist = c.twist*Math.PI/180;
  const field = ([x,y,z]: [number,number,number]) => {
    const t = z/h - 0.5;
    const radius = Math.hypot(x,y);
    const envelope = c.envelope === 0 ? r-Math.max(Math.abs(x), Math.abs(y))
      : c.envelope === 2 ? r-Math.hypot(x,y,1.88*r*t) : r-radius;
    if (envelope < -step*2) return envelope;
    const cs=Math.cos(twist*t), sn=Math.sin(twist*t);
    const X=k*(x*cs-y*sn)+phase, Y=k*(x*sn+y*cs), Z=z*k+phase*0.5;
    const a=Math.cos(X), b=Math.cos(Y), d=Math.cos(Z);
    const u=Math.sin(X), v=Math.sin(Y), w=Math.sin(Z);
    let f;
    switch (c.family) {
      case 0: f = (u*b+v*d+w*a)/1.5; break;
      case 1: f = (u*v*w+u*b*d+a*v*d+a*b*w)/Math.SQRT2; break;
      case 2: f = (a+b+d)/2; break;
      default: f = (2*(a*b+b*d+d*a) - (2*(a*a+b*b+d*d)-3))/3; break;
    }
    const density = Math.max(0.25,Math.min(0.8,(c.fill+2*t*c.gradient)/100));
    let material = (c.sheet ? density*0.92-Math.abs(f) : f+(density-0.5)*1.22)/k;
    if (c.envelope === 3) {
      // Open cavity, continuous floor and upper collar.
      const band = Math.min(period*0.55,r*0.36);
      material = Math.min(material, radius-r+band);
      material = Math.max(material, Math.max(3.4,step*2)-z,
        Math.min(radius-r+band, z-h+Math.max(3.4,step*2)));
    }
    return Math.min(c.envelope===2 ? envelope : envelope+step*1.6, material);
  };

  // Sample past both ends and trim to true planes for a flat first layer.
  const extra = 2.25*step;
  const edge = r+extra;
  const raw = M.levelSet(field, { min:[-edge,-edge-0.17*step,-extra], max:[edge+0.08*step,edge,h+extra*1.07] }, step, 0, step*0.015);
  const smooth = relaxMesh({ Manifold:M }, raw);
  const round = c.envelope===1 || c.envelope===3;
  const mask = round ? M.cylinder(h,r,r,128) : M.cube([c.size,c.size,h],true);
  const tool = round ? mask : mask.translate(0,0,h/2);
  try {
    return { solid:smooth.intersect(tool), members:[], step };
  } finally {
    smooth.delete();
    if (tool!==mask) tool.delete();
    mask.delete();
  }
}

export function generateTopology(api: ManifoldToplevel, c: Settings) {
  const { solid, step, members } = c.mode==='truss' ? truss(api,c) : lattice(api,c);
  try {
    const pieces = solid.decompose();
    try {
      if (!pieces.length) throw Error('לא נוצר מבנה. נסו להגדיל את המילוי.');
      const main = pieces.reduce((best, item) => item.volume()>best.volume()?item:best);
      const volume = main.volume();
      const box = main.boundingBox();
      const result = main.translate(0,0,-box.min[2]);
      return { result, stats: {
        step, members, bars:members.length, volume:result.volume(), genus:main.genus(), height:box.max[2]-box.min[2],
        discarded: Math.max(0, 100*(1-volume/solid.volume())),
      }};
    } finally { pieces.forEach(item=>item.delete()); }
  } finally { solid.delete(); }
}

// Level sets can meet at a single point near the boundary. Manifold represents
// those fans with distinct indices. Separate their positions as well so STL
// readers welding equal coordinates cannot fuse the two sheets together.
function relaxMesh(api: Pick<ManifoldToplevel,'Manifold'>, solid: Manifold) {
  const mesh = solid.getMesh();
  const p = mesh.vertProperties, t = mesh.triVerts;
  const sums = new Float64Array(p.length), counts = new Uint32Array(p.length/3);
  for (const i of t) counts[i]++;
  // Relax the sampling grid before making precise cuts at the envelope.
  for (let pass=0; pass<2; pass++) {
    sums.fill(0);
    for (let j=0; j<t.length; j++) {
      const i=t[j], next=t[j%3===2 ? j-2 : j+1];
      for (let a=0;a<3;a++) sums[i*3+a]+=p[next*3+a];
    }
    for (let d=0; d<p.length; d++) {
      p[d]+=0.28*(sums[d]/counts[Math.floor(d/3)]-p[d]);
    }
  }
  const separated = new api.Manifold(mesh);
  solid.delete();
  return separated;
}

export function modelData({result,stats}: ReturnType<typeof generateTopology>): ModelData {
  const mesh = result.getMesh();
  return { ...stats, positions:mesh.vertProperties, indices:mesh.triVerts };
}

export function sectionAt(solid: Manifold, portion: number): SectionData {
  const box = solid.boundingBox(), z = box.max[2]*portion/100;
  const slice = solid.slice(z);
  try {
    const path = slice.toPolygons().map(loop => 'M' + loop.map(([x,y]) =>
      +(x-box.min[0]).toFixed(4)+','+ +(box.max[1]-y).toFixed(4)).join('L')+'Z').join('');
    return {path, z, portion, width:box.max[0]-box.min[0], depth:box.max[1]-box.min[1]};
  } finally { slice.delete(); }
}
