import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RotateCcw, Grid3x3, Sun } from 'lucide-react';
import type { MeshPart3D } from '../lib/export3d';

interface Viewport3DProps {
  parts: MeshPart3D[];
  bedSizeMm?: number;
  backlightMode?: boolean;
  emptyLabel?: string;
}

export function Viewport3D({
  parts,
  bedSizeMm = 200,
  backlightMode = false,
  emptyLabel = 'בונה מודל תלת-ממד...',
}: Viewport3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [wireframe, setWireframe] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const modelGroupRef = useRef<THREE.Group | null>(null);
  const backLightRef = useRef<THREE.DirectionalLight | null>(null);
  const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const lastSizeRef = useRef<number>(85);
  const hasCenteredOnceRef = useRef(false);

  const fitCamera = () => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    const grp = modelGroupRef.current;
    if (!cam || !ctrl || !grp) return;

    const box = new THREE.Box3().setFromObject(grp);
    if (box.isEmpty()) return;

    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 25);
    lastSizeRef.current = maxDim;

    const dist = maxDim * 1.95;
    cam.position.set(center.x + dist * 0.38, center.y + dist * 0.58, center.z + dist * 1.2);
    ctrl.target.copy(center);
    ctrl.update();
  };

  // Initialize Three.js scene once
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
    renderer.toneMappingExposure = 1.08;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#F3F1EC');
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
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.minDistance = 20;
    controls.maxDistance = 650;
    controlsRef.current = controls;

    // 3-point studio lighting
    const hemi = new THREE.HemisphereLight('#FFFFFF', '#CBD5E1', 1.15);
    scene.add(hemi);

    const key = new THREE.DirectionalLight('#FFFDF7', 1.45);
    key.position.set(140, 220, 180);
    scene.add(key);
    keyLightRef.current = key;

    const fill = new THREE.DirectionalLight('#DBEAFE', 0.65);
    fill.position.set(-160, 90, -80);
    scene.add(fill);

    // Front studio fill light so vertical embossed Hebrew text reads bright and crisp
    const frontFill = new THREE.DirectionalLight('#FFFFFF', 0.95);
    frontFill.position.set(15, 95, 220);
    scene.add(frontFill);

    const back = new THREE.DirectionalLight('#FFE7B3', 0.0);
    back.position.set(0, 70, -180);
    scene.add(back);
    backLightRef.current = back;

    // Build plate grid (clean printer bed look)
    const grid = new THREE.GridHelper(bedSizeMm, Math.round(bedSizeMm / 10), '#94A3B8', '#CBD5E1');
    grid.position.y = -0.08;
    scene.add(grid);

    const bedPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(bedSizeMm, bedSizeMm),
      new THREE.MeshStandardMaterial({
        color: '#E7E4DC',
        roughness: 0.92,
        metalness: 0.02,
        transparent: true,
        opacity: 0.55,
      })
    );
    bedPlane.rotation.x = -Math.PI / 2;
    bedPlane.position.y = -0.15;
    scene.add(bedPlane);

    // Wrapper mapping Slicer Z-up coordinates into Three.js Y-up display
    const modelGroup = new THREE.Group();
    modelGroup.rotation.x = -Math.PI / 2;
    scene.add(modelGroup);
    modelGroupRef.current = modelGroup;

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const ro = new ResizeObserver(() => {
      const w = el.clientWidth || 600;
      const h = el.clientHeight || 460;
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(el);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      modelGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      bedPlane.geometry.dispose();
      (bedPlane.material as THREE.Material).dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === el) {
        el.removeChild(renderer.domElement);
      }
    };
  }, [bedSizeMm]);

  // Update lighting for lithophane backlight preview mode
  useEffect(() => {
    const scene = sceneRef.current;
    const back = backLightRef.current;
    const key = keyLightRef.current;
    if (!scene || !back || !key) return;
    if (backlightMode) {
      scene.background = new THREE.Color('#0F172A');
      key.intensity = 0.45;
      back.intensity = 2.6;
    } else {
      scene.background = new THREE.Color('#F3F1EC');
      key.intensity = 1.45;
      back.intensity = 0.0;
    }
  }, [backlightMode]);

  // Rebuild meshes when parts or wireframe toggle change
  useEffect(() => {
    const grp = modelGroupRef.current;
    if (!grp) return;

    while (grp.children.length > 0) {
      const child = grp.children.pop()!;
      if (child instanceof THREE.Mesh) {
        if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
        else child.material.dispose();
      }
    }

    for (const part of parts) {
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
            color: part.colorHex,
            roughness: 0.4,
            metalness: part.colorHex.toUpperCase() === '#D4A438' ? 0.14 : 0.08,
            wireframe,
            side: THREE.DoubleSide,
          });
      const mesh = new THREE.Mesh(part.geometry, mat);
      mesh.name = part.name;
      grp.add(mesh);
    }

    if (parts.length > 0 && !hasCenteredOnceRef.current) {
      hasCenteredOnceRef.current = true;
      fitCamera();
    }
  }, [parts, wireframe, backlightMode]);

  if (webglError) {
    return (
      <div className="flex h-full min-h-[420px] items-center justify-center rounded-xl border border-slate-200 bg-slate-100 p-6 text-center text-sm text-slate-600">
        {webglError}
      </div>
    );
  }

  return (
    <div className="relative h-full w-full min-h-[460px] overflow-hidden rounded-xl border border-slate-200 bg-[#F3F1EC]">
      <div ref={containerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {parts.length === 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="rounded-xl bg-white/90 px-4 py-2 text-xs font-semibold text-slate-600 shadow-sm">
            {emptyLabel}
          </span>
        </div>
      )}

      {/* Subtle corner controls */}
      <div className="absolute left-3 top-3 flex items-center gap-1.5">
        <button
          type="button"
          onClick={fitCamera}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white/90 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 shadow-xs backdrop-blur-xs transition hover:bg-white cursor-pointer"
          title="אפס זווית מצלמה"
        >
          <RotateCcw className="h-3.5 w-3.5" /> אפס זווית
        </button>
        <button
          type="button"
          onClick={() => setWireframe((v) => !v)}
          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold shadow-xs backdrop-blur-xs transition cursor-pointer ${
            wireframe
              ? 'border-amber-600 bg-amber-50 text-amber-900'
              : 'border-slate-200 bg-white/90 text-slate-700 hover:bg-white'
          }`}
          title="תצוגת רשת משולשים"
        >
          <Grid3x3 className="h-3.5 w-3.5" /> רשת
        </button>
      </div>

      {backlightMode && (
        <div className="pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-1 text-[11px] font-bold text-amber-200 border border-amber-300/40">
          <Sun className="h-3.5 w-3.5" /> הדמיית תאורה אחורית
        </div>
      )}

      <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-white/80 px-2.5 py-1 text-[10px] font-medium text-slate-600 backdrop-blur-xs">
        גרירה לסיבוב · גלגלת לזום · קליק ימני להזזה
      </div>
    </div>
  );
}
