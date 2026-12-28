import type { Manifold, Vec2 } from 'manifold-3d';
import { loadFont } from './fontEngine.ts';
import { lettering, rememberUnion, solidPart, withSolids } from './solids.ts';
import data from './k270.json' with { type:'json' };

export const designs = {
  cat: 'חתול', panda: 'פנדה', frog: 'צפרדע', bunny: 'ארנב', bear: 'דוב',
  pig: 'חזירון', dog: 'כלב', fox: 'שועל', paw: 'כפה', mushroom: 'פטרייה',
  ghost: 'רוח', star: 'כוכב', heart: 'לב', game: 'שלט', smile: 'סמיילי',
  text: 'כיתוב', blank: 'חלק',
};
export type Design = keyof typeof designs;
export const styles = Object.keys(designs) as Design[];
const palettes: Record<Design, string[]> = {
  cat:['344669','fff1d5','ff8599'], panda:['7bbda9','fff9ef','303248'],
  frog:['164951','8bd855','ffbf8a'], bunny:['9c82c4','fff7eb','ff91b4'],
  bear:['ffe8b8','b97044','ffe3ad'], pig:['70456b','ffb0c4','ef6589'],
  dog:['558ca8','f9dba6','a45534'], fox:['124547','ff7828','fff5da'],
  paw:['232941','fa83b2','ffacc3'], mushroom:['324766','ffe8c3','ed404a'],
  ghost:['634298','f7f5ff','ff98b6'], star:['20467c','ffcb31','ff8b61'],
  heart:['512344','ff4974','ffd6cd'], game:['253047','d2deee','ff6473'],
  smile:['1b706b','ffdb35','ff9272'], text:['23293e','f7cb75','ffffff'],
  blank:['447883','ffffff','ffffff'],
};
export function theme(style: Design) {
  const [body,face,accent] = palettes[style];
  return {style,body:'#'+body,face:'#'+face,accent:'#'+accent,ink:'#171627'};
}
export const initialCap = {
  ...theme('cat'), units:1, height:9, wall:1.4, fit:0.04, scale:95, relief:100,
  label:'א', test:false, dish:0.6,
};
export type Cap = typeof initialCap & {
  mount?: 'MX'|'V'|'F'|'tile';
  tileDepth?:number;
  engraving?:number;
  inlay?:boolean;
  art?: { name:string; paths:Vec2[][] };
};
export const faceDown=(p:Cap)=>!!p.engraving && p.mount!==undefined && p.mount!=='MX';
export const capWidth = (units:number) => 18.1 + (units-1)*19.05;

