import { zipSync, strToU8 } from 'fflate';
import type * as THREE from 'three';
import { joinedStlGeometry } from './solids.ts';

export interface MeshPart3D {
  name: string;
  geometry: THREE.BufferGeometry;
  colorHex: string;
}

export interface FilamentSwatch {
  id: string;
  label: string;
  hex: string;
}

export const FILAMENT_SWATCHES: FilamentSwatch[] = [
  { id: 'black', label: 'שחור מט', hex: '#1E293B' },
  { id: 'ivory', label: 'לבן שנהב', hex: '#F8FAFC' },
  { id: 'gold', label: 'זהב משי', hex: '#D4A438' },
  { id: 'royal', label: 'כחול רויאל', hex: '#1D4ED8' },
  { id: 'burgundy', label: 'אדום בורדו', hex: '#9F1239' },
  { id: 'sage', label: 'ירוק מרווה', hex: '#059669' },
  { id: 'eucalyptus', label: 'אקליפטוס', hex: '#8EA392' },
  { id: 'terracotta', label: 'טרקוטה', hex: '#C2410C' },
  { id: 'slate', label: 'אפור טיטניום', hex: '#64748B' },
  { id: 'pink', label: 'ורוד פסטל', hex: '#F472B6' },
];

export interface MeshMetrics3D {
  widthMm: number;
  depthMm: number;
  heightMm: number;
  triangles: number;
  volumeCm3: number;
  estGramsPla: number;
  estMinutes: number;
}

function getTriangleCount(geo: THREE.BufferGeometry): number {
  const index = geo.getIndex();
  if (index) return Math.floor(index.count / 3);
  const pos = geo.getAttribute('position');
  return pos ? Math.floor(pos.count / 3) : 0;
}

function readTriangleVertices(
  geo: THREE.BufferGeometry,
  triIdx: number,
  out: [number, number, number, number, number, number, number, number, number]
): void {
  const pos = geo.getAttribute('position');
  const index = geo.getIndex();
  const i0 = index ? index.getX(triIdx * 3) : triIdx * 3;
  const i1 = index ? index.getX(triIdx * 3 + 1) : triIdx * 3 + 1;
  const i2 = index ? index.getX(triIdx * 3 + 2) : triIdx * 3 + 2;

  out[0] = pos.getX(i0);
  out[1] = pos.getY(i0);
  out[2] = pos.getZ(i0);
  out[3] = pos.getX(i1);
  out[4] = pos.getY(i1);
  out[5] = pos.getZ(i1);
  out[6] = pos.getX(i2);
  out[7] = pos.getY(i2);
  out[8] = pos.getZ(i2);
}

/**
 * Computes exact bounding box (Slicer Z-up), triangle count, signed volume,
 * realistic PLA weight (walls + ~20% infill factor) and rough print time.
 */
export function computeMeshMetrics(parts: MeshPart3D[]): MeshMetrics3D {
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  let totalTris = 0;
  let totalSignedVolMm3 = 0;

  const v: [number, number, number, number, number, number, number, number, number] = [
    0, 0, 0, 0, 0, 0, 0, 0, 0,
  ];

  for (const part of parts) {
    const pos = part.geometry.getAttribute('position');
    if (!pos) continue;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (z < minZ) minZ = z;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
      if (z > maxZ) maxZ = z;
    }

    const triCount = getTriangleCount(part.geometry);
    totalTris += triCount;
    let partVol = 0;
    for (let t = 0; t < triCount; t++) {
      readTriangleVertices(part.geometry, t, v);
      const cx = v[4] * v[8] - v[5] * v[7];
      const cy = v[5] * v[6] - v[3] * v[8];
      const cz = v[3] * v[7] - v[4] * v[6];
      partVol += (v[0] * cx + v[1] * cy + v[2] * cz) / 6;
    }
    totalSignedVolMm3 += Math.abs(partVol);
  }

  if (!Number.isFinite(minX)) {
    return {
      widthMm: 0,
      depthMm: 0,
      heightMm: 0,
      triangles: 0,
      volumeCm3: 0,
      estGramsPla: 0,
      estMinutes: 0,
    };
  }

  const widthMm = Math.round((maxX - minX) * 10) / 10;
  const depthMm = Math.round((maxY - minY) * 10) / 10;
  const heightMm = Math.round((maxZ - minZ) * 10) / 10;
  const volumeCm3 = Math.round((totalSignedVolMm3 / 1000) * 10) / 10;
  // Realistic FDM print estimate (walls + ~20% infill averages ~58% solid for small/medium prints)
  const estGramsPla = Math.max(1, Math.round(volumeCm3 * 1.24 * 0.58 * 10) / 10);
  const estMinutes = Math.max(8, Math.round(estGramsPla * 3.1 + heightMm * 0.45));

  return {
    widthMm,
    depthMm,
    heightMm,
    triangles: totalTris,
    volumeCm3,
    estGramsPla,
    estMinutes,
  };
}

