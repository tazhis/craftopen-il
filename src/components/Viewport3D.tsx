import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RotateCcw, Grid3x3, Sun, Moon, Camera, RefreshCw } from 'lucide-react';
import type { MeshPart3D } from '../lib/export3d';
import { lightLantern } from '../lib/studioPreview';

interface Viewport3DProps {
  parts: MeshPart3D[];
  bedSizeMm?: number;
  backlightMode?: boolean;
  emptyLabel?: string;
  compact?: boolean;
  autoRefit?: boolean;
  fitKey?: string;
  highAngle?: boolean;
  ledDiameterMm?: number;
}

type CameraAngle = 'iso' | 'front' | 'top';

/** Creates an offline procedural textured matte PEI print-bed canvas texture. */
function createPeiBedTexture(bedSizeMm: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 80, size / 2, size / 2, size * 0.72);
  grad.addColorStop(0, '#273041');
  grad.addColorStop(1, '#1A212E');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.032)';
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 6500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.6 + rand() * 0.9;
    ctx.fillRect(x, y, r, r);
  }

  const stepCount = Math.max(10, Math.round(bedSizeMm / 10));
  const pxPerStep = size / stepCount;
  ctx.lineWidth = 1;
  for (let i = 0; i <= stepCount; i++) {
    const pos = i * pxPerStep;
    const isMajor = i % 5 === 0;
    const isCenter = Math.abs(i - stepCount / 2) < 0.01;
    if (isCenter) {
      ctx.strokeStyle = 'rgba(212, 164, 56, 0.58)';
      ctx.lineWidth = 2.4;
    } else if (isMajor) {
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.24)';
      ctx.lineWidth = 1.4;
    } else {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.11)';
      ctx.lineWidth = 1;
    }
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(size, pos);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(212, 164, 56, 0.42)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, size - 8, size - 8);

  ctx.fillStyle = 'rgba(212, 164, 56, 0.52)';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`CRAFTOPEN PEI · ${bedSizeMm}×${bedSizeMm}mm`, 24, size - 24);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function Viewport3D({
  parts,
  bedSizeMm = 200,
  backlightMode = false,
  emptyLabel = 'בונה מודל תלת-ממד...',
  compact = false,
  autoRefit = false,
  fitKey,
  highAngle = false,
  ledDiameterMm,
}: Viewport3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [wireframe, setWireframe] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [nightStudio, setNightStudio] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const modelGroupRef = useRef<THREE.Group | null>(null);
  const backLightRef = useRef<THREE.DirectionalLight | null>(null);
  const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const hasCenteredOnceRef = useRef(false);
  const lastSizeRef = useRef(new THREE.Vector3());
  const angleRef = useRef<CameraAngle>('iso');

  const moveCameraTo = (angle: CameraAngle) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    const grp = modelGroupRef.current;
    if (!cam || !ctrl || !grp) return;

    const box = new THREE.Box3().setFromObject(grp);
    if (box.isEmpty()) return;

    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    angleRef.current = angle;
    lastSizeRef.current.copy(size);
    const flat = size.y < Math.min(size.x, size.z) * 0.38;
    const direction = (angle === 'front' ? new THREE.Vector3(0, 0.07, 1)
      : angle === 'top' ? new THREE.Vector3(0, 1, 0.001)
      : highAngle ? new THREE.Vector3(0.23, 1.55, .76)
      : flat ? new THREE.Vector3(0.12, 1, 0.44) : new THREE.Vector3(0.5, 0.62, 1)).normalize();
    const right = new THREE.Vector3().crossVectors(cam.up, direction).normalize();
    const up = new THREE.Vector3().crossVectors(direction, right);
    const tangent = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    let dist = 20;
    // Fit every projected corner, including the near side of tall models on narrow screens.
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
      const point = new THREE.Vector3(x, y, z).multiply(size).multiplyScalar(0.5);
      const span = Math.max(Math.abs(point.dot(up)), Math.abs(point.dot(right)) / cam.aspect);
      dist = Math.max(dist, point.dot(direction) + span * (compact ? 1.28 : 1.23) / tangent);
    }
    ctrl.maxDistance = Math.max(760, dist * 3);
    cam.far = Math.max(2500, ctrl.maxDistance * 2);
    cam.updateProjectionMatrix();
    cam.position.copy(center).addScaledVector(direction, dist);
    ctrl.target.copy(center);
    ctrl.update();
  };

  const handleSnapshot = () => {
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const cam = cameraRef.current;
    if (!renderer || !scene || !cam) return;
    renderer.render(scene, cam);
    const url = renderer.domElement.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `craftopen-3d-preview-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: false });
    } catch {
      setWebglError('לא ניתן להפעיל תצוגת WebGL בדפדפן זה.');
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(el.clientWidth || 600, el.clientHeight || 460);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    el.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#ECEAE4');
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      38,
      (el.clientWidth || 600) / Math.max(1, el.clientHeight || 460),
      0.5,
      2500
    );
    camera.position.set(110, 120, 165);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.autoRotateSpeed = 1.8;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.minDistance = 20;
    controls.maxDistance = 760;
    controlsRef.current = controls;

    const hemi = new THREE.HemisphereLight('#FFFFFF', '#94A3B8', 1.05);
    scene.add(hemi);

    const key = new THREE.DirectionalLight('#FFFBF2', 1.55);
    key.position.set(130, 230, 175);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 40;
    key.shadow.camera.far = 750;
    const sExt = Math.max(140, bedSizeMm * 0.72);
    key.shadow.camera.left = -sExt;
    key.shadow.camera.right = sExt;
    key.shadow.camera.top = sExt;
    key.shadow.camera.bottom = -sExt;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.04;
    scene.add(key);
    keyLightRef.current = key;

    const fill = new THREE.DirectionalLight('#DBEAFE', 0.62);
    fill.position.set(-160, 90, -80);
    scene.add(fill);

    const frontFill = new THREE.DirectionalLight('#FFFFFF', 0.92);
    frontFill.position.set(15, 95, 220);
    scene.add(frontFill);

    const back = new THREE.DirectionalLight('#FFE7B3', 0.0);
    back.position.set(0, 70, -180);
    scene.add(back);
    backLightRef.current = back;

    const peiTexture = createPeiBedTexture(bedSizeMm);
    const bedGeo = new THREE.BoxGeometry(bedSizeMm, 2.2, bedSizeMm);
    const sideMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.75, metalness: 0.25 });
    const topMat = new THREE.MeshStandardMaterial({
      map: peiTexture,
      roughness: 0.84,
      metalness: 0.14,
    });
    const bedMesh = new THREE.Mesh(bedGeo, [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]);
    bedMesh.position.y = -1.14;
    bedMesh.receiveShadow = true;
    scene.add(bedMesh);

    const modelGroup = new THREE.Group();
    modelGroup.rotation.x = -Math.PI / 2;
    scene.add(modelGroup);
    modelGroupRef.current = modelGroup;

    hasCenteredOnceRef.current = false;
    let rafId = 0;
    let dirty = true;
    const invalidate = () => { dirty = true; };
    controls.addEventListener('change', invalidate);
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      controls.update();
      if (dirty) {
        renderer.render(scene, camera);
        dirty = false;
      }
    };
    animate();

    const ro = new ResizeObserver(() => {
      const w = el.clientWidth || 600;
      const h = el.clientHeight || 460;
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (hasCenteredOnceRef.current) moveCameraTo(angleRef.current);
      invalidate();
    });
    ro.observe(el);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.removeEventListener('change', invalidate);
      controls.dispose();
      modelGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      bedGeo.dispose();
      sideMat.dispose();
      topMat.dispose();
      peiTexture.dispose();
      key.shadow.dispose();
      renderer.dispose();
      rendererRef.current = null;
      if (renderer.domElement.parentNode === el) {
        el.removeChild(renderer.domElement);
      }
    };
  }, [bedSizeMm]);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate, bedSizeMm]);

  useEffect(() => {
    const scene = sceneRef.current;
    const back = backLightRef.current;
    const key = keyLightRef.current;
    if (!scene || !back || !key) return;
    if (backlightMode) {
      scene.background = new THREE.Color('#0B1120');
      key.intensity = 0.45;
      back.intensity = 2.6;
    } else if (nightStudio) {
      scene.background = new THREE.Color('#0B1120');
      key.intensity = 1.75;
      back.intensity = 0.55;
    } else {
      scene.background = new THREE.Color('#ECEAE4');
      key.intensity = 1.55;
      back.intensity = 0.0;
    }
    const removeLight = ledDiameterMm && nightStudio ? lightLantern(scene, ledDiameterMm) : undefined;
    controlsRef.current?.dispatchEvent({ type: 'change' });
    return removeLight;
  }, [backlightMode, nightStudio, bedSizeMm, ledDiameterMm]);

  useEffect(() => {
    angleRef.current = 'iso';
    hasCenteredOnceRef.current = false;
  }, [fitKey]);

  useEffect(() => {
    const grp = modelGroupRef.current;
    if (!grp) return;

    while (grp.children.length > 0) {
      const child = grp.children[0];
      grp.remove(child);
      if (child instanceof THREE.Mesh) {
        if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
        else child.material.dispose();
      }
    }

    for (const part of parts) {
      const upper = part.colorHex.toUpperCase();
      const isGold = upper === '#D4A438' || upper === '#C89B3C' || upper === '#E5B94C';
      const mat = backlightMode
        ? new THREE.MeshPhysicalMaterial({
            color: '#FFF7E6',
            roughness: 0.65,
            metalness: 0.0,
            transmission: 0.35,
            thickness: 3.0,
            emissive: '#FFE4B5',
            emissiveIntensity: 0.16,
            wireframe,
            side: THREE.DoubleSide,
          })
        : new THREE.MeshStandardMaterial({
            color: part.geometry.hasAttribute('color') ? '#ffffff' : part.colorHex,
            vertexColors: part.geometry.hasAttribute('color'),
            roughness: isGold ? 0.34 : 0.42,
            metalness: isGold ? 0.16 : 0.06,
            wireframe,
            side: THREE.DoubleSide,
          });
      const mesh = new THREE.Mesh(part.geometry, mat);
      mesh.name = part.name;
      mesh.castShadow = !backlightMode;
      mesh.receiveShadow = !backlightMode;
      grp.add(mesh);
    }

    // Center the displayed plate without changing the exported part coordinates.
    grp.position.set(0, 0, 0);
    const box = new THREE.Box3().setFromObject(grp);
    const center = box.getCenter(new THREE.Vector3());
    grp.position.set(-center.x, 0, -center.z);
    const size = box.getSize(new THREE.Vector3());
    const changed = size.distanceTo(lastSizeRef.current) > lastSizeRef.current.length() * 0.18;
    if (parts.length > 0 && (autoRefit || !hasCenteredOnceRef.current || changed)) {
      hasCenteredOnceRef.current = true;
      moveCameraTo(angleRef.current);
    }
    controlsRef.current?.dispatchEvent({ type: 'change' });
  }, [parts, wireframe, backlightMode, autoRefit, bedSizeMm, fitKey]);

  if (webglError) {
    return (
      <div className="flex h-full min-h-[420px] items-center justify-center rounded-xl border border-slate-200 bg-slate-100 p-6 text-center text-sm text-slate-600">
        {webglError}
      </div>
    );
  }

  return (
    <div
      className={`relative h-full w-full ${
        compact ? 'min-h-[340px]' : 'min-h-[310px]'
      } overflow-hidden rounded-xl border border-slate-200 bg-[#ECEAE4]`}
    >
      <div ref={containerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {parts.length === 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="rounded-xl bg-white/90 px-4 py-2 text-xs font-semibold text-slate-600 shadow-sm">
            {emptyLabel}
          </span>
        </div>
      )}

      {/* Top-left camera presets & tools */}
      <div className="absolute left-2.5 right-2.5 top-2.5 flex flex-wrap items-center justify-end gap-1">
        <button
          type="button"
          onClick={() => moveCameraTo('iso')}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white/90 px-2 py-1 text-[11px] font-bold text-slate-700 shadow-xs backdrop-blur-xs transition hover:bg-white cursor-pointer"
          title="זווית איזומטרית"
        >
          <RotateCcw className="h-3 w-3" /> 3D
        </button>
        {!compact && (
          <>
            <button
              type="button"
              onClick={() => moveCameraTo('front')}
              className="rounded-lg border border-slate-200 bg-white/90 px-2 py-1 text-[11px] font-bold text-slate-700 shadow-xs backdrop-blur-xs transition hover:bg-white cursor-pointer"
              title="מבט חזית"
            >
              חזית
            </button>
            <button
              type="button"
              onClick={() => moveCameraTo('top')}
              className="rounded-lg border border-slate-200 bg-white/90 px-2 py-1 text-[11px] font-bold text-slate-700 shadow-xs backdrop-blur-xs transition hover:bg-white cursor-pointer"
              title="מבט על"
            >
              על
            </button>
          </>
        )}
        <button
          type="button"
          onClick={() => setAutoRotate((v) => !v)}
          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold shadow-xs backdrop-blur-xs transition cursor-pointer ${
            autoRotate
              ? 'border-amber-600 bg-amber-50 text-amber-900'
              : 'border-slate-200 bg-white/90 text-slate-700 hover:bg-white'
          }`}
          title="סיבוב אוטומטי לתצוגה"
        >
          <RefreshCw className={`h-3 w-3 ${autoRotate ? 'animate-spin' : ''}`} />
          {!compact && 'סיבוב'}
        </button>
        {!backlightMode && !compact && (
          <button
            type="button"
            onClick={() => setNightStudio((v) => !v)}
            aria-pressed={nightStudio}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold shadow-xs backdrop-blur-xs transition cursor-pointer ${
              nightStudio
                ? 'border-amber-500 bg-slate-900 text-amber-300'
                : 'border-slate-200 bg-white/90 text-slate-700 hover:bg-white'
            }`}
            title={ledDiameterMm ? 'הדמיית תאורה בלבד, הנר לא ייכלל בהדפסה' : 'תאורת סטודיו לילה'}
          >
            <Moon className="h-3 w-3" /> {ledDiameterMm ? 'הדמיית LED' : 'סטודיו כהה'}
          </button>
        )}
        <button
          type="button"
          onClick={() => setWireframe((v) => !v)}
          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold shadow-xs backdrop-blur-xs transition cursor-pointer ${
            wireframe
              ? 'border-amber-600 bg-amber-50 text-amber-900'
              : 'border-slate-200 bg-white/90 text-slate-700 hover:bg-white'
          }`}
          title="תצוגת רשת משולשים"
        >
          <Grid3x3 className="h-3 w-3" />
          {!compact && 'רשת'}
        </button>
        {!compact && (
          <button
            type="button"
            onClick={handleSnapshot}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white/90 px-2 py-1 text-[11px] font-bold text-slate-700 shadow-xs backdrop-blur-xs transition hover:bg-white cursor-pointer"
            title="שמירת צילום תצוגה כ-PNG ללקוח"
          >
            <Camera className="h-3 w-3" /> PNG
          </button>
        )}
      </div>

      {backlightMode && (
        <div className="pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-1 text-[11px] font-bold text-amber-200 border border-amber-300/40">
          <Sun className="h-3.5 w-3.5" /> הדמיית תאורה אחורית
        </div>
      )}

      <div className="pointer-events-none absolute bottom-2.5 left-2.5 rounded-lg bg-white/85 px-2.5 py-1 text-[10px] font-medium text-slate-700 backdrop-blur-xs shadow-xs">
        <span className="hidden sm:inline">גרירה לסיבוב · גלגלת לזום · קליק ימני להזזה</span>
        <span className="sm:hidden">גרירה לסיבוב · שתי אצבעות להגדלה והזזה</span>
      </div>
    </div>
  );
}