export async function buildKeycap(p: Cap) {
  const s = p.style;
  const font = s==='text' && !p.art && !p.test ? await loadFont('heebo-bold') : undefined;
  return withSolids((api,k)=>{
    const {Manifold:M,CrossSection:C} = api;
    const tile=p.mount==='tile', short=p.mount==='F', k270=short||p.mount==='V';
    const w=capWidth(p.units), d=18.1, h=tile?1:k270?10.1:p.height, roof=h-2.1;
    const artW=tile?10.4:k270?12.92:w-6.4;
    const artH=tile?(p.tileDepth??11.8)-1.4:short?8.96:13;
    // The coupon uses exactly the same socket and lead-in as the full part.
    // Nominal cross dimensions based on KeyV2 src/functions.scad (cherry_cross).
    function slot(x:number,y:number) {
      const bore=k(C.square([x,y],true));
      const entry=k(k(C.square([x+.4,y+.4],true)).extrude(.36,0,0,[x/(x+.4),y/(y+.4)]));
      return k(k(entry.translate([0,0,-.04])).add(k(bore.extrude(4.05))));
    }
    function skirt(width:number,depth:number,r:number,z:number,taper:number) {
      const path=k(k(C.square([width-2*r,depth-2*r],true)).offset(r,'Round',2,40));
      return k(path.extrude(z,0,0,[1-taper/width,1-taper/depth]));
    }
    let base:Manifold;
    if(k270) {
      // The supplied K270-Generator meshes and illustrations use face-down coordinates.
      const [verts,tris]=short?data.PlainF:data.PlainV;
      const body=k(new M(new api.Mesh({numProp:3,vertProperties:new Float32Array(verts),triVerts:new Uint32Array(tris)})));
      base=faceDown(p)?body:k(k(body.rotate([180,0,0])).translate([0,0,h]));
    } else if(tile) base=skirt(11.8,p.tileDepth??11.8,1,1,0);
    else {
      const socket=k(slot(4.13+p.fit,1.25+p.fit).add(slot(1.15+p.fit,4.25+p.fit)));
      const post=k(k(M.cylinder(p.test?5:roof+.4,2.8,2.8,64)).subtract(socket));
      if(p.test) return [solidPart('MX',post,p.body)];
      const outer=skirt(w,d,2,h,4);
      const cavity=k(skirt(w-2*p.wall,d-2*p.wall,1,roof+.1,4*(roof+.1)/h).translate([0,0,-.1]));
      base=k(k(outer.subtract(cavity)).add(post));
    }
    if(s==='blank'&&!p.art) {
      if(!tile&&!k270&&p.dish>0) base=k(base.subtract(k(k(M.sphere(32,128)).translate([0,0,h+32-p.dish]))));
      return [solidPart('Keycap',base,p.body)];
    }

    // Build in local coordinates on the roof, then partition the relief by material.
    const layers:Manifold[][]=[[],[],[]];
    const ball=k(M.sphere(1,32));
    function oval(layer:number,x:number,y:number,a:number,b:number,z:number,angle=0) {
      // Round the small features where fingers touch the face.
      const lift=a<=1 && z>2 ? z*.61 : 0;
      const ellipsoid=k(ball.scale([a,b,z-lift]));
      layers[layer].push(k((angle?k(ellipsoid.rotate([0,0,angle])):ellipsoid).translate([x,y,lift])));
    }
    function shape(layer:number,points:Vec2[],z:number,r=.25) {
      const path=k(C.nonZero([points]));
      layers[layer].push(k(k(path.offset(r,'Round',2,24)).extrude(z)));
    }
    const pair=(fn:(sign:number)=>void)=>{fn(-1);fn(1);};
    const eyes=(y:number,x=2.1,z=3.25)=>pair(i=>oval(2,i*x,y,.67,.83,z));
    if(p.art) {
      const outline=k(C.evenOdd(p.art.paths));
      const {min,max}=outline.bounds();
      const factor=Math.min(artW/(max[0]-min[0]),artH/(max[1]-min[1]));
      const centered=k(outline.translate([-(min[0]+max[0])/2,-(min[1]+max[1])/2]));
      const path=k(k(centered.scale([factor,-factor])).simplify(.028));
      if(path.isEmpty()) throw Error('סמל ריק');
      layers[0].push(k(path.extrude(.85)));
    } else if(font) {
      const path=lettering(api,k,font,p.label.trim()||'א',14,artW,Math.min(artH,10),.25);
      layers[0].push(k(path.extrude(.85)));
    } else if(s==='paw') {
      pair(i=>{
        oval(0,i*1.05,-2.4,2.5,2.1,2);
        oval(1,i*1.65,3,1.32,1.8,1.8,-i*12);
        oval(1,i*4.5,1,1.15,1.55,1.5,-i*25);
      });
      oval(0,0,-1.45,2.35,2,2.2);
    } else if(s==='heart') {
      shape(0,[[0,-5],[ -5,0],[-5,2.6],[-3.6,4],[-1.7,4],[0,2.5],[1.7,4],[3.6,4],[5,2.6],[5,0]],1.65,.65);
      oval(1,-3,2,.58,1.15,2.4,-35);
    } else if(s==='game') {
      shape(0,[[-5,-3],[-4,2.3],[4,2.3],[5,-3],[2,-1],[ -2,-1]],1.5,.95);
      for(const [a,b] of [[1.15,.26],[.26,1.15]])
        shape(2,[[-2.6-a,-b],[-2.6+a,-b],[-2.6+a,b],[-2.6-a,b]],2,.15);
      pair(i=>oval(1,2.65+i*.74,.1+i*.62,.71,.71,2.35));
    } else if(s==='mushroom') {
      oval(0,0,-2,3,3,2.3);
      oval(1,0,2,5.65,3.55,3.2);
      for(const x of [-3.4,0,3.4]) oval(0,x,2.3,1,1,3.8);
      eyes(-2.35,1.35,2.85);
    } else if(s==='ghost'||s==='star'||s==='smile') {
      if(s==='ghost') {
        oval(0,0,.9,4.6,4.8,2.5);
        for(const x of [-3,0,3]) oval(0,x,-2.45,1.68,2.55,1.93);
      } else if(s==='star') {
        shape(0,Array.from({length:10},(_,j):Vec2=>{
          const t=j*Math.PI/5, r=j%2?3:5.6;
          return [r*Math.sin(t),r*Math.cos(t)];
        }),1.7,.55);
      } else oval(0,0,0,5.9,5.9,2.6);
      eyes(.55,1.5);
      pair(i=>oval(1,i*2.36,-.7,.68,.45,3.1));
      shape(2,[[-.85,-1],[0,-1.37],[.85,-1],[0,-1.96]],2.94,.18);
    } else {
      const y=s==='bunny'?-1.55:-.65;
      oval(0,0,y,5.12,3.94,3);
      pair(i=>{
        if(s==='cat'||s==='fox') {
          shape(0,[[i*1.3,2],[i*4.6,5.15],[i*5,.15]],2.05,.49);
          shape(1,[[i*2.9,2.43],[i*4.18,3.85],[i*4.29,1.91]],2.38,.14);
          if(s==='cat') for(const row of [-1,1]) oval(2,i*4.83,y-1+row*.58,1.45,.31,1.49,i*row*12);
        } else if(s==='bunny') {
          oval(0,i*2.33,2.72,1.65,3.66,2,-i*12);
          oval(1,i*2.49,3.52,.84,2.08,2.51,-i*12);
        } else if(s==='dog') oval(1,i*4.62,.95,1.55,3.25,2.5,i*18);
        else if(s==='frog') {
          oval(0,i*2.98,2.3,2.52,2.6,2.65);
          oval(2,i*2.98,2.5,.9,1.15,3.25);
          oval(1,i*3.4,-1.12,1,.66,2.85);
        } else {
          oval(s==='panda'?1:0,i*3.7,2.7,1.96,1.96,1.85);
          if(s==='panda') oval(1,i*2.18,y+.47,1.44,1.68,3.38,-i*27);
          else oval(1,i*3.86,2.98,1.12,1.13,2.25);
        }
      });
      if(s==='frog') shape(2,[[-2,-1],[0,-1.58],[2,-1],[0,-2.15]],3.22,.17);
      else {
        eyes(y+.5,2.18,s==='panda'?3.98:3.55);
        if(s==='pig') {
          oval(1,0,y-1.28,2.34,1.47,3.7);
          pair(i=>oval(2,i*.92,y-1.31,.43,.6,4.15));
        } else {
          if(['dog','fox','bear'].includes(s)) oval(1,0,y-1.35,2.04,1.53,3.49);
          oval(s==='cat'||s==='bunny'?1:2,0,y-.95,.91,.65,3.95);
        }
      }
    }
    const fitArt=p.scale/100*(p.art||font?1:Math.min(1,artW/12.7,artH/13));
    if(p.engraving) {
      const silhouette=k(k(M.union(layers.flat())).project());
      // Leave the facial details standing inside the recessed silhouette.
      const mask=layers[2].length?k(silhouette.subtract(k(k(M.union(layers[2])).project()))):silhouette;
      const down=faceDown(p);
      const path=k(k(mask.scale([fitArt,down?-fitArt:fitArt])).simplify(.012));
      if(path.isEmpty()) throw Error('סמל ריק');
      const tool=(depth:number)=>k(k(path.extrude(depth+.1)).translate([0,0,down?-.1:h-depth]));
      const carved=k(base.subtract(tool(p.engraving)));
      if(!p.inlay) return [solidPart('Engraved',carved,p.body)];
      // A separate coloured floor keeps the actual recess in both exports.
      const floor=k(k(path.extrude(.2)).translate([0,0,down?p.engraving:h-p.engraving-.2]));
      const result=[
        solidPart('Keycap',k(base.subtract(tool(p.engraving+.2))),p.body),
        solidPart('Inlay',floor,p.face),
      ];
      rememberUnion(result,carved);
      return result;
    }
    const colors=[p.face,p.accent,p.ink];
    const parts=[solidPart('Keycap',base,p.body)];
    const position=(solid:Manifold)=>k(k(solid.scale([fitArt,fitArt,p.relief/100])).translate([0,0,h]));
    let above:Manifold|undefined;
    for(let j=2;j>=0;j--) {
      if(!layers[j].length) continue;
      const raw=k(k(M.union(layers[j])).trimByPlane([0,0,1],0));
      const visible=above?k(raw.subtract(above)):raw;
      above=above?k(raw.add(above)):raw;
      parts.push(solidPart(['Motif','Accent','Details'][j],position(visible),colors[j]));
    }
    if(above) rememberUnion(parts,k(base.add(position(above))));
    return parts;
  });
}