/**
 * Exports all mesh parts merged into a single standards-compliant Binary STL
 * in native Slicer Z-up millimeter coordinates.
 */
export function exportBinaryStl(parts: MeshPart3D[]): ArrayBuffer {
  const joined = joinedStlGeometry(parts);
  if (joined) {
    try {
      return writeStl([{ ...parts[0], geometry: joined }]);
    } finally {
      joined.dispose();
    }
  }
  return writeStl(parts);
}

function writeStl(parts: MeshPart3D[]): ArrayBuffer {
  let triCount = 0;
  for (const part of parts) {
    triCount += getTriangleCount(part.geometry);
  }

  const buffer = new ArrayBuffer(84 + triCount * 50);
  const view = new DataView(buffer);

  // 80-byte ASCII header
  const header = 'CraftOpen (MIT) Binary STL - Units: millimeters (Z-up)';
  for (let i = 0; i < Math.min(80, header.length); i++) {
    view.setUint8(i, header.charCodeAt(i));
  }
  view.setUint32(80, triCount, true);

  let offset = 84;
  const v: [number, number, number, number, number, number, number, number, number] = [
    0, 0, 0, 0, 0, 0, 0, 0, 0,
  ];

  for (const part of parts) {
    const count = getTriangleCount(part.geometry);
    for (let t = 0; t < count; t++) {
      readTriangleVertices(part.geometry, t, v);
      const ax = v[3] - v[0];
      const ay = v[4] - v[1];
      const az = v[5] - v[2];
      const bx = v[6] - v[0];
      const by = v[7] - v[1];
      const bz = v[8] - v[2];
      let nx = ay * bz - az * by;
      let ny = az * bx - ax * bz;
      let nz = ax * by - ay * bx;
      const len = Math.hypot(nx, ny, nz);
      if (len > 1e-8) {
        nx /= len;
        ny /= len;
        nz /= len;
      } else {
        nx = 0;
        ny = 0;
        nz = 1;
      }

      view.setFloat32(offset, Number.isFinite(nx) ? nx : 0, true); offset += 4;
      view.setFloat32(offset, Number.isFinite(ny) ? ny : 0, true); offset += 4;
      view.setFloat32(offset, Number.isFinite(nz) ? nz : 1, true); offset += 4;

      for (let k = 0; k < 9; k++) {
        view.setFloat32(offset, Number.isFinite(v[k]) ? v[k] : 0, true);
        offset += 4;
      }
      view.setUint16(offset, 0, true);
      offset += 2;
    }
  }

  return buffer;
}

