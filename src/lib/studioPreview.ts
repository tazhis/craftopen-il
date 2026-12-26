import * as THREE from 'three';
import type { Project } from './collection';
import type { MeshPart3D } from './export3d';

/** Display only. The purchased clock mechanism sits above the printable relief. */
export function clockHands(p: Project, time: string): MeshPart3D[] {
  const [hour, minute] = (time || '10:10').split(':').map(Number);
  const { thickness, rise, bore, diameter } = p.values;
  const r = diameter / 2;
  const z = thickness + rise + 1;
  const hand = (length: number, width: number, turns: number, h: number) =>
    new THREE.BoxGeometry(length + r * 0.12, width, 0.75)
      .translate((length - r * 0.12) / 2, 0, z + h).rotateZ(2 * Math.PI * (0.25 - turns));
  const cap = new THREE.CylinderGeometry(bore/2 + 1, bore/2 + 1, z + 2.5, 48)
    .rotateX(Math.PI / 2).translate(0, 0, (z + 2.5)/2);
  return [
    { name: 'Hour', geometry: hand(r * 0.53, r * 0.047, (hour + minute / 60) / 12, 0), colorHex: p.colors[1] },
    { name: 'Minute', geometry: hand(r * 0.84, r * 0.027, minute / 60, 1), colorHex: p.colors[1] },
    { name: 'Pin', geometry: cap, colorHex: '#D4A438' },
  ];
}

/** Temporary light source, separate from the export and the printable model's bounding box. */
export function lightLantern(scene: THREE.Scene, diameter: number) {
  const studio = scene.children.filter((o): o is THREE.Light => o instanceof THREE.Light)
    .map(light => ({ light, intensity: light.intensity }));
  for (const { light } of studio) light.intensity *= 0.22;
  const source = new THREE.PointLight('#FFAC45', 14800, 200);
  source.position.set(0, 34, 0);
  source.castShadow = true;
  source.shadow.mapSize.set(512, 512);
  source.shadow.camera.near = 1;
  source.shadow.camera.far = 220;
  source.shadow.bias = -0.0005;
  source.shadow.normalBias = 0.12;
  const r = diameter / 2 - 0.8;
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 16, 48),
    new THREE.MeshStandardMaterial({ color: '#FFF4DC', roughness: 0.75, emissive: '#743910' }));
  cup.position.y = 10.4;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(6.2, 24, 16),
    new THREE.MeshBasicMaterial({color: '#FFF5BD', toneMapped: false}));
  bulb.scale.y = 1.75;
  bulb.position.y = 27;
  const bitmap = document.createElement('canvas');
  bitmap.width = bitmap.height = 128;
  const ctx = bitmap.getContext('2d')!;
  const halo = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  halo.addColorStop(0, '#fff6c5');
  halo.addColorStop(0.24, '#ffb526a0');
  halo.addColorStop(1, '#ff931000');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(bitmap);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  glow.position.copy(bulb.position);
  glow.scale.setScalar(64);
  scene.add(source, cup, bulb, glow);
  return () => {
    scene.remove(source, cup, bulb, glow);
    for (const { light, intensity } of studio) light.intensity = intensity;
    cup.geometry.dispose();
    cup.material.dispose();
    bulb.geometry.dispose();
    bulb.material.dispose();
    texture.dispose();
    glow.material.dispose();
    source.dispose();
  };
}
