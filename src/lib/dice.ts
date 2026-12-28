import * as T from 'three';
import type {Mat4,Vec3} from 'manifold-3d';
import {withSolids,lettering,rememberUnion,solidPart} from './solids.ts';
import {loadFont} from './fontEngine.ts';

export const counts=[4,6,8,12,20];
export const numbers=(n:number)=>Array.from({length:n},(_,i)=>String(i+1));
export const initialDie={labels:numbers(6),size:30,depth:.45,scale:85,body:'#183854',ink:'#ffd68a'};

export async function buildDie(p:typeof initialDie){
  const n=p.labels.length;
  const geo=n===6?new T.BoxGeometry(2,2,2).toNonIndexed():n===4?new T.TetrahedronGeometry():
    n===8?new T.OctahedronGeometry():n===12?new T.DodecahedronGeometry():new T.IcosahedronGeometry();
  const pos=geo.getAttribute('position');
  const vertices:T.Vector3[]=[], normals:T.Vector3[]=[];
  for(let i=0;i<pos.count;i+=3){
    const [a,b,c]=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(pos,i+j));
    const normal=new T.Triangle(a,b,c).getNormal(new T.Vector3());
    if(!normals.some(v=>v.dot(normal)>.99999))normals.push(normal);
    for(const v of [a,b,c])if(!vertices.some(u=>u.distanceTo(v)<1e-6))vertices.push(v);
  }
  geo.dispose();
  const z=new T.Vector3(0,0,1);
  const turn=new T.Quaternion().setFromUnitVectors(normals[0],z.clone().negate());
  const radius=p.size/2;
  vertices.forEach(v=>v.applyQuaternion(turn).normalize().multiplyScalar(radius));
  normals.forEach(v=>v.applyQuaternion(turn));
  const lift=-Math.min(...vertices.map(v=>v.z));
  const center=z.clone().multiplyScalar(lift);
  const points=vertices.map(v=>v.clone().add(center).toArray() as Vec3);
  const font=await loadFont('heebo-bold');
  return withSolids((api,k)=>{
    const M=api.Manifold;
    const body=k(M.hull(points));
    const cuts=[],fills=[];
    const pending=[...normals];
    // Pair opposite sides so their numbers sum to n+1.
    for(let i=0;i<n;i++){
      const normal=pending.shift()!;
      const j=n===4?i:i%2?n-1-(i-1)/2:i/2;
      if(n!==4&&i%2===0){
        const opposite=pending.findIndex(v=>v.dot(normal)<-.99999);
        pending.unshift(...pending.splice(opposite,1));
      }
      const label=p.labels[j].trim();
      if(!label)continue;
      const dist=Math.max(...vertices.map(v=>v.dot(normal)));
      const face=vertices.filter(v=>dist-v.dot(normal)<1e-4);
      const x=face[1].clone().sub(face[0]).normalize();
      const y=normal.clone().cross(x);
      const r=Math.sqrt(radius*radius-dist*dist)*Math.cos(Math.PI/face.length);
      const width=r*1.55*p.scale/100;
      const path=lettering(api,k,font,label,width,width,width*.75,.1);
      if(path.isEmpty())continue;
      const transform=new T.Matrix4().makeBasis(x,y,normal)
        .setPosition(center.clone().addScaledVector(normal,dist-p.depth-.2)).elements as Mat4;
      cuts.push(k(k(path.extrude(p.depth+.3)).transform(transform)));
      fills.push(k(k(path.extrude(.2)).transform(transform)));
    }
    if(!cuts.length)return [solidPart('Die',body,p.body)];
    const carved=k(body.subtract(k(M.union(cuts))));
    const ink=k(M.union(fills));
    const parts=[solidPart('Die',carved,p.body),solidPart('Marks',ink,p.ink)];
    rememberUnion(parts,k(carved.add(ink)));
    return parts;
  });
}