function normalize3mfColor(hex: string): string {
  const clean = hex.replace('#', '').trim().toUpperCase();
  if (/^[0-9A-F]{6}$/.test(clean)) return `#${clean}FF`;
  if (/^[0-9A-F]{8}$/.test(clean)) return `#${clean}`;
  return '#1E293BFF';
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Exports all parts into a standards-compliant multi-color 3MF (1.2.3) ZIP archive
 * compatible with Bambu Studio, OrcaSlicer, PrusaSlicer, and Cura (pre-colored AMS parts!).
 */
export function exportMultiColor3mf(parts: MeshPart3D[], modelTitle = 'CraftOpen 3D'): Uint8Array {
  const validParts = parts.filter((p) => getTriangleCount(p.geometry) > 0);
  const colorMap = new Map<string, number>();
  const baseMaterialsXml: string[] = [];

  for (const part of validParts) {
    const color = normalize3mfColor(part.colorHex);
    if (!colorMap.has(color)) {
      colorMap.set(color, baseMaterialsXml.length);
      baseMaterialsXml.push(`      <base name="${escapeXml(part.name)}" displaycolor="${color}"/>`);
    }
  }

  const objectsXml: string[] = [];
  const componentsXml: string[] = [];
  const v: [number, number, number, number, number, number, number, number, number] = [
    0, 0, 0, 0, 0, 0, 0, 0, 0,
  ];

  validParts.forEach((part, idx) => {
    const objId = idx + 2; // id=1 reserved for basematerials
    const colorIdx = colorMap.get(normalize3mfColor(part.colorHex)) ?? 0;
    const triCount = getTriangleCount(part.geometry);

    // Deduplicate vertices inside this object for compact, clean 3MF meshes
    const vertIndex = new Map<string, number>();
    const vertsXml: string[] = [];
    const trisXml: string[] = [];

    const addVertex = (x: number, y: number, z: number): number => {
      // Keep intersections between curved faces and small glyphs distinct.
      const fx = Number.isFinite(x) ? Math.round(x * 1e6) / 1e6 : 0;
      const fy = Number.isFinite(y) ? Math.round(y * 1e6) / 1e6 : 0;
      const fz = Number.isFinite(z) ? Math.round(z * 1e6) / 1e6 : 0;
      const key = `${fx},${fy},${fz}`;
      const existing = vertIndex.get(key);
      if (existing !== undefined) return existing;
      const id = vertsXml.length;
      vertIndex.set(key, id);
      vertsXml.push(`        <vertex x="${fx}" y="${fy}" z="${fz}"/>`);
      return id;
    };

    for (let t = 0; t < triCount; t++) {
      readTriangleVertices(part.geometry, t, v);
      const i0 = addVertex(v[0], v[1], v[2]);
      const i1 = addVertex(v[3], v[4], v[5]);
      const i2 = addVertex(v[6], v[7], v[8]);
      if (i0 === i1 || i1 === i2 || i2 === i0) continue;
      trisXml.push(`        <triangle v1="${i0}" v2="${i1}" v3="${i2}"/>`);
    }

    objectsXml.push(`    <object id="${objId}" name="${escapeXml(part.name)}" type="model" pid="1" pindex="${colorIdx}">
      <mesh>
        <vertices>
${vertsXml.join('\n')}
        </vertices>
        <triangles>
${trisXml.join('\n')}
        </triangles>
      </mesh>
    </object>`);

    componentsXml.push(`        <component objectid="${objId}"/>`);
  });

  // Keep accent parts in registration when slicers arrange build items on the bed.
  const assemblyId = validParts.length + 2;
  const modelXml = `<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xml:lang="he-IL" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">
  <metadata name="Title">${escapeXml(modelTitle)}</metadata>
  <metadata name="Application">CraftOpen (MIT)</metadata>
  <resources>
    <basematerials id="1">
${baseMaterialsXml.join('\n')}
    </basematerials>
${objectsXml.join('\n')}
    <object id="${assemblyId}" type="model" name="${escapeXml(modelTitle)}">
      <components>
${componentsXml.join('\n')}
      </components>
    </object>
  </resources>
  <build>
    <item objectid="${assemblyId}"/>
  </build>
</model>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>
</Types>`;

  const relsXml = `<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>
</Relationships>`;

  return zipSync(
    {
      '[Content_Types].xml': strToU8(contentTypesXml),
      '_rels/.rels': strToU8(relsXml),
      '3D/3dmodel.model': strToU8(modelXml),
    },
    { level: 6 }
  );
}
