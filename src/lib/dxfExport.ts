export type DxfLayer = 'CUT' | 'SCORE' | 'ENGRAVE';

const LAYER_COLORS: Record<DxfLayer, number> = {
  CUT: 1,     // Red
  SCORE: 5,   // Blue
  ENGRAVE: 7, // Black / White
};

export interface Polyline2D {
  points: Array<[number, number]>;
  closed: boolean;
}

const TOKEN_RE = /([MmZzLlHhVvCcQqSsTtAa])|(-?\d*\.?\d+(?:[eE][-+]?\d+)?)/g;

/**
 * Parses an SVG path `d` string into flattened 2D polylines in the same coordinate space.
 * Supports M/m, L/l, H/h, V/v, C/c, Q/q, S/s, T/t, Z/z.
 */
export function svgPathToPolylines(d: string, curveSegments = 8): Polyline2D[] {
  const tokens: string[] = [];
  let m: RegExpExecArray | null;
  TOKEN_RE.lastIndex = 0;
  while ((m = TOKEN_RE.exec(d)) !== null) {
    tokens.push(m[0]);
  }

  const polylines: Polyline2D[] = [];
  let current: Polyline2D | null = null;
  let cmd = '';
  let i = 0;
  let x = 0;
  let y = 0;
  let startX = 0;
  let startY = 0;
  let lastCx = 0;
  let lastCy = 0;
  let lastCmd = '';

  const isCmd = (tok: string) => /^[A-Za-z]$/.test(tok);
  const nextNum = () => parseFloat(tokens[i++]);

  const flush = (closed: boolean) => {
    if (current && current.points.length >= 2) {
      current.closed = closed;
      polylines.push(current);
    }
    current = null;
  };

  while (i < tokens.length) {
    if (isCmd(tokens[i])) {
      cmd = tokens[i++];
    } else if (!cmd) {
      break;
    }

    switch (cmd) {
      case 'M':
      case 'm': {
        flush(false);
        const nx = nextNum();
        const ny = nextNum();
        x = cmd === 'm' ? x + nx : nx;
        y = cmd === 'm' ? y + ny : ny;
        startX = x;
        startY = y;
        current = { points: [[x, y]], closed: false };
        cmd = cmd === 'm' ? 'l' : 'L';
        lastCmd = 'M';
        break;
      }
      case 'L':
      case 'l': {
        const nx = nextNum();
        const ny = nextNum();
        x = cmd === 'l' ? x + nx : nx;
        y = cmd === 'l' ? y + ny : ny;
        if (!current) current = { points: [[x, y]], closed: false };
        current.points.push([x, y]);
        lastCmd = cmd;
        break;
      }
      case 'H':
      case 'h': {
        const nx = nextNum();
        x = cmd === 'h' ? x + nx : nx;
        if (!current) current = { points: [[x, y]], closed: false };
        current.points.push([x, y]);
        lastCmd = cmd;
        break;
      }
      case 'V':
      case 'v': {
        const ny = nextNum();
        y = cmd === 'v' ? y + ny : ny;
        if (!current) current = { points: [[x, y]], closed: false };
        current.points.push([x, y]);
        lastCmd = cmd;
        break;
      }
      case 'C':
      case 'c': {
        const x1 = cmd === 'c' ? x + nextNum() : nextNum();
        const y1 = cmd === 'c' ? y + nextNum() : nextNum();
        const x2 = cmd === 'c' ? x + nextNum() : nextNum();
        const y2 = cmd === 'c' ? y + nextNum() : nextNum();
        const x3 = cmd === 'c' ? x + nextNum() : nextNum();
        const y3 = cmd === 'c' ? y + nextNum() : nextNum();
        if (!current) current = { points: [[x, y]], closed: false };
        for (let s = 1; s <= curveSegments; s++) {
          const t = s / curveSegments;
          const mt = 1 - t;
          const px = mt * mt * mt * x + 3 * mt * mt * t * x1 + 3 * mt * t * t * x2 + t * t * t * x3;
          const py = mt * mt * mt * y + 3 * mt * mt * t * y1 + 3 * mt * t * t * y2 + t * t * t * y3;
          current.points.push([px, py]);
        }
        lastCx = x2;
        lastCy = y2;
        x = x3;
        y = y3;
        lastCmd = cmd;
        break;
      }
      case 'S':
      case 's': {
        const reflectedX = /[CcSs]/.test(lastCmd) ? 2 * x - lastCx : x;
        const reflectedY = /[CcSs]/.test(lastCmd) ? 2 * y - lastCy : y;
        const x2 = cmd === 's' ? x + nextNum() : nextNum();
        const y2 = cmd === 's' ? y + nextNum() : nextNum();
        const x3 = cmd === 's' ? x + nextNum() : nextNum();
        const y3 = cmd === 's' ? y + nextNum() : nextNum();
        if (!current) current = { points: [[x, y]], closed: false };
        for (let s = 1; s <= curveSegments; s++) {
          const t = s / curveSegments;
          const mt = 1 - t;
          const px = mt * mt * mt * x + 3 * mt * mt * t * reflectedX + 3 * mt * t * t * x2 + t * t * t * x3;
          const py = mt * mt * mt * y + 3 * mt * mt * t * reflectedY + 3 * mt * t * t * y2 + t * t * t * y3;
          current.points.push([px, py]);
        }
        lastCx = x2;
        lastCy = y2;
        x = x3;
        y = y3;
        lastCmd = cmd;
        break;
      }
      case 'Q':
      case 'q': {
        const x1 = cmd === 'q' ? x + nextNum() : nextNum();
        const y1 = cmd === 'q' ? y + nextNum() : nextNum();
        const x2 = cmd === 'q' ? x + nextNum() : nextNum();
        const y2 = cmd === 'q' ? y + nextNum() : nextNum();
        if (!current) current = { points: [[x, y]], closed: false };
        for (let s = 1; s <= curveSegments; s++) {
          const t = s / curveSegments;
          const mt = 1 - t;
          const px = mt * mt * x + 2 * mt * t * x1 + t * t * x2;
          const py = mt * mt * y + 2 * mt * t * y1 + t * t * y2;
          current.points.push([px, py]);
        }
        lastCx = x1;
        lastCy = y1;
        x = x2;
        y = y2;
        lastCmd = cmd;
        break;
      }
      case 'T':
      case 't': {
        const x1 = /[QqTt]/.test(lastCmd) ? 2 * x - lastCx : x;
        const y1 = /[QqTt]/.test(lastCmd) ? 2 * y - lastCy : y;
        const x2 = cmd === 't' ? x + nextNum() : nextNum();
        const y2 = cmd === 't' ? y + nextNum() : nextNum();
        if (!current) current = { points: [[x, y]], closed: false };
        for (let s = 1; s <= curveSegments; s++) {
          const t = s / curveSegments;
          const mt = 1 - t;
          const px = mt * mt * x + 2 * mt * t * x1 + t * t * x2;
          const py = mt * mt * y + 2 * mt * t * y1 + t * t * y2;
          current.points.push([px, py]);
        }
        lastCx = x1;
        lastCy = y1;
        x = x2;
        y = y2;
        lastCmd = cmd;
        break;
      }
      case 'Z':
      case 'z': {
        flush(true);
        x = startX;
        y = startY;
        lastCmd = cmd;
        cmd = '';
        break;
      }
      case 'A':
      case 'a': {
        // Approximate SVG elliptical arc smoothly using line segments
        const rx = Math.abs(nextNum());
        const ry = Math.abs(nextNum());
        const rot = nextNum();
        const largeArc = nextNum();
        const sweep = nextNum();
        const ex = cmd === 'a' ? x + nextNum() : nextNum();
        const ey = cmd === 'a' ? y + nextNum() : nextNum();
        const arcPts = sampleSvgArc(x, y, rx, ry, rot, largeArc !== 0, sweep !== 0, ex, ey, Math.max(8, curveSegments * 2));
        if (!current) current = { points: [[x, y]], closed: false };
        for (const pt of arcPts) current.points.push(pt);
        x = ex;
        y = ey;
        lastCmd = cmd;
        break;
      }
      default: {
        i++;
        break;
      }
    }
  }

  flush(false);
  return polylines;
}

