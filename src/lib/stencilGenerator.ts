import { withSolids } from './solids';
import type { Vec2 } from 'manifold-3d';
import { DxfWriter, svgPathToPolylines } from './dxfExport';
import { loadFont, textToSvgPath } from './fontEngine';

export type StencilMode = 'stencil' | 'connected';

export interface StencilConfig {
  mode: StencilMode;
  text: string;
  fontId: string;
  fontSizeMm: number;
  bridgeWidthMm: number;
  letterSpacingMm: number; // negative for connected overlap
  barHeightMm: number;     // for connected base bar
  addOuterFrame: boolean;
  framePaddingMm: number;
  addScoreJoints: boolean;
}

export interface StencilResult {
  svgLaser: string;
  svgPreview: string;
  dxf: string;
  widthMm: number;
  heightMm: number;
  detectedIslands: number;
}

function n(v: number): string {
  return (Math.round(v * 100) / 100).toString();
}

// Find an interior point, also for asymmetric or concave counters.
function inside(loop:Vec2[]):Vec2 {
  const ys=loop.map(p=>p[1]);
  const top=Math.min(...ys), bottom=Math.max(...ys);
  let widest=0, point=loop[0];
  for(let k=1;k<10;k++){
    const y=top+(bottom-top)*k/10;
    const xs:number[]=[];
    loop.forEach(([x1,y1],i)=>{
      const [x2,y2]=loop[(i+1)%loop.length];
      if((y1>y)!==(y2>y)) xs.push(x1+(x2-x1)*(y-y1)/(y2-y1));
    });
    xs.sort((a,b)=>a-b);
    for(let j=1;j<xs.length;j+=2) if(xs[j]-xs[j-1]>widest) {
      widest=xs[j]-xs[j-1]; point=[(xs[j]+xs[j-1])/2,y];
    }
  }
  return point;
}
function area(loop:Vec2[]) {
  return loop.reduce((a,[x,y],i)=>{
    const next=loop[(i+1)%loop.length];
    return a+x*next[1]-y*next[0];
  },0)/2;
}

