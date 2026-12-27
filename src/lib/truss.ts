import { pins, type Point, type Settings } from './topology.ts';

// Solve K u = f by Cholesky factorization. Only 90 DOFs on the editing grid.
function solve(K: Float64Array, f: Float64Array) {
  const n = f.length;
  const u = f.slice();
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let v = K[i*n+j];
      for (let k = 0; k < j; k++) v -= K[i*n+k] * K[j*n+k];
      K[i*n+j] = i === j ? Math.sqrt(v) : v / K[j*n+j];
    }
    for (let k = 0; k < i; k++) u[i] -= K[i*n+k] * u[k];
    u[i] /= K[i*n+i];
  }
  for (let i = n-1; i >= 0; i--) {
    for (let k = i+1; k < n; k++) u[i] -= K[k*n+i] * u[k];
    u[i] /= K[i*n+i];
  }
  return u;
}

export function optimizeTruss(c: Settings) {
  const id = ([x,y]: Point) => 9*y + x;
  const fixed = pins(c.layout).map(id), load = id([c.x,c.y]);
  if (fixed.includes(load)) throw Error('בחרו נקודת כוח מחוץ לעיגונים.');
  const points = Array.from({length:45}, (_, i): Point =>
    [(i%9 - 4) * c.span/8, (Math.floor(i/9) - 2) * c.rise/4]);
  const n = 2*points.length;
  const force = new Float64Array(n);
  force[2*load] = Math.cos(c.angle*Math.PI/180);
  force[2*load+1] = Math.sin(c.angle*Math.PI/180);
  const members = [];
  for (let a=0; a<points.length; a++) for (let b=a+1; b<points.length; b++) {
    const dx = Math.abs(b%9-a%9), dy = Math.floor(b/9)-Math.floor(a/9);
    // Skip redundant collinear members through intermediate grid points.
    if (Math.max(dx,dy)>4 || [2,3,4].some(k => dx%k===0 && dy%k===0)) continue;
    const x = points[b][0]-points[a][0], y = points[b][1]-points[a][1];
    const length = Math.hypot(x,y);
    members.push({a, b, length, dofs:[2*a,2*a+1,2*b,2*b+1], dir:[-x/length,-y/length,x/length,y/length], area:1});
  }

  // Ground structure sizing under one in-plane unit load. Redistribute a fixed
  // volume toward members carrying axial force, retaining small trial stiffness.
  const budget = members.reduce((s,m)=>s+m.length,0);
  const K = new Float64Array(n*n);
  for (let iter=0; iter<36; iter++) {
    K.fill(0);
    for (const m of members) {
      for (let i=0; i<4; i++) for (let j=0; j<4; j++)
        K[m.dofs[i]*n+m.dofs[j]] += m.dir[i]*m.dir[j]*m.area/m.length;
    }
    for (const a of fixed) for (const d of [2*a,2*a+1]) {
      for (let j=0; j<n; j++) K[d*n+j] = K[j*n+d] = 0;
      K[d*n+d]=1;
    }
    const u = solve(K, force);
    const axial = members.map(m => Math.abs(m.area/m.length *
      m.dir.reduce((d,v,i) => d+v*u[m.dofs[i]],0)));
    const volume = members.reduce((s,m,i) => s+axial[i]*m.length,0);
    members.forEach((m,i) => { m.area = Math.max(0.0001, 0.25*m.area + 0.75*axial[i]*budget/volume); });
  }
  const peak = Math.max(...members.map(m=>m.area));
  // Keep the load component and reduce pruning if a support would get disconnected.
  let cutoff = c.prune/100;
  for (let round=0; round<12; round++, cutoff*=0.5) {
    const active = members.filter(m => m.area >= peak*cutoff);
    const linked = new Set([load]);
    let prev;
    do {
      prev = linked.size;
      for (const {a,b} of active) if (linked.has(a)||linked.has(b)) { linked.add(a); linked.add(b); }
    } while (linked.size>prev);
    if (fixed.every(i=>linked.has(i))) {
      const kept = active.filter(m => linked.has(m.a));
      // Pruning can strand a free end where the weaker members were removed.
      for (;;) {
        const degree = new Uint16Array(points.length);
        for (const {a,b} of kept) { degree[a]++; degree[b]++; }
        const leaf = degree.findIndex((d,i)=>d===1 && i!==load && !fixed.includes(i));
        if (leaf < 0) break;
        kept.splice(kept.findIndex(m=>m.a===leaf || m.b===leaf),1);
      }
      return {
      mounts: [...fixed, load].map(i=>points[i]),
      bars: kept.map(m => ({
        a:points[m.a], b:points[m.b], width:c.beam*(0.48+1.02*Math.sqrt(m.area/peak)),
      })),
      };
    }
  }
  throw Error('כיוון הכוח משאיר עיגון ללא עומס. הזיזו את הנקודה או שנו את הזווית.');
}