function sampleSvgArc(
  x1: number,
  y1: number,
  rxIn: number,
  ryIn: number,
  angleDeg: number,
  largeArc: boolean,
  sweep: boolean,
  x2: number,
  y2: number,
  segments: number
): Array<[number, number]> {
  if (rxIn === 0 || ryIn === 0 || (x1 === x2 && y1 === y2)) return [[x2, y2]];
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const dx = (x1 - x2) / 2;
  const dy = (y1 - y2) / 2;
  const x1p = cos * dx + sin * dy;
  const y1p = -sin * dx + cos * dy;

  let rx = rxIn;
  let ry = ryIn;
  const lambda = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
  if (lambda > 1) {
    const s = Math.sqrt(lambda);
    rx *= s;
    ry *= s;
  }

  const num = Math.max(0, rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p);
  const den = rx * rx * y1p * y1p + ry * ry * x1p * x1p || 1;
  const coef = (largeArc === sweep ? -1 : 1) * Math.sqrt(num / den);
  const cxp = coef * ((rx * y1p) / ry);
  const cyp = coef * (-(ry * x1p) / rx);

  const cx = cos * cxp - sin * cyp + (x1 + x2) / 2;
  const cy = sin * cxp + cos * cyp + (y1 + y2) / 2;

  const angle = (ux: number, uy: number, vx: number, vy: number) => {
    const dot = ux * vx + uy * vy;
    const mag = Math.sqrt((ux * ux + uy * uy) * (vx * vx + vy * vy)) || 1;
    let ang = Math.acos(Math.max(-1, Math.min(1, dot / mag)));
    if (ux * vy - uy * vx < 0) ang = -ang;
    return ang;
  };

  const theta1 = angle(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
  let dTheta = angle((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
  if (!sweep && dTheta > 0) dTheta -= 2 * Math.PI;
  if (sweep && dTheta < 0) dTheta += 2 * Math.PI;

  const pts: Array<[number, number]> = [];
  for (let s = 1; s <= segments; s++) {
    const t = theta1 + (dTheta * s) / segments;
    const px = cos * rx * Math.cos(t) - sin * ry * Math.sin(t) + cx;
    const py = sin * rx * Math.cos(t) + cos * ry * Math.sin(t) + cy;
    pts.push([px, py]);
  }
  return pts;
}

function fmt(n: number): string {
  return (Math.round(n * 1000) / 1000).toString();
}

/**
 * Minimal, standards-compliant AutoCAD R12 DXF writer with mm units and
 * CUT (red), SCORE (blue), and ENGRAVE (black/white) layers.
 */
export class DxfWriter {
  private entities: string[] = [];

  addLine(x1: number, y1: number, x2: number, y2: number, layer: DxfLayer = 'CUT'): void {
    this.entities.push(
      `0\nLINE\n8\n${layer}\n10\n${fmt(x1)}\n20\n${fmt(y1)}\n30\n0\n11\n${fmt(x2)}\n21\n${fmt(y2)}\n31\n0`
    );
  }

  addCircle(cx: number, cy: number, r: number, layer: DxfLayer = 'CUT'): void {
    this.entities.push(
      `0\nCIRCLE\n8\n${layer}\n10\n${fmt(cx)}\n20\n${fmt(cy)}\n30\n0\n40\n${fmt(r)}`
    );
  }

  addRect(x: number, y: number, w: number, h: number, layer: DxfLayer = 'CUT'): void {
    this.addPolyline(
      [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
      ],
      true,
      layer
    );
  }

  addPolyline(points: Array<[number, number]>, closed = false, layer: DxfLayer = 'CUT'): void {
    if (points.length < 2) return;
    const lines: string[] = [
      `0\nPOLYLINE\n8\n${layer}\n66\n1\n70\n${closed ? 1 : 0}`,
    ];
    for (const [px, py] of points) {
      lines.push(`0\nVERTEX\n8\n${layer}\n10\n${fmt(px)}\n20\n${fmt(py)}\n30\n0`);
    }
    lines.push(`0\nSEQEND\n8\n${layer}`);
    this.entities.push(lines.join('\n'));
  }

  /**
   * Adds an SVG path `d` to the DXF while flipping SVG Y-down coordinates
   * to DXF Y-up coordinates (`yDxf = pageHeightMm - ySvg`).
   */
  addSvgPath(d: string, layer: DxfLayer, pageHeightMm: number, curveSegments = 8): void {
    const polys = svgPathToPolylines(d, curveSegments);
    for (const poly of polys) {
      const flipped = poly.points.map<[number, number]>(([px, py]) => [px, pageHeightMm - py]);
      this.addPolyline(flipped, poly.closed, layer);
    }
  }

  toString(): string {
    const layerDefs = (Object.keys(LAYER_COLORS) as DxfLayer[])
      .map(
        (name) =>
          `0\nLAYER\n2\n${name}\n70\n0\n62\n${LAYER_COLORS[name]}\n6\nCONTINUOUS`
      )
      .join('\n');

    return [
      '0',
      'SECTION',
      '2',
      'HEADER',
      '9',
      '$ACADVER',
      '1',
      'AC1009',
      '9',
      '$INSUNITS',
      '70',
      '4',
      '0',
      'ENDSEC',
      '0',
      'SECTION',
      '2',
      'TABLES',
      '0',
      'TABLE',
      '2',
      'LTYPE',
      '70',
      '1',
      '0',
      'LTYPE',
      '2',
      'CONTINUOUS',
      '70',
      '0',
      '3',
      'Solid line',
      '72',
      '65',
      '73',
      '0',
      '40',
      '0.0',
      '0',
      'ENDTAB',
      '0',
      'TABLE',
      '2',
      'LAYER',
      '70',
      '3',
      layerDefs,
      '0',
      'ENDTAB',
      '0',
      'ENDSEC',
      '0',
      'SECTION',
      '2',
      'ENTITIES',
      this.entities.join('\n'),
      '0',
      'ENDSEC',
      '0',
      'EOF',
      '',
    ].join('\n');
  }
}