export async function generateStencilOrConnected(config: StencilConfig): Promise<StencilResult> {
  const font = await loadFont(config.fontId);
  const text = config.text.trim() || 'שלום';
  const pad = Math.max(4, config.framePaddingMm);

  const spacing =
    config.mode === 'connected'
      ? Math.min(0, config.letterSpacingMm)
      : Math.max(0, config.letterSpacingMm);

  const baseRun = textToSvgPath(font, text, {
    fontSizeMm: config.fontSizeMm,
    x: 0,
    y: 0,
    align: 'left',
    letterSpacingMm: spacing,
  });

  const minX = baseRun.bbox.x1;
  const minY = baseRun.bbox.y1;
  const maxX = baseRun.bbox.x2;
  const maxY = baseRun.bbox.y2;

  const extraBottom = config.mode === 'connected' ? Math.max(2, config.barHeightMm) : 0;
  const totalW = Math.max(30, maxX - minX + pad * 2);
  const totalH = Math.max(20, maxY - minY + pad * 2 + extraBottom);
  const ox = pad - minX;
  const oy = pad - minY;

  const run = textToSvgPath(font, text, {
    fontSizeMm: config.fontSizeMm,
    x: ox,
    y: oy,
    align: 'left',
    letterSpacingMm: spacing,
  });

  const isStencil=config.mode==='stencil';
  const {d,detectedIslands}=await withSolids(({CrossSection:C},keep)=>{
    const rect=(x:number,y:number,w:number,h:number)=>keep(C.nonZero([[
      [x,y],[x+w,y],[x+w,y+h],[x,y+h],
    ]]));
    const outlines=run.glyphs.filter(g=>g.path.commands.length).map(g=>
      keep(C.nonZero(svgPathToPolylines(g.path.toPathData(4),12).map(p=>p.points))));
    if(!outlines.length) throw new Error('Empty outlines');
    let body=keep(C.union(outlines));
    const counters=body.toPolygons().filter(p=>area(p)<0);
    if(isStencil){
      const width=Math.max(1.2,config.bridgeWidthMm);
      // Extend to the exterior, not just to the outer loop of a nested hole.
      for(const hole of counters){
        const [x,y]=inside(hole);
        body=keep(body.subtract(rect(x-width/2,0,width,y)));
      }
    } else {
      const bottom=run.bbox.y2;
      const joins=[rect(run.bbox.x1-2,bottom-1.2,run.widthMm+4,Math.max(2,config.barHeightMm)+1.2)];
      // A short letter, punctuation or a detached mark needs a real support.
      for(const poly of body.toPolygons()){
        if(area(poly)<=0) continue;
        const [x,y]=poly.reduce((a,b)=>a[1]>b[1]?a:b);
        if(y>bottom-1) continue;
        const w=Math.max(1.2,Math.min(3,config.fontSizeMm*.075));
        joins.push(rect(x-w/2,y-.65,w,bottom-y+1));
      }
      body=keep(C.union([body,...joins]));
    }
    const loops=keep(body.simplify(.005)).toPolygons();
    if(!loops.length || (isStencil ? loops.some(p=>area(p)<0) : loops.filter(p=>area(p)>0).length!==1))
      throw new Error('Invalid cut');
    return {detectedIslands:counters.length,d:loops.map(p=>'M '+p.map(([x,y])=>x.toFixed(4)+' '+y.toFixed(4)).join(' L ')+' Z').join(' ')};
  });

  const outerRect = config.addOuterFrame
    ? { x: 1, y: 1, w: totalW - 2, h: totalH - 2 }
    : null;

  const scoreLines: Array<[number, number, number, number]> = [];
  if (config.mode === 'connected' && config.addScoreJoints) {
    for (let i = 0; i < run.glyphs.length - 1; i++) {
      const a = run.glyphs[i];
      const b = run.glyphs[i + 1];
      if (a.path.commands.length && b.path.commands.length && a.bbox.x2 > b.bbox.x1 &&
          Math.max(a.bbox.y1,b.bbox.y1)<Math.min(a.bbox.y2,b.bbox.y2)) {
        const jx = (a.bbox.x2 + b.bbox.x1) / 2;
        scoreLines.push([jx, Math.max(a.bbox.y1, b.bbox.y1), jx, Math.min(a.bbox.y2, b.bbox.y2)]);
      }
    }
  }

  const dxf = new DxfWriter();
  if (outerRect) dxf.addRect(outerRect.x, totalH - (outerRect.y + outerRect.h), outerRect.w, outerRect.h, 'CUT');
  dxf.addSvgPath(d, 'CUT', totalH, 6);
  for (const sl of scoreLines) dxf.addLine(sl[0], totalH - sl[1], sl[2], totalH - sl[3], 'SCORE');

  const buildSvg = (isLaser: boolean) => {
    const title=text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${n(totalW)}mm" height="${n(totalH)}mm" viewBox="0 0 ${n(totalW)} ${n(totalH)}">
  <title>CraftOpen ${isStencil ? 'Hebrew Stencil' : 'Connected Text'} - ${title}</title>
  ${
    !isLaser
      ? `<rect x="0" y="0" width="${n(totalW)}" height="${n(totalH)}" fill="${isStencil ? '#FEF3C7' : '#FFFFFF'}" />`
      : ''
  }
  ${
    outerRect
      ? `<rect x="${n(outerRect.x)}" y="${n(outerRect.y)}" width="${n(outerRect.w)}" height="${n(outerRect.h)}" fill="none" stroke="#FF0000" stroke-width="${isLaser ? '0.2' : '0.6'}" />`
      : ''
  }
  <path id="layer-cut" d="${d}" fill-rule="evenodd" fill="${isLaser?'none':isStencil?'#FFFFFF':'#B45309'}" stroke="${isLaser?'#FF0000':'#0F172A'}" stroke-width="${isLaser?'0.2':'0.26'}" />
  ${
    scoreLines.length > 0
      ? `<g id="layer-score" stroke="#0000FF" stroke-width="0.25" stroke-dasharray="1.5 1">
    ${scoreLines.map(([x1, y1, x2, y2]) => `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" />`).join('\n    ')}
  </g>`
      : ''
  }
</svg>`;
  };

  return {
    svgLaser: buildSvg(true),
    svgPreview: buildSvg(false),
    dxf: dxf.toString(),
    widthMm: Math.round(totalW * 10) / 10,
    heightMm: Math.round(totalH * 10) / 10,
    detectedIslands,
  };
}
